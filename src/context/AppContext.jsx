import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import api from '../services/api'
import { settings as seedSettings } from '../data/seed'
import { shippingFee } from '../services/shared'

const Ctx = createContext(null)
const TOKEN_KEY = 'bgm_token'
const CART_KEY = 'bgm_cart'
const WISH_KEY = 'bgm_wishlist'
const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }

export function AppProvider({ children }) {
  // ---------- toast ----------
  const [toasts, setToasts] = useState([])
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-2), { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  // ---------- settings & categories ----------
  const [settings, setSettings] = useState(seedSettings)
  const [categories, setCategories] = useState([])
  useEffect(() => {
    api.catalog.settings().then(setSettings).catch(() => {})
    api.catalog.categories().then(setCategories).catch(() => {})
  }, [])

  // ---------- auth ----------
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) { setAuthReady(true); return }
    api.auth.me().then(setUser).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setAuthReady(true))
  }, [])
  const login = useCallback(async (creds) => {
    const r = await api.auth.login(creds)
    localStorage.setItem(TOKEN_KEY, r.token); setUser(r.user); return r.user
  }, [])
  const register = useCallback(async (data) => {
    const r = await api.auth.register(data)
    localStorage.setItem(TOKEN_KEY, r.token); setUser(r.user); return r.user
  }, [])
  // The wishlist is cleared too, so the next person who logs in on this device doesn't get it merged into their account.
  const logout = useCallback(() => { localStorage.removeItem(TOKEN_KEY); setUser(null); setWishlist([]) }, [])

  // ---------- cart ----------
  const [cart, setCart] = useState(() => readLS(CART_KEY, []))
  const [cartOpen, setCartOpen] = useState(false)
  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)) }, [cart])

  const addToCart = useCallback((product, variant, qty = 1, { open = true } = {}) => {
    setCart((c) => {
      const i = c.findIndex((x) => x.variant_id === variant.id)
      const max = Number(variant.stock)
      if (i >= 0) {
        const next = [...c]; next[i] = { ...next[i], qty: Math.min(max, next[i].qty + qty), price: Number(variant.price), stock: max }; return next
      }
      return [...c, { product_id: product.id, variant_id: variant.id, slug: product.slug, name: product.name, label: variant.label, image: product.images?.[0], price: Number(variant.price), compare_price: Number(variant.compare_price || 0), stock: max, qty: Math.min(max, qty) }]
    })
    if (open) setCartOpen(true)
    toast(`${product.name} (${variant.label}) কার্টে যোগ হয়েছে`)
  }, [toast])
  const updateQty = useCallback((variant_id, qty) => setCart((c) => c.map((x) => (x.variant_id === variant_id ? { ...x, qty: Math.max(1, Math.min(x.stock || 99, qty)) } : x))), [])
  const removeFromCart = useCallback((variant_id) => setCart((c) => c.filter((x) => x.variant_id !== variant_id)), [])
  const clearCart = useCallback(() => setCart([]), [])
  const cartCount = cart.reduce((s, x) => s + x.qty, 0)
  const cartSubtotal = cart.reduce((s, x) => s + x.qty * x.price, 0)
  const freeShipRemaining = Math.max(0, Number(settings.free_shipping_min || 0) - cartSubtotal)

  // ---------- wishlist (local for guests, synced when logged in) ----------
  const [wishlist, setWishlist] = useState(() => readLS(WISH_KEY, []))
  const synced = useRef(false)
  useEffect(() => { localStorage.setItem(WISH_KEY, JSON.stringify(wishlist)) }, [wishlist])
  useEffect(() => {
    if (!user) { synced.current = false; return }
    if (synced.current) return
    synced.current = true
    ;(async () => {
      try {
        let ids = await api.my.wishlistIds()
        for (const pid of wishlist) if (!ids.includes(pid)) ids = await api.my.toggleWishlist(pid)
        setWishlist(ids)
      } catch { /* ignore */ }
    })()
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleWishlist = useCallback(async (product) => {
    const has = wishlist.includes(product.id)
    setWishlist((w) => (has ? w.filter((x) => x !== product.id) : [...w, product.id]))
    toast(has ? 'উইশলিস্ট থেকে সরানো হয়েছে' : 'উইশলিস্টে যোগ হয়েছে', 'info')
    if (user) { try { setWishlist(await api.my.toggleWishlist(product.id)) } catch { /* ignore */ } }
  }, [wishlist, user, toast])

  // ---------- theme ----------
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const toggleTheme = useCallback(() => {
    setTheme((t) => { const n = t === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; localStorage.setItem('bgm_theme', n); return n })
  }, [])

  const value = useMemo(() => ({
    toast, settings, setSettings, categories, setCategories,
    user, setUser, authReady, login, register, logout,
    cart, cartOpen, setCartOpen, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartSubtotal, freeShipRemaining,
    shippingFor: (zone, subtotal) => shippingFee(settings, zone, subtotal),
    wishlist, toggleWishlist, theme, toggleTheme,
  }), [toast, settings, categories, user, authReady, login, register, logout, cart, cartOpen, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartSubtotal, freeShipRemaining, wishlist, toggleWishlist, theme, toggleTheme])

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="no-print fixed bottom-4 left-1/2 z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 md:bottom-6" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = t.type === 'error' ? AlertTriangle : t.type === 'info' ? Info : CheckCircle2
          return (
            <div key={t.id} className={`animate-toast flex items-start gap-3 rounded-[var(--radius-md)] px-4 py-3 text-sm text-white shadow-[var(--shadow-3)] ${t.type === 'error' ? 'bg-danger-600' : 'bg-brand-950'}`}>
              <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
              <p className="flex-1">{t.message}</p>
              <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="-m-1 p-1 opacity-80 hover:opacity-100" aria-label="বন্ধ করুন"><X className="size-4" /></button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}

export const useApp = () => useContext(Ctx)
