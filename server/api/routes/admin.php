<?php
// Admin panel endpoints. Roles: admin > manager > staff (see require_admin()).
declare(strict_types=1);

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];

/** Simple tables managed by the generic CRUD: table, writable columns, min role to write */
function crud_tables(): array {
    return [
        'categories' => ['categories', ['name', 'name_en', 'slug', 'description', 'image', 'sort_order', 'is_active'], 'manager'],
        'suppliers' => ['suppliers', ['name', 'company', 'phone', 'email', 'country', 'address', 'notes', 'is_active'], 'manager'],
        'coupons' => ['coupons', ['code', 'type', 'value', 'min_order', 'max_discount', 'usage_limit', 'starts_at', 'expires_at', 'is_active'], 'manager'],
        'users' => ['users', ['name', 'email', 'phone', 'role', 'status'], 'admin'],
        'reviews' => ['reviews', ['status'], 'staff'],
    ];
}

function admin_routes(string $m, array $s): void {
    $res = $s[0] ?? ''; $id = isset($s[1]) && ctype_digit($s[1]) ? (int) $s[1] : null; $act = $s[2] ?? null;

    if ($res === 'dashboard' && $m === 'GET') { require_admin(); json(admin_dashboard()); }
    if ($res === 'reports' && $m === 'GET') { require_admin('manager'); json(report_data($_GET['from'] ?? null, $_GET['to'] ?? null)); }
    if ($res === 'settings') {
        if ($m === 'GET') { require_admin(); json(settings_all()); }
        if ($m === 'PUT') {
            require_admin('admin');
            $allowed = ['store_name', 'tagline', 'phone', 'whatsapp', 'email', 'address', 'address_en', 'shipping_inside_dhaka', 'shipping_outside_dhaka', 'free_shipping_min', 'bkash_number', 'nagad_number', 'cod_enabled', 'bkash_enabled', 'nagad_enabled', 'low_stock_default', 'facebook', 'announcement',
                'announcement_link', 'topbar_phone_label', 'hero_image', 'hero_image_mobile', 'hero_image_2', 'hero_image_3', 'hero_image_4', 'hero_image_5', 'hero_side_image', 'hero_side_image_2', 'hero_side_image_3', 'hero_side_image_4', 'hero_side_image_5', 'hero_side_link', 'hero_show_text', 'hero_title_2', 'hero_text_2', 'hero_cta_label_2', 'hero_cta_link_2', 'hero_title_3', 'hero_text_3', 'hero_cta_label_3', 'hero_cta_link_3', 'hero_title_4', 'hero_text_4', 'hero_cta_label_4', 'hero_cta_link_4', 'hero_title_5', 'hero_text_5', 'hero_cta_label_5', 'hero_cta_link_5', 'hero_eyebrow', 'hero_title', 'hero_text', 'hero_cta1_label', 'hero_cta1_link', 'hero_cta2_label', 'hero_cta2_link',
                'footer_about', 'footer_news_title', 'footer_news_text', 'footer_copyright', 'footer_credit_prefix', 'footer_credit_text', 'footer_credit_link', 'instagram', 'youtube', 'tiktok', 'twitter', 'linkedin'];
            $linkKeys = ['announcement_link', 'footer_credit_link', 'hero_image', 'hero_image_mobile', 'hero_image_2', 'hero_image_3', 'hero_image_4', 'hero_image_5', 'hero_side_image', 'hero_side_image_2', 'hero_side_image_3', 'hero_side_image_4', 'hero_side_image_5', 'hero_side_link', 'hero_cta_link_2', 'hero_cta_link_3', 'hero_cta_link_4', 'hero_cta_link_5', 'hero_cta1_link', 'hero_cta2_link', 'facebook', 'instagram', 'youtube', 'tiktok', 'twitter', 'linkedin'];
            $in = pick(body(), $allowed);
            foreach ($in as $k => $v) {
                if ($v !== null && !is_scalar($v)) throw new ApiError("ভুল মান ($k)", 422);
                if (in_array($k, $linkKeys, true) && trim((string) $v) !== '' && !preg_match('#^(https?://|/)#i', trim((string) $v))) throw new ApiError("লিংক http:// বা https:// দিয়ে শুরু হতে হবে ($k)", 422);
                if (strlen((string) $v) > 2000) throw new ApiError("লেখা অনেক বড় ($k)", 422);
            }
            foreach ($in as $k => $v) q('INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)', [$k, trim((string) $v)]);
            json(settings_all());
        }
    }
    if ($res === 'upload' && $m === 'POST') { require_admin('manager'); json(handle_upload()); }

    /* ---------- inventory ---------- */
    if ($res === 'inventory') {
        $u = require_admin();
        if ($m === 'GET' && !isset($s[1])) json(inventory_rows($_GET['q'] ?? '', $_GET['status'] ?? ''));
        if ($m === 'POST' && ($s[1] ?? '') === 'adjust') {
            $b = body(); $n = (int) ($b['qty'] ?? 0); $type = $b['type'] ?? '';
            if (!$n) throw new ApiError('পরিমাণ দিন', 422);
            if (!in_array($type, ['purchase', 'return', 'damage', 'adjustment'], true)) throw new ApiError('Invalid type', 422);
            $signed = $type === 'damage' ? -abs($n) : ($type === 'adjustment' ? $n : abs($n));
            db()->beginTransaction();
            $cur = (int) val('SELECT stock FROM product_variants WHERE id = ? FOR UPDATE', [(int) $b['variant_id']]);
            if ($cur + $signed < 0) { db()->rollBack(); throw new ApiError('স্টক শূন্যের নিচে যাবে না', 422); }
            stock_move((int) $b['variant_id'], $type, $signed, 'MANUAL', mb_substr((string) ($b['note'] ?? ''), 0, 255), $u);
            db()->commit();
            $row = array_values(array_filter(inventory_rows('', ''), fn($r) => $r['variant_id'] === (int) $b['variant_id']));
            json($row[0] ?? null);
        }
        if ($m === 'GET' && ($s[1] ?? '') === 'movements') {
            [$page, $limit, $off] = paginate_params();
            $w = ['1=1']; $p = [];
            if (!empty($_GET['type'])) { $w[] = 'm.type = ?'; $p[] = $_GET['type']; }
            if (!empty($_GET['variant_id'])) { $w[] = 'm.variant_id = ?'; $p[] = (int) $_GET['variant_id']; }
            if (!empty($_GET['q'])) { $w[] = '(pr.name LIKE ? OR v.sku LIKE ? OR m.reference LIKE ?)'; $l = '%' . $_GET['q'] . '%'; array_push($p, $l, $l, $l); }
            $from = 'FROM stock_movements m JOIN product_variants v ON v.id = m.variant_id JOIN products pr ON pr.id = v.product_id LEFT JOIN users u ON u.id = m.user_id WHERE ' . implode(' AND ', $w);
            $rows = all("SELECT m.*, pr.name AS product_name, v.label, v.sku, COALESCE(u.name, 'System') AS user_name $from ORDER BY m.id DESC LIMIT $limit OFFSET $off", $p);
            foreach ($rows as &$r) { foreach (['id', 'variant_id', 'qty', 'balance_after'] as $k) $r[$k] = (int) $r[$k]; $r['created_at'] = iso($r['created_at']); }
            json(['items' => $rows, 'total' => (int) val("SELECT COUNT(*) $from", $p), 'page' => $page, 'limit' => $limit]);
        }
    }

    /* ---------- orders ---------- */
    if ($res === 'orders') {
        $u = require_admin();
        if ($m === 'GET' && !$id) {
            [$page, $limit, $off] = paginate_params();
            $w = ['1=1']; $p = [];
            if (!empty($_GET['status'])) { $w[] = 'status = ?'; $p[] = $_GET['status']; }
            if (!empty($_GET['payment_status'])) { $w[] = 'payment_status = ?'; $p[] = $_GET['payment_status']; }
            if (!empty($_GET['q'])) { $w[] = '(order_number LIKE ? OR customer_name LIKE ? OR phone LIKE ?)'; $l = '%' . $_GET['q'] . '%'; array_push($p, $l, $l, $l); }
            $where = implode(' AND ', $w);
            json(['items' => shape_orders(all("SELECT * FROM orders WHERE $where ORDER BY id DESC LIMIT $limit OFFSET $off", $p)), 'total' => (int) val("SELECT COUNT(*) FROM orders WHERE $where", $p), 'page' => $page, 'limit' => $limit]);
        }
        if ($m === 'GET' && $id) { $o = load_order($id); if (!$o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404); json($o); }
        // Manual order typed in by staff (orders that arrive by phone, Facebook page, WhatsApp...).
        if ($m === 'POST' && !$id) json(create_manual_order(body(), require_admin('manager')));
        if ($m === 'POST' && $id && $act === 'status') json(set_order_status($id, body()['status'] ?? '', (string) (body()['note'] ?? ''), $u));
        // Edit an order: contact, address, delivery fee, discount and item quantities (stock follows every change).
        if ($m === 'PUT' && $id && !$act) json(edit_order($id, body(), require_admin('manager')));
        if ($m === 'POST' && $id && $act === 'payment') {
            $b = body();
            if (!in_array($b['payment_status'] ?? '', ['paid', 'unpaid', 'refunded'], true)) throw new ApiError('Invalid payment status', 422);
            $row = ['payment_status' => $b['payment_status'], 'updated_at' => now()];
            if (array_key_exists('transaction_id', $b)) $row['transaction_id'] = $b['transaction_id'];
            update('orders', $id, $row);
            json(load_order($id));
        }
        // Delete an order (admin only). If the dates never left the warehouse (pending/confirmed/processing), their stock goes back first.
        // Shipped or delivered packs are with the customer, so deleting the record must not add them back to stock.
        if ($m === 'DELETE' && $id) {
            $u = require_admin('admin');
            db()->beginTransaction();
            try {
                $o = one('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$id]);
                if (!$o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404);
                $restock = !(int) $o['stock_restored'] && in_array($o['status'], ['pending', 'confirmed', 'processing'], true);
                if ($restock) foreach (all('SELECT variant_id, qty FROM order_items WHERE order_id = ?', [$id]) as $i) {
                    if ($i['variant_id'] && one('SELECT 1 FROM product_variants WHERE id = ?', [$i['variant_id']])) stock_move((int) $i['variant_id'], 'return', (int) $i['qty'], $o['order_number'], 'Order deleted', $u);
                }
                if ($o['coupon_code'] && $o['status'] !== 'cancelled') q('UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE code = ?', [$o['coupon_code']]);
                q('DELETE FROM orders WHERE id = ?', [$id]);   // items + history cascade
                db()->commit();
            } catch (Throwable $e) { db()->rollBack(); throw $e; }
            json(['ok' => true, 'restocked' => $restock]);
        }
    }

    /* ---------- customers ---------- */
    // Delete a customer account (admin only). Orders stay for accounting, unlinked from the account.
    if ($res === 'customers' && $m === 'DELETE' && $id) {
        require_admin('admin');
        if (!one("SELECT 1 FROM users WHERE id = ? AND role = 'customer'", [$id])) throw new ApiError('কাস্টমার পাওয়া যায়নি', 404);
        q('UPDATE reviews SET user_id = NULL WHERE user_id = ?', [$id]);
        q('DELETE FROM users WHERE id = ?', [$id]);   // addresses + wishlist cascade, orders.user_id -> NULL
        json(['ok' => true]);
    }
    if ($res === 'customers' && $m === 'GET') {
        require_admin();
        $agg = "SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at, (u.password_hash IS NOT NULL) AS registered,
                COUNT(o.id) AS order_count, COALESCE(SUM(o.total), 0) AS total_spent, MAX(o.created_at) AS last_order_at
                FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.status NOT IN ('cancelled','returned') WHERE u.role = 'customer'";
        $fix = function ($c) { foreach (['id', 'registered', 'order_count'] as $k) $c[$k] = (int) $c[$k]; $c['total_spent'] = (float) $c['total_spent']; $c['created_at'] = iso($c['created_at']); $c['last_order_at'] = iso($c['last_order_at']); return $c; };
        if ($id) {
            $c = one("$agg AND u.id = ? GROUP BY u.id", [$id]);
            if (!$c) throw new ApiError('Not found', 404);
            $c = $fix($c);
            $c['orders'] = shape_orders(all('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [$id]));
            $c['addresses'] = all('SELECT * FROM addresses WHERE user_id = ?', [$id]);
            json($c);
        }
        [$page, $limit, $off] = paginate_params();
        $p = []; $extra = '';
        if (!empty($_GET['q'])) { $extra = ' AND (u.name LIKE ? OR u.phone LIKE ? OR u.email LIKE ?)'; $l = '%' . $_GET['q'] . '%'; $p = [$l, $l, $l]; }
        $rows = array_map($fix, all("$agg$extra GROUP BY u.id ORDER BY total_spent DESC LIMIT $limit OFFSET $off", $p));
        json(['items' => $rows, 'total' => (int) val("SELECT COUNT(*) FROM users u WHERE u.role = 'customer'$extra", $p), 'page' => $page, 'limit' => $limit]);
    }

    /* ---------- products ---------- */
    if ($res === 'products') {
        $u = require_admin($m === 'GET' ? 'staff' : 'manager');
        if ($m === 'GET' && !$id) json(product_search(true));
        if ($m === 'GET' && $id) { $p = one('SELECT * FROM products WHERE id = ?', [$id]); if (!$p) throw new ApiError('Not found', 404); json(hydrate_products([$p], true)[0]); }
        if ($m === 'POST' || $m === 'PUT') json(save_product($m === 'PUT' ? $id : null, body(), $u));
        if ($m === 'DELETE' && $id) {
            if (one('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1', [$id])) throw new ApiError('এই পণ্যের অর্ডার আছে — ডিলিট না করে Inactive করুন', 409);
            q('DELETE FROM products WHERE id = ?', [$id]);   // variants, movements cascade
            json(['ok' => true]);
        }
    }

    /* ---------- purchase orders ---------- */
    if ($res === 'purchase-orders') {
        $u = require_admin($m === 'GET' ? 'staff' : 'manager');
        if ($m === 'GET' && !$id) {
            [$page, $limit, $off] = paginate_params();
            $w = ''; $p = [];
            if (!empty($_GET['status'])) { $w = 'WHERE po.status = ?'; $p[] = $_GET['status']; }
            $rows = all("SELECT po.* FROM purchase_orders po $w ORDER BY po.id DESC LIMIT $limit OFFSET $off", $p);
            json(['items' => array_map('shape_po', $rows), 'total' => (int) val("SELECT COUNT(*) FROM purchase_orders po $w", $p), 'page' => $page, 'limit' => $limit]);
        }
        if ($m === 'GET' && $id) json(load_po($id));
        if ($m === 'POST' && $id && $act === 'receive') json(receive_po($id, $u));
        if ($m === 'POST' && $id && $act === 'status') {
            $st = body()['status'] ?? '';
            if (!in_array($st, ['draft', 'ordered', 'cancelled'], true)) throw new ApiError('Invalid status', 422);
            if (val('SELECT status FROM purchase_orders WHERE id = ?', [$id]) === 'received') throw new ApiError('রিসিভ করা PO পরিবর্তন করা যাবে না', 422);
            q('UPDATE purchase_orders SET status = ? WHERE id = ?', [$st, $id]);
            json(load_po($id));
        }
        if ($m === 'POST' || $m === 'PUT') json(save_po($m === 'PUT' ? $id : null, body(), $u));
        if ($m === 'DELETE' && $id) {
            if (val('SELECT status FROM purchase_orders WHERE id = ?', [$id]) === 'received') throw new ApiError('রিসিভ করা PO ডিলিট করা যাবে না', 409);
            q('DELETE FROM purchase_orders WHERE id = ?', [$id]); json(['ok' => true]);
        }
    }

    /* ---------- generic CRUD ---------- */
    $tables = crud_tables();
    if (isset($tables[$res])) {
        [$table, $cols, $writeRole] = $tables[$res];
        $u = require_admin($m === 'GET' ? ($res === 'users' ? 'admin' : 'staff') : $writeRole);
        if ($m === 'GET' && !$id) {
            [$page, $limit, $off] = paginate_params();
            $w = ['1=1']; $p = [];
            if ($res === 'users') $w[] = "role IN ('admin','manager','staff')";
            if (!empty($_GET['status']) && in_array($res, ['reviews', 'users'], true)) { $w[] = 't.status = ?'; $p[] = $_GET['status']; }
            if (!empty($_GET['q'])) { $like = []; foreach (array_slice($cols, 0, 3) as $c) { $like[] = "t.`$c` LIKE ?"; $p[] = '%' . $_GET['q'] . '%'; } $w[] = '(' . implode(' OR ', $like) . ')'; }
            $sel = match ($res) {
                'categories' => 't.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = t.id) AS product_count',
                'reviews' => 't.*, (SELECT name FROM products p WHERE p.id = t.product_id) AS product_name',
                'users' => 't.id, t.name, t.email, t.phone, t.role, t.status, t.created_at',
                default => 't.*',
            };
            $order = $res === 'categories' ? 't.sort_order, t.id' : 't.id DESC';
            $where = implode(' AND ', $w);
            $rows = all("SELECT $sel FROM `$table` t WHERE $where ORDER BY $order LIMIT $limit OFFSET $off", $p);
            json(['items' => array_map('shape_row', $rows), 'total' => (int) val("SELECT COUNT(*) FROM `$table` t WHERE $where", $p), 'page' => $page, 'limit' => $limit]);
        }
        if ($m === 'GET' && $id) { $r = one("SELECT * FROM `$table` WHERE id = ?", [$id]); if (!$r) throw new ApiError('Not found', 404); unset($r['password_hash']); json(shape_row($r)); }
        if ($m === 'POST' || $m === 'PUT') {
            $b = body(); $row = pick($b, $cols);
            if ($res === 'categories') { if (empty($row['name'])) throw new ApiError('নাম দিন', 422); $row['slug'] = slugify((string) ($row['slug'] ?? '') ?: (string) ($b['name_en'] ?? '') ?: $row['name']); }
            if ($res === 'coupons') {
                $row['code'] = strtoupper(trim((string) ($row['code'] ?? '')));
                if (!$row['code']) throw new ApiError('কুপন কোড দিন', 422);
                if (one('SELECT id FROM coupons WHERE code = ? AND id <> ?', [$row['code'], $id ?? 0])) throw new ApiError('এই কোড আগে থেকেই আছে', 422);
                if (!in_array($row['type'] ?? '', ['percent', 'fixed'], true)) throw new ApiError('Type লাগবে', 422);
            }
            if ($res === 'users') {
                if (!filter_var($row['email'] ?? '', FILTER_VALIDATE_EMAIL)) throw new ApiError('ইমেইল দিন', 422);
                if (!in_array($row['role'] ?? '', ADMIN_ROLES, true)) throw new ApiError('Role দিন', 422);
                if (one('SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id <> ?', [$row['email'], $id ?? 0])) throw new ApiError('এই ইমেইল আগে থেকেই আছে', 422);
                if (!empty($b['password'])) { if (strlen($b['password']) < 8) throw new ApiError('স্টাফ পাসওয়ার্ড কমপক্ষে ৮ অক্ষর', 422); $row['password_hash'] = password_hash($b['password'], PASSWORD_DEFAULT); }
                elseif (!$id) throw new ApiError('পাসওয়ার্ড দিন', 422);
                if ($id === (int) $u['id'] && ($row['role'] !== 'admin' || ($row['status'] ?? 'active') !== 'active')) throw new ApiError('নিজের অ্যাডমিন অ্যাক্সেস সরানো যাবে না', 422);
            }
            if ($res === 'reviews' && !in_array($row['status'] ?? '', ['pending', 'approved', 'rejected'], true)) throw new ApiError('Invalid status', 422);
            if ($res === 'suppliers' && empty($row['company'])) throw new ApiError('কোম্পানির নাম দিন', 422);
            if ($id) { if (!one("SELECT id FROM `$table` WHERE id = ?", [$id])) throw new ApiError('Not found', 404); update($table, $id, $row); }
            else { if (in_array($res, ['suppliers', 'users'], true)) $row['created_at'] = now(); $id = insert($table, $row); }
            if ($res === 'reviews') refresh_rating((int) val('SELECT product_id FROM reviews WHERE id = ?', [$id]));
            $r = one("SELECT * FROM `$table` WHERE id = ?", [$id]); unset($r['password_hash']);
            json(shape_row($r));
        }
        if ($m === 'DELETE' && $id) {
            if ($res === 'categories' && one('SELECT 1 FROM products WHERE category_id = ? LIMIT 1', [$id])) throw new ApiError('এই ক্যাটাগরিতে পণ্য আছে — আগে পণ্যগুলো সরান', 409);
            if ($res === 'suppliers' && one('SELECT 1 FROM purchase_orders WHERE supplier_id = ? LIMIT 1', [$id])) throw new ApiError('এই সাপ্লায়ারের PO আছে — ডিলিট না করে Inactive করুন', 409);
            if ($res === 'users' && $id === (int) $u['id']) throw new ApiError('নিজের অ্যাকাউন্ট ডিলিট করা যাবে না', 422);
            $pid = $res === 'reviews' ? (int) val('SELECT product_id FROM reviews WHERE id = ?', [$id]) : 0;
            q("DELETE FROM `$table` WHERE id = ?", [$id]);
            if ($pid) refresh_rating($pid);
            json(['ok' => true]);
        }
    }
    throw new ApiError('Not found', 404);
}

function shape_row(array $r): array {
    foreach ($r as $k => $v) {
        if ($v === null) continue;
        if ($k === 'id' || str_ends_with($k, '_id') || str_starts_with($k, 'is_') || in_array($k, ['sort_order', 'product_count', 'rating', 'used_count', 'usage_limit'], true)) $r[$k] = (int) $v;
        elseif (in_array($k, ['value', 'min_order', 'max_discount'], true)) $r[$k] = (float) $v;
        elseif ($k === 'created_at') $r[$k] = iso($v);
    }
    return $r;
}

function refresh_rating(int $pid): void {
    if (!$pid) return;
    q("UPDATE products p SET rating_avg = COALESCE((SELECT ROUND(AVG(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved'), 0),
       rating_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') WHERE p.id = ?", [$pid]);
}

function set_order_status(int $id, string $status, string $note, array $u): array {
    if (!in_array($status, ORDER_STATUSES, true)) throw new ApiError('Invalid status', 422);
    $pdo = db(); $pdo->beginTransaction();
    try {
        $o = one('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$id]);
        if (!$o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404);
        $items = all('SELECT variant_id, qty FROM order_items WHERE order_id = ?', [$id]);
        $closing = in_array($status, ['cancelled', 'returned'], true);
        $restored = (int) $o['stock_restored'];
        if ($closing && !$restored) { foreach ($items as $i) stock_move((int) $i['variant_id'], 'return', (int) $i['qty'], $o['order_number'], $status === 'cancelled' ? 'Order cancelled' : 'Order returned', $u); $restored = 1; }
        elseif (!$closing && $restored) {
            foreach ($items as $i) { if ((int) val('SELECT stock FROM product_variants WHERE id = ? FOR UPDATE', [$i['variant_id']]) < (int) $i['qty']) throw new ApiError('আবার চালু করার মতো স্টক নেই', 409); stock_move((int) $i['variant_id'], 'sale', -(int) $i['qty'], $o['order_number'], 'Order re-opened', $u); }
            $restored = 0;
        }
        $row = ['status' => $status, 'stock_restored' => $restored, 'updated_at' => now()];
        if ($status === 'delivered' && $o['payment_method'] === 'cod') $row['payment_status'] = 'paid';
        update('orders', $id, $row);
        insert('order_status_history', ['order_id' => $id, 'status' => $status, 'note' => mb_substr($note, 0, 500), 'user_id' => $u['id'], 'created_at' => now()]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return load_order($id);
}

/**
 * Manual order from the admin panel. Same stock rules as checkout (rows locked, no overselling, stock_move 'sale'),
 * but the staff member picks status, payment and discount, and the order is never attached to the logged-in admin:
 * it belongs to the customer found (or created) by phone number.
 */
function create_manual_order(array $b, array $u): array {
    $e = [];
    $name = txt($b['customer_name'] ?? ''); $phone = normalize_phone($b['phone'] ?? ''); $addr = txt($b['address_line'] ?? '');
    $zone = txt($b['shipping_zone'] ?? ''); $method = txt($b['payment_method'] ?? 'cod'); $pay = txt($b['payment_status'] ?? 'unpaid');
    $status = txt($b['status'] ?? 'pending'); $txid = txt($b['transaction_id'] ?? '');
    $source = mb_substr(txt($b['source'] ?? ''), 0, 40);
    $fee = isset($b['shipping_fee']) && is_numeric($b['shipping_fee']) ? (float) $b['shipping_fee'] : null;
    if ($name === '') $e['customer_name'] = 'নাম লিখুন';
    if (!valid_phone($phone)) $e['phone'] = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
    if ($addr === '') $e['address_line'] = 'পূর্ণ ঠিকানা লিখুন';
    if (!in_array($zone, ['inside', 'outside'], true)) $e['shipping_zone'] = 'ডেলিভারি এলাকা বেছে নিন';
    if (!in_array($method, ['cod', 'bkash', 'nagad'], true)) $e['payment_method'] = 'পেমেন্ট পদ্ধতি বেছে নিন';
    if (!in_array($pay, ['unpaid', 'paid'], true)) $e['payment_status'] = 'পেমেন্ট স্ট্যাটাস বেছে নিন';
    if (!in_array($status, ['pending', 'confirmed', 'processing', 'shipped', 'delivered'], true)) $e['status'] = 'অর্ডার স্ট্যাটাস বেছে নিন';
    if ($fee !== null && ($fee < 0 || $fee > 100000)) $e['shipping_fee'] = 'ডেলিভারি চার্জ সঠিক দিন';
    $wanted = [];
    if (isset($b['items']) && is_array($b['items'])) {
        foreach ($b['items'] as $it) {
            if (!is_array($it)) continue;
            $vid = (int) ($it['variant_id'] ?? 0); $qty = (int) ($it['qty'] ?? 0);
            if ($vid <= 0 || $qty < 1 || $qty > 9999) { $e['items'] = 'প্রতিটি পণ্যের পরিমাণ কমপক্ষে ১ হতে হবে'; break; }
            $wanted[$vid] = ($wanted[$vid] ?? 0) + $qty;
        }
    }
    if (!$wanted && !isset($e['items'])) $e['items'] = 'কমপক্ষে একটি পণ্য যোগ করুন';
    if ($e) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, $e);
    if ($status === 'delivered' && $method === 'cod') $pay = 'paid';
    $settings = settings_all();

    $pdo = db(); $pdo->beginTransaction();
    try {
        $items = []; $subtotal = 0;
        foreach ($wanted as $vid => $qty) {
            $v = one('SELECT v.*, p.name AS pname, p.images, p.is_active AS p_active FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id = ? FOR UPDATE', [$vid]);
            if (!$v || !(int) $v['p_active'] || !(int) $v['is_active']) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না', 409);
            if ((int) $v['stock'] < $qty) throw new ApiError("{$v['pname']} ({$v['label']}) — স্টকে আছে মাত্র {$v['stock']}টি", 409);
            $line = (float) $v['price'] * $qty; $subtotal += $line;
            $items[] = ['product_id' => (int) $v['product_id'], 'variant_id' => (int) $v['id'], 'product_name' => $v['pname'], 'variant_label' => $v['label'], 'sku' => $v['sku'], 'image' => (json_decode($v['images'] ?: '[]', true)[0] ?? null), 'unit_price' => (float) $v['price'], 'cost_price' => (float) $v['cost_price'], 'qty' => $qty, 'line_total' => $line];
        }
        $discount = isset($b['discount']) && is_numeric($b['discount']) ? max(0, min((float) $b['discount'], $subtotal)) : 0;
        if ($fee === null) $fee = shipping_fee($settings, $zone, $subtotal - $discount);

        $user = one('SELECT id FROM users WHERE phone = ? LIMIT 1', [$phone]);
        if (!$user) $user = ['id' => insert('users', ['name' => mb_substr($name, 0, 120), 'email' => txt($b['email'] ?? '') ?: null, 'phone' => $phone, 'password_hash' => null, 'role' => 'customer', 'status' => 'active', 'created_at' => now()])];
        $oid = insert('orders', [
            'order_number' => 'TMP-' . bin2hex(random_bytes(6)), 'user_id' => $user['id'],
            'customer_name' => mb_substr($name, 0, 120), 'phone' => $phone, 'email' => txt($b['email'] ?? '') ?: null,
            'shipping_zone' => $zone, 'city' => mb_substr(txt($b['city'] ?? ''), 0, 80), 'area' => mb_substr(txt($b['area'] ?? ''), 0, 120), 'address_line' => mb_substr($addr, 0, 500),
            'subtotal' => $subtotal, 'discount' => $discount, 'shipping_fee' => $fee, 'total' => $subtotal - $discount + $fee, 'coupon_code' => null,
            'payment_method' => $method, 'payment_status' => $pay, 'transaction_id' => $txid !== '' ? mb_substr($txid, 0, 80) : null,
            'status' => $status, 'notes' => mb_substr(txt($b['notes'] ?? ''), 0, 1000), 'stock_restored' => 0, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $number = 'BGM-' . gmdate('ym') . '-' . (1000 + $oid);
        q('UPDATE orders SET order_number = ? WHERE id = ?', [$number, $oid]);
        foreach ($items as $i) {
            insert('order_items', [...$i, 'order_id' => $oid]);
            stock_move($i['variant_id'], 'sale', -$i['qty'], $number, 'Manual order', $u);
            q('UPDATE products SET sold_count = sold_count + ? WHERE id = ?', [$i['qty'], $i['product_id']]);
        }
        insert('order_status_history', ['order_id' => $oid, 'status' => $status, 'note' => mb_substr('ম্যানুয়াল অর্ডার' . ($source !== '' ? " ($source)" : '') . ' — ' . $u['name'], 0, 500), 'user_id' => $u['id'], 'created_at' => now()]);
        $pdo->commit();
    } catch (Throwable $ex) { $pdo->rollBack(); throw $ex; }
    return load_order($oid);
}

/**
 * Edit an open order. pending/confirmed/processing: everything. shipped: contact, address, delivery and discount only
 * (the dates already left the warehouse, so quantities are locked). Delivered / cancelled / returned: read-only.
 * Quantity changes move stock (sale/return) and sold_count, and every edit is written to the order timeline.
 */
function edit_order(int $id, array $b, array $u): array {
    $pdo = db(); $pdo->beginTransaction();
    try {
        $o = one('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$id]);
        if (!$o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404);
        if (!in_array($o['status'], ['pending', 'confirmed', 'processing', 'shipped'], true)) throw new ApiError('ডেলিভারড, বাতিল বা রিটার্ন হওয়া অর্ডার এডিট করা যায় না', 422);
        $locked = $o['status'] === 'shipped';

        $e = [];
        $name = txt($b['customer_name'] ?? $o['customer_name']);
        $phone = normalize_phone($b['phone'] ?? $o['phone']);
        $addr = txt($b['address_line'] ?? $o['address_line']);
        $zone = txt($b['shipping_zone'] ?? $o['shipping_zone']);
        $fee = array_key_exists('shipping_fee', $b) && is_numeric($b['shipping_fee']) ? (float) $b['shipping_fee'] : (float) $o['shipping_fee'];
        if ($name === '') $e['customer_name'] = 'নাম লিখুন';
        if (!valid_phone($phone)) $e['phone'] = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
        if ($addr === '') $e['address_line'] = 'পূর্ণ ঠিকানা লিখুন';
        if (!in_array($zone, ['inside', 'outside'], true)) $e['shipping_zone'] = 'ডেলিভারি এলাকা বেছে নিন';
        if ($fee < 0 || $fee > 100000) $e['shipping_fee'] = 'ডেলিভারি চার্জ সঠিক দিন';

        // quantities wanted: variant_id => qty
        $old = [];
        foreach (all('SELECT * FROM order_items WHERE order_id = ?', [$id]) as $i) $old[(int) $i['variant_id']] = $i;
        $want = [];
        if (isset($b['items']) && is_array($b['items'])) {
            foreach ($b['items'] as $it) {
                $vid = (int) ($it['variant_id'] ?? 0); $qty = (int) ($it['qty'] ?? 0);
                if ($vid <= 0 || $qty < 1 || $qty > 9999) { $e['items'] = 'প্রতিটি পণ্যের পরিমাণ কমপক্ষে ১ হতে হবে'; break; }
                $want[$vid] = ($want[$vid] ?? 0) + $qty;
            }
        } else { foreach ($old as $vid => $i) $want[$vid] = (int) $i['qty']; }
        if (!$want && !isset($e['items'])) $e['items'] = 'অর্ডারে কমপক্ষে একটি পণ্য রাখুন';
        if ($locked && !isset($e['items'])) {
            $same = count($want) === count($old);
            foreach ($old as $vid => $i) if (($want[$vid] ?? -1) !== (int) $i['qty']) $same = false;
            if (!$same) throw new ApiError('শিপ হয়ে গেছে — পণ্য বা পরিমাণ বদলানো যাবে না', 422);
        }
        if ($e) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, $e);

        $ref = $o['order_number']; $log = [];
        foreach ($want as $vid => $qty) {
            if (isset($old[$vid])) {
                $d = $qty - (int) $old[$vid]['qty'];
                if ($d === 0) continue;
                if ($vid && one('SELECT 1 FROM product_variants WHERE id = ?', [$vid])) {
                    if ($d > 0) {
                        $st = (int) val('SELECT stock FROM product_variants WHERE id = ? FOR UPDATE', [$vid]);
                        if ($st < $d) throw new ApiError("{$old[$vid]['product_name']} ({$old[$vid]['variant_label']}) — স্টকে আছে মাত্র {$st}টি", 409);
                    }
                    stock_move($vid, $d > 0 ? 'sale' : 'return', -$d, $ref, 'Order edited', $u);
                }
                q('UPDATE order_items SET qty = ?, line_total = unit_price * ? WHERE id = ?', [$qty, $qty, $old[$vid]['id']]);
                if ($old[$vid]['product_id']) q('UPDATE products SET sold_count = GREATEST(sold_count + ?, 0) WHERE id = ?', [$d, $old[$vid]['product_id']]);
                $log[] = "{$old[$vid]['product_name']} {$old[$vid]['qty']}→{$qty}";
            } else {
                $v = one('SELECT v.*, p.name AS pname, p.images, p.is_active AS p_active FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id = ? FOR UPDATE', [$vid]);
                if (!$v || !(int) $v['p_active'] || !(int) $v['is_active']) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না', 409);
                if ((int) $v['stock'] < $qty) throw new ApiError("{$v['pname']} ({$v['label']}) — স্টকে আছে মাত্র {$v['stock']}টি", 409);
                insert('order_items', ['order_id' => $id, 'product_id' => (int) $v['product_id'], 'variant_id' => $vid, 'product_name' => $v['pname'], 'variant_label' => $v['label'], 'sku' => $v['sku'], 'image' => (json_decode($v['images'] ?: '[]', true)[0] ?? null), 'unit_price' => (float) $v['price'], 'cost_price' => (float) $v['cost_price'], 'qty' => $qty, 'line_total' => (float) $v['price'] * $qty]);
                stock_move($vid, 'sale', -$qty, $ref, 'Order edited', $u);
                q('UPDATE products SET sold_count = sold_count + ? WHERE id = ?', [$qty, $v['product_id']]);
                $log[] = "+ {$v['pname']} ×{$qty}";
            }
        }
        foreach ($old as $vid => $i) {
            if (isset($want[$vid])) continue;
            if ($vid && one('SELECT 1 FROM product_variants WHERE id = ?', [$vid])) stock_move($vid, 'return', (int) $i['qty'], $ref, 'Order edited', $u);
            if ($i['product_id']) q('UPDATE products SET sold_count = GREATEST(sold_count - ?, 0) WHERE id = ?', [(int) $i['qty'], $i['product_id']]);
            q('DELETE FROM order_items WHERE id = ?', [$i['id']]);
            $log[] = "− {$i['product_name']}";
        }

        $subtotal = (float) val('SELECT COALESCE(SUM(line_total),0) FROM order_items WHERE order_id = ?', [$id]);
        $discount = array_key_exists('discount', $b) && is_numeric($b['discount']) ? (float) $b['discount'] : (float) $o['discount'];
        $discount = max(0, min($discount, $subtotal));
        if ($fee != (float) $o['shipping_fee']) $log[] = 'ডেলিভারি ৳' . (float) $o['shipping_fee'] . '→৳' . $fee;
        if ($discount != (float) $o['discount']) $log[] = 'ছাড় ৳' . (float) $o['discount'] . '→৳' . $discount;
        if ($phone !== $o['phone']) $log[] = 'ফোন ' . $o['phone'] . '→' . $phone;
        if ($addr !== $o['address_line'] || txt($b['area'] ?? $o['area']) !== (string) $o['area'] || txt($b['city'] ?? $o['city']) !== (string) $o['city'] || $zone !== $o['shipping_zone']) $log[] = 'ঠিকানা/এলাকা বদলানো হয়েছে';
        if ($name !== $o['customer_name']) $log[] = 'নাম বদলানো হয়েছে';

        update('orders', $id, [
            'customer_name' => mb_substr($name, 0, 120), 'phone' => $phone, 'email' => txt($b['email'] ?? $o['email']) ?: null,
            'shipping_zone' => $zone, 'city' => mb_substr(txt($b['city'] ?? $o['city']), 0, 80), 'area' => mb_substr(txt($b['area'] ?? $o['area']), 0, 120), 'address_line' => mb_substr($addr, 0, 500),
            'subtotal' => $subtotal, 'discount' => $discount, 'shipping_fee' => $fee, 'total' => $subtotal - $discount + $fee,
            'notes' => mb_substr(txt($b['notes'] ?? $o['notes']), 0, 1000), 'updated_at' => now(),
        ]);
        if ($log) insert('order_status_history', ['order_id' => $id, 'status' => $o['status'], 'note' => mb_substr('এডিট: ' . implode('; ', $log), 0, 500), 'user_id' => $u['id'], 'created_at' => now()]);
        $pdo->commit();
    } catch (Throwable $ex) { $pdo->rollBack(); throw $ex; }
    return load_order($id);
}

function inventory_rows(string $search, string $status): array {
    $rows = all('SELECT v.id AS variant_id, p.id AS product_id, p.name AS product_name, p.images, v.label, v.sku, v.stock, v.reorder_level, v.cost_price, v.price FROM product_variants v JOIN products p ON p.id = v.product_id ORDER BY p.id, v.weight_g');
    $out = [];
    foreach ($rows as $r) {
        $r = shape_variant($r); $r['variant_id'] = (int) $r['variant_id']; $r['product_id'] = (int) $r['product_id'];
        $r['image'] = json_decode($r['images'] ?: '[]', true)[0] ?? null; unset($r['images']);
        $r['status'] = $r['stock'] <= 0 ? 'out' : ($r['stock'] <= $r['reorder_level'] ? 'low' : 'ok');
        if ($search && stripos($r['product_name'] . ' ' . $r['sku'], $search) === false) continue;
        if ($status && $r['status'] !== $status) continue;
        $out[] = $r;
    }
    return $out;
}

function save_product(?int $id, array $b, array $u): array {
    if (!trim((string) ($b['name'] ?? ''))) throw new ApiError('পণ্যের নাম দিন', 422, ['name' => 'Required']);
    if (empty($b['category_id'])) throw new ApiError('ক্যাটাগরি বেছে নিন', 422);
    $variants = $b['variants'] ?? [];
    if (!$variants) throw new ApiError('কমপক্ষে একটি ভ্যারিয়েন্ট দিন', 422);
    $row = pick($b, ['name', 'name_en', 'category_id', 'origin', 'origin_city', 'grade', 'texture', 'sweetness', 'size', 'badge', 'short_description', 'description', 'storage', 'is_featured', 'is_active', 'meta_title', 'meta_description']);
    $row['slug'] = slugify(trim((string) ($b['slug'] ?? '')) ?: (string) ($b['name_en'] ?? '') ?: (string) $b['name']);
    if (one('SELECT id FROM products WHERE slug = ? AND id <> ?', [$row['slug'], $id ?? 0])) $row['slug'] .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    $row['images'] = json_encode(array_values(array_filter((array) ($b['images'] ?? []), 'is_string')), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $row['benefits'] = json_encode(array_values((array) ($b['benefits'] ?? [])), JSON_UNESCAPED_UNICODE);
    $row['updated_at'] = now();
    $skus = [];
    foreach ($variants as $v) {
        $sku = trim((string) ($v['sku'] ?? ''));
        if (!$sku || !trim((string) ($v['label'] ?? '')) || !is_numeric($v['price'] ?? null)) throw new ApiError('প্রতিটি ভ্যারিয়েন্টে লেবেল, SKU ও দাম দিন', 422);
        if (isset($skus[$sku])) throw new ApiError("SKU $sku দুইবার আছে", 422);
        if (one('SELECT id FROM product_variants WHERE sku = ? AND product_id <> ?', [$sku, $id ?? 0])) throw new ApiError("SKU $sku অন্য পণ্যে আছে", 422);
        $skus[$sku] = true;
    }
    $pdo = db(); $pdo->beginTransaction();
    try {
        if ($id) { if (!one('SELECT id FROM products WHERE id = ?', [$id])) throw new ApiError('Not found', 404); update('products', $id, $row); }
        else $id = insert('products', [...$row, 'created_at' => now()]);
        $keep = [];
        foreach ($variants as $v) {
            $vr = ['label' => trim($v['label']), 'weight_g' => (int) ($v['weight_g'] ?? 0), 'sku' => trim($v['sku']), 'price' => (float) $v['price'], 'compare_price' => (float) ($v['compare_price'] ?? 0), 'cost_price' => (float) ($v['cost_price'] ?? 0), 'reorder_level' => (int) ($v['reorder_level'] ?? 10), 'is_active' => (int) ($v['is_active'] ?? 1)];
            $vid = !empty($v['id']) ? (int) val('SELECT id FROM product_variants WHERE id = ? AND product_id = ?', [(int) $v['id'], $id]) : 0;
            if ($vid) update('product_variants', $vid, $vr);
            else {
                $vid = insert('product_variants', [...$vr, 'product_id' => $id, 'stock' => 0]);
                if ((int) ($v['stock'] ?? 0) > 0) stock_move($vid, 'opening', (int) $v['stock'], 'NEW-PRODUCT', 'Initial stock', $u);
            }
            $keep[] = $vid;
        }
        // removed variants: delete if never sold, otherwise deactivate
        foreach (all('SELECT id FROM product_variants WHERE product_id = ? AND id NOT IN (' . implode(',', array_map('intval', $keep)) . ')', [$id]) as $old) {
            if (one('SELECT 1 FROM order_items WHERE variant_id = ? LIMIT 1', [$old['id']])) q('UPDATE product_variants SET is_active = 0 WHERE id = ?', [$old['id']]);
            else q('DELETE FROM product_variants WHERE id = ?', [$old['id']]);
        }
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return hydrate_products([one('SELECT * FROM products WHERE id = ?', [$id])], true)[0];
}

function shape_po(array $po): array {
    foreach (['id', 'supplier_id', 'created_by'] as $k) $po[$k] = $po[$k] === null ? null : (int) $po[$k];
    foreach (['subtotal', 'shipping_cost', 'total'] as $k) $po[$k] = (float) $po[$k];
    $po['supplier'] = one('SELECT id, company, name, phone FROM suppliers WHERE id = ?', [$po['supplier_id']]);
    $po['items'] = array_map(function ($i) { foreach (['id', 'po_id', 'variant_id', 'qty', 'received_qty'] as $k) $i[$k] = (int) $i[$k]; $i['unit_cost'] = (float) $i['unit_cost']; return $i; },
        all('SELECT i.*, p.name AS product_name, v.label, v.sku FROM purchase_order_items i JOIN product_variants v ON v.id = i.variant_id JOIN products p ON p.id = v.product_id WHERE i.po_id = ? ORDER BY i.id', [$po['id']]));
    return $po;
}
function load_po(int $id): array { $po = one('SELECT * FROM purchase_orders WHERE id = ?', [$id]); if (!$po) throw new ApiError('Not found', 404); return shape_po($po); }

function save_po(?int $id, array $b, array $u): array {
    if (empty($b['supplier_id'])) throw new ApiError('সাপ্লায়ার বেছে নিন', 422);
    $items = array_values(array_filter((array) ($b['items'] ?? []), fn($i) => !empty($i['variant_id']) && (int) ($i['qty'] ?? 0) > 0));
    if (!$items) throw new ApiError('কমপক্ষে একটি আইটেম দিন', 422);
    if ($id && val('SELECT status FROM purchase_orders WHERE id = ?', [$id]) === 'received') throw new ApiError('রিসিভ করা PO এডিট করা যাবে না', 422);
    $subtotal = array_sum(array_map(fn($i) => (int) $i['qty'] * (float) $i['unit_cost'], $items));
    $row = ['supplier_id' => (int) $b['supplier_id'], 'status' => in_array($b['status'] ?? '', ['draft', 'ordered'], true) ? $b['status'] : 'draft', 'order_date' => ($b['order_date'] ?? '') ?: null, 'expected_date' => ($b['expected_date'] ?? '') ?: null, 'shipping_cost' => (float) ($b['shipping_cost'] ?? 0), 'subtotal' => $subtotal, 'total' => $subtotal + (float) ($b['shipping_cost'] ?? 0), 'notes' => mb_substr((string) ($b['notes'] ?? ''), 0, 1000)];
    $pdo = db(); $pdo->beginTransaction();
    try {
        if ($id) update('purchase_orders', $id, $row);
        else { $id = insert('purchase_orders', [...$row, 'po_number' => 'TMP-' . bin2hex(random_bytes(4)), 'created_by' => $u['id'], 'created_at' => now()]); q('UPDATE purchase_orders SET po_number = ? WHERE id = ?', ['PO-' . gmdate('Y') . '-' . str_pad((string) $id, 3, '0', STR_PAD_LEFT), $id]); }
        q('DELETE FROM purchase_order_items WHERE po_id = ?', [$id]);
        foreach ($items as $i) insert('purchase_order_items', ['po_id' => $id, 'variant_id' => (int) $i['variant_id'], 'qty' => (int) $i['qty'], 'unit_cost' => (float) $i['unit_cost'], 'received_qty' => 0]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return load_po($id);
}

function receive_po(int $id, array $u): array {
    $pdo = db(); $pdo->beginTransaction();
    try {
        $po = one('SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE', [$id]);
        if (!$po || in_array($po['status'], ['received', 'cancelled'], true)) throw new ApiError('এই PO রিসিভ করা যাবে না', 422);
        foreach (all('SELECT * FROM purchase_order_items WHERE po_id = ?', [$id]) as $i) {
            stock_move((int) $i['variant_id'], 'purchase', (int) $i['qty'], $po['po_number'], 'PO received', $u);
            q('UPDATE purchase_order_items SET received_qty = qty WHERE id = ?', [$i['id']]);
            q('UPDATE product_variants SET cost_price = ? WHERE id = ?', [$i['unit_cost'], $i['variant_id']]);
        }
        q("UPDATE purchase_orders SET status = 'received', received_date = ? WHERE id = ?", [store_today(), $id]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return load_po($id);
}

function report_data(?string $from, ?string $to): array {
    $f = $from && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) ? $from : gmdate('Y-m-d', time() + STORE_UTC_OFFSET - 29 * 86400);
    $t = $to && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) ? $to : store_today();
    $range = store_day_range($f, $t);   // shop-local days, converted to the UTC times stored in the database
    $localDay = 'DATE(DATE_ADD(o.created_at, INTERVAL ' . (STORE_UTC_OFFSET / 3600) . ' HOUR))';
    $valid = "o.created_at BETWEEN ? AND ? AND o.status NOT IN ('cancelled','returned')";
    $sum = one("SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue, COALESCE(SUM(discount),0) AS discounts, COALESCE(SUM(shipping_fee),0) AS shipping FROM orders o WHERE $valid", $range);
    $all = (int) val('SELECT COUNT(*) FROM orders WHERE created_at BETWEEN ? AND ?', $range);
    $cogs = (float) val("SELECT COALESCE(SUM(i.cost_price * i.qty),0) FROM order_items i JOIN orders o ON o.id = i.order_id WHERE $valid", $range);
    $daily = []; foreach (all("SELECT $localDay d, SUM(total) revenue, COUNT(*) orders FROM orders o WHERE $valid GROUP BY d", $range) as $r) $daily[$r['d']] = $r;
    $byDay = [];
    for ($d = strtotime("$f 00:00:00 UTC"); $d <= strtotime("$t 00:00:00 UTC"); $d += 86400) { $k = gmdate('Y-m-d', $d); $byDay[] = ['date' => $k, 'revenue' => (float) ($daily[$k]['revenue'] ?? 0), 'orders' => (int) ($daily[$k]['orders'] ?? 0)]; }
    $byProduct = array_map(fn($r) => ['product_id' => (int) $r['product_id'], 'name' => $r['name'], 'qty' => (int) $r['qty'], 'revenue' => (float) $r['revenue']],
        all("SELECT i.product_id, MAX(i.product_name) name, SUM(i.qty) qty, SUM(i.line_total) revenue FROM order_items i JOIN orders o ON o.id = i.order_id WHERE $valid GROUP BY i.product_id ORDER BY revenue DESC", $range));
    $byCategory = array_map(fn($r) => ['name' => $r['name'] ?? 'অন্যান্য', 'revenue' => (float) $r['revenue']],
        all("SELECT c.name, SUM(i.line_total) revenue FROM order_items i JOIN orders o ON o.id = i.order_id LEFT JOIN products p ON p.id = i.product_id LEFT JOIN categories c ON c.id = p.category_id WHERE $valid GROUP BY c.id, c.name ORDER BY revenue DESC", $range));
    $byPayment = array_map(fn($r) => ['method' => $r['payment_method'], 'total' => (float) $r['total']], all("SELECT payment_method, SUM(total) total FROM orders o WHERE $valid GROUP BY payment_method", $range));
    $statusCounts = []; foreach (all('SELECT status, COUNT(*) c FROM orders WHERE created_at BETWEEN ? AND ? GROUP BY status', $range) as $r) $statusCounts[$r['status']] = (int) $r['c'];
    $inv = one('SELECT COALESCE(SUM(stock * cost_price),0) cost, COALESCE(SUM(stock * price),0) retail, COALESCE(SUM(stock),0) units FROM product_variants WHERE stock > 0');
    $revenue = (float) $sum['revenue']; $orders = (int) $sum['orders'];
    return [
        'summary' => ['revenue' => $revenue, 'orders' => $orders, 'all_orders' => $all, 'aov' => $orders ? round($revenue / $orders) : 0, 'cogs' => $cogs, 'gross_profit' => $revenue - $cogs - (float) $sum['shipping'], 'discounts' => (float) $sum['discounts'], 'cancelled' => $all - $orders],
        'byDay' => $byDay, 'byProduct' => $byProduct, 'byCategory' => $byCategory, 'byPayment' => $byPayment, 'statusCounts' => $statusCounts,
        'inventory' => ['cost' => (float) $inv['cost'], 'retail' => (float) $inv['retail'], 'units' => (int) $inv['units']],
    ];
}

function admin_dashboard(): array {
    $r = report_data(null, null);
    $today = store_day_range(store_today(), store_today());
    $t = one("SELECT COUNT(*) c, COALESCE(SUM(total),0) s FROM orders WHERE created_at BETWEEN ? AND ? AND status <> 'cancelled'", $today);
    $inv = inventory_rows('', '');
    $low = array_values(array_filter($inv, fn($i) => $i['status'] !== 'ok'));
    usort($low, fn($a, $b) => $a['stock'] <=> $b['stock']);
    return [
        'kpis' => [...$r['summary'], 'today_revenue' => (float) $t['s'], 'today_orders' => (int) $t['c'], 'pending' => (int) val("SELECT COUNT(*) FROM orders WHERE status = 'pending'"), 'customers' => (int) val("SELECT COUNT(*) FROM users WHERE role = 'customer'"), 'low_stock' => count(array_filter($inv, fn($i) => $i['status'] === 'low')), 'out_of_stock' => count(array_filter($inv, fn($i) => $i['status'] === 'out'))],
        'byDay' => $r['byDay'], 'topProducts' => array_slice($r['byProduct'], 0, 5), 'statusCounts' => $r['statusCounts'], 'inventory' => $r['inventory'],
        'recentOrders' => shape_orders(all('SELECT * FROM orders ORDER BY id DESC LIMIT 6')),
        'lowStock' => array_slice($low, 0, 8),
        'pendingReviews' => (int) val("SELECT COUNT(*) FROM reviews WHERE status = 'pending'"),
    ];
}

function handle_upload(): array {
    $f = $_FILES['file'] ?? null;
    if (!$f) {   // PHP drops the whole body when it is bigger than post_max_size
        $lim = trim((string) ini_get('post_max_size'));
        throw new ApiError((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0 ? "ছবিটি সার্ভারের সীমার ($lim) চেয়ে বড়। ছোট ছবি দিন।" : 'ফাইল আপলোড হয়নি', 422);
    }
    if ($f['error'] !== UPLOAD_ERR_OK) {
        $why = [UPLOAD_ERR_INI_SIZE => 'ছবিটি সার্ভারের সীমা (' . ini_get('upload_max_filesize') . ') ছাড়িয়ে গেছে। ছোট ছবি দিন।', UPLOAD_ERR_FORM_SIZE => 'ছবিটি অনেক বড়। ছোট ছবি দিন।', UPLOAD_ERR_PARTIAL => 'আপলোড মাঝপথে থেমে গেছে, আবার চেষ্টা করুন।', UPLOAD_ERR_NO_TMP_DIR => 'সার্ভারে temp ফোল্ডার নেই (hosting support কে জানান)।', UPLOAD_ERR_CANT_WRITE => 'সার্ভারে ফাইল লেখা যাচ্ছে না (hosting support কে জানান)।'][$f['error']] ?? 'ফাইল আপলোড হয়নি';
        throw new ApiError($why, 422);
    }
    if ($f['size'] > (int) cfg('max_upload_mb', 3) * 1024 * 1024) throw new ApiError('ছবির সাইজ ' . cfg('max_upload_mb', 3) . 'MB এর কম হতে হবে', 422);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
    if (!$ext || !@getimagesize($f['tmp_name'])) throw new ApiError('শুধু JPG, PNG বা WEBP ছবি দিন', 422);
    $sub = gmdate('Y/m');
    $dir = rtrim(cfg('upload_dir'), '/') . '/' . $sub;
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new ApiError('Upload folder তৈরি করা যায়নি', 500);
    $name = bin2hex(random_bytes(8)) . '.' . $ext;
    if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) throw new ApiError('ফাইল সেভ হয়নি', 500);
    return ['url' => rtrim(cfg('upload_url'), '/') . "/$sub/$name"];
}
