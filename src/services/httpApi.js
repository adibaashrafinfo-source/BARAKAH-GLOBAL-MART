// LIVE adapter — talks to the PHP + MySQL API in server/api (cPanel).
import { prepareUpload } from './image'
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'bgm_token'

export class ApiError extends Error {
  constructor(message, status = 400, fields) { super(message); this.status = status; this.fields = fields }
}

function qs(params = {}) {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  return p.length ? '?' + new URLSearchParams(p).toString() : ''
}

async function request(method, path, body, isForm = false) {
  const headers = {}
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) headers.Authorization = 'Bearer ' + token
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined })
  } catch {
    throw new ApiError('সার্ভারের সাথে সংযোগ হচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।', 0)
  }
  let data = null
  try { data = await res.json() } catch { /* empty */ }
  if (!res.ok) {
    const fallback = res.status === 413 ? 'ফাইলটি সার্ভারের সীমার চেয়ে বড়। ছোট ছবি দিন।' : res.status === 401 ? 'আবার লগইন করুন' : res.status >= 500 ? 'সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।' : `Request failed (${res.status})`
    throw new ApiError(data?.error || fallback, res.status, data?.fields)
  }
  return data
}
const get = (p, params) => request('GET', p + qs(params))
const post = (p, b) => request('POST', p, b)
const put = (p, b) => request('PUT', p, b)
const del = (p) => request('DELETE', p)

export const httpApi = {
  mode: 'live',
  ApiError,
  auth: {
    login: (b) => post('/auth/login', b),
    register: (b) => post('/auth/register', b),
    me: () => get('/auth/me'),
    updateProfile: (b) => put('/auth/profile', b),
  },
  catalog: {
    products: (params) => get('/products', params),
    product: (slug) => get('/products/' + encodeURIComponent(slug)),
    categories: () => get('/categories'),
    settings: () => get('/settings'),
    latestReviews: () => get('/reviews/latest'),
  },
  shop: {
    validateCoupon: (code, subtotal) => post('/coupons/validate', { code, subtotal }),
    placeOrder: (b) => post('/orders', b),
    trackOrder: (order_number, phone) => get('/orders/track', { order_number, phone }),
    subscribe: (email) => post('/newsletter', { email }),
    review: (b) => post('/reviews', b),
    uploadReviewPhoto: (file) => { const f = new FormData(); f.append('file', file); return request('POST', '/reviews/upload', f, true) },
    contact: (b) => post('/contact', b),
  },
  my: {
    orders: () => get('/my/orders'),
    order: (id) => get('/my/orders/' + id),
    addresses: () => get('/my/addresses'),
    saveAddress: (a) => (a.id ? put('/my/addresses/' + a.id, a) : post('/my/addresses', a)),
    deleteAddress: (id) => del('/my/addresses/' + id),
    wishlist: () => get('/my/wishlist'),
    wishlistIds: () => get('/my/wishlist/ids'),
    toggleWishlist: (product_id) => post('/my/wishlist/toggle', { product_id }),
  },
  admin: {
    dashboard: () => get('/admin/dashboard'),
    list: (resource, params) => get('/admin/' + resource, params),
    get: (resource, id) => get(`/admin/${resource}/${id}`),
    create: (resource, data) => post('/admin/' + resource, data),
    update: (resource, id, data) => put(`/admin/${resource}/${id}`, data),
    remove: (resource, id) => del(`/admin/${resource}/${id}`),
    updateOrderStatus: (id, b) => post(`/admin/orders/${id}/status`, b),
    editOrder: (id, b) => put(`/admin/orders/${id}`, b),
    createOrder: (b) => post('/admin/orders', b),
    updateOrderPayment: (id, b) => post(`/admin/orders/${id}/payment`, b),
    inventory: (params) => get('/admin/inventory', params),
    adjustStock: (b) => post('/admin/inventory/adjust', b),
    movements: (params) => get('/admin/inventory/movements', params),
    receivePO: (id) => post(`/admin/purchase-orders/${id}/receive`),
    setPOStatus: (id, status) => post(`/admin/purchase-orders/${id}/status`, { status }),
    reports: (params) => get('/admin/reports', params),
    settings: () => get('/admin/settings'),
    saveSettings: (b) => put('/admin/settings', b),
    upload: async (file) => { const f = new FormData(); f.append('file', await prepareUpload(file), 'image'); return request('POST', '/admin/upload', f, true) },
    resetDemo: async () => ({ ok: false }),
  },
}
