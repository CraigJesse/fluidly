<?php
// Copy to config.local.php and edit if your MySQL is not the XAMPP default.
return [
    'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '3306',
    'DB_NAME' => 'fluidly',
    'DB_USER' => 'root',
    'DB_PASS' => '',
    // Optional CA bundle path for hosted MySQL-compatible databases; leave empty on XAMPP.
    'DB_SSL_CA' => '',
    'APP_ALLOWED_ORIGINS' => 'http://localhost:5173',
    'APP_DEBUG' => '1',
    'SESSION_COOKIE_SAMESITE' => 'Lax',
    'SESSION_COOKIE_SECURE' => '0',
];
