// Generates database/seed.sql (production catalog) and database/demo-data.sql (fake orders for testing)
// from src/data/seed.js so the demo site and MySQL always match.
// Usage: node scripts/generate-sql.mjs "<admin-password-hash>"
import { writeFileSync } from 'node:fs'
import * as S from '../src/data/seed.js'

const adminHash = process.argv[2]
if (!adminHash?.startsWith('$2y$')) { console.error('Pass a PHP password_hash() as first arg'); process.exit(1) }
const esc = (v) => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
const row = (vals) => `(${vals.map(esc).join(', ')})`
const ins = (table, cols, rows) => rows.length ? `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n  ${rows.map(row).join(',\n  ')};\n\n` : ''
const dt = (d) => new Date(d).toISOString().slice(0, 19).replace('T', ' ')
const NOW = '2026-12-01 00:00:00'

let seed = `-- Barakah Global Mart — production seed (catalog, suppliers, coupons, settings, admin)\n-- Ratings, sold counts and reviews start at zero: they fill up from real customers.\nSET NAMES utf8mb4;\n\n`
seed += ins('categories', ['id', 'name', 'name_en', 'slug', 'description', 'image', 'sort_order', 'is_active'], S.categories.map((c) => [c.id, c.name, c.name_en, c.slug, c.description, c.image, c.sort_order, c.is_active]))
seed += ins('products', ['id', 'category_id', 'name', 'name_en', 'slug', 'origin', 'origin_city', 'grade', 'texture', 'sweetness', 'size', 'badge', 'short_description', 'description', 'benefits', 'storage', 'images', 'is_featured', 'is_active', 'rating_avg', 'rating_count', 'sold_count', 'created_at', 'updated_at'],
  S.products.map((p) => [p.id, p.category_id, p.name, p.name_en, p.slug, p.origin, p.origin_city, p.grade, p.texture, p.sweetness, p.size, p.badge, p.short_description, p.description, JSON.stringify(p.benefits), p.storage, JSON.stringify(p.images), p.is_featured, p.is_active, 0, 0, 0, NOW, NOW]))
const variants = S.products.flatMap((p) => p.variants.map((v) => ({ ...v, product_id: p.id })))
seed += ins('product_variants', ['id', 'product_id', 'label', 'weight_g', 'sku', 'price', 'compare_price', 'cost_price', 'stock', 'reorder_level', 'is_active'], variants.map((v) => [v.id, v.product_id, v.label, v.weight_g, v.sku, v.price, v.compare_price, v.cost_price, v.stock, v.reorder_level, v.is_active]))
seed += ins('stock_movements', ['variant_id', 'type', 'qty', 'balance_after', 'reference', 'note', 'created_at'], variants.map((v) => [v.id, 'opening', v.stock, v.stock, 'OPENING', 'Opening stock (edit in Inventory)', NOW]))
seed += ins('suppliers', ['id', 'name', 'company', 'phone', 'email', 'country', 'address', 'notes', 'is_active', 'created_at'], S.suppliers.map((s) => [s.id, s.name, s.company, s.phone, s.email || null, s.country, s.address, s.notes, s.is_active, NOW]))
seed += ins('coupons', ['code', 'type', 'value', 'min_order', 'max_discount', 'usage_limit', 'used_count', 'starts_at', 'expires_at', 'is_active'], S.coupons.map((c) => [c.code, c.type, c.value, c.min_order, c.max_discount, c.usage_limit, 0, c.starts_at, c.expires_at, c.is_active]))
seed += ins('settings', ['`key`', '`value`'], Object.entries(S.settings).map(([k, v]) => [k, String(v)]))
seed += `-- Admin login: admin@barakahglobalmart.com / Barakah@2026  (CHANGE THIS PASSWORD right after first login: Account > Profile)\n`
seed += ins('users', ['id', 'name', 'email', 'phone', 'password_hash', 'role', 'status', 'created_at'], [[1, 'Admin', 'admin@barakahglobalmart.com', '01958353805', adminHash, 'admin', 'active', NOW]])
seed += `ALTER TABLE users AUTO_INCREMENT = 100;\nALTER TABLE product_variants AUTO_INCREMENT = 1000;\n`
writeFileSync('database/seed.sql', seed)

// ---------- demo data (testing only) ----------
const orders = S.buildOrders()
const customers = S.users.filter((u) => u.role === 'customer' && u.id >= 10)
let demo = `-- DEMO / TEST DATA ONLY — fake customers, orders and reviews to try the admin panel.\n-- Do NOT import on the live store, or delete these rows before launch:\n--   DELETE FROM orders; DELETE FROM reviews; DELETE FROM users WHERE id BETWEEN 10 AND 99;\nSET NAMES utf8mb4;\n\n`
demo += ins('users', ['id', 'name', 'email', 'phone', 'password_hash', 'role', 'status', 'created_at'], customers.map((u) => [u.id, u.name, u.email, u.phone, null, 'customer', 'active', dt(u.created_at)]))
const demoOrders = orders.filter((o) => o.user_id >= 10)
demo += ins('orders', ['id', 'order_number', 'user_id', 'customer_name', 'phone', 'email', 'shipping_zone', 'city', 'area', 'address_line', 'subtotal', 'discount', 'shipping_fee', 'total', 'coupon_code', 'payment_method', 'payment_status', 'transaction_id', 'status', 'notes', 'stock_restored', 'created_at', 'updated_at'],
  demoOrders.map((o) => [o.id, o.order_number, o.user_id, o.customer_name, o.phone, o.email, o.shipping_zone, o.city, o.area, o.address_line, o.subtotal, o.discount, o.shipping_fee, o.total, o.coupon_code, o.payment_method, o.payment_status, o.transaction_id, o.status, o.notes, o.stock_restored, dt(o.created_at), dt(o.updated_at)]))
demo += ins('order_items', ['order_id', 'product_id', 'variant_id', 'product_name', 'variant_label', 'sku', 'image', 'unit_price', 'cost_price', 'qty', 'line_total'],
  demoOrders.flatMap((o) => o.items.map((i) => [o.id, i.product_id, i.variant_id, i.product_name, i.variant_label, i.sku, i.image, i.unit_price, i.cost_price, i.qty, i.line_total])))
demo += ins('order_status_history', ['order_id', 'status', 'note', 'created_at'], demoOrders.flatMap((o) => o.history.map((h) => [o.id, h.status, h.note, dt(h.created_at)])))
demo += ins('reviews', ['product_id', 'user_id', 'name', 'rating', 'comment', 'status', 'created_at'], S.reviews.filter((r) => r.user_id >= 10).map((r) => [r.product_id, r.user_id, r.name, r.rating, r.comment, r.status, dt(r.created_at)]))
demo += `UPDATE products p SET rating_avg = COALESCE((SELECT ROUND(AVG(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved'), 0), rating_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved');\n`
writeFileSync('database/demo-data.sql', demo)
console.log('seed.sql + demo-data.sql written:', S.products.length, 'products,', variants.length, 'variants,', demoOrders.length, 'demo orders')
