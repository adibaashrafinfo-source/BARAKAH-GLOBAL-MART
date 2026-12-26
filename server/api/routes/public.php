<?php
// Public storefront + customer account endpoints.
declare(strict_types=1);

function public_routes(string $m, array $s): void {
    $r = implode('/', array_slice($s, 0, 2));
    $id = $s[2] ?? ($s[1] ?? null);

    /* ---------- sitemap (public_html/.htaccess rewrites /sitemap.xml here) ---------- */
    if ($m === 'GET' && ($s[0] ?? '') === 'sitemap.xml') {
        $site = rtrim((string) cfg('site_url', 'https://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')), '/');
        $urls = [['/', '1.0', null], ['/shop', '0.9', null], ['/about', '0.5', null], ['/contact', '0.5', null], ['/faq', '0.5', null], ['/track-order', '0.3', null]];
        foreach (['delivery-policy', 'return-policy', 'privacy-policy', 'terms'] as $pg) $urls[] = ["/page/$pg", '0.3', null];
        foreach (all('SELECT slug FROM categories WHERE is_active = 1 ORDER BY sort_order') as $c) $urls[] = ['/category/' . $c['slug'], '0.8', null];
        foreach (all('SELECT slug, updated_at FROM products WHERE is_active = 1 ORDER BY id') as $p) $urls[] = ['/product/' . $p['slug'], '0.9', substr((string) $p['updated_at'], 0, 10)];
        header('Content-Type: application/xml; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        foreach ($urls as [$u, $pr, $lm]) echo '  <url><loc>' . htmlspecialchars($site . $u, ENT_XML1) . '</loc>' . ($lm ? "<lastmod>$lm</lastmod>" : '') . "<priority>$pr</priority></url>\n";
        echo "</urlset>\n";
        exit;
    }

    /* ---------- auth ---------- */
    if ($m === 'POST' && $r === 'auth/login') {
        $b = body();
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';
        q('DELETE FROM login_attempts WHERE attempted_at < ?', [gmdate('Y-m-d H:i:s', time() - 900)]);
        if ((int) val('SELECT COUNT(*) FROM login_attempts WHERE ip = ?', [$ip]) >= 10) throw new ApiError('অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।', 429);
        $login = trim((string) ($b['email'] ?? ''));
        $u = one('SELECT * FROM users WHERE (LOWER(email) = LOWER(?) OR phone = ?) AND password_hash IS NOT NULL LIMIT 1', [$login, normalize_phone($login)]);
        if (!$u || !password_verify((string) ($b['password'] ?? ''), $u['password_hash'])) {
            insert('login_attempts', ['ip' => $ip, 'attempted_at' => now()]);
            throw new ApiError('ইমেইল/ফোন অথবা পাসওয়ার্ড ভুল', 401);
        }
        if ($u['status'] !== 'active') throw new ApiError('এই অ্যাকাউন্টটি বন্ধ আছে', 403);
        q('DELETE FROM login_attempts WHERE ip = ?', [$ip]);
        json(['token' => make_token((int) $u['id']), 'user' => public_user($u)]);
    }
    if ($m === 'POST' && $r === 'auth/register') {
        $b = body(); $e = [];
        $phone = normalize_phone($b['phone'] ?? '');
        $email = trim((string) ($b['email'] ?? ''));
        if (!trim((string) ($b['name'] ?? ''))) $e['name'] = 'নাম লিখুন';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $e['email'] = 'সঠিক ইমেইল দিন';
        if (!valid_phone($phone)) $e['phone'] = 'সঠিক মোবাইল নম্বর দিন';
        elseif (one('SELECT id FROM users WHERE phone = ? AND password_hash IS NOT NULL', [$phone])) $e['phone'] = 'এই নম্বর দিয়ে আগেই অ্যাকাউন্ট আছে। লগইন করুন।';
        if (strlen((string) ($b['password'] ?? '')) < 6) $e['password'] = 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন';
        if (one('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [$email])) $e['email'] = 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে';
        if ($e) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, $e);
        $hash = password_hash($b['password'], PASSWORD_DEFAULT);
        $guest = one('SELECT id FROM users WHERE phone = ? AND password_hash IS NULL', [$phone]);
        if ($guest) { update('users', (int) $guest['id'], ['name' => trim($b['name']), 'email' => $email, 'password_hash' => $hash]); $uid = (int) $guest['id']; }
        else $uid = insert('users', ['name' => trim($b['name']), 'email' => $email, 'phone' => $phone, 'password_hash' => $hash, 'role' => 'customer', 'status' => 'active', 'created_at' => now()]);
        json(['token' => make_token($uid), 'user' => public_user(one('SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?', [$uid]))]);
    }
    if ($m === 'GET' && $r === 'auth/me') json(public_user(require_user()));
    if ($m === 'PUT' && $r === 'auth/profile') {
        $u = require_user(); $b = body(); $row = [];
        if (!empty($b['name'])) $row['name'] = trim($b['name']);
        if (!empty($b['phone'])) {
            // A phone number links guest orders to an account, so it must be valid and not belong to anyone else.
            $phone = normalize_phone((string) $b['phone']);
            if (!valid_phone($phone)) throw new ApiError('সঠিক মোবাইল নম্বর দিন', 422, ['phone' => 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)']);
            if ($phone !== (string) $u['phone'] && one('SELECT id FROM users WHERE phone = ? AND id <> ?', [$phone, $u['id']])) throw new ApiError('এই নম্বর অন্য অ্যাকাউন্টে আছে', 422, ['phone' => 'ব্যবহৃত নম্বর']);
            $row['phone'] = $phone;
        }
        if (!empty($b['email'])) {
            if (!filter_var(trim((string) $b['email']), FILTER_VALIDATE_EMAIL)) throw new ApiError('সঠিক ইমেইল দিন', 422, ['email' => 'সঠিক ইমেইল দিন']);
            if (one('SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id <> ?', [$b['email'], $u['id']])) throw new ApiError('এই ইমেইল অন্য অ্যাকাউন্টে আছে', 422, ['email' => 'ব্যবহৃত ইমেইল']);
            $row['email'] = trim($b['email']);
        }
        if (!empty($b['new_password'])) {
            $hash = val('SELECT password_hash FROM users WHERE id = ?', [$u['id']]);
            if (!$hash || !password_verify((string) ($b['current_password'] ?? ''), $hash)) throw new ApiError('বর্তমান পাসওয়ার্ড ভুল', 422, ['current_password' => 'ভুল পাসওয়ার্ড']);
            if (strlen($b['new_password']) < 6) throw new ApiError('কমপক্ষে ৬ অক্ষর', 422, ['new_password' => 'কমপক্ষে ৬ অক্ষর']);
            $row['password_hash'] = password_hash($b['new_password'], PASSWORD_DEFAULT);
        }
        update('users', (int) $u['id'], $row);
        json(public_user(one('SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?', [$u['id']])));
    }

    /* ---------- catalog ---------- */
    if ($m === 'GET' && $s[0] === 'products' && isset($s[1])) {
        $p = one('SELECT * FROM products WHERE (slug = ? OR id = ?) AND is_active = 1', [$s[1], ctype_digit($s[1]) ? (int) $s[1] : 0]);
        // Renamed product: old and new links both work, whether or not update-remove-jashore.sql has been run yet.
        $renamed = ['deshi-khejur-jashore' => 'deshi-khejur-seasonal', 'deshi-khejur-seasonal' => 'deshi-khejur-jashore'];
        if (!$p && isset($renamed[$s[1]])) $p = one('SELECT * FROM products WHERE slug = ? AND is_active = 1', [$renamed[$s[1]]]);
        if (!$p) throw new ApiError('পণ্যটি পাওয়া যায়নি', 404);
        [$p] = hydrate_products([$p]);
        $related = hydrate_products(all('SELECT * FROM products WHERE id <> ? AND is_active = 1 AND (category_id = ? OR texture = ?) ORDER BY sold_count DESC LIMIT 4', [$p['id'], $p['category_id'], $p['texture']]));
        $reviews = all("SELECT id, product_id, name, " . review_photo_col() . " rating, comment, created_at FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY id DESC LIMIT 50", [$p['id']]);
        foreach ($reviews as &$rv) { $rv['rating'] = (int) $rv['rating']; $rv['created_at'] = iso($rv['created_at']); }
        json(['product' => $p, 'related' => $related, 'reviews' => $reviews]);
    }
    if ($m === 'GET' && $s[0] === 'products') json(product_search(false));
    if ($m === 'GET' && $s[0] === 'categories') {
        $rows = all('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order, c.id');
        json(array_map(fn($c) => [...$c, 'id' => (int) $c['id'], 'product_count' => (int) $c['product_count'], 'sort_order' => (int) $c['sort_order'], 'is_active' => (int) $c['is_active']], $rows));
    }
    if ($m === 'GET' && $s[0] === 'settings') json(settings_all());

    /* ---------- shop ---------- */
    if ($m === 'POST' && $r === 'coupons/validate') {
        $b = body();
        $c = one('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)', [trim((string) ($b['code'] ?? ''))]);
        [$ok, $d, $msg] = coupon_discount($c, (float) ($b['subtotal'] ?? 0));
        if (!$ok) throw new ApiError($msg, 422);
        json(['code' => $c['code'], 'discount' => $d, 'type' => $c['type'], 'value' => (float) $c['value']]);
    }
    if ($m === 'POST' && $s[0] === 'orders' && !isset($s[1])) json(place_order(body()), 201);
    if ($m === 'GET' && $r === 'orders/track') {
        $o = one('SELECT id FROM orders WHERE UPPER(order_number) = UPPER(?) AND phone = ?', [trim((string) ($_GET['order_number'] ?? '')), normalize_phone($_GET['phone'] ?? '')]);
        if (!$o) throw new ApiError('এই অর্ডার নম্বর ও ফোন নম্বরে কোনো অর্ডার পাওয়া যায়নি', 404);
        json(load_order((int) $o['id']));
    }
    if ($m === 'POST' && $s[0] === 'newsletter') {
        $email = trim((string) (body()['email'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new ApiError('সঠিক ইমেইল দিন', 422);
        q('INSERT IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)', [$email, now()]);
        json(['ok' => true]);
    }
    if ($m === 'GET' && $r === 'reviews/latest') {
        $rows = all("SELECT r.id, r.product_id, r.name, " . review_photo_col('r.') . " r.rating, r.comment, r.created_at, p.name AS product_name, p.slug AS product_slug FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.status = 'approved' AND r.rating >= 4 ORDER BY r.id DESC LIMIT 3");
        foreach ($rows as &$rv) { $rv['id'] = (int) $rv['id']; $rv['rating'] = (int) $rv['rating']; $rv['created_at'] = iso($rv['created_at']); }
        json($rows);
    }
    if ($m === 'POST' && $r === 'reviews/upload') json(handle_review_photo());
    if ($m === 'POST' && $s[0] === 'reviews') {
        $b = body(); $u = current_user();
        $photo = txt($b['photo'] ?? '');
        if ($photo !== '') {
            $base = rtrim(cfg('upload_url'), '/') . '/reviews/';
            if (strpos($photo, $base) !== 0 || strpos($photo, '..') !== false || !preg_match('#^[A-Za-z0-9/_.:-]+$#', $photo)) throw new ApiError('ছবিটি সঠিক নয়, আবার আপলোড করুন', 422);
        }
        $rating = (int) ($b['rating'] ?? 0);
        if ($rating < 1 || $rating > 5 || txt($b['comment'] ?? '') === '') throw new ApiError('রেটিং ও মন্তব্য দিন', 422);
        if (!one('SELECT id FROM products WHERE id = ?', [(int) (is_scalar($b['product_id'] ?? 0) ? ($b['product_id'] ?? 0) : 0)])) throw new ApiError('পণ্য পাওয়া যায়নি', 404);
        $row = ['product_id' => (int) $b['product_id'], 'user_id' => $u['id'] ?? null, 'name' => mb_substr(txt($b['name'] ?? '') ?: ($u['name'] ?? 'গ্রাহক'), 0, 120), 'rating' => $rating, 'comment' => mb_substr(txt($b['comment']), 0, 2000), 'status' => 'pending', 'created_at' => now()];
        if ($photo !== '' && review_photo_ready()) $row['photo'] = $photo;
        $id = insert('reviews', $row);
        json(['id' => $id, 'status' => 'pending'], 201);
    }
    if ($m === 'POST' && $s[0] === 'contact') {
        $b = body();
        if (!trim((string) ($b['name'] ?? '')) || !trim((string) ($b['message'] ?? ''))) throw new ApiError('নাম ও বার্তা লিখুন', 422);
        insert('contact_messages', ['name' => mb_substr(trim($b['name']), 0, 120), 'phone' => mb_substr((string) ($b['phone'] ?? ''), 0, 30), 'message' => mb_substr(trim($b['message']), 0, 3000), 'created_at' => now()]);
        json(['ok' => true]);
    }

    /* ---------- my account ---------- */
    if ($s[0] === 'my') {
        $u = require_user(); $uid = (int) $u['id'];
        $res = $s[1] ?? ''; $rid = isset($s[2]) ? (int) $s[2] : null;
        if ($res === 'orders' && $m === 'GET') {
            if ($rid) { $o = one('SELECT id FROM orders WHERE id = ? AND user_id = ?', [$rid, $uid]); if (!$o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404); json(load_order($rid)); }
            json(shape_orders(all('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [$uid])));
        }
        if ($res === 'addresses') {
            $list = fn() => array_map(fn($a) => [...$a, 'id' => (int) $a['id'], 'user_id' => (int) $a['user_id'], 'is_default' => (int) $a['is_default']], all('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id', [$uid]));
            if ($m === 'GET') json($list());
            if ($m === 'DELETE' && $rid) { q('DELETE FROM addresses WHERE id = ? AND user_id = ?', [$rid, $uid]); json($list()); }
            if ($m === 'POST' || $m === 'PUT') {
                $b = body();
                if (!trim((string) ($b['name'] ?? '')) || !trim((string) ($b['phone'] ?? '')) || !trim((string) ($b['address_line'] ?? ''))) throw new ApiError('নাম, ফোন ও ঠিকানা দিন', 422);
                $row = pick($b, ['label', 'name', 'phone', 'zone', 'city', 'area', 'address_line', 'is_default']);
                $row['is_default'] = (int) ($row['is_default'] ?? 0);
                $row['zone'] = in_array($row['zone'] ?? '', ['inside', 'outside'], true) ? $row['zone'] : 'inside';
                if ($row['is_default']) q('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [$uid]);
                if ($m === 'PUT' && $rid) { if (!one('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [$rid, $uid])) throw new ApiError('Not found', 404); update('addresses', $rid, $row); }
                else { if (!val('SELECT COUNT(*) FROM addresses WHERE user_id = ?', [$uid])) $row['is_default'] = 1; insert('addresses', [...$row, 'user_id' => $uid]); }
                json($list());
            }
        }
        if ($res === 'wishlist') {
            $ids = fn() => array_map('intval', array_column(all('SELECT product_id FROM wishlists WHERE user_id = ?', [$uid]), 'product_id'));
            if ($m === 'GET' && ($s[2] ?? '') === 'ids') json($ids());
            if ($m === 'GET') json(hydrate_products(all('SELECT p.* FROM products p JOIN wishlists w ON w.product_id = p.id WHERE w.user_id = ? AND p.is_active = 1', [$uid])));
            if ($m === 'POST' && ($s[2] ?? '') === 'toggle') {
                $pid = (int) (body()['product_id'] ?? 0);
                if (one('SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ?', [$uid, $pid])) q('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [$uid, $pid]);
                elseif (one('SELECT id FROM products WHERE id = ?', [$pid])) q('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)', [$uid, $pid]);
                json($ids());
            }
        }
    }
}

/** Product list with filters. $admin = include inactive + cost price. */
function product_search(bool $admin): array {
    [$page, $limit, $offset] = paginate_params();
    $w = $admin ? ['1=1'] : ['p.is_active = 1']; $p = [];
    $g = $_GET;
    if (!empty($g['q'])) { $w[] = '(p.name LIKE ? OR p.name_en LIKE ? OR p.short_description LIKE ? OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.sku LIKE ?))'; $like = '%' . $g['q'] . '%'; array_push($p, $like, $like, $like, $like); }
    if (!empty($g['category'])) {
        $cats = explode(',', $g['category']);
        $w[] = '(p.category_id IN (' . implode(',', array_fill(0, count($cats), '?')) . ') OR c.slug IN (' . implode(',', array_fill(0, count($cats), '?')) . '))';
        array_push($p, ...array_map('intval', $cats), ...$cats);
    }
    foreach (['origin', 'grade', 'texture'] as $f) if (!empty($g[$f])) { $vals = explode(',', $g[$f]); $w[] = "p.$f IN (" . implode(',', array_fill(0, count($vals), '?')) . ')'; array_push($p, ...$vals); }
    $minPrice = '(SELECT MIN(price) FROM product_variants v WHERE v.product_id = p.id)';
    if (!empty($g['min'])) { $w[] = "$minPrice >= ?"; $p[] = (float) $g['min']; }
    if (!empty($g['max'])) { $w[] = "$minPrice <= ?"; $p[] = (float) $g['max']; }
    if (!empty($g['featured'])) $w[] = 'p.is_featured = 1';
    if ($admin && ($g['status'] ?? '') === 'active') $w[] = 'p.is_active = 1';
    if ($admin && ($g['status'] ?? '') === 'inactive') $w[] = 'p.is_active = 0';
    if ($admin && ($g['stock'] ?? '') === 'low') $w[] = 'EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock > 0 AND v.stock <= v.reorder_level)';
    if ($admin && ($g['stock'] ?? '') === 'out') $w[] = 'EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock <= 0)';
    $sorts = ['popular' => 'p.sold_count DESC', 'newest' => 'p.id DESC', 'price_asc' => "$minPrice ASC", 'price_desc' => "$minPrice DESC", 'rating' => 'p.rating_avg DESC'];
    $order = $sorts[$g['sort'] ?? ''] ?? ($admin ? 'p.id DESC' : $sorts['popular']);
    $where = implode(' AND ', $w);
    $total = (int) val("SELECT COUNT(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE $where", $p);
    $rows = all("SELECT p.* FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE $where ORDER BY $order LIMIT $limit OFFSET $offset", $p);
    return ['items' => hydrate_products($rows, $admin), 'total' => $total, 'page' => $page, 'limit' => $limit];
}

/** Checkout. Locks variant rows so two customers can't buy the last unit. */
function place_order(array $b): array {
    $e = [];
    $phone = normalize_phone($b['phone'] ?? '');
    if (!trim((string) ($b['customer_name'] ?? ''))) $e['customer_name'] = 'নাম লিখুন';
    if (!valid_phone($phone)) $e['phone'] = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
    if (!trim((string) ($b['address_line'] ?? ''))) $e['address_line'] = 'পূর্ণ ঠিকানা লিখুন';
    if (!in_array($b['shipping_zone'] ?? '', ['inside', 'outside'], true)) $e['shipping_zone'] = 'ডেলিভারি এলাকা বেছে নিন';
    if (!in_array($b['payment_method'] ?? '', ['cod', 'bkash', 'nagad'], true)) $e['payment_method'] = 'পেমেন্ট পদ্ধতি বেছে নিন';
    if (($b['payment_method'] ?? '') !== 'cod' && !trim((string) ($b['transaction_id'] ?? ''))) $e['transaction_id'] = 'ট্রানজেকশন আইডি দিন';
    if (empty($b['items']) || !is_array($b['items'])) $e['items'] = 'কার্ট খালি';
    if ($e) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, $e);
    $settings = settings_all();
    if (!(int) ($settings[$b['payment_method'] . '_enabled'] ?? 1)) throw new ApiError('এই পেমেন্ট পদ্ধতি এখন চালু নেই', 422);

    $pdo = db(); $pdo->beginTransaction();
    try {
        // The same variant sent on two lines is merged first, so the stock check sees the full quantity (no overselling).
        $wanted = [];
        foreach ($b['items'] as $it) {
            if (!is_array($it)) continue;
            $vid = (int) ($it['variant_id'] ?? 0);
            $wanted[$vid] = ($wanted[$vid] ?? 0) + max(1, (int) ($it['qty'] ?? 1));
        }
        if (!$wanted) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, ['items' => 'কার্ট খালি']);
        $items = []; $subtotal = 0;
        foreach ($wanted as $vid => $qty) {
            $v = one('SELECT v.*, p.name AS pname, p.images, p.is_active AS p_active FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id = ? FOR UPDATE', [$vid]);
            if (!$v || !(int) $v['p_active'] || !(int) $v['is_active']) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট আপডেট করুন।', 409);
            if ((int) $v['stock'] < $qty) throw new ApiError("{$v['pname']} ({$v['label']}) — স্টকে আছে মাত্র {$v['stock']}টি", 409);
            $line = (float) $v['price'] * $qty; $subtotal += $line;
            $items[] = ['product_id' => (int) $v['product_id'], 'variant_id' => (int) $v['id'], 'product_name' => $v['pname'], 'variant_label' => $v['label'], 'sku' => $v['sku'], 'image' => (json_decode($v['images'] ?: '[]', true)[0] ?? null), 'unit_price' => (float) $v['price'], 'cost_price' => (float) $v['cost_price'], 'qty' => $qty, 'line_total' => $line];
        }
        $discount = 0; $coupon = null;
        if (!empty($b['coupon_code'])) {
            $coupon = one('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) FOR UPDATE', [trim($b['coupon_code'])]);
            [$ok, $discount, $msg] = coupon_discount($coupon, $subtotal);
            if (!$ok) throw new ApiError($msg, 422, ['coupon_code' => $msg]);
        }
        $shipping = shipping_fee($settings, $b['shipping_zone'], $subtotal - $discount);

        $user = current_user();
        if (!$user) {
            $user = one('SELECT id FROM users WHERE phone = ? LIMIT 1', [$phone]);
            if (!$user) $user = ['id' => insert('users', ['name' => mb_substr(trim($b['customer_name']), 0, 120), 'email' => trim((string) ($b['email'] ?? '')) ?: null, 'phone' => $phone, 'password_hash' => null, 'role' => 'customer', 'status' => 'active', 'created_at' => now()])];
        }
        $oid = insert('orders', [
            'order_number' => 'TMP-' . bin2hex(random_bytes(6)), 'user_id' => $user['id'],
            'customer_name' => mb_substr(trim($b['customer_name']), 0, 120), 'phone' => $phone, 'email' => trim((string) ($b['email'] ?? '')) ?: null,
            'shipping_zone' => $b['shipping_zone'], 'city' => mb_substr((string) ($b['city'] ?? ''), 0, 80), 'area' => mb_substr((string) ($b['area'] ?? ''), 0, 120), 'address_line' => mb_substr(trim($b['address_line']), 0, 500),
            'subtotal' => $subtotal, 'discount' => $discount, 'shipping_fee' => $shipping, 'total' => $subtotal - $discount + $shipping, 'coupon_code' => $coupon['code'] ?? null,
            'payment_method' => $b['payment_method'], 'payment_status' => 'unpaid', 'transaction_id' => trim((string) ($b['transaction_id'] ?? '')) ?: null,
            'status' => 'pending', 'notes' => mb_substr((string) ($b['notes'] ?? ''), 0, 1000), 'stock_restored' => 0, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $number = 'BGM-' . gmdate('ym') . '-' . (1000 + $oid);
        q('UPDATE orders SET order_number = ? WHERE id = ?', [$number, $oid]);
        foreach ($items as $i) {
            insert('order_items', [...$i, 'order_id' => $oid]);
            stock_move($i['variant_id'], 'sale', -$i['qty'], $number, '', null);
            q('UPDATE products SET sold_count = sold_count + ? WHERE id = ?', [$i['qty'], $i['product_id']]);
        }
        if ($coupon) q('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [$coupon['id']]);
        insert('order_status_history', ['order_id' => $oid, 'status' => 'pending', 'note' => 'অর্ডার গ্রহণ করা হয়েছে', 'user_id' => null, 'created_at' => now()]);
        $pdo->commit();
    } catch (Throwable $ex) { $pdo->rollBack(); throw $ex; }
    return load_order($oid);
}

/** Public review photo upload: small image only, re-encoded with GD when available, throttled per IP. */
function handle_review_photo(): array {
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) throw new ApiError('ছবি আপলোড হয়নি', 422);
    if ($f['size'] > 2 * 1024 * 1024) throw new ApiError('ছবির সাইজ ২MB এর কম হতে হবে', 422);
    $log = sys_get_temp_dir() . '/bgm_rv_' . md5($_SERVER['REMOTE_ADDR'] ?? '') . '.json';
    $hits = array_values(array_filter((array) @json_decode((string) @file_get_contents($log), true), fn ($t) => $t > time() - 3600));
    if (count($hits) >= 8) throw new ApiError('অনেকবার আপলোড হয়েছে, কিছুক্ষণ পর চেষ্টা করুন', 429);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
    $dim = $ext ? @getimagesize($f['tmp_name']) : false;
    if (!$dim) throw new ApiError('শুধু JPG, PNG বা WEBP ছবি দিন', 422);
    if ($dim[0] * $dim[1] > 25_000_000) throw new ApiError('ছবির মাপ অনেক বড়, ছোট ছবি দিন', 422);   // decode would exhaust memory
    $dir = rtrim(cfg('upload_dir'), '/') . '/reviews/' . gmdate('Y/m');
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new ApiError('Upload folder তৈরি করা যায়নি', 500);
    $name = bin2hex(random_bytes(8)) . '.' . $ext; $dest = "$dir/$name";
    $done = false;
    if (function_exists('imagecreatefromstring')) {   // downscale to 480px and re-encode: strips any embedded payload
        $img = @imagecreatefromstring((string) file_get_contents($f['tmp_name']));
        if ($img) {
            $w = imagesx($img); $h = imagesy($img); $k = min(1, 480 / max($w, $h));
            $out = imagescale($img, max(1, (int) round($w * $k)), max(1, (int) round($h * $k)));
            if ($out) {
                $name = bin2hex(random_bytes(8)) . '.jpg'; $dest = "$dir/$name";
                $bg = imagecreatetruecolor(imagesx($out), imagesy($out)); imagefill($bg, 0, 0, imagecolorallocate($bg, 255, 255, 255)); imagecopy($bg, $out, 0, 0, 0, 0, imagesx($out), imagesy($out));
                $done = imagejpeg($bg, $dest, 85);
            }
        }
    }
    if (!$done && !move_uploaded_file($f['tmp_name'], $dest)) throw new ApiError('ফাইল সেভ হয়নি', 500);
    $hits[] = time(); @file_put_contents($log, json_encode($hits));
    return ['url' => rtrim(cfg('upload_url'), '/') . '/reviews/' . gmdate('Y/m') . "/$name"];
}

/** True when reviews.photo exists. Adds the column itself on first use if the DB user may ALTER (so a deploy never breaks reviews before the SQL file is run). */
function review_photo_ready(): bool {
    static $ok = null;
    if ($ok !== null) return $ok;
    try {
        if (one("SHOW COLUMNS FROM reviews LIKE 'photo'")) return $ok = true;
        q('ALTER TABLE reviews ADD COLUMN photo VARCHAR(500) NULL AFTER name');
        return $ok = true;
    } catch (Throwable $e) { return $ok = false; }
}
/** SELECT fragment for the photo column ("photo," / "r.photo," or "NULL AS photo," when missing). */
function review_photo_col(string $alias = ''): string { return review_photo_ready() ? $alias . 'photo,' : 'NULL AS photo,'; }
