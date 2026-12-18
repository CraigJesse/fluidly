<?php
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if ($path === '/api' || str_starts_with($path, '/api/')) {
    require __DIR__ . '/index.php';
}

// Let PHP's built-in server return real frontend assets directly.
$publicRoot = realpath(__DIR__);
$requestedFile = realpath(__DIR__ . DIRECTORY_SEPARATOR . ltrim(rawurldecode($path), '/\\'));
if (
    $publicRoot !== false &&
    $requestedFile !== false &&
    str_starts_with($requestedFile, $publicRoot . DIRECTORY_SEPARATOR) &&
    is_file($requestedFile)
) {
    return false;
}

$app = __DIR__ . '/app/index.html';
if (is_file($app)) {
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    readfile($app);
    exit;
}

http_response_code(503);
header('Content-Type: text/plain; charset=utf-8');
echo "Frontend build missing. Rebuild it with npm run build.\n";
