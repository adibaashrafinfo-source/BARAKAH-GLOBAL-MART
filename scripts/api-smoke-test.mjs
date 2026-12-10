// API smoke test: 67 checks across public, customer, admin and inventory endpoints.
// ⚠ Creates test orders, products, suppliers and POs. Run ONLY against a test database loaded with schema.sql + seed.sql + demo-data.sql, never against the live store.
// Usage: API=http://localhost:8080/api node scripts/api-smoke-test.mjs
const B = process.env.API || 'http://localhost:8080/api'; let tok = null; const fails = []; let n = 0
async function call(m, p, body, expect = 200, t = tok) {
  n++; const h = {}; if (t) h.Authorization = 'Bearer ' + t
  let b; if (body instanceof FormData) b = body; else if (body) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body) }
  const r = await fetch(B + p, { method: m, headers: h, body: b }); let d; try { d = await r.json() } catch { d = null }
  if (r.status !== expect) fails.push(`${m} ${p} -> ${r.status} (want ${expect}) ${JSON.stringify(d).slice(0, 200)}`)
  return d
}
const pub = async () => {
  await call('GET', '/categories'); await call('GET', '/settings'); await call('GET', '/reviews/latest')
  const p = await call('GET', '/products?category=saudi-premium&sort=price_asc'); const pd = await call('GET', '/products/sukkari-dates-qassim')
  await call('GET', '/products?q=আজওয়া'); await call('GET', '/products/nope', null, 404)
  await call('POST', '/coupons/validate', { code: 'BARAKAH10', subtotal: 2000 }); await call('POST', '/coupons/validate', { code: 'XXX', subtotal: 2000 }, 422)
  return pd
}
// the seed has no coupons, so make the one the order test uses
const setupTok = (await call('POST', '/auth/login', { email: 'admin@barakahglobalmart.com', password: 'Barakah@2026' }))?.token
await call('POST', '/admin/coupons', { code: 'BARAKAH10', type: 'percent', value: 10, min_order: 1000, max_discount: 300, is_active: 1 }, 200, setupTok)
const pd = await pub()
const v = pd?.product?.variants?.[0] ?? pd?.variants?.[0]
if (!v) fails.push('no variant on product: ' + JSON.stringify(pd).slice(0, 300))
// guest order
const before = v.stock
const ord = await call('POST', '/orders', { customer_name: 'Test Buyer', phone: '01711111111', shipping_zone: 'inside', city: 'ঢাকা', area: 'সাভার', address_line: 'Genda', payment_method: 'cod', items: [{ variant_id: v.id, qty: 2 }], coupon_code: 'BARAKAH10' }, 201)
await call('POST', '/orders', { customer_name: 'X', phone: '123', shipping_zone: 'inside', city: 'a', area: 'b', address_line: 'c', payment_method: 'cod', items: [{ variant_id: v.id, qty: 1 }] }, 422)
await call('POST', '/orders', { customer_name: 'X Y', phone: '01711111111', shipping_zone: 'inside', city: 'a', area: 'b', address_line: 'c', payment_method: 'cod', items: [{ variant_id: v.id, qty: 99999 }] }, 409)
const on = ord?.order?.order_number ?? ord?.order_number
await call('GET', `/orders/track?order_number=${on}&phone=01711111111`); await call('GET', `/orders/track?order_number=${on}&phone=01799999999`, null, 404)
// customer register + my
const reg = await call('POST', '/auth/register', { name: 'Test Buyer', email: 'buyer@test.com', phone: '01711111111', password: 'secret123' })
const ct = reg?.token; await call('GET', '/auth/me', null, 200, ct); const mo = await call('GET', '/my/orders', null, 200, ct)
if (!(mo?.items ?? mo)?.length) fails.push('guest order not linked to registered account')
await call('POST', '/my/addresses', { label: 'বাসা', name: 'T B', phone: '01711111111', zone: 'inside', city: 'ঢাকা', area: 'সাভার', address_line: 'Genda', is_default: 1 }, 200, ct)
await call('POST', '/my/wishlist/toggle', { product_id: 1 }, 200, ct); await call('GET', '/my/wishlist', null, 200, ct)
await call('POST', '/reviews', { product_id: pd.product?.id ?? pd.id, rating: 5, comment: 'চমৎকার স্বাদ, আবার কিনব' }, 201, ct)
await call('GET', '/admin/dashboard', null, 403, ct); await call('GET', '/admin/dashboard', null, 401, null)
// admin
const lg = await call('POST', '/auth/login', { email: 'admin@barakahglobalmart.com', password: 'Barakah@2026' }); tok = lg?.token
await call('POST', '/auth/login', { email: 'admin@barakahglobalmart.com', password: 'wrong' }, 401, null)
for (const r of ['dashboard', 'orders', 'customers', 'products', 'categories', 'suppliers', 'coupons', 'reviews', 'users', 'purchase-orders', 'inventory', 'inventory/movements', 'settings', 'reports?from=2026-01-01&to=2026-12-31']) await call('GET', '/admin/' + r)
const ol = await call('GET', '/admin/orders?q=' + on); const oid = (ol.items ?? ol)[0]?.id
await call('GET', '/admin/orders/' + oid)
const st = async () => (await call('GET', '/products/sukkari-dates-qassim')).product?.variants?.find((x) => x.id === v.id)?.stock
const s1 = await st(); if (s1 !== before - 2) fails.push(`stock after order ${s1}, want ${before - 2}`)
await call('POST', `/admin/orders/${oid}/status`, { status: 'confirmed', note: 'ok' }); await call('POST', `/admin/orders/${oid}/status`, { status: 'cancelled' })
const s2 = await st(); if (s2 !== before) fails.push(`stock after cancel ${s2}, want ${before}`)
await call('POST', `/admin/orders/${oid}/payment`, { payment_status: 'paid' })
await call('POST', '/admin/inventory/adjust', { variant_id: v.id, type: 'damage', qty: -3, note: 'test' }); const s3 = await st(); if (s3 !== before - 3) fails.push(`stock after adjust ${s3}`)
// product CRUD
const np = await call('POST', '/admin/products', { name: 'টেস্ট খেজুর', name_en: 'Test', category_id: 1, origin: 'SA', grade: 'standard', texture: 'soft', sweetness: 3, size: 'medium', short_description: 's', description: 'd', images: ['/images/products/ajwa.webp'], is_active: 1, variants: [{ label: '৫০০ গ্রাম', weight_g: 500, sku: 'BGM-TEST-500G', price: 500, cost_price: 300, stock: 10, reorder_level: 5 }] })
const npid = np?.id ?? np?.product?.id; await call('PUT', '/admin/products/' + npid, { ...np, ...(np.product || {}), name: 'টেস্ট খেজুর ২' }); await call('DELETE', '/admin/products/' + npid)
// supplier + PO
const sup = await call('POST', '/admin/suppliers', { company: 'Test Co', name: 'Test Supplier', phone: '01811111111', country: 'BD', is_active: 1 })
const po = await call('POST', '/admin/purchase-orders', { supplier_id: sup.id ?? sup.item?.id, items: [{ variant_id: v.id, qty: 20, unit_cost: 250 }], notes: 't' })
const poid = po.id ?? po.po?.id; await call('POST', `/admin/purchase-orders/${poid}/status`, { status: 'ordered' }); await call('POST', `/admin/purchase-orders/${poid}/receive`)
const s4 = await st(); if (s4 !== before - 3 + 20) fails.push(`stock after PO ${s4}`)
await call('POST', `/admin/purchase-orders/${poid}/receive`, null, 422)
// review moderation, coupon, settings
const rv = await call('GET', '/admin/reviews?status=pending'); const rid = (rv.items ?? rv)[0]?.id; await call('PUT', '/admin/reviews/' + rid, { status: 'approved' })
const lr = await call('GET', '/reviews/latest'); if (!lr?.length && !lr?.items?.length) fails.push('latest reviews empty after approval')
await call('POST', '/admin/coupons', { code: 'TEST5', type: 'percent', value: 5, min_order: 0, is_active: 1 })
const set = await call('GET', '/admin/settings'); await call('PUT', '/admin/settings', set.settings ?? set)
const fd = new FormData(); const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
fd.append('file', new Blob([png], { type: 'image/png' }), 'a.png'); const up = await call('POST', '/admin/upload', fd)
if (up?.url) { const r = await fetch(B.replace(/\/api$/, '') + up.url); if (r.status !== 200) fails.push('uploaded file not served ' + up.url) }
const bad = new FormData(); bad.append('file', new Blob(['<?php echo 1;'], { type: 'image/png' }), 'x.php'); await call('POST', '/admin/upload', bad, 422)
console.log(`${n} requests, ${fails.length} failures`); fails.forEach((f) => console.log(' ✗', f))
