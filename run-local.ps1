$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$xamppPhp = 'C:\xampp\php\php.exe'

if (Get-Command php -ErrorAction SilentlyContinue) {
    $php = 'php'
} elseif (Test-Path -LiteralPath $xamppPhp) {
    $php = $xamppPhp
} else {
    throw 'PHP was not found. Install XAMPP or add PHP to PATH.'
}

$builtFrontend = Join-Path $projectRoot 'backend\public\app\index.html'
if (-not (Test-Path -LiteralPath $builtFrontend)) {
    throw 'The packaged frontend is missing. Run npm run build from frontend/ first.'
}

Set-Location -LiteralPath $projectRoot
Write-Host 'Fluidly is starting at http://localhost:8000. Press Ctrl+C to stop it.'
& $php -S localhost:8000 -t backend/public backend/public/router.php
