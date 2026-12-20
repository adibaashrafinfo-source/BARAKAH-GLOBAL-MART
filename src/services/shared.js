// Business rules shared by the demo adapter and mirrored in server/api (PHP).

export function shippingFee(settings, zone, subtotal) {
  if (!subtotal) return 0
  if (settings.free_shipping_min && subtotal >= Number(settings.free_shipping_min)) return 0
  return Number(zone === 'inside' ? settings.shipping_inside_dhaka : settings.shipping_outside_dhaka)
}

/** Returns { ok, discount, message } */
export function couponDiscount(coupon, subtotal, now = new Date()) {
  if (!coupon || !Number(coupon.is_active)) return { ok: false, message: 'এই কুপন কোডটি সঠিক নয়' }
  const today = new Date(now.getTime() + 6 * 3600000).toISOString().slice(0, 10)   // shop date (Bangladesh, UTC+6), same as the PHP API
  if (coupon.starts_at && today < String(coupon.starts_at).slice(0, 10)) return { ok: false, message: 'এই কুপন এখনো চালু হয়নি' }
  if (coupon.expires_at && today > String(coupon.expires_at).slice(0, 10)) return { ok: false, message: 'এই কুপনের মেয়াদ শেষ' }
  if (coupon.usage_limit && Number(coupon.used_count) >= Number(coupon.usage_limit)) return { ok: false, message: 'এই কুপনের ব্যবহার সীমা শেষ' }
  if (subtotal < Number(coupon.min_order || 0)) return { ok: false, message: `কমপক্ষে ৳${Number(coupon.min_order).toLocaleString('en-IN')} অর্ডারে এই কুপন প্রযোজ্য` }
  let d = coupon.type === 'percent' ? Math.round((subtotal * Number(coupon.value)) / 100) : Number(coupon.value)
  if (coupon.max_discount) d = Math.min(d, Number(coupon.max_discount))
  d = Math.min(d, subtotal)
  return { ok: true, discount: d, message: 'কুপন প্রয়োগ হয়েছে' }
}

export const ADMIN_ROLES = ['admin', 'manager', 'staff']

export function orderNumber(id, date = new Date()) {
  return `BGM-${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, '0')}-${1000 + id}`
}

export function normalizePhone(p = '') {
  let d = String(p).replace(/\D/g, '')
  if (d.startsWith('880')) d = d.slice(2)
  if (d.length === 10 && d.startsWith('1')) d = '0' + d
  return d
}
export const isValidBDPhone = (p) => /^01[3-9]\d{8}$/.test(normalizePhone(p))
