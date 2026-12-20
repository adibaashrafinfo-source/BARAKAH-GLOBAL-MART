/** Today's date (or the given time) as YYYY-MM-DD on the user's own clock, not UTC. */
export const localDay = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

export const taka = (n) => '৳' + Math.round(Number(n) || 0).toLocaleString('en-IN')

export const fmtDate = (d, withTime = false) => {
  if (!d) return '—'
  const dt = new Date(d)
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })
}

export function productPricing(p) {
  const vs = (p?.variants || []).filter((v) => Number(v.is_active) !== 0)
  if (!vs.length) return { price: 0, compare: 0, inStock: false, stock: 0 }
  const cheapest = vs.reduce((a, b) => (Number(b.price) < Number(a.price) ? b : a))
  const stock = vs.reduce((s, v) => s + Number(v.stock || 0), 0)
  return { price: Number(cheapest.price), compare: Number(cheapest.compare_price || 0), inStock: stock > 0, stock, cheapest }
}

export const perKg = (v) => (v?.weight_g ? Math.round((Number(v.price) / Number(v.weight_g)) * 1000) : null)

export const discountPct = (price, compare) => (compare > price ? Math.round(((compare - price) / compare) * 100) : 0)

export const bnDigits = (s) => String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d])

export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')
