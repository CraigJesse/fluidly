<?php
declare(strict_types=1);

// ---- stock -----------------------------------------------------------
function sweep_expired(): void
{
    run("UPDATE blood_unit SET status = 'expired' WHERE status = 'available' AND expiry_date < CURDATE()");
}

/** Blood types whose red cells can be given to a recipient of this type. */
function giver_type_ids(int $recipientTypeId): array
{
    return array_map('intval', array_column(
        rows('SELECT donor_type_id FROM blood_compatibility WHERE recipient_type_id = ?', [$recipientTypeId]),
        'donor_type_id'
    ));
}

function compatibility_for(int $typeId): array
{
    return [
        'can_donate_to' => rows(
            'SELECT t.bloodtype_id AS id, t.label FROM blood_compatibility c
             JOIN blood_type t ON t.bloodtype_id = c.recipient_type_id
             WHERE c.donor_type_id = ? ORDER BY t.bloodtype_id', [$typeId]),
        'can_receive_from' => rows(
            'SELECT t.bloodtype_id AS id, t.label FROM blood_compatibility c
             JOIN blood_type t ON t.bloodtype_id = c.donor_type_id
             WHERE c.recipient_type_id = ? ORDER BY t.bloodtype_id', [$typeId]),
    ];
}

/**
 * Pick bags for a request: exact blood type first, then compatible types,
 * oldest expiry first (FEFO) so nothing is wasted.
 * $lock = true locks the chosen rows (call inside a transaction).
 */
function pick_units(int $locationId, int $typeId, int $count, bool $lock = false): array
{
    $givers = giver_type_ids($typeId);
    if (!$givers) return [];
    $sql = 'SELECT u.bag_number, u.bloodtype_id, u.expiry_date
            FROM blood_unit u JOIN donation d ON d.donation_id = u.donation_id
            WHERE d.location_id = ? AND u.status = \'available\' AND u.expiry_date >= CURDATE()
              AND u.bloodtype_id IN (' . in_list($givers) . ')
            ORDER BY (u.bloodtype_id = ?) DESC, u.expiry_date ASC, u.bag_number ASC
            LIMIT ' . max(1, $count) . ($lock ? ' FOR UPDATE' : '');
    return rows($sql, array_merge([$locationId], $givers, [$typeId]));
}

function compatible_stock(int $locationId, int $typeId): int
{
    $givers = giver_type_ids($typeId);
    if (!$givers) return 0;
    return (int)val('SELECT COALESCE(SUM(units),0) FROM v_available_stock WHERE location_id = ? AND bloodtype_id IN (' . in_list($givers) . ')',
        array_merge([$locationId], $givers));
}

// ---- credits and tiers -----------------------------------------------
function tiers(): array
{
    return rows('SELECT tier_id, tier_name, min_points, bonus_pct FROM credit_tier ORDER BY min_points');
}

function tier_info(int $lifetime): array
{
    $all = tiers();
    $current = $all[0];
    $next = null;
    foreach ($all as $t) {
        if ($lifetime >= (int)$t['min_points']) $current = $t;
        elseif ($next === null) $next = $t;
    }
    $span = $next ? ((int)$next['min_points'] - (int)$current['min_points']) : 1;
    $done = $next ? ($lifetime - (int)$current['min_points']) : 1;
    return [
        'name' => $current['tier_name'],
        'bonus_pct' => (int)$current['bonus_pct'],
        'next' => $next ? ['name' => $next['tier_name'], 'points_needed' => (int)$next['min_points'] - $lifetime] : null,
        'progress_pct' => $next ? (int)floor(100 * $done / $span) : 100,
    ];
}

function credit_snapshot(int $donorId): array
{
    $a = row('SELECT credit_points, lifetime_points FROM credit_account WHERE donor_id = ?', [$donorId]) ?? ['credit_points' => 0, 'lifetime_points' => 0];
    return [
        'balance'  => (int)$a['credit_points'],
        'lifetime' => (int)$a['lifetime_points'],
        'tier'     => tier_info((int)$a['lifetime_points']),
        'cost_per_unit' => CREDITS_PER_UNIT,
    ];
}

function award_credits(int $donorId, int $units, int $donationId): array
{
    run('INSERT IGNORE INTO credit_account (donor_id) VALUES (?)', [$donorId]);
    $before = (int)val('SELECT lifetime_points FROM credit_account WHERE donor_id = ? FOR UPDATE', [$donorId]);
    $tierBefore = tier_info($before);
    $points = (int)round(CREDITS_PER_UNIT * $units * (1 + $tierBefore['bonus_pct'] / 100));
    run('UPDATE credit_account SET credit_points = credit_points + ?, lifetime_points = lifetime_points + ? WHERE donor_id = ?', [$points, $points, $donorId]);
    $reason = 'Donation reward' . ($tierBefore['bonus_pct'] ? " (+{$tierBefore['bonus_pct']}% {$tierBefore['name']} bonus)" : '');
    run('INSERT INTO credit_transaction (donor_id, points, reason, donation_id) VALUES (?,?,?,?)', [$donorId, $points, $reason, $donationId]);
    $tierAfter = tier_info($before + $points);
    return ['points' => $points, 'tier' => $tierAfter['name'], 'tier_up' => $tierAfter['name'] !== $tierBefore['name']];
}

function spend_credits(int $donorId, int $points, string $reason, int $requestId): void
{
    $st = run('UPDATE credit_account SET credit_points = credit_points - ? WHERE donor_id = ? AND credit_points >= ?', [$points, $donorId, $points]);
    if ($st->rowCount() !== 1) fail('Not enough credits to pay for this request.', 409);
    run('INSERT INTO credit_transaction (donor_id, points, reason, request_id) VALUES (?,?,?,?)', [$donorId, -$points, $reason, $requestId]);
}

function refund_credits(int $donorId, int $points, string $reason, int $requestId): void
{
    run('UPDATE credit_account SET credit_points = credit_points + ? WHERE donor_id = ?', [$points, $donorId]);
    run('INSERT INTO credit_transaction (donor_id, points, reason, request_id) VALUES (?,?,?,?)', [$donorId, $points, $reason, $requestId]);
}

/** Expire open reward claims once and return the spent points. Call inside a transaction. */
function sweep_expired_reward_claims(): void
{
    $claims = rows("SELECT claim_id, donor_id, points_spent, claim_code FROM reward_claim
                    WHERE status = 'open' AND expires_at <= NOW() FOR UPDATE");
    foreach ($claims as $claim) {
        $updated = run("UPDATE reward_claim SET status = 'expired', resolved_at = NOW()
                        WHERE claim_id = ? AND status = 'open'", [$claim['claim_id']]);
        if ($updated->rowCount() !== 1) continue;
        run('UPDATE credit_account SET credit_points = credit_points + ? WHERE donor_id = ?',
            [(int)$claim['points_spent'], (int)$claim['donor_id']]);
        run('INSERT INTO credit_transaction (donor_id, points, reason) VALUES (?,?,?)',
            [(int)$claim['donor_id'], (int)$claim['points_spent'], 'Refund for expired reward claim ' . $claim['claim_code']]);
    }
}

/** Whose credits pay for a request: the donor who filed it, or the patient's own donor profile. */
function credit_owner(array $request): ?int
{
    if ($request['donor_id']) return (int)$request['donor_id'];
    $id = val('SELECT d.donor_id FROM patient p JOIN donor d ON d.user_id = p.user_id WHERE p.patient_id = ?', [$request['patient_id']]);
    return $id ? (int)$id : null;
}

// ---- donors ----------------------------------------------------------
function eligibility(int $donorId): array
{
    $last = val("SELECT DATE(MAX(donation_date)) FROM donation WHERE donor_id = ? AND test_result = 'passed'", [$donorId]);
    if (!$last) return ['last_donation' => null, 'next_eligible' => null, 'eligible' => true, 'days_left' => 0];
    $next = (new DateTime($last))->modify('+' . DONATION_INTERVAL_DAYS . ' days');
    $today = new DateTime('today');
    $left = $today < $next ? (int)$today->diff($next)->days : 0;
    return ['last_donation' => $last, 'next_eligible' => $next->format('Y-m-d'), 'eligible' => $left === 0, 'days_left' => $left];
}

// ---- requests --------------------------------------------------------
function log_status(int $requestId, string $status, ?string $note, ?int $by = null): void
{
    run('INSERT INTO request_status_log (request_id, status, note, changed_by) VALUES (?,?,?,?)', [$requestId, $status, $note, $by]);
}

const REQUEST_SELECT = "SELECT r.request_id, r.status, r.units_needed, r.request_date, r.payment_method, r.organization_name,
        r.credits_charged, r.payment_status, r.notes, r.admin_note, r.reviewed_at,
        r.bloodtype_id, t.label AS bloodtype, r.location_id, l.location_name, l.contact_number AS location_contact,
        r.patient_id, r.donor_id
    FROM request_form r
    JOIN blood_type t ON t.bloodtype_id = r.bloodtype_id
    JOIN donation_location l ON l.location_id = r.location_id";

function request_extras(array $r): array
{
    $id = (int)$r['request_id'];
    $r['timeline'] = rows('SELECT status, note, changed_at FROM request_status_log WHERE request_id = ? ORDER BY log_id', [$id]);
    $r['bags'] = rows('SELECT br.bag_number, br.released_date, u.expiry_date, t.label AS bloodtype
                       FROM blood_release br JOIN blood_unit u ON u.bag_number = br.bag_number
                       JOIN blood_type t ON t.bloodtype_id = u.bloodtype_id
                       WHERE br.request_id = ? ORDER BY br.entry_id', [$id]);
    return $r;
}
