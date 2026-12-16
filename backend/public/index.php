<?php
// Single entry point. Run with:  php -S localhost:8000 -t public public/index.php
declare(strict_types=1);

require __DIR__ . '/../src/core.php';
require __DIR__ . '/../src/services.php';
require __DIR__ . '/../src/routes_public.php';
require __DIR__ . '/../src/routes_user.php';
require __DIR__ . '/../src/routes_admin.php';

dispatch();
