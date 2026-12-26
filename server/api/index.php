<?php
// Barakah Global Mart — REST API entry point (PHP 8.1+, MySQL 5.7+/MariaDB 10.3+)
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
require __DIR__ . '/routes/public.php';
require __DIR__ . '/routes/admin.php';

set_exception_handler(function (Throwable $e) {
    if ($e instanceof ApiError) json(array_filter(['error' => $e->getMessage(), 'fields' => $e->fields]), $e->status);
    error_log('[barakah-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    $debug = false; try { $debug = (bool) cfg('debug'); } catch (Throwable) {}
    json(['error' => $debug ? $e->getMessage() : 'সার্ভারে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'], 500);
});

// CORS (only matters when the frontend runs on another domain, e.g. a Vercel preview)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, (array) cfg('cors_origins', []), true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
header('Cache-Control: no-store');
foreach ($_GET as $k => $v) if (!is_scalar($v)) unset($_GET[$k]);   // ?sort[]=x style params are ignored, not a 500

// Path after /api/
$base = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($base && str_starts_with($path, $base)) $path = substr($path, strlen($base));
$seg = array_values(array_filter(explode('/', trim($path, '/')), fn($s) => $s !== ''));
$method = $_SERVER['REQUEST_METHOD'];

if (!$seg || $seg[0] === 'health') json(['ok' => true, 'time' => gmdate('c'), 'db' => (bool) val('SELECT 1')]);
if ($seg[0] === 'admin') admin_routes($method, array_slice($seg, 1));
public_routes($method, $seg);
throw new ApiError('Not found', 404);
