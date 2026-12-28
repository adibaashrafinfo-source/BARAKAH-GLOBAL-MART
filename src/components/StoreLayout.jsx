import { useEffect, useRef, useState } from 'react'
import { useScrollReveal, useScrolled } from './motion'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Heart, Home, LayoutGrid, Menu, Moon, Phone, Search, ShoppingBag, Sun, Trash2, Truck, User, X, MessageCircle, MapPin, Mail } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button, IconButton, Logo, QtyStepper } from './ui'
import api, { isDemo } from '../services/api'
import { taka } from '../services/format'
import { cms, safeHref, socialLinks } from '../services/cms'
import { SocialIcon } from './social'

function SearchBox({ onDone, autoFocus }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const nav = useNavigate()
  const boxRef = useRef(null)
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return }
    const t = setTimeout(() => api.catalog.products({ q, limit: 5 }).then((r) => { setRes(r.items); setOpen(true); setActive(-1) }).catch(() => {}), 220)
    return () => clearTimeout(t)
  }, [q])
  useEffect(() => {
    const close = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close)
  }, [])
  const go = (path) => { setOpen(false); setQ(''); onDone?.(); nav(path) }
  const submit = (e) => { e.preventDefault(); if (active >= 0 && res[active]) go('/product/' + res[active].slug); else if (q.trim()) go('/shop?q=' + encodeURIComponent(q.trim())) }
  const onKey = (e) => {
    if (!open || !res.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % res.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + res.length) % res.length) }
    if (e.key === 'Escape') setOpen(false)
  }
  return (
    <div ref={boxRef} className="relative w-full">
      <form role="search" onSubmit={submit}>
        <label htmlFor="site-search" className="sr-only">খেজুর খুঁজুন</label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-subtle" aria-hidden />
        <input id="site-search" autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} onFocus={() => res.length && setOpen(true)}
          placeholder="আজওয়া, মেডজুল, সুক্কারি… খুঁজুন" autoComplete="off" role="combobox" aria-expanded={open} aria-controls="search-results" aria-autocomplete="list"
          className="h-11 w-full rounded-full border border-line-strong bg-surface-2 pl-11 pr-4 transition focus:border-primary focus:bg-surface focus:outline-none focus:ring-3 focus:ring-brand-500/25" />
      </form>
      {open && q.trim().length >= 2 && (
        <ul id="search-results" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-3)]">
          {res.length === 0 && <li className="px-4 py-4 text-sm text-ink-muted">"{q}" নামে কোনো খেজুর পাওয়া যায়নি। অন্য নাম লিখে দেখুন।</li>}
          {res.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button type="button" onClick={() => go('/product/' + p.slug)} onMouseEnter={() => setActive(i)} className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === active ? 'bg-surface-2' : ''}`}>
                <img src={p.images[0]} alt="" className="size-11 rounded-[var(--radius-sm)] object-cover" loading="lazy" />
                <span className="flex-1"><span className="block font-medium">{p.name}</span><span className="block text-xs text-ink-subtle">{p.name_en}</span></span>
                <span className="text-sm font-semibold">{taka(Math.min(...p.variants.map((v) => v.price)))}</span>
              </button>
            </li>
          ))}
          {res.length > 0 && <li><button type="button" onClick={submit} className="w-full border-t border-line px-4 py-2.5 text-left text-sm font-medium text-link hover:bg-surface-2">"{q}" এর সব ফলাফল দেখুন</button></li>}
        </ul>
      )}
    </div>
  )
}

function Header() {
  const { cartCount, setCartOpen, wishlist, user, categories, settings, theme, toggleTheme } = useApp()
  const c = cms(settings); const bar = safeHref(c.announcement_link)
  const [menu, setMenu] = useState(false)
  const scrolled = useScrolled()
  const loc = useLocation()
  const onAuth = /^\/(login|register)\/?$/.test(loc.pathname)   // these pages are dark-only, so no theme switch
  useEffect(() => setMenu(false), [loc.key]) // key also changes for a link to the current page
  const accountTo = user ? (['admin', 'manager', 'staff'].includes(user.role) ? '/admin' : '/account') : '/login'
  const navCls = ({ isActive }) => `relative py-3 text-[0.95rem] font-medium transition-colors hover:text-brand-800 dark:hover:text-link ${isActive ? 'text-brand-800 dark:text-link after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-500' : 'text-ink-muted'}`
  return (
    <>
      <header className={`sticky top-0 z-40 bg-surface/95 backdrop-blur transition-shadow duration-300 supports-[backdrop-filter]:bg-surface/85 ${scrolled ? 'shadow-[var(--shadow-2)]' : ''}`}>
        <div className="on-dark bg-brand-900 text-white">
          <div className="container-x flex h-9 items-center justify-between gap-4 text-[13px]">
            {(() => { const msg = <><Truck className="size-4 shrink-0 text-brand-300" aria-hidden /><span className="truncate">{c.announcement}</span></>; return bar ? (/^https?:/i.test(bar) ? <a href={bar} className="flex min-w-0 items-center gap-2 hover:underline">{msg}</a> : <Link to={bar} className="flex min-w-0 items-center gap-2 hover:underline">{msg}</Link>) : <p className="flex min-w-0 items-center gap-2">{msg}</p> })()}
            <a href={`tel:${settings.phone?.replace(/\s|-/g, '')}`} className="hidden shrink-0 items-center gap-1.5 hover:underline sm:flex"><Phone className="size-3.5" aria-hidden />{c.topbar_phone_label}: {settings.phone}</a>
          </div>
        </div>
        <div className="border-b border-line">
          <div className="container-x flex h-16 items-center gap-3 md:h-[76px] md:gap-6">
            <IconButton label="মেনু খুলুন" className="-ml-2 lg:hidden" onClick={() => setMenu(true)}><Menu className="size-6" /></IconButton>
            <Link to="/" className="shrink-0" aria-label="Barakah Global Mart হোম" onClick={() => { if (loc.pathname === '/' && !loc.search) window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Logo className="h-10 md:h-[52px]" /></Link>
            <div className="mx-auto hidden max-w-xl flex-1 md:block"><SearchBox /></div>
            <div className="ml-auto flex items-center md:ml-0">
              {!onAuth && <IconButton label={theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'} onClick={toggleTheme} className="hidden sm:inline-flex">{theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}</IconButton>}
              <Link to={accountTo} aria-label={user ? 'আমার অ্যাকাউন্ট' : 'লগইন'} className="hidden size-11 items-center justify-center rounded-full hover:bg-surface-2 sm:inline-flex"><User className="size-5" /></Link>
              <Link to="/account/wishlist" aria-label={`উইশলিস্ট (${wishlist.length})`} className="relative hidden size-11 items-center justify-center rounded-full hover:bg-surface-2 sm:inline-flex">
                <Heart className="size-5" />{wishlist.length > 0 && <span className="absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold leading-5 text-date-900">{wishlist.length}</span>}
              </Link>
              <IconButton label={`কার্ট (${cartCount}টি পণ্য)`} badge={cartCount} onClick={() => setCartOpen(true)}><ShoppingBag className="size-5" /></IconButton>
            </div>
          </div>
          <div className="container-x pb-3 md:hidden"><SearchBox /></div>
        </div>
        <nav aria-label="প্রধান মেনু" className="hidden border-b border-line lg:block">
          <div className="container-x flex items-center gap-7">
            <NavLink to="/shop" end className={navCls}>সব খেজুর</NavLink>
            {categories.map((c) => <NavLink key={c.id} to={`/category/${c.slug}`} className={navCls}>{c.name}</NavLink>)}
            <span className="ml-auto" />
            <NavLink to="/track-order" className={navCls}>অর্ডার ট্র্যাক</NavLink>
            <NavLink to="/contact" className={navCls}>যোগাযোগ</NavLink>
          </div>
        </nav>
      </header>
      {/* Outside the header: its backdrop-blur would size the fixed drawer to the header instead of the screen. */}
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-brand-950/50" onClick={() => setMenu(false)} aria-hidden />
          <nav aria-label="মোবাইল মেনু" className="animate-drawer-left absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <Link to="/" onClick={() => setMenu(false)} aria-label="Barakah Global Mart হোম"><Logo className="h-10" /></Link>
              <IconButton label="মেনু বন্ধ করুন" onClick={() => setMenu(false)}><X className="size-5" /></IconButton>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-3">
              {[{ to: '/shop', label: 'সব খেজুর' }, ...categories.map((c) => ({ to: `/category/${c.slug}`, label: c.name })), { to: '/track-order', label: 'অর্ডার ট্র্যাক করুন' }, { to: '/about', label: 'আমাদের সম্পর্কে' }, { to: '/faq', label: 'সাধারণ প্রশ্ন' }, { to: '/contact', label: 'যোগাযোগ' }].map((l) => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) => `flex min-h-12 items-center rounded-[var(--radius-md)] px-3 text-base ${isActive ? 'bg-brand-50 font-semibold text-brand-800 dark:bg-surface-3 dark:text-link' : 'hover:bg-surface-2'}`}>{l.label}</NavLink>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-line p-3">
              <Button as={Link} to={accountTo} variant="secondary"><User className="size-4" />{user ? 'অ্যাকাউন্ট' : 'লগইন'}</Button>
              {!onAuth && <Button variant="secondary" onClick={toggleTheme}>{theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}{theme === 'dark' ? 'লাইট' : 'ডার্ক'}</Button>}
            </div>
          </nav>
        </div>
      )}
    </>
  )
}

function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateQty, removeFromCart, cartSubtotal, freeShipRemaining, settings } = useApp()
  const nav = useNavigate()
  const ref = useRef(null)
  useEffect(() => {
    if (!cartOpen) return
    const onKey = (e) => e.key === 'Escape' && setCartOpen(false)
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [cartOpen, setCartOpen])
  if (!cartOpen) return null
  const min = Number(settings.free_shipping_min || 0)
  const pct = min ? Math.min(100, (cartSubtotal / min) * 100) : 100
  return (
    <div className="fixed inset-0 z-[80]">
      <div className="animate-fade absolute inset-0 bg-brand-950/50" onClick={() => setCartOpen(false)} aria-hidden />
      <aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="শপিং কার্ট" className="animate-drawer absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-[var(--shadow-3)] focus:outline-none">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-lg font-semibold">আপনার কার্ট {cart.length > 0 && <span className="text-ink-subtle">({cart.length})</span>}</h2>
          <IconButton label="কার্ট বন্ধ করুন" onClick={() => setCartOpen(false)} className="-mr-2"><X className="size-5" /></IconButton>
        </div>
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <ShoppingBag className="mb-4 size-12 text-brand-300" aria-hidden />
            <p className="text-lg font-semibold">কার্ট এখনো খালি</p>
            <p className="mt-1 text-ink-muted">পছন্দের খেজুর বেছে কার্টে যোগ করুন।</p>
            <Button className="mt-6" onClick={() => { setCartOpen(false); nav('/shop') }}>খেজুর দেখুন</Button>
          </div>
        ) : (
          <>
            <div className="border-b border-line bg-surface-2 px-5 py-3">
              <p className="text-sm">{freeShipRemaining > 0 ? <>আর <b>{taka(freeShipRemaining)}</b> কিনলে ডেলিভারি ফ্রি</> : <b className="text-brand-800 dark:text-link">আপনার অর্ডারে ডেলিভারি ফ্রি</b>}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="ফ্রি ডেলিভারির অগ্রগতি"><div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: pct + '%' }} /></div>
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {cart.map((it) => (
                <li key={it.variant_id} className="flex gap-3 py-4">
                  <Link to={'/product/' + it.slug} onClick={() => setCartOpen(false)} className="shrink-0"><img src={it.image} alt={it.name} className="size-20 rounded-[var(--radius-md)] object-cover" /></Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div><Link to={'/product/' + it.slug} onClick={() => setCartOpen(false)} className="font-medium leading-snug hover:text-link">{it.name}</Link><p className="text-sm text-ink-subtle">{it.label}</p></div>
                      <button onClick={() => removeFromCart(it.variant_id)} className="-mr-2 -mt-1 flex size-9 items-center justify-center rounded-full text-ink-subtle hover:bg-danger-50 hover:text-danger-600" aria-label={`${it.name} সরান`}><Trash2 className="size-4" /></button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QtyStepper size="sm" value={it.qty} max={it.stock} onChange={(q) => updateQty(it.variant_id, q)} />
                      <span className="font-semibold">{taka(it.price * it.qty)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-4">
              <div className="mb-3 flex justify-between text-base"><span className="text-ink-muted">সাবটোটাল</span><b>{taka(cartSubtotal)}</b></div>
              <Button size="lg" className="w-full" onClick={() => { setCartOpen(false); nav('/checkout') }}>চেকআউট করুন</Button>
              <button onClick={() => { setCartOpen(false); nav('/cart') }} className="mt-2 min-h-11 w-full text-sm font-medium text-link hover:underline">পুরো কার্ট দেখুন</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

function Footer() {
  const { settings, categories } = useApp()
  const c = cms(settings); const socials = socialLinks(settings)
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle')
  const subscribe = async (e) => {
    e.preventDefault(); setState('loading')
    try { await api.shop.subscribe(email); setState('done'); setEmail('') } catch { setState('error') }
  }
  return (
    <footer className="on-dark mt-20 bg-brand-950 text-brand-100">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo className="h-12" onDark />
          <p className="mt-4 max-w-xs text-brand-200">{c.footer_about}</p>
          {socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="সোশ্যাল মিডিয়া">
              {socials.map((x) => <li key={x.key}><a href={x.href} target="_blank" rel="noopener noreferrer" aria-label={x.label} title={x.label} className="flex size-11 items-center justify-center rounded-full border border-brand-800 text-brand-100 transition-colors hover:border-brand-400 hover:bg-brand-900 hover:text-white"><SocialIcon name={x.key} /></a></li>)}
            </ul>
          )}
          <ul className="mt-5 space-y-2.5 text-[15px]">
            <li className="flex gap-2.5"><MapPin className="mt-1 size-4 shrink-0 text-brand-400" aria-hidden />{settings.address} ({settings.address_en})</li>
            <li><a href={`tel:${settings.phone?.replace(/\s|-/g, '')}`} className="flex min-h-11 items-center gap-2.5 hover:text-white"><Phone className="mt-1 size-4 shrink-0 text-brand-400" aria-hidden />{settings.phone}</a></li>
            <li><a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2.5 hover:text-white"><MessageCircle className="mt-1 size-4 shrink-0 text-brand-400" aria-hidden />হোয়াটসঅ্যাপে মেসেজ</a></li>
            <li><a href={`mailto:${settings.email}`} className="flex min-h-11 items-center gap-2.5 hover:text-white"><Mail className="mt-1 size-4 shrink-0 text-brand-400" aria-hidden />{settings.email}</a></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-semibold text-white">খেজুর</h2>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link to="/shop" className="hover:text-white">সব খেজুর</Link></li>
            {categories.map((c) => <li key={c.id}><Link to={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-semibold text-white">সহায়তা</h2>
          <ul className="space-y-2.5 text-[15px]">
            <li><Link to="/track-order" className="hover:text-white">অর্ডার ট্র্যাক করুন</Link></li>
            <li><Link to="/faq" className="hover:text-white">সাধারণ প্রশ্ন</Link></li>
            <li><Link to="/page/delivery-policy" className="hover:text-white">ডেলিভারি নীতি</Link></li>
            <li><Link to="/page/return-policy" className="hover:text-white">রিটার্ন ও রিফান্ড</Link></li>
            <li><Link to="/about" className="hover:text-white">আমাদের সম্পর্কে</Link></li>
            <li><Link to="/page/privacy-policy" className="hover:text-white">প্রাইভেসি পলিসি</Link></li>
            <li><Link to="/page/terms" className="hover:text-white">শর্তাবলি</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-semibold text-white">{c.footer_news_title}</h2>
          <p className="mb-4 text-[15px] text-brand-200">{c.footer_news_text}</p>
          <form onSubmit={subscribe} className="flex gap-2">
            <label htmlFor="nl-email" className="sr-only">ইমেইল</label>
            <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="আপনার ইমেইল" className="h-11 min-w-0 flex-1 rounded-[var(--radius-md)] border border-brand-800 bg-brand-900 px-3 text-white placeholder:text-brand-300 focus:border-brand-400 focus:outline-none" />
            <Button type="submit" variant="gold" loading={state === 'loading'}>সাবস্ক্রাইব</Button>
          </form>
          <p className="mt-2 text-sm" role="status">{state === 'done' && <span className="text-brand-300">ধন্যবাদ! সাবস্ক্রাইব হয়েছে।</span>}{state === 'error' && <span className="text-[#fda29b]">সঠিক ইমেইল দিয়ে আবার চেষ্টা করুন।</span>}</p>
          <h2 className="mb-3 mt-6 font-semibold text-white">পেমেন্ট</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            {['ক্যাশ অন ডেলিভারি', 'বিকাশ', 'নগদ'].map((m) => <span key={m} className="rounded-[var(--radius-sm)] border border-brand-800 px-2.5 py-1">{m}</span>)}
          </div>
        </div>
      </div>
      <div className="border-t border-brand-900">
        <div className="container-x flex flex-col gap-2 py-5 text-sm text-brand-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {c.footer_copyright}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:pr-[4.5rem]">
            {isDemo && <p className="rounded-full bg-brand-900 px-3 py-1 text-xs">ডেমো মোড — ডেটা শুধু এই ব্রাউজারে সেভ হচ্ছে</p>}
            {c.footer_credit_text && (
              <p>{c.footer_credit_prefix}{' '}
                {safeHref(c.footer_credit_link)
                  ? <a href={safeHref(c.footer_credit_link)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-white underline-offset-4 hover:underline sm:min-h-0">{c.footer_credit_text}<span className="sr-only"> (নতুন ট্যাবে খুলবে)</span></a>
                  : <b className="font-semibold text-white">{c.footer_credit_text}</b>}
              </p>
            )}
          </div>
        </div>
      </div>
    </footer>
  )
}

function FloatingWhatsApp() {
  const { settings } = useApp()
  return (
    <a href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি খেজুর অর্ডার করতে চাই।')}`} target="_blank" rel="noopener noreferrer"
      className="no-print fixed bottom-5 right-5 z-30 hidden size-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-[var(--shadow-3)] transition-transform hover:scale-105 md:flex" aria-label="হোয়াটসঅ্যাপে অর্ডার করুন">
      <MessageCircle className="size-6" />
    </a>
  )
}

// Bottom tab bar for phones: floating glass pill with a sliding active indicator.
// Hidden on product pages (their own sticky buy bar) and checkout (keeps the form clear).
const TAB_HIDDEN = (path) => path.startsWith('/product/') || path === '/checkout'
function activeTabIndex(path) {
  if (path === '/') return 0
  if (path.startsWith('/shop') || path.startsWith('/category/')) return 1
  if (path.startsWith('/account/wishlist')) return 3
  if (path.startsWith('/account') || path === '/login' || path.startsWith('/admin')) return 4
  return -1
}
function MobileTabBar() {
  const { cartCount, setCartOpen, wishlist, user } = useApp()
  const { pathname } = useLocation()
  const accountTo = user ? (['admin', 'manager', 'staff'].includes(user.role) ? '/admin' : '/account') : '/login'
  const active = activeTabIndex(pathname)
  const tabCls = ({ isActive }) => `relative z-10 flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors ${isActive ? 'text-brand-800 dark:text-link' : 'text-ink-muted'}`
  const badge = (n) => n > 0 && <span className="absolute right-[calc(50%-18px)] top-1.5 flex min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold leading-4 text-date-900" aria-hidden>{n > 99 ? '99+' : n}</span>
  const items = [
    { kind: 'link', to: '/', end: true, label: 'হোম', Icon: Home },
    { kind: 'link', to: '/shop', label: 'খেজুর', Icon: LayoutGrid },
    { kind: 'cart', label: 'কার্ট', Icon: ShoppingBag },
    { kind: 'link', to: '/account/wishlist', label: 'পছন্দ', Icon: Heart },
    { kind: 'link', to: accountTo, label: user ? 'অ্যাকাউন্ট' : 'লগইন', Icon: User },
  ]
  if (TAB_HIDDEN(pathname)) return null
  return (
    <nav aria-label="মোবাইল নেভিগেশন" className="no-print fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden">
      <div className="relative flex h-[68px] items-stretch rounded-full border border-line bg-surface/90 p-1.5 shadow-[var(--shadow-3)] backdrop-blur-xl supports-[backdrop-filter]:bg-surface/80">
        {active >= 0 && <span aria-hidden className="absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/5)] rounded-full bg-brand-50 transition-transform duration-500 [transition-timing-function:cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none dark:bg-surface-3" style={{ transform: `translateX(${active * 100}%)` }} />}
        {items.map((it) => {
          const Icon = it.Icon
          const isActive = it.kind === 'link' && active === items.indexOf(it)
          const content = (
            <>
              <span className="relative flex size-7 items-center justify-center">
                <Icon className={`size-[22px] transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110' : ''}`} strokeWidth={isActive ? 2.25 : 1.8} aria-hidden />
                {it.kind === 'cart' && badge(cartCount)}
                {it.label === 'পছন্দ' && badge(wishlist.length)}
              </span>
              <span className="leading-none">{it.label}</span>
            </>
          )
          if (it.kind === 'cart') return <button key="cart" type="button" onClick={() => setCartOpen(true)} aria-label={`কার্ট (${cartCount}টি পণ্য)`} className="relative z-10 flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-ink-muted">{content}</button>
          return <NavLink key={it.label} to={it.to} end={it.end} className={tabCls} aria-current={isActive ? 'page' : undefined}>{content}</NavLink>
        })}
      </div>
    </nav>
  )
}

export default function StoreLayout() {
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  useScrollReveal(mainRef)
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const tabs = !TAB_HIDDEN(pathname)
  return (
    <div className={`flex min-h-screen flex-col ${tabs ? 'pb-[calc(env(safe-area-inset-bottom)+6rem)] md:pb-0' : ''}`}>
      <a href="#main" className="sr-only z-[100] rounded-md bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">মূল কনটেন্টে যান</a>
      <Header />
      <main id="main" ref={mainRef} className="flex-1"><Outlet /></main>
      <Footer />
      <MobileTabBar />
      <CartDrawer />
      <FloatingWhatsApp />
    </div>
  )
}
