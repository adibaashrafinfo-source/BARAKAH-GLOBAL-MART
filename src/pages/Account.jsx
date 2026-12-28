import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LayoutDashboard, Package, MapPin, Heart, UserCog, LogOut, Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react'
import api, { isDemo } from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Badge, Button, EmptyState, Input, Logo, Modal, Select, Seo, Spinner, Checkbox } from '../components/ui'
import { ProductGrid } from '../components/product'
import { OrderItems, OrderTimeline } from './Checkout'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES, PAYMENT_METHODS } from '../data/seed'

export const STATUS_COLOR = { pending: 'amber', confirmed: 'blue', processing: 'blue', shipped: 'brown', delivered: 'green', cancelled: 'red', returned: 'gray' }

/* ---------- Auth ---------- */
function AuthShell({ title, sub, children }) {
  // Login and register are always dark: the whole page switches to the dark theme and goes back on leave.
  useLayoutEffect(() => {
    const el = document.documentElement; const prev = el.dataset.theme
    el.dataset.theme = 'dark'
    return () => { if (prev) el.dataset.theme = prev; else delete el.dataset.theme }
  }, [])
  // The glass card catches a soft light that follows the pointer.
  const glow = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`) }
  return (
    <div className="auth-stage">
      <div className="auth-photo" aria-hidden />
      <div className="auth-aurora" aria-hidden><i /><i /><i /></div>
      <div className="auth-grid" aria-hidden />
      <div className="glass-card" onPointerMove={glow}>
        <Link to="/" className="inline-block" aria-label="Barakah Global Mart হোম"><Logo className="h-12" /></Link>
        <h1 className="mt-6 text-3xl font-bold text-white">{title}</h1>
        {sub && <p className="mt-1.5 text-white/70">{sub}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

function PasswordInput(props) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-[30px] flex size-10 items-center justify-center text-ink-subtle hover:text-ink" aria-label={show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
    </div>
  )
}

// Only same-site paths are followed after login ("//other.site" or full URLs are ignored).
const safeNext = (n) => (typeof n === 'string' && /^\/(?![\/\\])/.test(n) ? n : null)
const afterLogin = (u, next) => safeNext(next) || (['admin', 'manager', 'staff'].includes(u.role) ? '/admin' : '/account')

export function Login() {
  const { login, user } = useApp()
  const nav = useNavigate()
  const next = new URLSearchParams(useLocation().search).get('next')
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={afterLogin(user, next)} replace />
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { const u = await login(f); nav(afterLogin(u, next), { replace: true }) } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="লগইন করুন" sub="অর্ডার দেখতে, ঠিকানা সেভ রাখতে ও দ্রুত চেকআউট করতে।">
      <Seo title="লগইন" noindex />
      {isDemo && (
        <Alert type="info" className="glass-alert mb-5">
          <b>ডেমো অ্যাকাউন্ট:</b><br />অ্যাডমিন: admin@barakahglobalmart.com / admin123<br />কাস্টমার হিসেবে দেখতে নিচে নতুন অ্যাকাউন্ট খুলুন।
          <div className="mt-2 flex gap-2"><button type="button" className="underline" onClick={() => setF({ email: 'admin@barakahglobalmart.com', password: 'admin123' })}>অ্যাডমিন বসান</button></div>
        </Alert>
      )}
      {err && <Alert type="error" className="glass-alert glass-alert-error mb-4">{err}</Alert>}
      <form onSubmit={submit} className="space-y-4">
        <Input label="ইমেইল বা মোবাইল নম্বর" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoComplete="username" />
        <PasswordInput label="পাসওয়ার্ড" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required autoComplete="current-password" />
        <Button type="submit" size="lg" className="w-full" loading={busy}>লগইন</Button>
      </form>
      <p className="mt-6 text-center text-ink-muted">নতুন? <Link to={`/register${next ? '?next=' + next : ''}`} className="font-semibold text-link underline">অ্যাকাউন্ট খুলুন</Link></p>
    </AuthShell>
  )
}

export function Register() {
  const { register, user } = useApp()
  const nav = useNavigate()
  const next = new URLSearchParams(useLocation().search).get('next')
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={safeNext(next) || '/account'} replace />
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setErrors({})
    try { await register(f); nav(safeNext(next) || '/account', { replace: true }) } catch (ex) { setErr(ex.message); setErrors(ex.fields || {}) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="অ্যাকাউন্ট খুলুন" sub="আগে এই নম্বরে অর্ডার করে থাকলে আগের অর্ডারগুলোও দেখতে পাবেন।">
      <Seo title="রেজিস্টার" noindex />
      {err && <Alert type="error" className="glass-alert glass-alert-error mb-4">{err}</Alert>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="নাম" value={f.name} onChange={up('name')} error={errors.name} required autoComplete="name" />
        <Input label="মোবাইল নম্বর" type="tel" value={f.phone} onChange={up('phone')} error={errors.phone} required autoComplete="tel" placeholder="01XXXXXXXXX" />
        <Input label="ইমেইল" type="email" value={f.email} onChange={up('email')} error={errors.email} required autoComplete="email" />
        <PasswordInput label="পাসওয়ার্ড" value={f.password} onChange={up('password')} error={errors.password} hint="কমপক্ষে ৬ অক্ষর" required autoComplete="new-password" />
        <Button type="submit" size="lg" className="w-full" loading={busy}>অ্যাকাউন্ট খুলুন</Button>
      </form>
      <p className="mt-6 text-center text-ink-muted">অ্যাকাউন্ট আছে? <Link to="/login" className="font-semibold text-link underline">লগইন করুন</Link></p>
    </AuthShell>
  )
}

/* ---------- Account layout ---------- */
export function AccountLayout() {
  const { user, authReady, logout } = useApp()
  const loc = useLocation()
  if (!authReady) return <Spinner />
  if (!user) return <Navigate to={`/login?next=${loc.pathname}`} replace />
  const links = [['/account', 'ড্যাশবোর্ড', LayoutDashboard, true], ['/account/orders', 'আমার অর্ডার', Package], ['/account/addresses', 'ঠিকানা', MapPin], ['/account/wishlist', 'উইশলিস্ট', Heart], ['/account/profile', 'প্রোফাইল', UserCog]]
  return (
    <div className="container-x py-8">
      <Seo title="আমার অ্যাকাউন্ট" noindex />
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <div className="mb-4 flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-800 text-lg font-bold text-white">{user.name?.[0]}</span>
            <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-sm text-ink-subtle">{user.phone}</p></div>
          </div>
          <nav aria-label="অ্যাকাউন্ট মেনু" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {links.map(([to, l, Icon, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-2.5 rounded-[var(--radius-md)] px-3 text-[15px] ${isActive ? 'bg-brand-50 font-semibold text-brand-800 dark:bg-surface-3 dark:text-link' : 'text-ink-muted hover:bg-surface-2'}`}><Icon className="size-4" aria-hidden />{l}</NavLink>
            ))}
            {['admin', 'manager', 'staff'].includes(user.role) && <NavLink to="/admin" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-[var(--radius-md)] px-3 text-[15px] text-ink-muted hover:bg-surface-2"><LayoutDashboard className="size-4" aria-hidden />অ্যাডমিন প্যানেল</NavLink>}
            <button onClick={logout} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-[var(--radius-md)] px-3 text-[15px] text-ink-muted hover:bg-danger-50 hover:text-danger-600"><LogOut className="size-4" aria-hidden />লগআউট</button>
          </nav>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  )
}

function OrdersTable({ orders }) {
  if (!orders.length) return <EmptyState icon={Package} title="এখনো কোনো অর্ডার নেই" text="প্রথম অর্ডারটি করে ফেলুন।" action={<Button as={Link} to="/shop">খেজুর দেখুন</Button>} />
  return (
    <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line">
      {orders.map((o) => (
        <li key={o.id}>
          <Link to={`/account/orders/${o.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 p-4 hover:bg-surface-2">
            <span className="min-w-36 font-semibold">{o.order_number}</span>
            <span className="text-sm text-ink-muted">{fmtDate(o.created_at)}</span>
            <span className="text-sm text-ink-muted">{o.items.length}টি পণ্য</span>
            <Badge color={STATUS_COLOR[o.status]} className="ml-auto">{ORDER_STATUSES[o.status]}</Badge>
            <span className="w-24 text-right font-bold">{taka(o.total)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function AccountHome() {
  const { user } = useApp()
  const [orders, setOrders] = useState(null)
  useEffect(() => { api.my.orders().then(setOrders) }, [])
  if (!orders) return <Spinner />
  const active = orders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status))
  const spent = orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0)
  return (
    <div>
      <h1 className="text-2xl font-bold">আসসালামু আলাইকুম, {user.name}</h1>
      <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
        {[['মোট অর্ডার', orders.length], ['চলমান অর্ডার', active.length], ['মোট কেনাকাটা', taka(spent)]].map(([l, v]) => (
          <div key={l} className="min-w-0 rounded-[var(--radius-lg)] bg-surface-2 p-3 sm:p-5"><dt className="text-xs text-ink-muted sm:text-sm">{l}</dt><dd className="mt-1 truncate text-lg font-bold tabular-nums sm:text-2xl">{v}</dd></div>
        ))}
      </dl>
      {active[0] && (
        <section className="mt-8 rounded-[var(--radius-lg)] border border-line p-5">
          <div className="mb-5 flex items-center justify-between"><h2 className="font-semibold">চলমান অর্ডার: {active[0].order_number}</h2><Link to={`/account/orders/${active[0].id}`} className="text-sm font-medium text-link hover:underline">বিস্তারিত</Link></div>
          <OrderTimeline order={active[0]} />
        </section>
      )}
      <h2 className="mb-3 mt-8 text-lg font-semibold">সাম্প্রতিক অর্ডার</h2>
      <OrdersTable orders={orders.slice(0, 5)} />
    </div>
  )
}

export function AccountOrders() {
  const [orders, setOrders] = useState(null)
  useEffect(() => { api.my.orders().then(setOrders) }, [])
  return <div><h1 className="mb-5 text-2xl font-bold">আমার অর্ডার</h1>{orders ? <OrdersTable orders={orders} /> : <Spinner />}</div>
}

export function AccountOrderDetail() {
  const { id } = useParams()
  const [o, setO] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.my.order(id).then(setO).catch((e) => setErr(e.message)) }, [id])
  if (err) return <Alert type="error">{err}</Alert>
  if (!o) return <Spinner />
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link to="/account/orders" className="text-sm text-link hover:underline">সব অর্ডার</Link><h1 className="text-2xl font-bold">{o.order_number}</h1><p className="text-sm text-ink-muted">{fmtDate(o.created_at, true)}</p></div>
        <Button as={Link} to={`/invoice/${o.id}`} variant="secondary" className="no-print">ইনভয়েস দেখুন / ডাউনলোড</Button>
      </div>
      <div className="rounded-[var(--radius-lg)] border border-line p-5"><OrderTimeline order={o} /></div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-line p-5"><h2 className="mb-2 font-semibold">পণ্য</h2><OrderItems order={o} /></div>
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-line p-5 text-[15px]">
          <div><h2 className="font-semibold">ডেলিভারি ঠিকানা</h2><p className="text-ink-muted">{o.customer_name}, {o.phone}<br />{o.address_line}{o.area && `, ${o.area}`}{o.city && `, ${o.city}`}</p></div>
          <div><h2 className="font-semibold">পেমেন্ট</h2><p className="text-ink-muted">{PAYMENT_METHODS[o.payment_method]} / {o.payment_status === 'paid' ? 'পরিশোধিত' : 'বাকি'}{o.transaction_id && ` / TrxID: ${o.transaction_id}`}</p></div>
          {o.notes && <div><h2 className="font-semibold">নোট</h2><p className="text-ink-muted">{o.notes}</p></div>}
        </div>
      </div>
    </div>
  )
}

const EMPTY_ADDR = { label: 'বাসা', name: '', phone: '', zone: 'inside', city: 'ঢাকা', area: '', address_line: '', is_default: 0 }
export function AccountAddresses() {
  const { toast } = useApp()
  const [list, setList] = useState(null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { api.my.addresses().then(setList) }, [])
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { setList(await api.my.saveAddress(edit)); setEdit(null); toast('ঠিকানা সেভ হয়েছে') } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const del = async (id) => { if (!confirm('এই ঠিকানাটি মুছবেন?')) return; setList(await api.my.deleteAddress(id)); toast('ঠিকানা মুছে ফেলা হয়েছে', 'info') }
  if (!list) return <Spinner />
  const up = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value })
  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-bold">সেভ করা ঠিকানা</h1><Button onClick={() => setEdit({ ...EMPTY_ADDR })}><Plus className="size-4" />নতুন ঠিকানা</Button></div>
      {list.length === 0 ? <EmptyState icon={MapPin} title="কোনো ঠিকানা সেভ নেই" text="ঠিকানা সেভ রাখলে চেকআউটে আর লিখতে হবে না।" /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-lg)] border border-line p-5">
              <div className="flex items-center gap-2"><b>{a.label}</b>{Number(a.is_default) === 1 && <Badge>ডিফল্ট</Badge>}</div>
              <p className="mt-2 text-[15px] text-ink-muted">{a.name}, {a.phone}<br />{a.address_line}, {a.area}, {a.city}<br />{a.zone === 'inside' ? 'ঢাকা সিটির ভেতরে' : 'ঢাকা সিটির বাইরে'}</p>
              <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEdit(a)}><Pencil className="size-3.5" />এডিট</Button><Button size="sm" variant="ghost" onClick={() => del(a.id)}><Trash2 className="size-3.5" />মুছুন</Button></div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'ঠিকানা এডিট' : 'নতুন ঠিকানা'} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>বাতিল</Button><Button type="submit" form="addr-form" loading={busy}>সেভ করুন</Button></>}>
        {edit && (
          <form id="addr-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {err && <Alert type="error" className="sm:col-span-2">{err}</Alert>}
            <Input label="লেবেল" value={edit.label} onChange={up('label')} placeholder="বাসা / অফিস" />
            <Select label="এলাকা" value={edit.zone} onChange={up('zone')}><option value="inside">ঢাকা সিটির ভেতরে</option><option value="outside">ঢাকা সিটির বাইরে</option></Select>
            <Input label="নাম" value={edit.name} onChange={up('name')} required />
            <Input label="মোবাইল" value={edit.phone} onChange={up('phone')} required />
            <Input label="জেলা / শহর" value={edit.city} onChange={up('city')} />
            <Input label="থানা / এলাকা" value={edit.area} onChange={up('area')} />
            <Input label="পূর্ণ ঠিকানা" value={edit.address_line} onChange={up('address_line')} required className="sm:col-span-2" />
            <Checkbox label="ডিফল্ট ঠিকানা হিসেবে রাখুন" checked={Number(edit.is_default) === 1} onChange={up('is_default')} />
          </form>
        )}
      </Modal>
    </div>
  )
}

export function AccountWishlist() {
  const { user, wishlist } = useApp()
  const [items, setItems] = useState(null)
  useEffect(() => {
    if (user) api.my.wishlist().then(setItems)
    else api.catalog.products({ limit: 100 }).then((r) => setItems(r.items.filter((p) => wishlist.includes(p.id))))
  }, [user, wishlist])
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">উইশলিস্ট</h1>
      {!items ? <Spinner /> : items.length === 0 ? <EmptyState icon={Heart} title="উইশলিস্ট খালি" text="পছন্দের খেজুরে হার্ট চাপুন, পরে এখানে পাবেন।" action={<Button as={Link} to="/shop">খেজুর দেখুন</Button>} /> : <ProductGrid products={items} className="grid-cols-2 md:grid-cols-3" />}
    </div>
  )
}

export function AccountProfile() {
  const { user, setUser, toast } = useApp()
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', email: user.email || '', current_password: '', new_password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({})
    try { setUser(await api.auth.updateProfile(f)); setF((x) => ({ ...x, current_password: '', new_password: '' })); toast('প্রোফাইল আপডেট হয়েছে') } catch (ex) { setErrors(ex.fields || {}); toast(ex.message, 'error') } finally { setBusy(false) }
  }
  return (
    <form onSubmit={save} className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">প্রোফাইল</h1>
      <Input label="নাম" value={f.name} onChange={up('name')} required />
      <Input label="মোবাইল" value={f.phone} onChange={up('phone')} />
      <Input label="ইমেইল" type="email" value={f.email} onChange={up('email')} />
      <h2 className="pt-4 font-semibold">পাসওয়ার্ড পরিবর্তন</h2>
      <PasswordInput label="বর্তমান পাসওয়ার্ড" value={f.current_password} onChange={up('current_password')} error={errors.current_password} autoComplete="current-password" />
      <PasswordInput label="নতুন পাসওয়ার্ড" value={f.new_password} onChange={up('new_password')} error={errors.new_password} autoComplete="new-password" />
      <Button type="submit" loading={busy}>সেভ করুন</Button>
    </form>
  )
}
