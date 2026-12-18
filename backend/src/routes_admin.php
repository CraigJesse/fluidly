<?php
declare(strict_types=1);

// ======================= blood bank admin =======================
// Every admin belongs to exactly one blood bank and only sees that bank's data.

function admin_loc(): int
{
    $u = require_role('admin');
    return (int)$u['location']['location_id'];
}

route('GET', '/api/admin/accounts', function () {
    admin_loc();
    return ['accounts' => rows("SELECT u.user_id, u.email, u.password, u.is_admin, u.created_at,
        COALESCE(d.name, p.name) AS name,
        COALESCE(d.contact_number, p.contact_number) AS contact_number,
        COALESCE(d.address, p.address) AS address,
        t.label AS bloodtype,
        CASE WHEN u.is_admin = 1 THEN 'Admin' ELSE 'Donor and patient' END AS account_type
        FROM users u
        LEFT JOIN donor d ON d.user_id = u.user_id
        LEFT JOIN patient p ON p.user_id = u.user_id
        LEFT JOIN blood_type t ON t.bloodtype_id = COALESCE(d.bloodtype_id, p.bloodtype_id)
        ORDER BY u.created_at DESC, u.user_id DESC LIMIT 500")];
});

// read-only database viewer; only names returned by SHOW TABLES are ever queried
route('GET', '/api/admin/database', function () {
    admin_loc();
    $tables = array_map(fn($r) => array_values($r)[0], rows('SHOW TABLES'));
    $table = in_array($_GET['table'] ?? '', $tables, true) ? $_GET['table'] : 'users';
    $columns = array_column(rows("SHOW COLUMNS FROM `$table`"), 'Field');
    return ['tables' => $tables, 'table' => $table, 'columns' => $columns,
        'rows' => rows("SELECT * FROM `$table` LIMIT 500")];
});

route('GET', '/api/admin/summary', function () {
    $loc = admin_loc();
    sweep_expired();
    $types = rows('SELECT t.bloodtype_id, t.label, COALESCE(s.units, 0) AS units
                   FROM blood_type t LEFT JOIN v_available_stock s ON s.bloodtype_id = t.bloodtype_id AND s.location_id = ?
                   ORDER BY t.bloodtype_id', [$loc]);
    foreach ($types as &$t) { $t['units'] = (int)$t['units']; $t['low'] = $t['units'] < LOW_STOCK_UNITS; }
    $unit = fn(string $where) => (int)val("SELECT COUNT(*) FROM blood_unit u JOIN donation d ON d.donation_id = u.donation_id WHERE d.location_id = ? AND $where", [$loc]);
    $req = fn(string $status) => (int)val('SELECT COUNT(*) FROM request_form WHERE location_id = ? AND status = ?', [$loc, $status]);
    $month = row("SELECT COUNT(*) AS donations, COALESCE(SUM(units_donated),0) AS units, COUNT(DISTINCT donor_id) AS donors
                  FROM donation WHERE location_id = ? AND test_result = 'passed' AND donation_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')", [$loc]);
    return [
        'location' => row('SELECT location_id, location_name FROM donation_location WHERE location_id = ?', [$loc]),
        'stock' => [
            'total' => array_sum(array_column($types, 'units')),
            'by_type' => $types,
            'reserved' => $unit("u.status = 'reserved'"),
            'expiring_soon' => $unit("u.status = 'available' AND u.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL " . EXPIRING_SOON_DAYS . " DAY)"),
            'expired' => $unit("u.status = 'expired'"),
        ],
        'requests' => [
            'pending' => $req('pending'), 'unavailable' => $req('unavailable'),
            'approved' => $req('approved'), 'fulfilled_this_month' => (int)val("SELECT COUNT(*) FROM request_form WHERE location_id = ? AND status = 'fulfilled' AND reviewed_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')", [$loc]),
        ],
        'donations_this_month' => ['donations' => (int)$month['donations'], 'units' => (int)$month['units'], 'donors' => (int)$month['donors']],
        'failed_tests_this_month' => (int)val("SELECT COUNT(*) FROM donation WHERE location_id = ? AND test_result = 'failed' AND donation_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')", [$loc]),
        'upcoming_drives' => (int)val('SELECT COUNT(*) FROM donation_drive WHERE location_id = ? AND drive_date >= CURDATE()', [$loc]),
        'reward_claims_waiting' => (int)val("SELECT COUNT(*) FROM reward_claim WHERE location_id = ? AND status = 'open' AND expires_at > NOW()", [$loc]),
        'low_stock' => array_values(array_map(fn($t) => $t['label'], array_filter($types, fn($t) => $t['low']))),
        'thresholds' => ['low_stock_units' => LOW_STOCK_UNITS, 'expiring_days' => EXPIRING_SOON_DAYS],
    ];
});

// ---------- reward claims ----------
route('GET', '/api/admin/reward-claims', function () {
    $loc = admin_loc();
    transaction(function () { sweep_expired_reward_claims(); return true; });
    $status = $_GET['status'] ?? 'open';
    $where = ['c.location_id = ?']; $params = [$loc];
    if ($status === 'open') $where[] = "c.status = 'open' AND c.expires_at > NOW()";
    elseif ($status !== 'all') {
        if (!in_array($status, ['fulfilled', 'cancelled', 'expired'], true)) fail('Unknown status filter.', 422);
        $where[] = 'c.status = ?'; $params[] = $status;
    }
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $where[] = '(c.claim_code LIKE ? OR d.name LIKE ? OR d.email LIKE ?)'; $like = "%$q%"; array_push($params, $like, $like, $like); }
    return ['claims' => rows('SELECT c.claim_id, c.claim_code, c.status, c.points_spent, c.created_at, c.expires_at,
            r.name AS reward_name, d.name AS donor_name, d.email AS donor_email
            FROM reward_claim c JOIN credit_reward r ON r.reward_id = c.reward_id JOIN donor d ON d.donor_id = c.donor_id
            WHERE ' . implode(' AND ', $where) . ' ORDER BY c.claim_id DESC LIMIT 300', $params)];
});

route('POST', '/api/admin/reward-claims/(?<id>\\d+)/(?<action>fulfill|cancel)', function ($m) {
    $locationId = admin_loc();
    $adminId = (int)current_user()['user_id'];
    return transaction(function () use ($m, $locationId, $adminId) {
        sweep_expired_reward_claims();
        $claim = row('SELECT * FROM reward_claim WHERE claim_id = ? AND location_id = ? FOR UPDATE', [(int)$m['id'], $locationId]);
        if (!$claim) fail('Reward claim not found at this blood bank.', 404);
        if ($claim['status'] !== 'open' || $claim['expires_at'] <= date('Y-m-d H:i:s')) fail('This claim is no longer open.', 409);
        if ($m['action'] === 'cancel') {
            run("UPDATE reward_claim SET status = 'cancelled', resolved_at = NOW(), resolved_by = ? WHERE claim_id = ?", [$adminId, $claim['claim_id']]);
            run('UPDATE credit_account SET credit_points = credit_points + ? WHERE donor_id = ?', [(int)$claim['points_spent'], (int)$claim['donor_id']]);
            run('INSERT INTO credit_transaction (donor_id, points, reason) VALUES (?,?,?)', [(int)$claim['donor_id'], (int)$claim['points_spent'], 'Refund for cancelled reward claim ' . $claim['claim_code']]);
        } else {
            run("UPDATE reward_claim SET status = 'fulfilled', resolved_at = NOW(), resolved_by = ? WHERE claim_id = ?", [$adminId, $claim['claim_id']]);
        }
        return ['ok' => true];
    });
});

// ---------- inventory ----------

route('GET', '/api/admin/inventory', function () {
    $loc = admin_loc();
    sweep_expired();
    $where = ['d.location_id = ?']; $params = [$loc];
    $status = $_GET['status'] ?? 'available';
    if ($status !== 'all') {
        if (!in_array($status, ['available', 'reserved', 'released', 'expired', 'discarded'], true)) fail('Unknown status filter.', 422);
        $where[] = 'u.status = ?'; $params[] = $status;
    }
    if (!empty($_GET['bloodtype_id']) && ctype_digit((string)$_GET['bloodtype_id'])) { $where[] = 'u.bloodtype_id = ?'; $params[] = (int)$_GET['bloodtype_id']; }
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $where[] = '(u.bag_number LIKE ? OR dn.name LIKE ?)'; $params[] = "%$q%"; $params[] = "%$q%"; }
    return ['units' => rows('SELECT u.bag_number, u.status, u.collected_date, u.expiry_date, DATEDIFF(u.expiry_date, CURDATE()) AS days_left,
                                    u.bloodtype_id, t.label AS bloodtype, dn.name AS donor_name, d.donation_id
                             FROM blood_unit u JOIN donation d ON d.donation_id = u.donation_id
                             JOIN donor dn ON dn.donor_id = d.donor_id JOIN blood_type t ON t.bloodtype_id = u.bloodtype_id
                             WHERE ' . implode(' AND ', $where) . ' ORDER BY u.expiry_date ASC, u.bag_number LIMIT 300', $params)];
});

route('POST', '/api/admin/inventory/(?<bag>[A-Za-z0-9\-]+)/discard', function ($m) {
    $loc = admin_loc();
    return transaction(function () use ($m, $loc) {
        $u = row('SELECT u.bag_number, u.status FROM blood_unit u JOIN donation d ON d.donation_id = u.donation_id
                  WHERE u.bag_number = ? AND d.location_id = ? FOR UPDATE', [$m['bag'], $loc]);
        if (!$u) fail('Bag not found in your inventory.', 404);
        if (!in_array($u['status'], ['available', 'expired'], true)) fail('Only available or expired bags can be discarded.', 409);
        run("UPDATE blood_unit SET status = 'discarded' WHERE bag_number = ?", [$m['bag']]);
        return ['ok' => true];
    });
});

// ---------- requests ----------

const ADMIN_REQUEST_SELECT = "SELECT r.request_id, r.status, r.units_needed, r.request_date, r.payment_method, r.organization_name,
        r.payment_status, r.credits_charged, r.notes, r.admin_note, r.reviewed_at, r.bloodtype_id, t.label AS bloodtype,
        IF(r.patient_id IS NULL, 'donor', 'patient') AS requester_type,
        COALESCE(p.name, dn.name) AS requester_name, COALESCE(p.birthday, dn.birthday) AS birthday,
        COALESCE(p.sex, dn.sex) AS sex, COALESCE(p.contact_number, dn.contact_number) AS contact_number,
        COALESCE(p.email, dn.email) AS email, COALESCE(p.illness_history, dn.illness_history) AS illness_history,
        COALESCE(p.address, dn.address) AS address, COALESCE(pt.label, dt.label) AS requester_bloodtype
    FROM request_form r
    JOIN blood_type t ON t.bloodtype_id = r.bloodtype_id
    LEFT JOIN patient p ON p.patient_id = r.patient_id LEFT JOIN blood_type pt ON pt.bloodtype_id = p.bloodtype_id
    LEFT JOIN donor dn ON dn.donor_id = r.donor_id LEFT JOIN blood_type dt ON dt.bloodtype_id = dn.bloodtype_id";

/** ?status=open (default) | all | pending | unavailable | approved | fulfilled | rejected | cancelled */
route('GET', '/api/admin/requests', function () {
    $loc = admin_loc();
    sweep_expired();
    $status = $_GET['status'] ?? 'open';
    $where = 'r.location_id = ?'; $params = [$loc];
    if ($status === 'open') $where .= " AND r.status IN ('pending','unavailable','approved')";
    elseif ($status !== 'all') {
        if (!in_array($status, ['pending', 'unavailable', 'approved', 'fulfilled', 'rejected', 'cancelled'], true)) fail('Unknown status filter.', 422);
        $where .= ' AND r.status = ?'; $params[] = $status;
    }
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $where .= ' AND (COALESCE(p.name, dn.name) LIKE ? OR r.request_id = ?)'; $params[] = "%$q%"; $params[] = ctype_digit($q) ? (int)$q : 0; }
    $list = rows(ADMIN_REQUEST_SELECT . " WHERE $where ORDER BY FIELD(r.status,'pending','unavailable','approved') DESC, r.request_id DESC LIMIT 200", $params);
    foreach ($list as &$r) {
        $r['age'] = age_of($r['birthday']);
        $r['stock_now'] = in_array($r['status'], ['pending', 'unavailable'], true) ? compatible_stock($loc, (int)$r['bloodtype_id']) : null;
        $r['bags'] = rows('SELECT br.bag_number, br.released_date, t.label AS bloodtype FROM blood_release br
                           JOIN blood_unit u ON u.bag_number = br.bag_number JOIN blood_type t ON t.bloodtype_id = u.bloodtype_id
                           WHERE br.request_id = ? ORDER BY br.entry_id', [$r['request_id']]);
    }
    return ['requests' => $list];
});

function admin_request_action(int $id, callable $fn): array
{
    $loc = admin_loc();
    $user = current_user();
    $result = transaction(function () use ($id, $loc, $fn, $user) {
        $r = row('SELECT * FROM request_form WHERE request_id = ? AND location_id = ? FOR UPDATE', [$id, $loc]);
        if (!$r) fail('Request not found.', 404);
        return $fn($r, $loc, $user['user_id']);
    });
    if (!empty($result['_fail'])) fail($result['_fail'], 409);
    return $result;
}

route('POST', '/api/admin/requests/(?<id>\d+)/approve', function ($m) {
    $note = v_opt(body(), 'note', 500);
    return admin_request_action((int)$m['id'], function ($r, $loc, $by) use ($note) {
        if (!in_array($r['status'], ['pending', 'unavailable'], true)) fail('Only pending or unavailable requests can be approved.', 409);
        sweep_expired();
        $id = (int)$r['request_id'];
        $picked = pick_units($loc, (int)$r['bloodtype_id'], (int)$r['units_needed'], true);
        if (count($picked) < (int)$r['units_needed']) {
            if ($r['status'] === 'pending') {
                run("UPDATE request_form SET status = 'unavailable' WHERE request_id = ?", [$id]);
                log_status($id, 'unavailable', 'Stock ran out before review. Waiting for compatible blood to arrive.', $by);
            }
            return ['_fail' => 'Not enough compatible blood in stock (' . count($picked) . ' of ' . $r['units_needed'] . ' units). The request is marked unavailable.'];
        }
        $charged = 0;
        if ($r['payment_method'] === 'credits') {
            $owner = credit_owner($r);
            if (!$owner) fail('The requester has no donor profile to pay with credits.', 409);
            run('INSERT IGNORE INTO credit_account (donor_id) VALUES (?)', [$owner]);
            run('SELECT donor_id FROM credit_account WHERE donor_id = ? FOR UPDATE', [$owner]);
            $charged = (int)$r['units_needed'] * CREDITS_PER_UNIT;
            spend_credits($owner, $charged, "Paid for blood request #$id", $id);
        }
        $bags = array_column($picked, 'bag_number');
        foreach ($bags as $bag) run('INSERT INTO blood_release (request_id, bag_number) VALUES (?, ?)', [$id, $bag]);
        run("UPDATE blood_unit SET status = 'reserved' WHERE bag_number IN (" . in_list($bags) . ')', $bags);
        run("UPDATE request_form SET status = 'approved', reviewed_by = ?, reviewed_at = NOW(), admin_note = ?, credits_charged = ?, payment_status = ? WHERE request_id = ?",
            [$by, $note, $charged, $charged ? 'paid' : 'unpaid', $id]);
        log_status($id, 'approved', 'Approved. ' . count($bags) . ' unit(s) reserved for you.' . ($note ? " Note: $note" : '') . ' Please bring a valid ID when you pick up.', $by);
        return ['ok' => true, 'bags' => $bags];
    });
});

route('POST', '/api/admin/requests/(?<id>\d+)/reject', function ($m) {
    $note = v_str(body(), 'note', 3, 500, 'reason');
    return admin_request_action((int)$m['id'], function ($r, $loc, $by) use ($note) {
        if (!in_array($r['status'], ['pending', 'unavailable'], true)) fail('Only pending or unavailable requests can be rejected.', 409);
        run("UPDATE request_form SET status = 'rejected', reviewed_by = ?, reviewed_at = NOW(), admin_note = ? WHERE request_id = ?", [$by, $note, $r['request_id']]);
        log_status((int)$r['request_id'], 'rejected', "Rejected. Reason: $note", $by);
        return ['ok' => true];
    });
});

route('POST', '/api/admin/requests/(?<id>\d+)/release', function ($m) {
    return admin_request_action((int)$m['id'], function ($r, $loc, $by) {
        if ($r['status'] !== 'approved') fail('Only approved requests can be released.', 409);
        $id = (int)$r['request_id'];
        $expired = val("SELECT COUNT(*) FROM blood_release br JOIN blood_unit u ON u.bag_number = br.bag_number WHERE br.request_id = ? AND u.expiry_date < CURDATE()", [$id]);
        if ((int)$expired > 0) fail('One or more reserved bags have expired. Cancel and re-approve the request to reserve fresh stock.', 409);
        run('UPDATE blood_release SET released_date = NOW() WHERE request_id = ?', [$id]);
        run("UPDATE blood_unit u JOIN blood_release br ON br.bag_number = u.bag_number SET u.status = 'released' WHERE br.request_id = ?", [$id]);
        run("UPDATE request_form SET status = 'fulfilled', reviewed_at = NOW(), payment_status = 'paid' WHERE request_id = ?", [$id]);
        log_status($id, 'fulfilled', 'Blood released and handed over.', $by);
        return ['ok' => true];
    });
});

route('POST', '/api/admin/requests/(?<id>\d+)/cancel', function ($m) {
    $note = v_opt(body(), 'note', 500);
    return admin_request_action((int)$m['id'], function ($r, $loc, $by) use ($note) {
        if ($r['status'] !== 'approved') fail('Only approved requests can be cancelled by the blood bank.', 409);
        $id = (int)$r['request_id'];
        run("UPDATE blood_unit u JOIN blood_release br ON br.bag_number = u.bag_number SET u.status = 'available' WHERE br.request_id = ?", [$id]);
        run('DELETE FROM blood_release WHERE request_id = ?', [$id]);
        $pay = $r['payment_status'];
        if ((int)$r['credits_charged'] > 0 && ($owner = credit_owner($r))) {
            refund_credits($owner, (int)$r['credits_charged'], "Refund for cancelled request #$id", $id);
            $pay = 'refunded';
        }
        run("UPDATE request_form SET status = 'cancelled', payment_status = ?, admin_note = ? WHERE request_id = ?", [$pay, $note, $id]);
        log_status($id, 'cancelled', 'Cancelled by the blood bank.' . ($note ? " Reason: $note" : '') . ($pay === 'refunded' ? ' Your credits were refunded.' : ''), $by);
        return ['ok' => true];
    });
});

// ---------- donors and donations ----------

function donor_rows(string $sql, array $params): array
{
    $list = rows($sql, $params);
    foreach ($list as &$d) {
        $d['age'] = age_of($d['birthday']);
        $d['has_account'] = (bool)$d['has_account'];
        $d['eligibility'] = eligibility((int)$d['donor_id']);
        $d['age_ok'] = $d['age'] >= MIN_DONOR_AGE && $d['age'] <= MAX_DONOR_AGE;
    }
    return $list;
}
const DONOR_SELECT = 'SELECT d.donor_id, d.name, d.birthday, d.sex, d.address, d.contact_number, d.email, d.illness_history,
        d.bloodtype_id, t.label AS bloodtype, d.user_id IS NOT NULL AS has_account
    FROM donor d JOIN blood_type t ON t.bloodtype_id = d.bloodtype_id';

/** Search a donor's profile by ID, name, email or contact number. */
route('GET', '/api/admin/donors', function () {
    admin_loc();
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q === '') return ['donors' => donor_rows(DONOR_SELECT . ' ORDER BY d.donor_id DESC LIMIT 25', [])];
    $like = "%$q%";
    return ['donors' => donor_rows(DONOR_SELECT . ' WHERE d.donor_id = ? OR d.name LIKE ? OR d.email LIKE ? OR d.contact_number LIKE ? ORDER BY d.name LIMIT 25',
        [ctype_digit($q) ? (int)$q : 0, $like, $like, $like])];
});

/** First-time donors are registered by the blood bank (the "fill donor form" step). */
route('POST', '/api/admin/donors', function () {
    admin_loc();
    $b = body();
    $name = v_str($b, 'name', 2, 120);
    $birthday = v_date($b, 'birthday');
    if ($birthday > date('Y-m-d') || age_of($birthday) > 120) fail('Please enter a valid birthday.', 422, ['field' => 'birthday']);
    $sex = v_enum($b, 'sex', ['Male', 'Female']);
    $type = v_blood_type($b);
    $phone = v_phone($b);
    $email = v_email($b, 'email', false);
    $address = v_opt($b, 'address');
    $illness = v_opt($b, 'illness_history', 1000);
    if ($email && ($dup = val('SELECT donor_id FROM donor WHERE email = ?', [$email]))) fail("A donor with this email already exists (donor #$dup). Search for them instead.", 409, ['donor_id' => (int)$dup]);
    if ($dup = val('SELECT donor_id FROM donor WHERE name = ? AND birthday = ?', [$name, $birthday])) fail("This person looks already registered (donor #$dup). Search for them instead.", 409, ['donor_id' => (int)$dup]);
    $id = transaction(function () use ($name, $birthday, $sex, $address, $type, $phone, $email, $illness) {
        $userId = $email ? val('SELECT u.user_id FROM users u LEFT JOIN donor d ON d.user_id = u.user_id WHERE u.email = ? AND d.donor_id IS NULL AND u.is_admin = 0', [$email]) : null;
        run('INSERT INTO donor (user_id, name, birthday, sex, address, bloodtype_id, contact_number, email, illness_history) VALUES (?,?,?,?,?,?,?,?,?)',
            [$userId, $name, $birthday, $sex, $address, $type, $phone, $email, $illness]);
        $id = insert_id();
        run('INSERT INTO credit_account (donor_id) VALUES (?)', [$id]);
        return $id;
    });
    json_out(['donor' => donor_rows(DONOR_SELECT . ' WHERE d.donor_id = ?', [$id])[0]], 201);
});

/** Record a donation: chemistry test result decides if the blood is stored and credits are awarded. */
route('POST', '/api/admin/donations', function () {
    $loc = admin_loc();
    $by = current_user()['user_id'];
    $b = body();
    $donor = row(DONOR_SELECT . ' WHERE d.donor_id = ?', [v_int($b, 'donor_id', 1, 2147483647, 'donor')]);
    if (!$donor) fail('Donor not found.', 404);
    $units = v_int($b, 'units_donated', 1, 2, 'units donated');
    $result = v_enum($b, 'test_result', ['passed', 'failed'], 'test result');
    $notes = v_opt($b, 'notes');
    $age = age_of($donor['birthday']);
    if ($age < MIN_DONOR_AGE || $age > MAX_DONOR_AGE) fail("Donors must be " . MIN_DONOR_AGE . " to " . MAX_DONOR_AGE . " years old. This donor is $age.", 409);
    $elig = eligibility((int)$donor['donor_id']);
    if (!$elig['eligible']) fail('This donor can donate again on ' . $elig['next_eligible'] . ' (' . $elig['days_left'] . ' days left).', 409);

    $out = transaction(function () use ($donor, $loc, $by, $units, $result, $notes) {
        run('INSERT INTO donation (donor_id, location_id, units_donated, test_result, recorded_by, notes) VALUES (?,?,?,?,?,?)',
            [$donor['donor_id'], $loc, $units, $result, $by, $notes]);
        $id = insert_id();
        $bags = []; $credit = null;
        if ($result === 'passed') {
            for ($i = 1; $i <= $units; $i++) {
                $bag = sprintf('L%d-%06d-%02d', $loc, $id, $i);
                run('INSERT INTO blood_unit (bag_number, donation_id, bloodtype_id, collected_date, expiry_date) VALUES (?,?,?,CURDATE(),DATE_ADD(CURDATE(), INTERVAL ' . SHELF_LIFE_DAYS . ' DAY))',
                    [$bag, $id, $donor['bloodtype_id']]);
                $bags[] = $bag;
            }
            $credit = award_credits((int)$donor['donor_id'], $units, $id);
        }
        return ['donation_id' => $id, 'bags' => $bags, 'credits' => $credit];
    });
    json_out($out + ['donor' => $donor['name'], 'test_result' => $result], 201);
});

/** Donation records: donor info and blood taken. */
route('GET', '/api/admin/donations', function () {
    $loc = admin_loc();
    $where = 'd.location_id = ?'; $params = [$loc];
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') {
        $where .= ' AND (dn.name LIKE ? OR dn.donor_id = ? OR EXISTS (SELECT 1 FROM blood_unit x WHERE x.donation_id = d.donation_id AND x.bag_number LIKE ?))';
        array_push($params, "%$q%", ctype_digit($q) ? (int)$q : 0, "%$q%");
    }
    if (in_array($_GET['result'] ?? '', ['passed', 'failed'], true)) { $where .= ' AND d.test_result = ?'; $params[] = $_GET['result']; }
    $list = rows("SELECT d.donation_id, d.donation_date, d.units_donated, d.test_result, d.notes,
                         dn.donor_id, dn.name AS donor_name, dn.sex, dn.birthday, dn.contact_number, dn.email, t.label AS bloodtype,
                         (SELECT GROUP_CONCAT(bag_number ORDER BY bag_number SEPARATOR ', ') FROM blood_unit x WHERE x.donation_id = d.donation_id) AS bags
                  FROM donation d JOIN donor dn ON dn.donor_id = d.donor_id JOIN blood_type t ON t.bloodtype_id = dn.bloodtype_id
                  WHERE $where ORDER BY d.donation_date DESC LIMIT 200", $params);
    foreach ($list as &$d) $d['age'] = age_of($d['birthday']);
    return ['donations' => $list];
});

// ---------- drives, news, bank details ----------

function drive_input(): array
{
    $b = body();
    $start = v_time($b, 'start_time', 'start time');
    $end = v_time($b, 'end_time', 'end time');
    if ($end <= $start) fail('The end time must be after the start time.', 422, ['field' => 'end_time']);
    $slots = ($b['slots'] ?? '') === '' || ($b['slots'] ?? null) === null ? null : v_int($b, 'slots', 1, 5000, 'slots');
    return [v_str($b, 'title', 3, 140), v_opt($b, 'description', 500), v_str($b, 'venue', 3, 200), v_date($b, 'drive_date', 'date'), $start, $end, $slots];
}

route('POST', '/api/admin/drives', function () {
    $loc = admin_loc();
    [$title, $desc, $venue, $date, $start, $end, $slots] = drive_input();
    run('INSERT INTO donation_drive (location_id, title, description, venue, drive_date, start_time, end_time, slots) VALUES (?,?,?,?,?,?,?,?)',
        [$loc, $title, $desc, $venue, $date, $start, $end, $slots]);
    json_out(['drive_id' => insert_id()], 201);
});

route('PUT', '/api/admin/drives/(?<id>\d+)', function ($m) {
    $loc = admin_loc();
    [$title, $desc, $venue, $date, $start, $end, $slots] = drive_input();
    $st = run('UPDATE donation_drive SET title=?, description=?, venue=?, drive_date=?, start_time=?, end_time=?, slots=? WHERE drive_id=? AND location_id=?',
        [$title, $desc, $venue, $date, $start, $end, $slots, (int)$m['id'], $loc]);
    if (!val('SELECT 1 FROM donation_drive WHERE drive_id = ? AND location_id = ?', [(int)$m['id'], $loc])) fail('Drive not found.', 404);
    return ['ok' => true];
});

route('DELETE', '/api/admin/drives/(?<id>\d+)', function ($m) {
    $loc = admin_loc();
    if (!val('SELECT 1 FROM donation_drive WHERE drive_id = ? AND location_id = ?', [(int)$m['id'], $loc])) fail('Drive not found.', 404);
    run('DELETE FROM donation_drive WHERE drive_id = ?', [(int)$m['id']]);
    return ['ok' => true];
});

route('GET', '/api/admin/drives/(?<id>\d+)/signups', function ($m) {
    $loc = admin_loc();
    if (!val('SELECT 1 FROM donation_drive WHERE drive_id = ? AND location_id = ?', [(int)$m['id'], $loc])) fail('Drive not found.', 404);
    return ['signups' => rows('SELECT d.donor_id, d.name, d.contact_number, t.label AS bloodtype, s.signed_at
                               FROM drive_signup s JOIN donor d ON d.donor_id = s.donor_id JOIN blood_type t ON t.bloodtype_id = d.bloodtype_id
                               WHERE s.drive_id = ? ORDER BY s.signed_at', [(int)$m['id']])];
});

route('POST', '/api/admin/news', function () {
    admin_loc();
    $b = body();
    run('INSERT INTO news (title, summary, body, category, author_id) VALUES (?,?,?,?,?)',
        [v_str($b, 'title', 3, 160), v_str($b, 'summary', 3, 300), v_str($b, 'body', 10, 8000), v_enum($b, 'category', ['news', 'tips', 'eligibility', 'myths']), current_user()['user_id']]);
    json_out(['news_id' => insert_id()], 201);
});

route('DELETE', '/api/admin/news/(?<id>\d+)', function ($m) {
    admin_loc();
    run('DELETE FROM news WHERE news_id = ?', [(int)$m['id']]);
    return ['ok' => true];
});

route('GET', '/api/admin/bloodbank', function () {
    return row('SELECT location_id, location_name, address, city, contact_number, email, operating_hours, description FROM donation_location WHERE location_id = ?', [admin_loc()]);
});

route('PUT', '/api/admin/bloodbank', function () {
    $loc = admin_loc();
    $b = body();
    run('UPDATE donation_location SET location_name=?, address=?, city=?, contact_number=?, email=?, operating_hours=?, description=? WHERE location_id=?',
        [v_str($b, 'location_name', 3, 120, 'name'), v_str($b, 'address', 3, 255), v_str($b, 'city', 2, 80), v_phone($b, 'contact_number', false),
         v_email($b, 'email', false), v_opt($b, 'operating_hours', 120), v_opt($b, 'description', 500), $loc]);
    return ['ok' => true];
});
