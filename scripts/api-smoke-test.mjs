// API smoke test: ~100 requests across public, customer, admin and inventory endpoints.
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
// order edit: quantity, phone, address, delivery charge; stock follows; status locks
{
  const o2 = await call('POST', '/orders', { customer_name: 'Edit Me', phone: '01722222222', shipping_zone: 'inside', city: 'ঢাকা', area: 'সাভার', address_line: 'Old road', payment_method: 'cod', items: [{ variant_id: v.id, qty: 1 }] }, 201)
  const n2 = o2?.order?.order_number ?? o2?.order_number; const l2 = await call('GET', '/admin/orders?q=' + n2); const id2 = (l2.items ?? l2)[0]?.id
  const sBefore = await st()
  const ed = await call('PUT', '/admin/orders/' + id2, { customer_name: 'Edit Me', phone: '01833334444', shipping_zone: 'outside', city: 'ঢাকা', area: 'ধামরাই', address_line: 'New road 5', shipping_fee: 150, discount: 0, items: [{ variant_id: v.id, qty: 3 }] })
  const eo = ed?.order ?? ed
  if (eo?.phone !== '01833334444') fails.push('edit: phone not updated ' + eo?.phone)
  if (eo?.address_line !== 'New road 5') fails.push('edit: address not updated')
  if (Number(eo?.shipping_fee) !== 150) fails.push('edit: delivery charge not updated ' + eo?.shipping_fee)
  if (Number(eo?.total) !== Number(eo?.subtotal) - Number(eo?.discount) + 150) fails.push(`edit: total ${eo?.total} != subtotal ${eo?.subtotal} - discount ${eo?.discount} + 150`)
  if (eo?.items?.[0]?.qty !== 3) fails.push('edit: qty not 3')
  const sAfter = await st(); if (sAfter !== sBefore - 2) fails.push(`edit: stock after qty 1->3 is ${sAfter}, want ${sBefore - 2}`)
  await call('PUT', '/admin/orders/' + id2, { items: [{ variant_id: v.id, qty: 2 }] }); const sDown = await st(); if (sDown !== sBefore - 1) fails.push(`edit: stock after qty 3->2 is ${sDown}, want ${sBefore - 1}`)
  await call('PUT', '/admin/orders/' + id2, { items: [{ variant_id: v.id, qty: 9000 }] }, 409)
  // Manual order from the admin panel
  await call('POST', '/admin/orders', {}, 422)
  await call('POST', '/admin/orders', { customer_name: 'Manual Cust', phone: '01855556666', shipping_zone: 'inside', address_line: 'Savar', items: [{ variant_id: v.id, qty: 99999 }] }, 422)
  const mo = await call('POST', '/admin/orders', { customer_name: 'Manual Cust', phone: '01855556666', shipping_zone: 'inside', address_line: 'Savar', payment_method: 'cod', status: 'confirmed', discount: 10, items: [{ variant_id: v.id, qty: 1 }] })
  if (!mo?.order_number || mo.total !== mo.subtotal - mo.discount + mo.shipping_fee) fails.push('manual order total wrong')
  await call('POST', '/admin/orders', { customer_name: 'x' }, 401, null)
  await call('PUT', '/admin/orders/' + id2, { items: [{ variant_id: v.id, qty: 99999 }] }, 422)
  await call('PUT', '/admin/orders/' + id2, { phone: '123' }, 422)
  await call('PUT', '/admin/orders/' + id2, { items: [] }, 422)
  await call('PUT', '/admin/orders/' + id2, { shipping_fee: -5 }, 422)
  const hist = await call('GET', '/admin/orders/' + id2); const h = (hist.order ?? hist).history ?? []
  if (!h.some((x) => /এডিট/.test(x.note || ''))) fails.push('edit: no timeline note')
  await call('POST', `/admin/orders/${id2}/status`, { status: 'shipped' })
  await call('PUT', '/admin/orders/' + id2, { items: [{ variant_id: v.id, qty: 5 }] }, 422)
  await call('PUT', '/admin/orders/' + id2, { phone: '01955556666', address_line: 'Changed after ship', shipping_fee: 120 })
  await call('POST', `/admin/orders/${id2}/status`, { status: 'delivered' })
  await call('PUT', '/admin/orders/' + id2, { phone: '01955557777' }, 422)
  await call('PUT', '/admin/orders/' + id2, { phone: '01955557777' }, 401, null)
}
// review with customer photo -> pending -> approve -> public with name + photo; bad photo URLs rejected
{
  const png2 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  const f = new FormData(); f.append('file', new Blob([png2], { type: 'image/png' }), 'me.png'); const ph = await call('POST', '/reviews/upload', f, 200, null)
  if (!/\/reviews\//.test(ph?.url || '')) fails.push('review photo url ' + ph?.url)
  else { const r = await fetch(B.replace(/\/api$/, '') + ph.url); if (r.status !== 200) fails.push('review photo not served ' + ph.url) }
  const bf = new FormData(); bf.append('file', new Blob(['<?php echo 1;'], { type: 'image/png' }), 'x.php'); await call('POST', '/reviews/upload', bf, 422, null)
  const pid = pd.product?.id ?? pd.id
  await call('POST', '/reviews', { product_id: pid, rating: 5, comment: 'ছবিসহ রিভিউ', name: 'ছবি গ্রাহক', photo: 'https://evil.example/x.jpg' }, 422, null)
  await call('POST', '/reviews', { product_id: pid, rating: 5, comment: 'ছবিসহ রিভিউ', name: 'ছবি গ্রাহক', photo: '/uploads/reviews/../../x.php' }, 422, null)
  await call('POST', '/reviews', { product_id: pid, rating: 5, comment: 'ছবিসহ রিভিউ', name: 'ছবি গ্রাহক', photo: ph?.url }, 201, null)
  const pend = await call('GET', '/admin/reviews?status=pending'); const mine = (pend.items ?? pend).find((r) => r.name === 'ছবি গ্রাহক')
  if (!mine || mine.photo !== ph?.url) fails.push('admin review list missing name/photo ' + JSON.stringify(mine)?.slice(0, 160))
  const pubBefore = (await call('GET', '/products/sukkari-dates-qassim', null, 200, null)).reviews ?? []
  if (pubBefore.some((r) => r.name === 'ছবি গ্রাহক')) fails.push('pending review visible publicly')
  await call('PUT', '/admin/reviews/' + mine?.id, { status: 'approved' })
  const pubAfter = (await call('GET', '/products/sukkari-dates-qassim', null, 200, null)).reviews ?? []
  const shown = pubAfter.find((r) => r.name === 'ছবি গ্রাহক'); if (!shown || shown.photo !== ph?.url) fails.push('approved review not public with photo')
  const lat = await call('GET', '/reviews/latest', null, 200, null); if (!(lat.items ?? lat).some((r) => r.name === 'ছবি গ্রাহক' && r.photo === ph?.url)) fails.push('latest reviews missing photo')
}
// CMS content settings: saved, public, links validated
{
  await call('PUT', '/admin/settings', { announcement: 'টেস্ট ঘোষণা', hero_title: 'টেস্ট হেডলাইন', hero_cta1_label: 'কিনুন', hero_cta1_link: '/shop', instagram: 'https://instagram.com/x', footer_about: 'টেস্ট ফুটার' })
  const ps = await call('GET', '/settings', null, 200, null)
  if (ps.hero_title !== 'টেস্ট হেডলাইন' || ps.instagram !== 'https://instagram.com/x' || ps.footer_about !== 'টেস্ট ফুটার') fails.push('cms settings not public ' + JSON.stringify(ps).slice(0, 200))
  await call('PUT', '/admin/settings', { hero_cta1_link: 'javascript:alert(1)' }, 422)
  await call('PUT', '/admin/settings', { facebook: 'ftp://x' }, 422)
  await call('PUT', '/admin/settings', { hero_title: '', announcement: '' })
  const ps2 = await call('GET', '/settings', null, 200, null); if (ps2.hero_title) fails.push('clearing hero_title did not stick')
}
// product CRUD
const np = await call('POST', '/admin/products', { name: 'টেস্ট খেজুর', name_en: 'Test', category_id: 1, origin: 'SA', grade: 'standard', texture: 'soft', sweetness: 3, size: 'medium', short_description: 's', description: 'd', images: ['/images/products/ajwa.webp'], is_active: 1, variants: [{ label: '৫০০ গ্রাম', weight_g: 500, sku: 'BGM-TEST-500G', price: 500, cost_price: 300, stock: 10, reorder_level: 5 }] })
const npid = np?.id ?? np?.product?.id; await call('PUT', '/admin/products/' + npid, { ...np, ...(np.product || {}), name: 'টেস্ট খেজুর ২' }); await call('DELETE', '/admin/products/' + npid)
// supplier + PO
const sPre = await st()
const sup = await call('POST', '/admin/suppliers', { company: 'Test Co', name: 'Test Supplier', phone: '01811111111', country: 'BD', is_active: 1 })
const po = await call('POST', '/admin/purchase-orders', { supplier_id: sup.id ?? sup.item?.id, items: [{ variant_id: v.id, qty: 20, unit_cost: 250 }], notes: 't' })
const poid = po.id ?? po.po?.id; await call('POST', `/admin/purchase-orders/${poid}/status`, { status: 'ordered' }); await call('POST', `/admin/purchase-orders/${poid}/receive`)
const s4 = await st(); if (s4 !== sPre + 20) fails.push(`stock after PO ${s4}, want ${sPre + 20}`)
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
