<?php
// Core helpers: config, PDO, JSON I/O, errors, auth tokens, business rules.
declare(strict_types=1);

final class ApiError extends Exception {
    public int $status; public ?array $fields;
    public function __construct(string $msg, int $status = 400, ?array $fields = null) { parent::__construct($msg); $this->status = $status; $this->fields = $fields; }
}

function cfg(string $key, $default = null) {
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/../config.php';
        if (!is_file($file)) throw new ApiError('Server not configured: copy api/config.sample.php to api/config.php', 500);
        $c = require $file;
    }
    return $c[$key] ?? $default;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('mysql:host=' . cfg('db_host') . ';dbname=' . cfg('db_name') . ';charset=utf8mb4', cfg('db_user'), cfg('db_pass'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    return $pdo;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function all(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function one(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r === false ? null : $r; }
function val(string $sql, array $p = []) { $r = q($sql, $p)->fetchColumn(); return $r === false ? null : $r; }

/** Insert a row with whitelisted columns. Returns new id. */
function insert(string $table, array $row): int {
    $cols = array_keys($row);
    q("INSERT INTO `$table` (`" . implode('`,`', $cols) . "`) VALUES (" . implode(',', array_fill(0, count($cols), '?')) . ")", array_values($row));
    return (int) db()->lastInsertId();
}
function update(string $table, int $id, array $row): void {
    if (!$row) return;
    $set = implode(',', array_map(fn($c) => "`$c` = ?", array_keys($row)));
    q("UPDATE `$table` SET $set WHERE id = ?", [...array_values($row), $id]);
}
function pick(array $src, array $keys): array { $o = []; foreach ($keys as $k) if (array_key_exists($k, $src)) $o[$k] = $src[$k] === '' ? null : $src[$k]; return $o; }

function body(): array {
    static $b = null;
    if ($b !== null) return $b;
    $raw = file_get_contents('php://input');
    $b = $raw ? json_decode($raw, true) : [];
    if (!is_array($b)) $b = [];   // a JSON string/number body is treated as empty, not a crash
    return $b;
}
function json($data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function now(): string { return gmdate('Y-m-d H:i:s'); }
/* The database stores UTC. "Today", report dates and coupon dates follow the shop's clock: Bangladesh, UTC+6, no daylight saving. */
const STORE_UTC_OFFSET = 6 * 3600;
function store_today(): string { return gmdate('Y-m-d', time() + STORE_UTC_OFFSET); }
/** UTC DATETIME bounds covering whole shop-local days $from..$to (both Y-m-d). */
function store_day_range(string $from, string $to): array {
    return [gmdate('Y-m-d H:i:s', strtotime("$from 00:00:00 UTC") - STORE_UTC_OFFSET), gmdate('Y-m-d H:i:s', strtotime("$to 23:59:59 UTC") - STORE_UTC_OFFSET)];
}
function iso(?string $dt): ?string { return $dt ? str_replace(' ', 'T', $dt) . 'Z' : null; }

/* ---------------- Auth (HMAC-signed bearer token) ---------------- */
function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64u_dec(string $s): string { return base64_decode(strtr($s, '-_', '+/')); }
function make_token(int $uid): string {
    $payload = b64u(json_encode(['uid' => $uid, 'exp' => time() + 86400 * (int) cfg('token_ttl_days', 30)]));
    return $payload . '.' . b64u(hash_hmac('sha256', $payload, cfg('jwt_secret'), true));
}
function current_user(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    $u = null;
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? (function_exists('getallheaders') ? (getallheaders()['Authorization'] ?? '') : '');
    if (!preg_match('/Bearer\s+([\w-]+)\.([\w-]+)/', $h, $m)) return null;
    if (!hash_equals(b64u(hash_hmac('sha256', $m[1], cfg('jwt_secret'), true)), $m[2])) return null;
    $p = json_decode(b64u_dec($m[1]), true);
    if (!$p || ($p['exp'] ?? 0) < time()) return null;
    $u = one("SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ? AND status = 'active'", [$p['uid']]);
    return $u;
}
function require_user(): array { $u = current_user(); if (!$u) throw new ApiError('অনুগ্রহ করে লগইন করুন', 401); return $u; }
const ADMIN_ROLES = ['admin', 'manager', 'staff'];
/** admin: all; manager: all except settings/users; staff: read all + orders/inventory/reviews writes */
function require_admin(string $level = 'staff'): array {
    $u = require_user();
    $rank = ['staff' => 1, 'manager' => 2, 'admin' => 3];
    if (!in_array($u['role'], ADMIN_ROLES, true) || $rank[$u['role']] < $rank[$level]) throw new ApiError('আপনার এই কাজের অনুমতি নেই', 403);
    return $u;
}
function public_user(array $u): array { unset($u['password_hash']); $u['id'] = (int) $u['id']; $u['created_at'] = iso($u['created_at']); return $u; }

/* ---------------- Business rules (mirror src/services/shared.js) ---------------- */
function settings_all(): array {
    $s = [];
    foreach (all('SELECT `key`, `value` FROM settings') as $r) $s[$r['key']] = is_numeric($r['value']) ? $r['value'] + 0 : $r['value'];
    return $s;
}
function shipping_fee(array $s, string $zone, float $subtotal): float {
    if ($subtotal <= 0) return 0;
    if (!empty($s['free_shipping_min']) && $subtotal >= (float) $s['free_shipping_min']) return 0;
    return (float) ($zone === 'inside' ? $s['shipping_inside_dhaka'] : $s['shipping_outside_dhaka']);
}
function coupon_discount(?array $c, float $subtotal): array {
    if (!$c || !(int) $c['is_active']) return [false, 0, 'এই কুপন কোডটি সঠিক নয়'];
    $today = store_today();
    if ($c['starts_at'] && $today < substr($c['starts_at'], 0, 10)) return [false, 0, 'এই কুপন এখনো চালু হয়নি'];
    if ($c['expires_at'] && $today > substr($c['expires_at'], 0, 10)) return [false, 0, 'এই কুপনের মেয়াদ শেষ'];
    if ($c['usage_limit'] && (int) $c['used_count'] >= (int) $c['usage_limit']) return [false, 0, 'এই কুপনের ব্যবহার সীমা শেষ'];
    if ($subtotal < (float) $c['min_order']) return [false, 0, 'কমপক্ষে ৳' . number_format((float) $c['min_order']) . ' অর্ডারে এই কুপন প্রযোজ্য'];
    $d = $c['type'] === 'percent' ? round($subtotal * (float) $c['value'] / 100) : (float) $c['value'];
    if ($c['max_discount']) $d = min($d, (float) $c['max_discount']);
    return [true, min($d, $subtotal), 'কুপন প্রয়োগ হয়েছে'];
}
function normalize_phone(mixed $p): string {
    $d = preg_replace('/\D/', '', is_scalar($p) ? (string) $p : '');
    if (str_starts_with($d, '880')) $d = substr($d, 2);
    if (strlen($d) === 10 && $d[0] === '1') $d = '0' . $d;
    return $d;
}
/** Trimmed string from request data; arrays/objects/null become $default instead of the text "Array". */
function txt(mixed $v, string $default = ''): string { return is_scalar($v) ? trim((string) $v) : $default; }
function valid_phone(string $p): bool { return (bool) preg_match('/^01[3-9]\d{8}$/', $p); }
function slugify(string $s): string { $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-')); return $s ?: 'item-' . time(); }
function paginate_params(): array { $page = max(1, (int) ($_GET['page'] ?? 1)); $limit = min(10000, max(1, (int) ($_GET['limit'] ?? 20))); return [$page, $limit, ($page - 1) * $limit]; }

/** Record a stock movement and update variant stock atomically (call inside a transaction). */
function stock_move(int $variantId, string $type, int $qty, string $ref, string $note = '', ?array $user = null): int {
    $v = one('SELECT id, stock FROM product_variants WHERE id = ? FOR UPDATE', [$variantId]);
    if (!$v) throw new ApiError('Variant not found', 404);
    $bal = (int) $v['stock'] + $qty;
    q('UPDATE product_variants SET stock = ? WHERE id = ?', [$bal, $variantId]);
    insert('stock_movements', ['variant_id' => $variantId, 'type' => $type, 'qty' => $qty, 'balance_after' => $bal, 'reference' => $ref, 'note' => $note, 'user_id' => $user['id'] ?? null, 'created_at' => now()]);
    return $bal;
}

/* ---------------- Shapers ---------------- */
function shape_variant(array $v): array {
    foreach (['id', 'product_id', 'weight_g', 'stock', 'reorder_level', 'is_active'] as $k) if (isset($v[$k])) $v[$k] = (int) $v[$k];
    foreach (['price', 'compare_price', 'cost_price'] as $k) if (isset($v[$k])) $v[$k] = (float) $v[$k];
    return $v;
}
/** Attach variants + category to product rows (one query each). */
function hydrate_products(array $rows, bool $withCost = false): array {
    if (!$rows) return [];
    $ids = array_column($rows, 'id');
    $in = implode(',', array_fill(0, count($ids), '?'));
    $cols = 'id, product_id, label, weight_g, sku, price, compare_price, stock, reorder_level, is_active' . ($withCost ? ', cost_price' : '');
    $vs = [];
    foreach (all("SELECT $cols FROM product_variants WHERE product_id IN ($in) ORDER BY weight_g, id", $ids) as $v) $vs[$v['product_id']][] = shape_variant($v);
    $cats = [];
    foreach (all('SELECT id, name, slug FROM categories') as $c) $cats[$c['id']] = ['id' => (int) $c['id'], 'name' => $c['name'], 'slug' => $c['slug']];
    return array_map(function ($p) use ($vs, $cats) {
        foreach (['id', 'category_id', 'sweetness', 'is_featured', 'is_active', 'rating_count', 'sold_count'] as $k) $p[$k] = (int) $p[$k];
        $p['rating_avg'] = (float) $p['rating_avg'];
        $p['images'] = json_decode($p['images'] ?: '[]', true) ?: [];
        $p['benefits'] = json_decode($p['benefits'] ?: '[]', true) ?: [];
        $p['variants'] = $vs[$p['id']] ?? [];
        $p['category'] = $cats[$p['category_id']] ?? null;
        $p['created_at'] = iso($p['created_at'] ?? null);
        return $p;
    }, $rows);
}
function load_order(int $id): ?array {
    $o = one('SELECT * FROM orders WHERE id = ?', [$id]);
    if (!$o) return null;
    return shape_orders([$o])[0];
}
function shape_orders(array $orders): array {
    if (!$orders) return [];
    $ids = array_column($orders, 'id');
    $in = implode(',', array_fill(0, count($ids), '?'));
    $items = []; $hist = [];
    foreach (all("SELECT * FROM order_items WHERE order_id IN ($in) ORDER BY id", $ids) as $i) {
        foreach (['product_id', 'variant_id', 'qty'] as $k) $i[$k] = (int) $i[$k];
        foreach (['unit_price', 'cost_price', 'line_total'] as $k) $i[$k] = (float) $i[$k];
        $items[$i['order_id']][] = $i;
    }
    foreach (all("SELECT h.order_id, h.status, h.note, h.created_at, u.name AS user_name FROM order_status_history h LEFT JOIN users u ON u.id = h.user_id WHERE h.order_id IN ($in) ORDER BY h.id", $ids) as $h) { $h['created_at'] = iso($h['created_at']); $hist[$h['order_id']][] = $h; }
    return array_map(function ($o) use ($items, $hist) {
        foreach (['id', 'user_id', 'stock_restored'] as $k) $o[$k] = $o[$k] === null ? null : (int) $o[$k];
        foreach (['subtotal', 'discount', 'shipping_fee', 'total'] as $k) $o[$k] = (float) $o[$k];
        $o['created_at'] = iso($o['created_at']); $o['updated_at'] = iso($o['updated_at']);
        $o['items'] = $items[$o['id']] ?? []; $o['history'] = $hist[$o['id']] ?? [];
        return $o;
    }, $orders);
}
