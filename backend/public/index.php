<?php
// JSON API entry point. Use router.php to serve the frontend and route /api requests.
declare(strict_types=1);

require __DIR__ . '/../src/core.php';
require __DIR__ . '/../src/services.php';
require __DIR__ . '/../src/routes_public.php';
require __DIR__ . '/../src/routes_user.php';
require __DIR__ . '/../src/routes_admin.php';

dispatch();
