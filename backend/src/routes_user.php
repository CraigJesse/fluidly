<?php
declare(strict_types=1);

// ======================= donor =======================

route('GET', '/api/donor/dashboard', function () {
    $u = require_role('donor');
    $id = $u['donor_id'];
    $d = row('SELECT d.donor_id, d.name, d.birthday, d.sex, d.address, d.contact_number, d.email, d.illness_history,
                     d.bloodtype_id, t.label AS bloodtype
              FROM donor d JOIN blood_type t ON t.bloodtype_id = d.bloodtype_id WHERE d.donor_id = ?', [$id]);
    $stats = row("SELECT COUNT(*) AS donations, COALESCE(SUM(units_donated),0) AS units FROM donation WHERE donor_id = ? AND test_result = 'passed'", [$id]);
    $d['age'] = age_of($d['birthday']);
    return [
        'donor' => $d,
        'compatibility' => compatibility_for((int)$d['bloodtype_id']),
        'credits' => credit_snapshot($id),
        'eligibility' => eligibility($id),
        'stats' => ['donations' => (int)$stats['donations'], 'units' => (int)$stats['units'], 'lives_helped' => (int)$stats['units'] * 3],
        'recent' => donor_donations($id, 3),
        'upcoming' => donor_upcoming($id),
    ];
});

function donor_donations(int $donorId, int $limit = 200): array
{
    return rows('SELECT d.donation_id, d.donation_date, d.units_donated, d.test_result, l.location_name, l.address,
                        (SELECT GROUP_CONCAT(bag_number ORDER BY bag_number SEPARATOR \', \') FROM blood_unit b WHERE b.donation_id = d.donation_id) AS bags
                 FROM donation d JOIN donation_location l ON l.location_id = d.location_id
                 WHERE d.donor_id = ? ORDER BY d.donation_date DESC LIMIT ' . (int)$limit, [$donorId]);
}

function donor_upcoming(int $donorId): array
{
    return rows('SELECT d.drive_id, d.title, d.venue, d.drive_date, d.start_time, d.end_time, l.location_name
                 FROM drive_signup s JOIN donation_drive d ON d.drive_id = s.drive_id
                 JOIN donation_location l ON l.location_id = d.location_id
                 WHERE s.donor_id = ? AND d.drive_date >= CURDATE() ORDER BY d.drive_date, d.start_time', [$donorId]);
}

/** Past and future donations: when and where. */
route('GET', '/api/donor/activity', function () {
    $u = require_role('donor');
    return ['past' => donor_donations($u['donor_id']), 'upcoming' => donor_upcoming($u['donor_id']), 'eligibility' => eligibility($u['donor_id'])];
});

route('GET', '/api/donor/credits', function () {
    $u = require_role('donor');
    transaction(function () { sweep_expired_reward_claims(); return true; });
    return ['credits' => credit_snapshot($u['donor_id']), 'tiers' => tiers(),
        'rewards' => rows('SELECT reward_id, name, description, points_cost, min_tier FROM credit_reward WHERE active = 1 ORDER BY points_cost'),
        'claims' => rows('SELECT c.claim_id, c.claim_code, c.status, c.points_spent, c.expires_at, c.created_at,
                          r.name AS reward_name, l.location_name
                          FROM reward_claim c JOIN credit_reward r ON r.reward_id = c.reward_id
                          JOIN donation_location l ON l.location_id = c.location_id
                          WHERE c.donor_id = ? ORDER BY c.claim_id DESC LIMIT 50', [$u['donor_id']]),
        'transactions' => rows('SELECT txn_id, points, reason, created_at FROM credit_transaction WHERE donor_id = ? ORDER BY txn_id DESC LIMIT 100', [$u['donor_id']])];
});

route('POST', '/api/donor/reward-claims', function () {
    $u = require_role('donor');
    $payload = body();
    $rewardId = v_int($payload, 'reward_id', 1, 1000000, 'reward');
    $locationId = v_int($payload, 'location_id', 1, 1000000, 'blood bank');
    return transaction(function () use ($u, $rewardId, $locationId) {
        sweep_expired_reward_claims();
        $donorId = (int)$u['donor_id'];
        $account = row('SELECT credit_points, lifetime_points FROM credit_account WHERE donor_id = ? FOR UPDATE', [$donorId]);
        if (!$account) fail('Your credit account is not ready yet.', 409);
        $reward = row('SELECT * FROM credit_reward WHERE reward_id = ? AND active = 1', [$rewardId]);
        if (!$reward) fail('This reward is no longer available.', 404);
        if (!val('SELECT 1 FROM donation_location WHERE location_id = ?', [$locationId])) fail('Choose a valid blood bank.', 422);
        $tier = tier_info((int)$account['lifetime_points']);
        $tiers = array_column(tiers(), 'tier_name');
        if (array_search($tier['name'], $tiers, true) < array_search($reward['min_tier'], $tiers, true)) fail('Reach the ' . $reward['min_tier'] . ' tier to claim this reward.', 422);
        if ((int)$account['credit_points'] < (int)$reward['points_cost']) fail('You do not have enough credits for this reward.', 422);
        if ((int)val("SELECT COUNT(*) FROM reward_claim WHERE donor_id = ? AND status = 'open'", [$donorId]) >= 5) fail('You can have up to five unclaimed rewards at a time.', 409);
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $suffix = '';
            for ($i = 0; $i < 6; $i++) $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            $code = 'FLD-' . $suffix;
        } while (val('SELECT 1 FROM reward_claim WHERE claim_code = ?', [$code]));
        run('UPDATE credit_account SET credit_points = credit_points - ? WHERE donor_id = ?', [(int)$reward['points_cost'], $donorId]);
        run('INSERT INTO credit_transaction (donor_id, points, reason) VALUES (?,?,?)', [$donorId, -(int)$reward['points_cost'], 'Claimed reward: ' . $reward['name'] . ' (' . $code . ')']);
        run("INSERT INTO reward_claim (donor_id, reward_id, location_id, points_spent, claim_code, expires_at)
             VALUES (?,?,?,?,?,DATE_ADD(NOW(), INTERVAL 30 DAY))", [$donorId, $rewardId, $locationId, (int)$reward['points_cost'], $code]);
        return ['ok' => true, 'claim_code' => $code];
    });
});

route('POST', '/api/drives/(?<id>\d+)/signup', function ($m) {
    $u = require_role('donor');
    $drive = row('SELECT drive_id, drive_date, slots FROM donation_drive WHERE drive_id = ?', [(int)$m['id']]);
    if (!$drive) fail('Donation drive not found.', 404);
    if ($drive['drive_date'] < date('Y-m-d')) fail('This drive has already happened.', 409);
    $elig = eligibility($u['donor_id']);
    if ($elig['next_eligible'] && $elig['next_eligible'] > $drive['drive_date']) {
        fail('You can donate again from ' . $elig['next_eligible'] . ', which is after this drive.', 409);
    }
    return transaction(function () use ($drive, $u) {
        $taken = (int)val('SELECT COUNT(*) FROM drive_signup WHERE drive_id = ? FOR UPDATE', [$drive['drive_id']]);
        if ($drive['slots'] !== null && $taken >= (int)$drive['slots']) fail('This drive is full.', 409);
        run('INSERT IGNORE INTO drive_signup (drive_id, donor_id) VALUES (?, ?)', [$drive['drive_id'], $u['donor_id']]);
        return ['ok' => true];
    });
});

route('DELETE', '/api/drives/(?<id>\d+)/signup', function ($m) {
    $u = require_role('donor');
    run('DELETE s FROM drive_signup s JOIN donation_drive d ON d.drive_id = s.drive_id
         WHERE s.drive_id = ? AND s.donor_id = ? AND d.drive_date >= CURDATE()', [(int)$m['id'], $u['donor_id']]);
    return ['ok' => true];
});

// ======================= requests (patient/requester or donor) =======================

/** Load a request and work out whether the current user owns it or is the admin of its blood bank. */
function request_access(int $id): array
{
    $u = require_user();
    $r = row('SELECT r.*, p.user_id AS patient_user, d.user_id AS donor_user
              FROM request_form r LEFT JOIN patient p ON p.patient_id = r.patient_id LEFT JOIN donor d ON d.donor_id = r.donor_id
              WHERE r.request_id = ?', [$id]);
    if (!$r) fail('Request not found.', 404);
    $mine = (int)$r['patient_user'] === $u['user_id'] || (int)$r['donor_user'] === $u['user_id'];
    $admin = $u['role'] === 'admin' && (int)$r['location_id'] === (int)($u['location']['location_id'] ?? 0);
    if (!$mine && !$admin) fail('Request not found.', 404);
    return [$r, $admin && !$mine ? 'admin' : 'requester', $u];
}

route('POST', '/api/requests', function () {
    $u = require_role('donor', 'patient');
    $b = body();
    $type = v_blood_type($b);
    $units = v_int($b, 'units_needed', 1, 10, 'units needed');
    $loc = v_int($b, 'location_id', 1, 1000000, 'blood bank');
    if (!val('SELECT 1 FROM donation_location WHERE location_id = ?', [$loc])) fail('Please choose a blood bank.', 422, ['field' => 'location_id']);
    $method = v_enum($b, 'payment_method', ['individual', 'organization', 'credits'], 'payment method');
    $org = $method === 'organization' ? v_str($b, 'organization_name', 2, 120, 'organization (hospital or blood bank)') : null;
    $notes = v_opt($b, 'notes', 500);

    if ($method === 'credits') {
        if (!$u['donor_id']) fail('Only donors can pay with credits.', 422, ['field' => 'payment_method']);
        $need = $units * CREDITS_PER_UNIT;
        $have = credit_snapshot($u['donor_id'])['balance'];
        if ($have < $need) fail("You need $need credits for $units unit(s) but you have $have.", 422, ['field' => 'payment_method']);
    }
    sweep_expired();
    $enough = compatible_stock($loc, $type) >= $units;
    $status = $enough ? 'pending' : 'unavailable';
    $id = transaction(function () use ($u, $type, $units, $loc, $method, $org, $notes, $status, $enough) {
        $asDonor = $u['role'] === 'donor';
        run('INSERT INTO request_form (patient_id, donor_id, bloodtype_id, location_id, units_needed, status, payment_method, organization_name, notes)
             VALUES (?,?,?,?,?,?,?,?,?)',
            [$asDonor ? null : $u['patient_id'], $asDonor ? $u['donor_id'] : null, $type, $loc, $units, $status, $method, $org, $notes]);
        $id = insert_id();
        log_status($id, $status, $enough
            ? 'Submitted. Compatible blood was found, so the request is waiting for blood bank review.'
            : 'Submitted. There is not enough compatible blood in stock right now. The blood bank can still review it when stock arrives.', $u['user_id']);
        return $id;
    });
    json_out(['request_id' => $id, 'status' => $status], 201);
});

route('GET', '/api/requests', function () {
    $u = require_role('donor', 'patient');
    $list = rows(REQUEST_SELECT . ' LEFT JOIN patient p ON p.patient_id = r.patient_id LEFT JOIN donor d ON d.donor_id = r.donor_id
                WHERE p.user_id = ? OR d.user_id = ? ORDER BY r.request_id DESC', [$u['user_id'], $u['user_id']]);
    return ['requests' => $list];
});

route('GET', '/api/requests/(?<id>\d+)', function ($m) {
    [$r, $side] = request_access((int)$m['id']);
    $full = row(REQUEST_SELECT . ' WHERE r.request_id = ?', [(int)$r['request_id']]);
    return ['request' => request_extras($full), 'side' => $side];
});

route('POST', '/api/requests/(?<id>\d+)/cancel', function ($m) {
    [$r, $side, $u] = request_access((int)$m['id']);
    if ($side !== 'requester') fail('Only the requester can cancel here.', 403);
    return transaction(function () use ($r, $u) {
        $cur = row('SELECT status FROM request_form WHERE request_id = ? FOR UPDATE', [$r['request_id']]);
        if (!in_array($cur['status'], ['pending', 'unavailable'], true)) fail('This request is already being processed. Send the blood bank a message instead.', 409);
        run("UPDATE request_form SET status = 'cancelled' WHERE request_id = ?", [$r['request_id']]);
        log_status((int)$r['request_id'], 'cancelled', 'Cancelled by the requester.', $u['user_id']);
        return ['ok' => true];
    });
});

route('GET', '/api/requests/(?<id>\d+)/messages', function ($m) {
    [$r, , $u] = request_access((int)$m['id']);
    $list = rows('SELECT message_id, sender_user_id, sender_role, body, created_at FROM request_message WHERE request_id = ? ORDER BY message_id', [(int)$r['request_id']]);
    foreach ($list as &$x) { $x['mine'] = (int)$x['sender_user_id'] === $u['user_id']; unset($x['sender_user_id']); }
    return ['messages' => $list];
});

route('POST', '/api/requests/(?<id>\d+)/messages', function ($m) {
    [$r, $side, $u] = request_access((int)$m['id']);
    $text = v_str(body(), 'body', 1, 1000, 'message');
    run('INSERT INTO request_message (request_id, sender_user_id, sender_role, body) VALUES (?,?,?,?)', [$r['request_id'], $u['user_id'], $side, $text]);
    json_out(['ok' => true], 201);
});
