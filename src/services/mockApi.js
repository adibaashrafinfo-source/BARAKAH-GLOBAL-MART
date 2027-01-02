// DEMO adapter — runs entirely in the browser (localStorage). Used on Vercel preview
// when VITE_API_URL is not set. Mirrors the PHP API in server/api exactly.
import { resizeImage } from './image'
import * as seed from '../data/seed'
import { shippingFee, couponDiscount, ADMIN_ROLES, orderNumber, normalizePhone } from './shared'

const KEY = 'bgm_demo_db_v5'
const TOKEN_KEY = 'bgm_token'
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))
const nowIso = () => new Date().toISOString()

class ApiError extends Error {
  constructor(message, status = 400, fields) { super(message); this.status = status; this.fields = fields }
}

function initDb() {
  // Catalog, stock, categories, reviews, settings and staff are pre-filled.
  // Orders, customers, coupons, suppliers and purchase orders start empty.
  const products = clone(seed.products)
  const movements = []
  let mid = 0
  const opening = new Date(Date.now() - 32 * 86400000).toISOString()
  products.forEach((p) => p.variants.forEach((v) => {
    movements.push({ id: ++mid, variant_id: v.id, type: 'opening', qty: v.stock, balance_after: v.stock, reference: 'OPENING', note: 'Opening stock', user_name: 'Admin', created_at: opening })
  }))
  return {
    categories: clone(seed.categories), products, suppliers: clone(seed.suppliers), coupons: clone(seed.coupons),
    settings: clone(seed.settings), users: clone(seed.users), addresses: clone(seed.addresses), orders: [],
    reviews: clone(seed.reviews), purchase_orders: [], stock_movements: movements, wishlists: {},
    newsletter: [], messages: [],
  }
}

let db
function load() {
  if (db) return db
  try { db = JSON.parse(localStorage.getItem(KEY)) } catch { db = null }
  if (!db) { db = initDb(); save() }
  return db
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* quota */ } }
const nextId = (rows) => rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1
const allVariants = () => load().products.flatMap((p) => p.variants.map((v) => ({ v, p })))
const findVariant = (id) => allVariants().find((x) => x.v.id === Number(id))

function currentUser() {
  const t = localStorage.getItem(TOKEN_KEY) || ''
  const id = Number(t.replace('demo.', ''))
  return load().users.find((u) => u.id === id && u.status === 'active') || null
}
const publicUser = (u) => u && (({ password, ...rest }) => rest)(u)
function requireUser() { const u = currentUser(); if (!u) throw new ApiError('অনুগ্রহ করে লগইন করুন', 401); return u }
function requireAdmin() { const u = requireUser(); if (!ADMIN_ROLES.includes(u.role)) throw new ApiError('অনুমতি নেই', 403); return u }

function move(variantId, type, qty, reference, note, user) {
  const x = findVariant(variantId)
  if (!x) throw new ApiError('Variant not found', 404)
  x.v.stock = Number(x.v.stock) + qty
  db.stock_movements.unshift({ id: nextId(db.stock_movements), variant_id: x.v.id, type, qty, balance_after: x.v.stock, reference, note: note || '', user_name: user?.name || 'System', created_at: nowIso() })
}

function paginate(rows, { page = 1, limit = 20 } = {}) {
  const p = Math.max(1, Number(page)); const l = Math.max(1, Number(limit))
  return { items: rows.slice((p - 1) * l, p * l), total: rows.length, page: p, limit: l }
}
const like = (hay, q) => String(hay || '').toLowerCase().includes(String(q).toLowerCase())
const minPrice = (p) => Math.min(...p.variants.map((v) => Number(v.price)))

function withCategory(p) {
  const c = db.categories.find((c) => c.id === Number(p.category_id))
  return { ...p, category: c ? { id: c.id, name: c.name, slug: c.slug } : null }
}

function filterProducts(params = {}, admin = false) {
  load()
  let rows = db.products.filter((p) => admin || Number(p.is_active))
  const { q, category, origin, grade, texture, min, max, featured, sort, status, stock } = params
  if (q) rows = rows.filter((p) => like(p.name, q) || like(p.name_en, q) || like(p.short_description, q) || p.variants.some((v) => like(v.sku, q)))
  if (category) {
    const cats = String(category).split(',')
    rows = rows.filter((p) => cats.some((c) => String(p.category_id) === c || db.categories.find((x) => x.id === p.category_id)?.slug === c))
  }
  if (origin) rows = rows.filter((p) => String(origin).split(',').includes(p.origin))
  if (grade) rows = rows.filter((p) => String(grade).split(',').includes(p.grade))
  if (texture) rows = rows.filter((p) => String(texture).split(',').includes(p.texture))
  if (min) rows = rows.filter((p) => minPrice(p) >= Number(min))
  if (max) rows = rows.filter((p) => minPrice(p) <= Number(max))
  if (featured) rows = rows.filter((p) => Number(p.is_featured))
  if (status === 'active') rows = rows.filter((p) => Number(p.is_active))
  if (status === 'inactive') rows = rows.filter((p) => !Number(p.is_active))
  if (stock === 'low') rows = rows.filter((p) => p.variants.some((v) => v.stock > 0 && v.stock <= v.reorder_level))
  if (stock === 'out') rows = rows.filter((p) => p.variants.some((v) => v.stock <= 0))
  const sorters = {
    popular: (a, b) => b.sold_count - a.sold_count,
    newest: (a, b) => b.id - a.id,
    price_asc: (a, b) => minPrice(a) - minPrice(b),
    price_desc: (a, b) => minPrice(b) - minPrice(a),
    rating: (a, b) => b.rating_avg - a.rating_avg,
  }
  rows = [...rows].sort(sorters[sort] || sorters.popular)
  return rows.map(withCategory)
}

// ---------- order placement (mirrors server/api/routes/orders.php) ----------
function placeOrder(payload) {
  load()
  const errors = {}
  const phone = normalizePhone(payload.phone)
  if (!payload.customer_name?.trim()) errors.customer_name = 'নাম লিখুন'
  if (!/^01[3-9]\d{8}$/.test(phone)) errors.phone = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)'
  if (!payload.address_line?.trim()) errors.address_line = 'পূর্ণ ঠিকানা লিখুন'
  if (!['inside', 'outside'].includes(payload.shipping_zone)) errors.shipping_zone = 'ডেলিভারি এলাকা বেছে নিন'
  if (!['cod', 'bkash', 'nagad'].includes(payload.payment_method)) errors.payment_method = 'পেমেন্ট পদ্ধতি বেছে নিন'
  if (payload.payment_method !== 'cod' && !payload.transaction_id?.trim()) errors.transaction_id = 'ট্রানজেকশন আইডি দিন'
  if (!payload.items?.length) errors.items = 'কার্ট খালি'
  if (Object.keys(errors).length) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, errors)

  // Same variant on two lines is merged first, so the stock check sees the full quantity (mirrors place_order in PHP).
  const merged = new Map()
  for (const it of payload.items) merged.set(Number(it.variant_id), (merged.get(Number(it.variant_id)) || 0) + Math.max(1, Math.floor(Number(it.qty)) || 1))
  const items = [...merged].map(([variant_id, qty]) => {
    const x = findVariant(variant_id)
    if (!x || !Number(x.p.is_active)) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট আপডেট করুন।', 409)
    if (x.v.stock < qty) throw new ApiError(`${x.p.name} (${x.v.label}) — স্টকে আছে মাত্র ${x.v.stock}টি`, 409)
    return { product_id: x.p.id, variant_id: x.v.id, product_name: x.p.name, variant_label: x.v.label, sku: x.v.sku, image: x.p.images[0], unit_price: Number(x.v.price), cost_price: Number(x.v.cost_price), qty, line_total: Number(x.v.price) * qty }
  })
  const subtotal = items.reduce((s, i) => s + i.line_total, 0)
  let discount = 0; let coupon = null
  if (payload.coupon_code) {
    coupon = db.coupons.find((c) => c.code.toUpperCase() === String(payload.coupon_code).trim().toUpperCase())
    const r = couponDiscount(coupon, subtotal)
    if (!r.ok) throw new ApiError(r.message, 422, { coupon_code: r.message })
    discount = r.discount
  }
  const shipping = shippingFee(db.settings, payload.shipping_zone, subtotal - discount)

  // customer: logged-in user, else find/create by phone
  let user = currentUser()
  if (!user) {
    user = db.users.find((u) => normalizePhone(u.phone) === phone)
    if (!user) {
      user = { id: nextId(db.users), name: payload.customer_name.trim(), email: payload.email || '', phone, password: null, role: 'customer', status: 'active', created_at: nowIso() }
      db.users.push(user)
    }
  }
  const id = nextId(db.orders)
  const created = new Date()
  const order = {
    id, order_number: orderNumber(id, created), user_id: user.id,
    customer_name: payload.customer_name.trim(), phone, email: payload.email || '',
    shipping_zone: payload.shipping_zone, city: payload.city || '', area: payload.area || '', address_line: payload.address_line.trim(),
    items, subtotal, discount, shipping_fee: shipping, total: subtotal - discount + shipping, coupon_code: coupon?.code || null,
    payment_method: payload.payment_method, payment_status: 'unpaid', transaction_id: payload.transaction_id || null,
    status: 'pending', notes: payload.notes || '', stock_restored: 0,
    created_at: created.toISOString(), updated_at: created.toISOString(),
    history: [{ status: 'pending', note: 'অর্ডার গ্রহণ করা হয়েছে', created_at: created.toISOString() }],
  }
  items.forEach((i) => move(i.variant_id, 'sale', -i.qty, order.order_number, '', { name: 'Website' }))
  items.forEach((i) => { const p = db.products.find((p) => p.id === i.product_id); if (p) p.sold_count += i.qty })
  if (coupon) coupon.used_count = Number(coupon.used_count) + 1
  db.orders.unshift(order)
  save()
  return clone(order)
}

function setOrderStatus(id, status, note, user) {
  const o = db.orders.find((o) => o.id === Number(id))
  if (!o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404)
  if (!seed.ORDER_STATUSES[status]) throw new ApiError('Invalid status')
  if (['cancelled', 'returned'].includes(status) && !o.stock_restored) {
    o.items.forEach((i) => move(i.variant_id, 'return', i.qty, o.order_number, status === 'cancelled' ? 'Order cancelled' : 'Order returned', user))
    o.stock_restored = 1
  } else if (!['cancelled', 'returned'].includes(status) && o.stock_restored) {
    o.items.forEach((i) => move(i.variant_id, 'sale', -i.qty, o.order_number, 'Order re-opened', user))
    o.stock_restored = 0
  }
  o.status = status
  if (status === 'delivered' && o.payment_method === 'cod') o.payment_status = 'paid'
  o.updated_at = nowIso()
  o.history.push({ status, note: note || '', created_at: o.updated_at, user_name: user?.name })
  save()
  return clone(o)
}

/** Manual order entered by staff (mirror of create_manual_order() in server/api/routes/admin.php). */
function createManualOrder(b, user) {
  load()
  const errors = {}
  const phone = normalizePhone(b.phone)
  const name = String(b.customer_name || '').trim(), addr = String(b.address_line || '').trim()
  const method = b.payment_method || 'cod'; let pay = b.payment_status || 'unpaid'; const status = b.status || 'pending'
  if (!name) errors.customer_name = 'নাম লিখুন'
  if (!/^01[3-9]\d{8}$/.test(phone)) errors.phone = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)'
  if (!addr) errors.address_line = 'পূর্ণ ঠিকানা লিখুন'
  if (!['inside', 'outside'].includes(b.shipping_zone)) errors.shipping_zone = 'ডেলিভারি এলাকা বেছে নিন'
  if (!['cod', 'bkash', 'nagad'].includes(method)) errors.payment_method = 'পেমেন্ট পদ্ধতি বেছে নিন'
  if (!['unpaid', 'paid'].includes(pay)) errors.payment_status = 'পেমেন্ট স্ট্যাটাস বেছে নিন'
  if (!['pending', 'confirmed', 'processing', 'shipped', 'delivered'].includes(status)) errors.status = 'অর্ডার স্ট্যাটাস বেছে নিন'
  const feeIn = b.shipping_fee === '' || b.shipping_fee == null ? null : Number(b.shipping_fee)
  if (feeIn != null && (!(feeIn >= 0) || feeIn > 100000)) errors.shipping_fee = 'ডেলিভারি চার্জ সঠিক দিন'
  const merged = new Map()
  for (const it of b.items || []) {
    const qty = Math.floor(Number(it.qty))
    if (!(qty >= 1) || qty > 9999) { errors.items = 'প্রতিটি পণ্যের পরিমাণ কমপক্ষে ১ হতে হবে'; break }
    merged.set(Number(it.variant_id), (merged.get(Number(it.variant_id)) || 0) + qty)
  }
  if (!merged.size && !errors.items) errors.items = 'কমপক্ষে একটি পণ্য যোগ করুন'
  if (Object.keys(errors).length) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, errors)
  if (status === 'delivered' && method === 'cod') pay = 'paid'
  const items = [...merged].map(([variant_id, qty]) => {
    const x = findVariant(variant_id)
    if (!x || !Number(x.p.is_active)) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না', 409)
    if (x.v.stock < qty) throw new ApiError(`${x.p.name} (${x.v.label}) — স্টকে আছে মাত্র ${x.v.stock}টি`, 409)
    return { product_id: x.p.id, variant_id: x.v.id, product_name: x.p.name, variant_label: x.v.label, sku: x.v.sku, image: x.p.images[0], unit_price: Number(x.v.price), cost_price: Number(x.v.cost_price), qty, line_total: Number(x.v.price) * qty }
  })
  const subtotal = items.reduce((s, i) => s + i.line_total, 0)
  const discount = Math.max(0, Math.min(Number(b.discount) || 0, subtotal))
  const fee = feeIn ?? shippingFee(db.settings, b.shipping_zone, subtotal - discount)
  let cust = db.users.find((u) => normalizePhone(u.phone) === phone)
  if (!cust) { cust = { id: nextId(db.users), name, email: b.email || '', phone, password: null, role: 'customer', status: 'active', created_at: nowIso() }; db.users.push(cust) }
  const id = nextId(db.orders); const created = new Date()
  const order = {
    id, order_number: orderNumber(id, created), user_id: cust.id, customer_name: name, phone, email: b.email || '',
    shipping_zone: b.shipping_zone, city: b.city || '', area: b.area || '', address_line: addr,
    items, subtotal, discount, shipping_fee: fee, total: subtotal - discount + fee, coupon_code: null,
    payment_method: method, payment_status: pay, transaction_id: String(b.transaction_id || '').trim() || null,
    status, notes: b.notes || '', stock_restored: 0, created_at: created.toISOString(), updated_at: created.toISOString(),
    history: [{ status, note: `ম্যানুয়াল অর্ডার${b.source ? ` (${b.source})` : ''} — ${user?.name || ''}`, created_at: created.toISOString(), user_name: user?.name }],
  }
  items.forEach((i) => move(i.variant_id, 'sale', -i.qty, order.order_number, 'Manual order', user))
  items.forEach((i) => { const p = db.products.find((p) => p.id === i.product_id); if (p) p.sold_count += i.qty })
  db.orders.unshift(order)
  save()
  return clone(order)
}

/** Edit an open order (mirror of edit_order() in server/api/routes/admin.php). */
function editOrder(id, b, user) {
  const o = db.orders.find((o) => o.id === Number(id))
  if (!o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404)
  if (!['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)) throw new ApiError('ডেলিভারড, বাতিল বা রিটার্ন হওয়া অর্ডার এডিট করা যায় না', 422)
  const locked = o.status === 'shipped'
  const errors = {}
  const name = String(b.customer_name ?? o.customer_name).trim()
  const phone = normalizePhone(b.phone ?? o.phone)
  const addr = String(b.address_line ?? o.address_line).trim()
  const zone = b.shipping_zone ?? o.shipping_zone
  const fee = b.shipping_fee !== undefined ? Number(b.shipping_fee) : o.shipping_fee
  if (!name) errors.customer_name = 'নাম লিখুন'
  if (!/^01[3-9]\d{8}$/.test(phone)) errors.phone = 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)'
  if (!addr) errors.address_line = 'পূর্ণ ঠিকানা লিখুন'
  if (!['inside', 'outside'].includes(zone)) errors.shipping_zone = 'ডেলিভারি এলাকা বেছে নিন'
  if (!(fee >= 0 && fee <= 100000)) errors.shipping_fee = 'ডেলিভারি চার্জ সঠিক দিন'

  const old = new Map(o.items.map((i) => [i.variant_id, i]))
  const want = new Map()
  if (Array.isArray(b.items)) {
    for (const it of b.items) {
      const vid = Number(it.variant_id); const qty = Math.floor(Number(it.qty))
      if (!vid || !(qty >= 1) || qty > 9999) { errors.items = 'প্রতিটি পণ্যের পরিমাণ কমপক্ষে ১ হতে হবে'; break }
      want.set(vid, (want.get(vid) || 0) + qty)
    }
  } else o.items.forEach((i) => want.set(i.variant_id, i.qty))
  if (!want.size && !errors.items) errors.items = 'অর্ডারে কমপক্ষে একটি পণ্য রাখুন'
  if (locked && !errors.items) {
    const same = want.size === old.size && [...old].every(([vid, i]) => want.get(vid) === i.qty)
    if (!same) throw new ApiError('শিপ হয়ে গেছে — পণ্য বা পরিমাণ বদলানো যাবে না', 422)
  }
  if (Object.keys(errors).length) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, errors)

  // stock checks first so a failure changes nothing
  for (const [vid, qty] of want) {
    const prev = old.get(vid)
    const x = findVariant(vid)
    if (prev) {
      if (qty > prev.qty && x && x.v.stock < qty - prev.qty) throw new ApiError(`${prev.product_name} (${prev.variant_label}) — স্টকে আছে মাত্র ${x.v.stock}টি`, 409)
    } else {
      if (!x || !Number(x.p.is_active)) throw new ApiError('একটি পণ্য আর পাওয়া যাচ্ছে না', 409)
      if (x.v.stock < qty) throw new ApiError(`${x.p.name} (${x.v.label}) — স্টকে আছে মাত্র ${x.v.stock}টি`, 409)
    }
  }
  const log = []
  const next = []
  for (const [vid, qty] of want) {
    const prev = old.get(vid)
    if (prev) {
      const d = qty - prev.qty
      if (d !== 0) {
        if (findVariant(vid)) move(vid, d > 0 ? 'sale' : 'return', -d, o.order_number, 'Order edited', user)
        const p = db.products.find((p) => p.id === prev.product_id); if (p) p.sold_count = Math.max(0, p.sold_count + d)
        log.push(`${prev.product_name} ${prev.qty}→${qty}`)
      }
      next.push({ ...prev, qty, line_total: prev.unit_price * qty })
    } else {
      const x = findVariant(vid)
      move(vid, 'sale', -qty, o.order_number, 'Order edited', user)
      x.p.sold_count += qty
      next.push({ product_id: x.p.id, variant_id: x.v.id, product_name: x.p.name, variant_label: x.v.label, sku: x.v.sku, image: x.p.images[0], unit_price: Number(x.v.price), cost_price: Number(x.v.cost_price), qty, line_total: Number(x.v.price) * qty })
      log.push(`+ ${x.p.name} ×${qty}`)
    }
  }
  for (const [vid, i] of old) {
    if (want.has(vid)) continue
    if (findVariant(vid)) move(vid, 'return', i.qty, o.order_number, 'Order edited', user)
    const p = db.products.find((p) => p.id === i.product_id); if (p) p.sold_count = Math.max(0, p.sold_count - i.qty)
    log.push(`− ${i.product_name}`)
  }
  const subtotal = next.reduce((s, i) => s + i.line_total, 0)
  let discount = b.discount !== undefined ? Number(b.discount) : o.discount
  discount = Math.max(0, Math.min(discount || 0, subtotal))
  if (fee !== o.shipping_fee) log.push(`ডেলিভারি ৳${o.shipping_fee}→৳${fee}`)
  if (discount !== o.discount) log.push(`ছাড় ৳${o.discount}→৳${discount}`)
  if (phone !== o.phone) log.push(`ফোন ${o.phone}→${phone}`)
  const area = String(b.area ?? o.area ?? '').trim(); const city = String(b.city ?? o.city ?? '').trim()
  if (addr !== o.address_line || area !== (o.area || '') || city !== (o.city || '') || zone !== o.shipping_zone) log.push('ঠিকানা/এলাকা বদলানো হয়েছে')
  if (name !== o.customer_name) log.push('নাম বদলানো হয়েছে')
  Object.assign(o, { customer_name: name, phone, email: String(b.email ?? o.email ?? '').trim(), shipping_zone: zone, city, area, address_line: addr, items: next, subtotal, discount, shipping_fee: fee, total: subtotal - discount + fee, notes: String(b.notes ?? o.notes ?? ''), updated_at: nowIso() })
  if (log.length) o.history.push({ status: o.status, note: ('এডিট: ' + log.join('; ')).slice(0, 500), created_at: o.updated_at, user_name: user?.name })
  save()
  return clone(o)
}

function customersList() {
  return db.users.filter((u) => u.role === 'customer').map((u) => {
    const os = db.orders.filter((o) => o.user_id === u.id && o.status !== 'cancelled')
    return { ...publicUser(u), order_count: os.length, total_spent: os.reduce((s, o) => s + o.total, 0), last_order_at: os[0]?.created_at || null, registered: u.password ? 1 : 0 }
  }).sort((a, b) => b.total_spent - a.total_spent)
}

function reportData(from, to) {
  const f = from ? new Date(from) : new Date(Date.now() - 29 * 86400000)
  const t = to ? new Date(to + 'T23:59:59') : new Date()
  f.setHours(0, 0, 0, 0)
  const os = db.orders.filter((o) => { const d = new Date(o.created_at); return d >= f && d <= t })
  const valid = os.filter((o) => !['cancelled', 'returned'].includes(o.status))
  const revenue = valid.reduce((s, o) => s + o.total, 0)
  const cogs = valid.reduce((s, o) => s + o.items.reduce((a, i) => a + (i.cost_price || 0) * i.qty, 0), 0)
  const byDay = []
  for (let d = new Date(f); d <= t; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10)
    const day = valid.filter((o) => o.created_at.slice(0, 10) === key)
    byDay.push({ date: key, revenue: day.reduce((s, o) => s + o.total, 0), orders: day.length })
  }
  const prod = {}
  valid.forEach((o) => o.items.forEach((i) => { const k = i.product_id; prod[k] = prod[k] || { product_id: k, name: i.product_name, qty: 0, revenue: 0 }; prod[k].qty += i.qty; prod[k].revenue += i.line_total }))
  const cat = {}
  valid.forEach((o) => o.items.forEach((i) => { const p = db.products.find((p) => p.id === i.product_id); const c = db.categories.find((c) => c.id === p?.category_id); const k = c?.name || 'অন্যান্য'; cat[k] = (cat[k] || 0) + i.line_total }))
  const pay = {}
  valid.forEach((o) => { pay[o.payment_method] = (pay[o.payment_method] || 0) + o.total })
  const statusCounts = {}
  os.forEach((o) => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1 })
  const inv = allVariants().reduce((a, { v }) => ({ cost: a.cost + v.stock * v.cost_price, retail: a.retail + v.stock * v.price, units: a.units + v.stock }), { cost: 0, retail: 0, units: 0 })
  return {
    summary: { revenue, orders: valid.length, all_orders: os.length, aov: valid.length ? Math.round(revenue / valid.length) : 0, cogs, gross_profit: revenue - cogs - valid.reduce((s, o) => s + o.shipping_fee, 0), discounts: valid.reduce((s, o) => s + o.discount, 0), cancelled: os.length - valid.length },
    byDay,
    byProduct: Object.values(prod).sort((a, b) => b.revenue - a.revenue),
    byCategory: Object.entries(cat).map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue),
    byPayment: Object.entries(pay).map(([method, total]) => ({ method, total })),
    statusCounts,
    inventory: inv,
  }
}

function inventoryRows() {
  return allVariants().map(({ v, p }) => ({
    variant_id: v.id, product_id: p.id, product_name: p.name, image: p.images[0], label: v.label, sku: v.sku,
    stock: v.stock, reorder_level: v.reorder_level, cost_price: v.cost_price, price: v.price,
    status: v.stock <= 0 ? 'out' : v.stock <= v.reorder_level ? 'low' : 'ok',
  }))
}

// ---------- generic admin CRUD ----------
const TABLES = { products: 'products', categories: 'categories', orders: 'orders', customers: 'users', suppliers: 'suppliers', 'purchase-orders': 'purchase_orders', coupons: 'coupons', reviews: 'reviews', users: 'users' }

function adminList(resource, params = {}) {
  load()
  const { q, status } = params
  let rows
  switch (resource) {
    case 'products': rows = filterProducts({ ...params, sort: params.sort || 'newest' }, true); break
    case 'customers': rows = customersList().filter((c) => !q || like(c.name, q) || like(c.phone, q) || like(c.email, q)); break
    case 'users': rows = db.users.filter((u) => ADMIN_ROLES.includes(u.role)).map(publicUser); break
    case 'orders':
      rows = db.orders.filter((o) => (!status || o.status === status) && (!q || like(o.order_number, q) || like(o.customer_name, q) || like(o.phone, q)))
      if (params.payment_status) rows = rows.filter((o) => o.payment_status === params.payment_status)
      break
    case 'purchase-orders':
      rows = db.purchase_orders.filter((p) => !status || p.status === status).map((po) => ({ ...po, supplier: db.suppliers.find((s) => s.id === po.supplier_id) || null })).sort((a, b) => b.id - a.id)
      break
    case 'reviews':
      rows = db.reviews.filter((r) => !status || r.status === status).map((r) => ({ ...r, product_name: db.products.find((p) => p.id === r.product_id)?.name })).sort((a, b) => b.id - a.id)
      break
    case 'categories':
      rows = db.categories.map((c) => ({ ...c, product_count: db.products.filter((p) => p.category_id === c.id).length })).sort((a, b) => a.sort_order - b.sort_order)
      break
    default: rows = db[TABLES[resource]].filter((r) => !q || Object.values(r).some((v) => like(v, q)))
  }
  return paginate(rows, params)
}

function adminGet(resource, id) {
  load()
  id = Number(id)
  if (resource === 'customers') {
    const c = customersList().find((c) => c.id === id)
    if (!c) throw new ApiError('Not found', 404)
    return { ...c, orders: db.orders.filter((o) => o.user_id === id), addresses: db.addresses.filter((a) => a.user_id === id) }
  }
  if (resource === 'purchase-orders') {
    const po = db.purchase_orders.find((p) => p.id === id)
    if (!po) throw new ApiError('Not found', 404)
    return { ...po, supplier: db.suppliers.find((s) => s.id === po.supplier_id), items: po.items.map((i) => { const x = findVariant(i.variant_id); return { ...i, product_name: x?.p.name, label: x?.v.label, sku: x?.v.sku } }) }
  }
  const row = db[TABLES[resource]].find((r) => r.id === id)
  if (!row) throw new ApiError('Not found', 404)
  return clone(resource === 'products' ? withCategory(row) : row)
}

function slugify(s) { return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item-' + Date.now() }

function adminSave(resource, id, data, user) {
  load()
  const table = db[TABLES[resource]]
  const existing = id ? table.find((r) => r.id === Number(id)) : null
  if (id && !existing) throw new ApiError('Not found', 404)
  const row = { ...(existing || {}), ...clone(data) }
  if (!existing) row.id = nextId(table)

  if (resource === 'products') {
    if (!row.name?.trim()) throw new ApiError('পণ্যের নাম দিন', 422, { name: 'Required' })
    row.slug = row.slug?.trim() ? slugify(row.slug) : slugify(row.name_en || row.name)
    if (db.products.some((p) => p.slug === row.slug && p.id !== row.id)) row.slug += '-' + row.id
    row.category_id = Number(row.category_id)
    ;['rating_avg', 'rating_count', 'sold_count'].forEach((k) => (row[k] = Number(row[k] || 0)))
    const skus = new Set()
    let vmax = allVariants().reduce((m, x) => Math.max(m, x.v.id), 100)
    row.variants = (row.variants || []).map((v) => {
      if (!v.sku?.trim()) throw new ApiError('প্রতিটি ভ্যারিয়েন্টে SKU দিন', 422)
      if (skus.has(v.sku) || allVariants().some((x) => x.v.sku === v.sku && x.p.id !== row.id)) throw new ApiError(`SKU ${v.sku} আগে থেকেই আছে`, 422)
      skus.add(v.sku)
      const old = existing?.variants.find((o) => o.id === v.id)
      const nv = { ...v, id: old ? old.id : ++vmax, price: Number(v.price), compare_price: Number(v.compare_price || 0), cost_price: Number(v.cost_price || 0), weight_g: Number(v.weight_g || 0), reorder_level: Number(v.reorder_level ?? 10), stock: old ? old.stock : 0, is_active: Number(v.is_active ?? 1) }
      return { nv, initial: !old ? Number(v.stock || 0) : 0 }
    }).map(({ nv, initial }) => { if (initial) { nv._initial = initial } return nv })
    if (!row.variants.length) throw new ApiError('কমপক্ষে একটি ভ্যারিয়েন্ট দিন', 422)
    row.created_at = row.created_at || nowIso()
  }
  if (resource === 'categories') { row.slug = row.slug?.trim() ? slugify(row.slug) : slugify(row.name_en || row.name); row.sort_order = Number(row.sort_order || 0) }
  if (resource === 'coupons') {
    row.code = String(row.code || '').toUpperCase().trim()
    if (!row.code) throw new ApiError('কুপন কোড দিন', 422)
    if (db.coupons.some((c) => c.code === row.code && c.id !== row.id)) throw new ApiError('এই কোড আগে থেকেই আছে', 422)
    row.used_count = Number(row.used_count || 0)
  }
  if (resource === 'users') {
    if (!row.email) throw new ApiError('ইমেইল দিন', 422)
    if (db.users.some((u) => u.email === row.email && u.id !== row.id)) throw new ApiError('এই ইমেইল আগে থেকেই আছে', 422)
    if (!existing && !data.password) throw new ApiError('পাসওয়ার্ড দিন', 422)
    if (!data.password && existing) row.password = existing.password
    row.created_at = row.created_at || nowIso()
  }
  if (resource === 'purchase-orders') {
    if (existing && existing.status === 'received') throw new ApiError('রিসিভ করা PO এডিট করা যাবে না', 422)
    row.supplier_id = Number(row.supplier_id)
    row.items = (row.items || []).filter((i) => i.variant_id && Number(i.qty) > 0).map((i) => ({ variant_id: Number(i.variant_id), qty: Number(i.qty), unit_cost: Number(i.unit_cost), received_qty: 0 }))
    if (!row.items.length) throw new ApiError('কমপক্ষে একটি আইটেম দিন', 422)
    row.shipping_cost = Number(row.shipping_cost || 0)
    row.subtotal = row.items.reduce((s, i) => s + i.qty * i.unit_cost, 0)
    row.total = row.subtotal + row.shipping_cost
    row.po_number = row.po_number || `PO-${new Date().getFullYear()}-${String(row.id).padStart(3, '0')}`
    row.status = row.status || 'draft'
    row.created_at = row.created_at || nowIso()
    delete row.supplier
  }
  if (resource === 'suppliers') row.created_at = row.created_at || nowIso()

  if (existing) Object.assign(existing, row)
  else table.push(row)

  if (resource === 'products') {
    row.variants.forEach((v) => {
      const initial = v._initial
      delete v._initial
      if (initial) move(v.id, 'opening', initial, 'NEW-PRODUCT', 'Initial stock', user)
    })
  }
  save()
  return adminGet(resource, row.id)
}

function adminRemove(resource, id) {
  load()
  id = Number(id)
  if (resource === 'categories' && db.products.some((p) => p.category_id === id)) throw new ApiError('এই ক্যাটাগরিতে পণ্য আছে — আগে পণ্যগুলো সরান', 409)
  if (resource === 'suppliers' && db.purchase_orders.some((p) => p.supplier_id === id)) throw new ApiError('এই সাপ্লায়ারের PO আছে — ডিলিট না করে Inactive করুন', 409)
  if (resource === 'products' && db.orders.some((o) => o.items.some((i) => i.product_id === id))) throw new ApiError('এই পণ্যের অর্ডার আছে — ডিলিট না করে Inactive করুন', 409)
  if (resource === 'orders') {
    const o = db.orders.find((x) => x.id === id)
    if (!o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404)
    if (!o.stock_restored && ['pending', 'confirmed', 'processing'].includes(o.status)) o.items.forEach((i) => { if (findVariant(i.variant_id)) move(i.variant_id, 'return', i.qty, o.order_number, 'Order deleted', currentUser()) })
    if (o.coupon_code && o.status !== 'cancelled') { const c = db.coupons.find((c) => c.code === o.coupon_code); if (c) c.used_count = Math.max(0, (c.used_count || 0) - 1) }
  }
  if (resource === 'customers') {
    if (!db.users.some((u) => u.id === id && u.role === 'customer')) throw new ApiError('কাস্টমার পাওয়া যায়নি', 404)
    db.orders.forEach((o) => { if (o.user_id === id) o.user_id = null })
    db.addresses = (db.addresses || []).filter((a) => a.user_id !== id)
    db.reviews.forEach((r) => { if (r.user_id === id) r.user_id = null })
    if (db.wishlists) delete db.wishlists[id]
  }
  const t = TABLES[resource]
  db[t] = db[t].filter((r) => r.id !== id)
  save()
  return { ok: true }
}

// ---------- public adapter ----------
const call = async (fn) => { await wait(); return fn() }

export const mockApi = {
  mode: 'demo',
  ApiError,
  auth: {
    login: ({ email, password }) => call(() => {
      load()
      const u = db.users.find((u) => (u.email?.toLowerCase() === String(email).toLowerCase().trim() || normalizePhone(u.phone) === normalizePhone(email)) && u.password && u.password === password)
      if (!u) throw new ApiError('ইমেইল/ফোন অথবা পাসওয়ার্ড ভুল', 401)
      if (u.status !== 'active') throw new ApiError('এই অ্যাকাউন্টটি বন্ধ আছে', 403)
      return { token: 'demo.' + u.id, user: publicUser(u) }
    }),
    register: (data) => call(() => {
      load()
      const errors = {}
      const phone = normalizePhone(data.phone)
      if (!data.name?.trim()) errors.name = 'নাম লিখুন'
      if (!/^\S+@\S+\.\S+$/.test(data.email || '')) errors.email = 'সঠিক ইমেইল দিন'
      if (!/^01[3-9]\d{8}$/.test(phone)) errors.phone = 'সঠিক মোবাইল নম্বর দিন'
      else if (db.users.some((u) => normalizePhone(u.phone) === phone && u.password)) errors.phone = 'এই নম্বর দিয়ে আগেই অ্যাকাউন্ট আছে। লগইন করুন।'
      if (!data.password || data.password.length < 6) errors.password = 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন'
      if (db.users.some((u) => u.email?.toLowerCase() === data.email?.toLowerCase())) errors.email = 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে'
      if (Object.keys(errors).length) throw new ApiError('ফর্মের তথ্য ঠিক করুন', 422, errors)
      let u = db.users.find((u) => normalizePhone(u.phone) === phone && !u.password)
      if (u) Object.assign(u, { name: data.name.trim(), email: data.email.trim(), password: data.password })
      else { u = { id: nextId(db.users), name: data.name.trim(), email: data.email.trim(), phone, password: data.password, role: 'customer', status: 'active', created_at: nowIso() }; db.users.push(u) }
      save()
      return { token: 'demo.' + u.id, user: publicUser(u) }
    }),
    me: () => call(() => publicUser(requireUser())),
    updateProfile: (data) => call(() => {
      const u = requireUser()
      if (data.name) u.name = data.name.trim()
      if (data.phone) {
        const phone = normalizePhone(data.phone)
        if (!/^01[3-9]\d{8}$/.test(phone)) throw new ApiError('সঠিক মোবাইল নম্বর দিন', 422, { phone: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)' })
        if (phone !== normalizePhone(u.phone) && db.users.some((x) => x.id !== u.id && normalizePhone(x.phone) === phone)) throw new ApiError('এই নম্বর অন্য অ্যাকাউন্টে আছে', 422, { phone: 'ব্যবহৃত নম্বর' })
        u.phone = phone
      }
      if (data.email) {
        if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) throw new ApiError('সঠিক ইমেইল দিন', 422, { email: 'সঠিক ইমেইল দিন' })
        u.email = data.email.trim()
      }
      if (data.new_password) {
        if (u.password !== data.current_password) throw new ApiError('বর্তমান পাসওয়ার্ড ভুল', 422, { current_password: 'ভুল পাসওয়ার্ড' })
        if (data.new_password.length < 6) throw new ApiError('কমপক্ষে ৬ অক্ষর', 422, { new_password: 'কমপক্ষে ৬ অক্ষর' })
        u.password = data.new_password
      }
      save()
      return publicUser(u)
    }),
  },
  catalog: {
    products: (params) => call(() => paginate(filterProducts(params), { page: params?.page, limit: params?.limit || 24 })),
    product: (slug) => call(() => {
      load()
      const p = db.products.find((p) => (p.slug === slug || String(p.id) === String(slug)) && Number(p.is_active))
      if (!p) throw new ApiError('পণ্যটি পাওয়া যায়নি', 404)
      const related = db.products.filter((x) => x.id !== p.id && Number(x.is_active) && (x.category_id === p.category_id || x.texture === p.texture)).slice(0, 4).map(withCategory)
      const reviews = db.reviews.filter((r) => r.product_id === p.id && r.status === 'approved').sort((a, b) => b.id - a.id)
      return { product: withCategory(clone(p)), related, reviews }
    }),
    categories: () => call(() => load().categories.filter((c) => Number(c.is_active)).sort((a, b) => a.sort_order - b.sort_order).map((c) => ({ ...c, product_count: db.products.filter((p) => p.category_id === c.id && Number(p.is_active)).length }))),
    settings: () => call(() => clone(load().settings)),
    latestReviews: () => call(() => load().reviews.filter((r) => r.status === 'approved' && r.rating >= 4).sort((a, b) => b.id - a.id).slice(0, 3).map((r) => ({ ...r, product_name: db.products.find((p) => p.id === r.product_id)?.name, product_slug: db.products.find((p) => p.id === r.product_id)?.slug }))),
  },
  shop: {
    validateCoupon: (code, subtotal) => call(() => {
      load()
      const c = db.coupons.find((c) => c.code.toUpperCase() === String(code).trim().toUpperCase())
      const r = couponDiscount(c, subtotal)
      if (!r.ok) throw new ApiError(r.message, 422)
      return { code: c.code, discount: r.discount, type: c.type, value: c.value }
    }),
    placeOrder: (payload) => call(() => placeOrder(payload)),
    trackOrder: (number, phone) => call(() => {
      load()
      const o = db.orders.find((o) => o.order_number.toUpperCase() === String(number).trim().toUpperCase() && normalizePhone(o.phone) === normalizePhone(phone))
      if (!o) throw new ApiError('এই অর্ডার নম্বর ও ফোন নম্বরে কোনো অর্ডার পাওয়া যায়নি', 404)
      return clone(o)
    }),
    subscribe: (email) => call(() => { load(); if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError('সঠিক ইমেইল দিন', 422); if (!db.newsletter.includes(email)) db.newsletter.push(email); save(); return { ok: true } }),
    uploadReviewPhoto: (file) => new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new ApiError('শুধু JPG, PNG বা WEBP ছবি দিন'))
      if (file.size > 8 * 1024 * 1024) return reject(new ApiError('ছবির সাইজ অনেক বড়'))
      resizeImage(file, 320, 0.8).then((url) => resolve({ url }), () => reject(new ApiError('ছবি পড়া যায়নি')))
    }),
    review: (data) => call(() => {
      load()
      const u = currentUser()
      if (!data.rating || !data.comment?.trim()) throw new ApiError('রেটিং ও মন্তব্য দিন', 422)
      const r = { id: nextId(db.reviews), product_id: Number(data.product_id), user_id: u?.id || null, name: (data.name || '').trim() || u?.name || 'গ্রাহক', photo: data.photo || null, rating: Number(data.rating), comment: data.comment.trim(), status: 'pending', created_at: nowIso() }
      db.reviews.push(r); save(); return r
    }),
    contact: (data) => call(() => { load(); if (!data.name || !data.message) throw new ApiError('নাম ও বার্তা লিখুন', 422); db.messages.push({ ...data, id: nextId(db.messages), created_at: nowIso() }); save(); return { ok: true } }),
  },
  my: {
    orders: () => call(() => { const u = requireUser(); return db.orders.filter((o) => o.user_id === u.id) }),
    order: (id) => call(() => { const u = requireUser(); const o = db.orders.find((o) => o.id === Number(id) && o.user_id === u.id); if (!o) throw new ApiError('অর্ডার পাওয়া যায়নি', 404); return clone(o) }),
    addresses: () => call(() => { const u = requireUser(); return db.addresses.filter((a) => a.user_id === u.id) }),
    saveAddress: (a) => call(() => {
      const u = requireUser()
      if (!a.name || !a.phone || !a.address_line) throw new ApiError('নাম, ফোন ও ঠিকানা দিন', 422)
      if (a.is_default) db.addresses.forEach((x) => x.user_id === u.id && (x.is_default = 0))
      if (a.id) Object.assign(db.addresses.find((x) => x.id === a.id && x.user_id === u.id) || {}, a)
      else db.addresses.push({ ...a, id: nextId(db.addresses), user_id: u.id, is_default: a.is_default || (db.addresses.some((x) => x.user_id === u.id) ? 0 : 1) })
      save(); return db.addresses.filter((x) => x.user_id === u.id)
    }),
    deleteAddress: (id) => call(() => { const u = requireUser(); db.addresses = db.addresses.filter((a) => !(a.id === id && a.user_id === u.id)); save(); return db.addresses.filter((x) => x.user_id === u.id) }),
    wishlist: () => call(() => { const u = requireUser(); const ids = db.wishlists[u.id] || []; return db.products.filter((p) => ids.includes(p.id)).map(withCategory) }),
    toggleWishlist: (pid) => call(() => { const u = requireUser(); const l = new Set(db.wishlists[u.id] || []); l.has(pid) ? l.delete(pid) : l.add(pid); db.wishlists[u.id] = [...l]; save(); return [...l] }),
    wishlistIds: () => call(() => { const u = requireUser(); return db.wishlists[u.id] || [] }),
  },
  admin: {
    dashboard: () => call(() => {
      requireAdmin()
      const r = reportData()
      const today = new Date().toISOString().slice(0, 10)
      const todays = db.orders.filter((o) => o.created_at.slice(0, 10) === today && o.status !== 'cancelled')
      const inv = inventoryRows()
      return {
        kpis: { ...r.summary, today_revenue: todays.reduce((s, o) => s + o.total, 0), today_orders: todays.length, pending: db.orders.filter((o) => o.status === 'pending').length, customers: db.users.filter((u) => u.role === 'customer').length, low_stock: inv.filter((i) => i.status === 'low').length, out_of_stock: inv.filter((i) => i.status === 'out').length },
        byDay: r.byDay, topProducts: r.byProduct.slice(0, 5), statusCounts: r.statusCounts, inventory: r.inventory,
        recentOrders: db.orders.slice(0, 6),
        lowStock: inv.filter((i) => i.status !== 'ok').sort((a, b) => a.stock - b.stock).slice(0, 8),
        pendingReviews: db.reviews.filter((r) => r.status === 'pending').length,
      }
    }),
    list: (resource, params) => call(() => { requireAdmin(); return adminList(resource, params) }),
    get: (resource, id) => call(() => { requireAdmin(); return adminGet(resource, id) }),
    create: (resource, data) => call(() => adminSave(resource, null, data, requireAdmin())),
    update: (resource, id, data) => call(() => adminSave(resource, id, data, requireAdmin())),
    remove: (resource, id) => call(() => { const u = requireAdmin(); if (resource === 'users' && Number(id) === u.id) throw new ApiError('নিজের অ্যাকাউন্ট ডিলিট করা যাবে না', 422); if (['orders', 'customers'].includes(resource) && u.role !== 'admin') throw new ApiError('শুধু অ্যাডমিন ডিলিট করতে পারেন', 403); if (resource === 'products' && u.role === 'staff') throw new ApiError('অনুমতি নেই', 403); return adminRemove(resource, id) }),
    updateOrderStatus: (id, { status, note }) => call(() => setOrderStatus(id, status, note, requireAdmin())),
    editOrder: (id, data) => call(() => editOrder(id, data, requireAdmin())),
    createOrder: (data) => call(() => createManualOrder(data, requireAdmin())),
    updateOrderPayment: (id, data) => call(() => { requireAdmin(); const o = db.orders.find((o) => o.id === Number(id)); Object.assign(o, { payment_status: data.payment_status, transaction_id: data.transaction_id ?? o.transaction_id, updated_at: nowIso() }); save(); return clone(o) }),
    inventory: (params = {}) => call(() => {
      requireAdmin()
      let rows = inventoryRows()
      if (params.q) rows = rows.filter((r) => like(r.product_name, params.q) || like(r.sku, params.q))
      if (params.status) rows = rows.filter((r) => r.status === params.status)
      return rows
    }),
    adjustStock: ({ variant_id, type, qty, note }) => call(() => {
      const u = requireAdmin()
      const n = Math.floor(Number(qty))
      if (!n) throw new ApiError('পরিমাণ দিন', 422)
      const signed = ['damage', 'adjustment_out'].includes(type) ? -Math.abs(n) : type === 'adjustment' ? n : Math.abs(n)
      const x = findVariant(variant_id)
      if (x.v.stock + signed < 0) throw new ApiError('স্টক শূন্যের নিচে যাবে না', 422)
      move(variant_id, type === 'adjustment_out' ? 'adjustment' : type, signed, 'MANUAL', note, u)
      save(); return inventoryRows().find((r) => r.variant_id === Number(variant_id))
    }),
    movements: (params = {}) => call(() => {
      requireAdmin()
      let rows = db.stock_movements.map((m) => { const x = findVariant(m.variant_id); return { ...m, product_name: x?.p.name, label: x?.v.label, sku: x?.v.sku } })
      if (params.type) rows = rows.filter((m) => m.type === params.type)
      if (params.variant_id) rows = rows.filter((m) => m.variant_id === Number(params.variant_id))
      if (params.q) rows = rows.filter((m) => like(m.product_name, params.q) || like(m.sku, params.q) || like(m.reference, params.q))
      return paginate(rows, params)
    }),
    receivePO: (id) => call(() => {
      const u = requireAdmin()
      const po = db.purchase_orders.find((p) => p.id === Number(id))
      if (!po || po.status === 'received' || po.status === 'cancelled') throw new ApiError('এই PO রিসিভ করা যাবে না', 422)
      po.items.forEach((i) => {
        move(i.variant_id, 'purchase', i.qty, po.po_number, 'PO received', u)
        i.received_qty = i.qty
        const x = findVariant(i.variant_id); x.v.cost_price = i.unit_cost
      })
      po.status = 'received'; po.received_date = new Date().toISOString().slice(0, 10)
      save(); return adminGet('purchase-orders', po.id)
    }),
    setPOStatus: (id, status) => call(() => { requireAdmin(); const po = db.purchase_orders.find((p) => p.id === Number(id)); if (po.status === 'received') throw new ApiError('রিসিভ করা PO পরিবর্তন করা যাবে না', 422); po.status = status; save(); return adminGet('purchase-orders', po.id) }),
    reports: ({ from, to } = {}) => call(() => { requireAdmin(); return reportData(from, to) }),
    settings: () => call(() => { requireAdmin(); return clone(db.settings) }),
    saveSettings: (s) => call(() => { const u = requireAdmin(); if (u.role !== 'admin') throw new ApiError('শুধু অ্যাডমিন সেটিংস বদলাতে পারবেন', 403); Object.assign(db.settings, s); save(); return clone(db.settings) }),
    upload: (file) => new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return reject(new ApiError('শুধু JPG, PNG, WEBP ছবি দিন'))
      if (file.size > 3 * 1024 * 1024) return reject(new ApiError('ছবির সাইজ ৩MB এর কম হতে হবে'))
      resizeImage(file, 1600, 0.85).then((url) => resolve({ url }), () => reject(new ApiError('ফাইল পড়া যায়নি')))   // downscaled so it fits localStorage
    }),
    resetDemo: () => call(() => { db = initDb(); save(); return { ok: true } }),
  },
}
