<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Manila');

// ---- business rules (change here, the whole system follows) ----------
const SHELF_LIFE_DAYS        = 35;   // whole blood keeps about 35 days
const DONATION_INTERVAL_DAYS = 90;   // minimum gap between donations
const MIN_DONOR_AGE          = 16;
const MAX_DONOR_AGE          = 65;
const CREDITS_PER_UNIT       = 100;  // earned per unit donated, spent per unit requested
const EXPIRING_SOON_DAYS     = 7;
const LOW_STOCK_UNITS        = 2;

final class ApiError extends Exception
{
    public function __construct(string $message, public int $status = 400, public array $extra = [])
    {
        parent::__construct($message);
    }
}

/** Character count that also works when the mbstring extension is missing. */
function text_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s) : (int)preg_match_all('/./us', $s);
}

function fail(string $message, int $status = 400, array $extra = []): never
{
    throw new ApiError($message, $status, $extra);
}

// ---- config ----------------------------------------------------------
function cfg(string $key, string $default): string
{
    static $local = null;
    if ($local === null) {
        $file = __DIR__ . '/../config.local.php';
        $local = is_file($file) ? (require $file) : [];
    }
    $env = getenv($key);
    if ($env !== false && $env !== '') return $env;
    return isset($local[$key]) ? (string)$local[$key] : $default;
}

// ---- database --------------------------------------------------------
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            cfg('DB_HOST', '127.0.0.1'), cfg('DB_PORT', '3306'), cfg('DB_NAME', 'fluidly'));
        // Hosted MySQL-compatible databases such as TiDB require TLS.
        // Leave DB_SSL_CA empty for local XAMPP connections.
        $sslCa = cfg('DB_SSL_CA', '');
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        if ($sslCa !== '') $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
        $pdo = new PDO($dsn, cfg('DB_USER', 'root'), cfg('DB_PASS', ''), $options);
        $pdo->exec("SET time_zone = '+08:00'");
    }
    return $pdo;
}

function run(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
function rows(string $sql, array $params = []): array { return run($sql, $params)->fetchAll(); }
function row(string $sql, array $params = []): ?array { $r = run($sql, $params)->fetch(); return $r === false ? null : $r; }
function val(string $sql, array $params = []): mixed { $r = run($sql, $params)->fetchColumn(); return $r === false ? null : $r; }
function insert_id(): int { return (int)db()->lastInsertId(); }

function in_list(array $ids): string
{
    return implode(',', array_fill(0, count($ids), '?'));
}

function transaction(callable $fn): mixed
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $out = $fn();
        $pdo->commit();
        return $out;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

// ---- request / response ---------------------------------------------
function body(): array
{
    static $data = null;
    if ($data === null) {
        $raw = file_get_contents('php://input');
        if ($raw === '' || $raw === false) { $data = []; }
        else {
            $data = json_decode($raw, true);
            if (!is_array($data)) fail('Request body must be valid JSON.');
        }
    }
    return $data;
}

function json_out(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}

// ---- validation ------------------------------------------------------
function v_str(array $b, string $key, int $min = 1, int $max = 255, ?string $label = null): string
{
    $label ??= str_replace('_', ' ', $key);
    $v = isset($b[$key]) && is_scalar($b[$key]) ? trim((string)$b[$key]) : '';
    $len = text_len($v);
    if ($len < $min) fail($min <= 1 ? "Please enter the $label." : "The $label must be at least $min characters.", 422, ['field' => $key]);
    if ($len > $max) fail("The $label is too long (max $max characters).", 422, ['field' => $key]);
    return $v;
}
function v_opt(array $b, string $key, int $max = 255): ?string
{
    $v = isset($b[$key]) && is_scalar($b[$key]) ? trim((string)$b[$key]) : '';
    if ($v === '') return null;
    if (text_len($v) > $max) fail('The ' . str_replace('_', ' ', $key) . " is too long (max $max characters).", 422, ['field' => $key]);
    return $v;
}
function v_int(array $b, string $key, int $min, int $max, ?string $label = null): int
{
    $label ??= str_replace('_', ' ', $key);
    $v = $b[$key] ?? null;
    if (!is_numeric($v) || (int)$v != $v || (int)$v < $min || (int)$v > $max) {
        fail("The $label must be a whole number from $min to $max.", 422, ['field' => $key]);
    }
    return (int)$v;
}
function v_enum(array $b, string $key, array $allowed, ?string $label = null): string
{
    $label ??= str_replace('_', ' ', $key);
    $v = $b[$key] ?? null;
    if (!is_string($v) || !in_array($v, $allowed, true)) fail("Please choose a valid $label.", 422, ['field' => $key]);
    return $v;
}
function v_date(array $b, string $key, ?string $label = null): string
{
    $label ??= str_replace('_', ' ', $key);
    $v = $b[$key] ?? '';
    $d = is_string($v) ? DateTime::createFromFormat('!Y-m-d', $v) : false;
    if (!$d || $d->format('Y-m-d') !== $v) fail("Please enter a valid $label (YYYY-MM-DD).", 422, ['field' => $key]);
    return $v;
}
function v_time(array $b, string $key, ?string $label = null): string
{
    $label ??= str_replace('_', ' ', $key);
    $v = $b[$key] ?? '';
    if (!is_string($v) || !preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $v)) fail("Please enter a valid $label (HH:MM).", 422, ['field' => $key]);
    return strlen($v) === 5 ? $v . ':00' : $v;
}
function v_email(array $b, string $key = 'email', bool $required = true): ?string
{
    $v = isset($b[$key]) && is_scalar($b[$key]) ? strtolower(trim((string)$b[$key])) : '';
    if ($v === '' && !$required) return null;
    if (!filter_var($v, FILTER_VALIDATE_EMAIL) || strlen($v) > 120) fail('Please enter a valid email address.', 422, ['field' => $key]);
    return $v;
}
function v_phone(array $b, string $key = 'contact_number', bool $required = true): ?string
{
    $v = isset($b[$key]) && is_scalar($b[$key]) ? trim((string)$b[$key]) : '';
    if ($v === '' && !$required) return null;
    if (!preg_match('/^[0-9+()\-\s]{7,30}$/', $v)) fail('Please enter a valid contact number.', 422, ['field' => $key]);
    return $v;
}
function v_blood_type(array $b, string $key = 'bloodtype_id'): int
{
    $id = v_int($b, $key, 1, 255, 'blood type');
    if (!val('SELECT 1 FROM blood_type WHERE bloodtype_id = ?', [$id])) fail('Please choose a valid blood type.', 422, ['field' => $key]);
    return $id;
}
function age_of(string $birthday): int
{
    return (int)(new DateTime($birthday))->diff(new DateTime('today'))->y;
}

// ---- sessions and auth ----------------------------------------------
function start_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_name('fluidly_sid');
        $sameSite = cfg('SESSION_COOKIE_SAMESITE', 'Lax');
        $secure = cfg('SESSION_COOKIE_SECURE', '0') === '1';
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'secure' => $secure,
            'samesite' => $sameSite,
        ]);
        session_start();
    }
}

/** The signed-in user for the active role, or null. */
function current_user(): ?array
{
    start_session();
    $uid = $_SESSION['uid'] ?? null;
    if (!$uid) return null;
    $u = row('SELECT user_id, email, is_admin, location_id FROM users WHERE user_id = ?', [$uid]);
    if (!$u) { session_destroy(); return null; }
    $donor   = row('SELECT donor_id, name, bloodtype_id FROM donor WHERE user_id = ?', [$uid]);
    $patient = row('SELECT patient_id, name, bloodtype_id FROM patient WHERE user_id = ?', [$uid]);
    $isAdmin = (bool)$u['is_admin'];
    $roles   = $isAdmin ? ['admin'] : array_values(array_filter([$donor ? 'donor' : null, $patient ? 'patient' : null]));
    $role    = $_SESSION['role'] ?? $roles[0] ?? null;
    if (!in_array($role, $roles, true)) $role = $roles[0] ?? null;
    $person  = $role === 'patient' ? $patient : ($donor ?: $patient);
    $loc     = $isAdmin ? row('SELECT location_id, location_name FROM donation_location WHERE location_id = ?', [$u['location_id']]) : null;
    return [
        'user_id'    => (int)$u['user_id'],
        'email'      => $u['email'],
        'role'       => $role,
        'roles'      => $roles,
        'name'       => $isAdmin ? ($loc['location_name'] ?? 'Blood bank admin') : ($person['name'] ?? $u['email']),
        'donor_id'   => $donor ? (int)$donor['donor_id'] : null,
        'patient_id' => $patient ? (int)$patient['patient_id'] : null,
        'bloodtype_id' => $person ? (int)$person['bloodtype_id'] : null,
        'location'   => $loc,
    ];
}

function require_user(): array
{
    $u = current_user();
    if (!$u) fail('Please log in to continue.', 401);
    return $u;
}
function require_role(string ...$roles): array
{
    $u = require_user();
    if (!in_array($u['role'], $roles, true)) fail('Your current account type cannot do this.', 403);
    return $u;
}

// ---- tiny router -----------------------------------------------------
function route(string $method, string $pattern, callable $handler): void
{
    $GLOBALS['ROUTES'][] = [$method, '#^' . $pattern . '$#', $handler];
}

function dispatch(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedOrigins = array_filter(array_map('trim', explode(',', cfg('APP_ALLOWED_ORIGINS', ''))));
    $isLocalOrigin = (bool)preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin);
    if ($origin !== '' && ($isLocalOrigin || in_array($origin, $allowedOrigins, true))) {
        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Vary: Origin');
    }
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'OPTIONS') { http_response_code(204); exit; }

    $path = rtrim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/', '/');
    try {
        foreach ($GLOBALS['ROUTES'] ?? [] as [$m, $re, $h]) {
            if ($m === $method && preg_match($re, $path, $match)) {
                $out = $h($match);
                json_out($out ?? ['ok' => true]);
            }
        }
        fail('Not found.', 404);
    } catch (ApiError $e) {
        json_out(['error' => $e->getMessage()] + $e->extra, $e->status);
    } catch (PDOException $e) {
        error_log('[fluidly] ' . $e->getMessage());
        $hint = cfg('APP_DEBUG', '') === '1' ? $e->getMessage() : 'The database could not complete that. Check the MySQL connection and required tables. For an existing database, apply database/reward_claims_upgrade.sql; do not rerun the destructive schema.sql.';
        json_out(['error' => $hint], 500);
    } catch (Throwable $e) {
        error_log('[fluidly] ' . $e);
        json_out(['error' => 'Something went wrong on the server.'], 500);
    }
}
