<?php
declare(strict_types=1);

// ======================= public: home page data =======================

route('GET', '/api/meta', function () {
    return [
        'blood_types' => rows('SELECT bloodtype_id, blood_group, rh_factor, label FROM blood_type ORDER BY bloodtype_id'),
        'tiers' => tiers(),
        'rules' => [
            'donation_interval_days' => DONATION_INTERVAL_DAYS,
            'min_donor_age' => MIN_DONOR_AGE,
            'max_donor_age' => MAX_DONOR_AGE,
            'credits_per_unit' => CREDITS_PER_UNIT,
            'shelf_life_days' => SHELF_LIFE_DAYS,
        ],
    ];
});

route('GET', '/api/compatibility/(?<id>\d+)', function ($m) {
    $id = (int)$m['id'];
    $t = row('SELECT bloodtype_id AS id, label FROM blood_type WHERE bloodtype_id = ?', [$id]);
    if (!$t) fail('Blood type not found.', 404);
    return ['type' => $t] + compatibility_for($id);
});

/** Stock per type across every blood bank: the "blood board" on the home page. */
route('GET', '/api/availability', function () {
    sweep_expired();
    $stock = rows('SELECT t.bloodtype_id, t.label,
                          COALESCE(SUM(s.units), 0) AS units, COUNT(DISTINCT s.location_id) AS banks
                   FROM blood_type t LEFT JOIN v_available_stock s ON s.bloodtype_id = t.bloodtype_id
                   GROUP BY t.bloodtype_id, t.label ORDER BY t.bloodtype_id');
    foreach ($stock as &$s) { $s['units'] = (int)$s['units']; $s['banks'] = (int)$s['banks']; }
    return ['types' => $stock];
});

/**
 * Blood bank list with details and stock.
 *  ?q=         search name / address / city
 *  ?bloodtype_id=  only banks that have this type (exact), or with compatible=1 any type that can be given to it
 */
function bank_list(string $q = '', ?int $typeId = null, bool $compatible = false): array
{
    sweep_expired();
    $sql = 'SELECT location_id, location_name, address, city, contact_number, email, operating_hours, description FROM donation_location';
    $params = [];
    if ($q !== '') {
        $sql .= ' WHERE location_name LIKE ? OR address LIKE ? OR city LIKE ?';
        $like = '%' . $q . '%';
        $params = [$like, $like, $like];
    }
    $banks = rows($sql . ' ORDER BY location_name', $params);

    $types = rows('SELECT bloodtype_id, label FROM blood_type ORDER BY bloodtype_id');
    $by = [];
    foreach (rows('SELECT location_id, bloodtype_id, units FROM v_available_stock') as $s) {
        $by[(int)$s['location_id']][(int)$s['bloodtype_id']] = (int)$s['units'];
    }
    $givers = $typeId ? giver_type_ids($typeId) : [];

    $out = [];
    foreach ($banks as $b) {
        $units = $by[(int)$b['location_id']] ?? [];
        $b['stock'] = array_map(fn($t) => ['bloodtype_id' => (int)$t['bloodtype_id'], 'label' => $t['label'], 'units' => $units[(int)$t['bloodtype_id']] ?? 0], $types);
        $b['total_units'] = array_sum($units);
        if ($typeId) {
            $b['exact_units'] = $units[$typeId] ?? 0;
            $b['compatible_units'] = array_sum(array_map(fn($g) => $units[$g] ?? 0, $givers));
            if (($compatible ? $b['compatible_units'] : $b['exact_units']) <= 0) continue;
        }
        $out[] = $b;
    }
    if ($typeId) usort($out, fn($a, $b) => ($compatible ? $b['compatible_units'] <=> $a['compatible_units'] : $b['exact_units'] <=> $a['exact_units']));
    return $out;
}

route('GET', '/api/bloodbanks', function () {
    $typeId = isset($_GET['bloodtype_id']) && ctype_digit((string)$_GET['bloodtype_id']) ? (int)$_GET['bloodtype_id'] : null;
    return ['banks' => bank_list(trim((string)($_GET['q'] ?? '')), $typeId, ($_GET['compatible'] ?? '') === '1')];
});

route('GET', '/api/bloodbanks/(?<id>\d+)', function ($m) {
    $all = bank_list();
    foreach ($all as $b) if ((int)$b['location_id'] === (int)$m['id']) return $b;
    fail('Blood bank not found.', 404);
});

/** Donation activities (drives). ?when=upcoming|past|all  ?q=  ?location_id= */
route('GET', '/api/drives', function () {
    $user = current_user();
    $when = $_GET['when'] ?? 'upcoming';
    $where = []; $params = [];
    if ($when === 'upcoming') $where[] = 'd.drive_date >= CURDATE()';
    elseif ($when === 'past') $where[] = 'd.drive_date < CURDATE()';
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $where[] = '(d.title LIKE ? OR d.venue LIKE ? OR l.location_name LIKE ?)'; $like = "%$q%"; array_push($params, $like, $like, $like); }
    if (!empty($_GET['location_id']) && ctype_digit((string)$_GET['location_id'])) { $where[] = 'd.location_id = ?'; $params[] = (int)$_GET['location_id']; }
    $donorId = $user['donor_id'] ?? 0;
    $sql = 'SELECT d.drive_id, d.title, d.description, d.venue, d.drive_date, d.start_time, d.end_time, d.slots,
                   d.location_id, l.location_name,
                   (SELECT COUNT(*) FROM drive_signup s WHERE s.drive_id = d.drive_id) AS signups,
                   (SELECT COUNT(*) FROM drive_signup s WHERE s.drive_id = d.drive_id AND s.donor_id = ?) AS signed_up
            FROM donation_drive d JOIN donation_location l ON l.location_id = d.location_id'
        . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
        . ' ORDER BY d.drive_date ' . ($when === 'past' ? 'DESC' : 'ASC') . ', d.start_time LIMIT 100';
    $list = rows($sql, array_merge([$donorId], $params));
    foreach ($list as &$d) { $d['signups'] = (int)$d['signups']; $d['signed_up'] = (bool)$d['signed_up']; }
    return ['drives' => $list];
});

route('GET', '/api/news', function () {
    $where = []; $params = [];
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $where[] = '(title LIKE ? OR summary LIKE ? OR body LIKE ?)'; $like = "%$q%"; array_push($params, $like, $like, $like); }
    if (!empty($_GET['category'])) { $where[] = 'category = ?'; $params[] = (string)$_GET['category']; }
    return ['news' => rows('SELECT news_id, title, summary, category, published_at FROM news'
        . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY published_at DESC LIMIT 50', $params),
        'categories' => array_column(rows('SELECT DISTINCT category FROM news ORDER BY category'), 'category')];
});

route('GET', '/api/news/(?<id>\d+)', function ($m) {
    $n = row('SELECT news_id, title, summary, body, category, published_at FROM news WHERE news_id = ?', [(int)$m['id']]);
    return $n ?? fail('Article not found.', 404);
});

// ======================= accounts =======================

route('POST', '/api/auth/signup', function () {
    $b = body();
    $name = v_str($b, 'name', 2, 120);
    $birthday = v_date($b, 'birthday');
    if ($birthday > date('Y-m-d') || age_of($birthday) > 120) fail('Please enter a valid birthday.', 422, ['field' => 'birthday']);
    $sex = v_enum($b, 'sex', ['Male', 'Female']);
    $email = v_email($b);
    $phone = v_phone($b);
    $type = v_blood_type($b);
    $password = (string)($b['password'] ?? '');
    if (strlen($password) < 8) fail('The password must be at least 8 characters.', 422, ['field' => 'password']);
    $address = v_opt($b, 'address');
    $illness = v_opt($b, 'illness_history', 1000);

    if (val('SELECT 1 FROM users WHERE email = ?', [$email])) fail('An account with this email already exists. Try logging in.', 409, ['field' => 'email']);

    transaction(function () use ($name, $birthday, $sex, $email, $phone, $type, $password, $address, $illness) {
        run('INSERT INTO users (email, password_hash) VALUES (?, ?)', [$email, password_hash($password, PASSWORD_DEFAULT)]);
        $uid = insert_id();
        // a walk-in donor registered earlier by a blood bank with this email gets linked, not duplicated
        $walkIn = row('SELECT donor_id FROM donor WHERE email = ? AND user_id IS NULL', [$email]);
        if ($walkIn) {
            run('UPDATE donor SET user_id = ? WHERE donor_id = ?', [$uid, $walkIn['donor_id']]);
            $donorId = (int)$walkIn['donor_id'];
        } else {
            run('INSERT INTO donor (user_id, name, birthday, sex, address, bloodtype_id, contact_number, email, illness_history) VALUES (?,?,?,?,?,?,?,?,?)',
                [$uid, $name, $birthday, $sex, $address, $type, $phone, $email, $illness]);
            $donorId = insert_id();
        }
        run('INSERT IGNORE INTO credit_account (donor_id) VALUES (?)', [$donorId]);
        run('INSERT INTO patient (user_id, name, birthday, sex, email, bloodtype_id, contact_number, illness_history, address) VALUES (?,?,?,?,?,?,?,?,?)',
            [$uid, $name, $birthday, $sex, $email, $type, $phone, $illness, $address]);
    });
    json_out(['ok' => true, 'message' => 'Account created. You can log in now.'], 201);
});

route('POST', '/api/auth/login', function () {
    $b = body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $role = v_enum($b, 'role', ['donor', 'patient', 'admin'], 'account type');
    $u = row('SELECT user_id, password_hash, is_admin FROM users WHERE email = ?', [$email]);
    if (!$u || !password_verify((string)($b['password'] ?? ''), $u['password_hash'])) fail('Wrong email or password.', 401);
    if ((bool)$u['is_admin'] && $role !== 'admin') fail('This is a blood bank admin account. Choose Blood bank admin.', 403);
    if (!(bool)$u['is_admin'] && $role === 'admin') fail('This account is not a blood bank admin.', 403);
    start_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$u['user_id'];
    $_SESSION['role'] = $role;
    $me = current_user();
    if ($me['role'] !== $role) fail('That account type is not available for this login.', 403);
    return ['user' => $me];
});

route('POST', '/api/auth/logout', function () {
    start_session();
    $_SESSION = [];
    session_destroy();
    return ['ok' => true];
});

route('GET', '/api/auth/me', fn() => ['user' => current_user()]);

route('POST', '/api/auth/role', function () {
    $u = require_user();
    $role = v_enum(body(), 'role', ['donor', 'patient'], 'account type');
    if (!in_array($role, $u['roles'], true)) fail('That account type is not available for this login.', 403);
    $_SESSION['role'] = $role;
    return ['user' => current_user()];
});
