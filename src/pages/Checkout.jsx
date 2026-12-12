import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ShoppingBag, Trash2, CheckCircle2, Lock, Tag, PackageSearch, Check, XCircle } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Breadcrumbs, Button, EmptyState, Input, QtyStepper, Seo, Textarea } from '../components/ui'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES, PAYMENT_METHODS } from '../data/seed'

/* ---------- shared order pieces ---------- */
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
export function OrderTimeline({ order }) {
  if (['cancelled', 'returned'].includes(order.status)) {
    return <Alert type="error" className="flex items-center gap-2"><XCircle className="size-5" aria-hidden />এই অর্ডারটি {ORDER_STATUSES[order.status]} করা হয়েছে।</Alert>
  }
  const cur = FLOW.indexOf(order.status)
  const when = (s) => order.history?.filter((h) => h.status === s).pop()?.created_at
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="অর্ডারের অবস্থা">
      {FLOW.map((s, i) => {
        const done = i <= cur
        return (
          <li key={s} className="relative flex flex-col items-center text-center" aria-current={i === cur ? 'step' : undefined}>
            {i > 0 && <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= cur ? 'bg-brand-600' : 'bg-line'}`} aria-hidden />}
            <span className={`relative flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold ${done ? 'border-brand-600 bg-brand-600 text-white' : 'border-line-strong bg-surface text-ink-subtle'}`}>{done ? <Check className="size-4" aria-hidden /> : i + 1}</span>
            <span className={`mt-2 text-xs sm:text-sm ${i === cur ? 'font-semibold' : 'text-ink-muted'}`}>{ORDER_STATUSES[s]}</span>
            {when(s) && <span className="hidden text-[11px] text-ink-subtle sm:block">{fmtDate(when(s))}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function OrderItems({ order }) {
  return (
    <div>
      <ul className="divide-y divide-line">
        {order.items.map((it) => (
          <li key={it.variant_id} className="flex items-center gap-3 py-3">
            {it.image && <img src={it.image} alt="" className="size-14 rounded-[var(--radius-md)] object-cover" />}
            <div className="flex-1"><p className="font-medium">{it.product_name}</p><p className="text-sm text-ink-subtle">{it.variant_label} × {it.qty}</p></div>
            <span className="font-semibold">{taka(it.line_total)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-[15px]">
        <div className="flex justify-between"><dt className="text-ink-muted">সাবটোটাল</dt><dd>{taka(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between"><dt className="text-ink-muted">ছাড় {order.coupon_code && `(${order.coupon_code})`}</dt><dd className="text-brand-700 dark:text-link">−{taka(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink-muted">ডেলিভারি</dt><dd>{order.shipping_fee ? taka(order.shipping_fee) : 'ফ্রি'}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>মোট</dt><dd>{taka(order.total)}</dd></div>
      </dl>
    </div>
  )
}

/* ---------- Cart page ---------- */
export function CartPage() {
  const { cart, updateQty, removeFromCart, cartSubtotal, freeShipRemaining } = useApp()
  const nav = useNavigate()
  return (
    <div className="container-x pt-5">
      <Seo title="শপিং কার্ট" noindex />
      <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'কার্ট' }]} />
      <h1 className="mt-4 text-3xl font-bold">শপিং কার্ট</h1>
      {cart.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="কার্ট এখনো খালি" text="পছন্দের খেজুর বেছে কার্টে যোগ করুন।" action={<Button as={Link} to="/shop">খেজুর দেখুন</Button>} />
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-line border-y border-line">
            {cart.map((it) => (
              <li key={it.variant_id} className="flex gap-4 py-5">
                <Link to={'/product/' + it.slug}><img src={it.image} alt={it.name} className="size-24 rounded-[var(--radius-md)] object-cover sm:size-28" /></Link>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex-1"><Link to={'/product/' + it.slug} className="text-lg font-semibold hover:text-link">{it.name}</Link><p className="text-ink-subtle">{it.label} / {taka(it.price)}</p></div>
                  <QtyStepper value={it.qty} max={it.stock} onChange={(q) => updateQty(it.variant_id, q)} />
                  <span className="w-24 font-bold sm:text-right">{taka(it.price * it.qty)}</span>
                  <button onClick={() => removeFromCart(it.variant_id)} className="flex min-h-11 items-center gap-1 text-sm text-ink-subtle hover:text-danger-600 sm:size-11 sm:justify-center" aria-label={`${it.name} সরান`}><Trash2 className="size-4" aria-hidden /><span className="sm:sr-only">সরান</span></button>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-[var(--radius-lg)] bg-surface-2 p-5 lg:sticky lg:top-40">
            <div className="flex justify-between text-lg"><span>সাবটোটাল</span><b>{taka(cartSubtotal)}</b></div>
            <p className="mt-2 text-sm text-ink-muted">{freeShipRemaining > 0 ? `আর ${taka(freeShipRemaining)} কিনলে ডেলিভারি ফ্রি। ` : 'ডেলিভারি ফ্রি! '}ডেলিভারি চার্জ ও কুপন চেকআউটে হিসাব হবে।</p>
            <Button size="lg" className="mt-5 w-full" onClick={() => nav('/checkout')}>চেকআউট করুন</Button>
            <Link to="/shop" className="mt-3 block text-center text-sm font-medium text-link hover:underline">আরো কেনাকাটা করুন</Link>
          </aside>
        </div>
      )}
    </div>
  )
}

/* ---------- Checkout ---------- */
export function Checkout() {
  const { cart, updateQty, cartSubtotal, clearCart, settings, user, shippingFor } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState({ customer_name: '', phone: '', email: '', shipping_zone: 'inside', city: 'ঢাকা', area: '', address_line: '', payment_method: 'cod', transaction_id: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [addresses, setAddresses] = useState([])

  useEffect(() => {
    if (!user) return
    setF((x) => ({ ...x, customer_name: x.customer_name || user.name, phone: x.phone || user.phone || '', email: x.email || user.email || '' }))
    api.my.addresses().then((a) => { setAddresses(a); const d = a.find((x) => x.is_default) || a[0]; if (d) applyAddress(d) }).catch(() => {})
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps
  const applyAddress = (a) => setF((x) => ({ ...x, customer_name: a.name, phone: a.phone, shipping_zone: a.zone, city: a.city, area: a.area, address_line: a.address_line }))
  const up = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })) }

  const discount = coupon?.discount || 0
  const shipping = shippingFor(f.shipping_zone, cartSubtotal - discount)
  const total = cartSubtotal - discount + shipping

  // re-validate coupon if cart changes
  useEffect(() => { if (coupon) api.shop.validateCoupon(coupon.code, cartSubtotal).then(setCoupon).catch((e) => { setCoupon(null); setCouponMsg(e.message) }) }, [cartSubtotal]) // eslint-disable-line react-hooks/exhaustive-deps

  const applyCoupon = async () => {
    if (!couponInput.trim()) return
    setCouponMsg('')
    try { const c = await api.shop.validateCoupon(couponInput, cartSubtotal); setCoupon(c); setCouponMsg(`${taka(c.discount)} ছাড় যোগ হয়েছে`) }
    catch (e) { setCoupon(null); setCouponMsg(e.message) }
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setFormError(''); setErrors({})
    try {
      const order = await api.shop.placeOrder({ ...f, coupon_code: coupon?.code, items: cart.map((c) => ({ variant_id: c.variant_id, qty: c.qty })) })
      clearCart()
      nav(`/order-success/${order.order_number}`, { state: { order }, replace: true })
    } catch (ex) {
      setErrors(ex.fields || {}); setFormError(ex.message)
      const firstField = ex.fields && Object.keys(ex.fields)[0]
      if (firstField) document.querySelector(`[name="${firstField}"]`)?.focus()
      else window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally { setBusy(false) }
  }

  if (!cart.length) return <div className="container-x py-10"><Seo title="চেকআউট" noindex /><EmptyState icon={ShoppingBag} title="কার্ট খালি" text="চেকআউট করতে আগে কার্টে খেজুর যোগ করুন।" action={<Button as={Link} to="/shop">খেজুর দেখুন</Button>} /></div>

  const payOpts = [['cod', settings.cod_enabled], ['bkash', settings.bkash_enabled], ['nagad', settings.nagad_enabled]].filter(([, on]) => Number(on))
  const sectionCls = 'rounded-[var(--radius-lg)] border border-line p-5 md:p-6'
  return (
    <div className="container-x pt-5">
      <Seo title="চেকআউট" noindex />
      <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'কার্ট', to: '/cart' }, { label: 'চেকআউট' }]} />
      <h1 className="mt-4 text-3xl font-bold">চেকআউট</h1>
      {!user && <p className="mt-1 text-ink-muted">অ্যাকাউন্ট ছাড়াই অর্ডার করতে পারবেন। আগে কিনেছেন? <Link to="/login?next=/checkout" className="font-medium text-link underline">লগইন করুন</Link></p>}
      {formError && <Alert type="error" className="mt-4">{formError}</Alert>}

      <form onSubmit={submit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
        <div className="space-y-6">
          <section className={sectionCls} aria-labelledby="c1">
            <h2 id="c1" className="text-lg font-semibold">যোগাযোগের তথ্য</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="আপনার নাম" name="customer_name" value={f.customer_name} onChange={up('customer_name')} error={errors.customer_name} required autoComplete="name" />
              <Input label="মোবাইল নম্বর" name="phone" type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} error={errors.phone} required autoComplete="tel" placeholder="01XXXXXXXXX" hint="এই নম্বরে কল করে অর্ডার কনফার্ম করা হবে" />
              <Input label="ইমেইল (ঐচ্ছিক)" name="email" type="email" value={f.email} onChange={up('email')} className="sm:col-span-2" autoComplete="email" />
            </div>
          </section>

          <section className={sectionCls} aria-labelledby="c2">
            <h2 id="c2" className="text-lg font-semibold">ডেলিভারি ঠিকানা</h2>
            {addresses.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">{addresses.map((a) => <button type="button" key={a.id} onClick={() => applyAddress(a)} className="min-h-10 rounded-full border border-line-strong px-3 text-sm hover:border-brand-700">{a.label}: {a.area || a.city}</button>)}</div>
            )}
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-medium">ডেলিভারি এলাকা <span className="text-danger-600" aria-hidden>*</span></legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {[['inside', 'ঢাকা সিটির ভেতরে', settings.shipping_inside_dhaka, '২৪–৪৮ ঘণ্টা'], ['outside', 'ঢাকা সিটির বাইরে', settings.shipping_outside_dhaka, '২–৪ দিন']].map(([k, l, fee, t]) => (
                  <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border-2 p-3.5 ${f.shipping_zone === k ? 'border-brand-700 bg-brand-50 dark:bg-surface-3' : 'border-line'}`}>
                    <input type="radio" name="shipping_zone" value={k} checked={f.shipping_zone === k} onChange={up('shipping_zone')} className="mt-1 size-[18px] accent-[var(--primary)]" />
                    <span><b className="block">{l}</b><span className="text-sm text-ink-muted">{taka(fee)} / {t}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="জেলা / শহর" name="city" value={f.city} onChange={up('city')} autoComplete="address-level2" />
              <Input label="থানা / এলাকা" name="area" value={f.area} onChange={up('area')} autoComplete="address-level3" placeholder="যেমন: সাভার, মিরপুর ১০" />
              <Textarea label="পূর্ণ ঠিকানা" name="address_line" value={f.address_line} onChange={up('address_line')} error={errors.address_line} required className="sm:col-span-2" placeholder="বাসা/হোল্ডিং নম্বর, রোড, ল্যান্ডমার্ক" autoComplete="street-address" />
            </div>
          </section>

          <section className={sectionCls} aria-labelledby="c3">
            <h2 id="c3" className="text-lg font-semibold">পেমেন্ট</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {payOpts.map(([k]) => (
                <label key={k} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border-2 px-3.5 ${f.payment_method === k ? 'border-brand-700 bg-brand-50 dark:bg-surface-3' : 'border-line'}`}>
                  <input type="radio" name="payment_method" value={k} checked={f.payment_method === k} onChange={up('payment_method')} className="size-[18px] accent-[var(--primary)]" />
                  <b>{PAYMENT_METHODS[k]}</b>
                </label>
              ))}
            </div>
            {f.payment_method === 'cod' && <p className="mt-3 text-sm text-ink-muted">পণ্য হাতে পেয়ে ডেলিভারি ম্যানকে টাকা দিন।</p>}
            {f.payment_method !== 'cod' && (
              <div className="mt-4 rounded-[var(--radius-md)] bg-surface-2 p-4">
                <ol className="list-decimal space-y-1 pl-5 text-[15px]">
                  <li>{PAYMENT_METHODS[f.payment_method]} অ্যাপ থেকে <b>Send Money</b> করুন</li>
                  <li>নম্বর: <b className="select-all">{f.payment_method === 'bkash' ? settings.bkash_number : settings.nagad_number}</b> (Personal)</li>
                  <li>পরিমাণ: <b>{taka(total)}</b></li>
                  <li>নিচে ট্রানজেকশন আইডি (TrxID) লিখুন</li>
                </ol>
                <Input label="ট্রানজেকশন আইডি" name="transaction_id" value={f.transaction_id} onChange={up('transaction_id')} error={errors.transaction_id} required className="mt-3" placeholder="যেমন: 9KD7XXXXXX" />
              </div>
            )}
            <Textarea label="অর্ডার নোট (ঐচ্ছিক)" name="notes" value={f.notes} onChange={up('notes')} className="mt-4" placeholder="গিফট কার্ডের বার্তা, ডেলিভারির সময় ইত্যাদি" />
          </section>
        </div>

        <aside className="h-fit rounded-[var(--radius-lg)] border border-line bg-surface-2 p-5 md:p-6 lg:sticky lg:top-40" aria-labelledby="sum-h">
          <h2 id="sum-h" className="text-lg font-semibold">অর্ডার সারাংশ</h2>
          <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto">
            {cart.map((it) => (
              <li key={it.variant_id} className="flex items-center gap-3 py-3">
                <img src={it.image} alt="" className="size-14 shrink-0 rounded-[var(--radius-md)] object-cover" />
                <span className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
                  <span className="min-w-0"><b className="block truncate font-medium">{it.name}</b><span className="text-ink-subtle">{it.label}</span></span>
                  <QtyStepper size="sm" value={it.qty} max={it.stock} onChange={(q) => updateQty(it.variant_id, q)} label={`${it.name} — পরিমাণ`} />
                </span>
                <span className="shrink-0 text-sm font-semibold">{taka(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <label htmlFor="coupon" className="sr-only">কুপন কোড</label>
            <div className="relative flex-1"><Tag className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden /><input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="কুপন কোড" className="field pl-9 uppercase" /></div>
            <Button variant="secondary" onClick={applyCoupon}>প্রয়োগ</Button>
          </div>
          {couponMsg && <p className={`mt-1.5 text-sm ${coupon ? 'text-brand-700 dark:text-link' : 'text-danger-600'}`} role="status">{couponMsg}</p>}
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-ink-muted">সাবটোটাল</dt><dd>{taka(cartSubtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between"><dt className="text-ink-muted">ছাড় ({coupon.code}) <button type="button" onClick={() => { setCoupon(null); setCouponMsg('') }} className="text-xs underline">সরান</button></dt><dd className="text-brand-700 dark:text-link">−{taka(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-muted">ডেলিভারি</dt><dd>{shipping ? taka(shipping) : <b className="text-brand-700 dark:text-link">ফ্রি</b>}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-xl font-bold"><dt>মোট</dt><dd>{taka(total)}</dd></div>
          </dl>
          <Button type="submit" size="lg" className="mt-5 w-full" loading={busy}><Lock className="size-4" aria-hidden />অর্ডার কনফার্ম করুন</Button>
          <p className="mt-3 text-center text-xs text-ink-subtle">অর্ডার করে আপনি আমাদের <Link to="/page/terms" className="underline">শর্তাবলি</Link> ও <Link to="/page/return-policy" className="underline">রিটার্ন নীতি</Link> মেনে নিচ্ছেন।</p>
        </aside>
      </form>
    </div>
  )
}

/* ---------- Success ---------- */
export function OrderSuccess() {
  const { number } = useParams()
  const { state } = useLocation()
  const { settings } = useApp()
  const o = state?.order
  return (
    <div className="container-x max-w-2xl py-12">
      <Seo title="অর্ডার সফল হয়েছে" noindex />
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-16 text-brand-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-bold">ধন্যবাদ! আপনার অর্ডার পেয়েছি</h1>
        <p className="mt-2 text-ink-muted">অর্ডার নম্বর: <b className="select-all text-ink">{number}</b></p>
        <p className="mt-1 text-ink-muted">কিছুক্ষণের মধ্যে {o?.phone || 'আপনার নম্বরে'} কল করে অর্ডার কনফার্ম করা হবে।</p>
      </div>
      {o && <div className="mt-8 rounded-[var(--radius-lg)] border border-line p-5"><OrderItems order={o} /><p className="mt-3 text-sm text-ink-muted">পেমেন্ট: {PAYMENT_METHODS[o.payment_method]}</p></div>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button as={Link} to={`/track-order?number=${number}${o ? '&phone=' + o.phone : ''}`}>অর্ডার ট্র্যাক করুন</Button>
        <Button as={Link} to="/shop" variant="secondary">আরো কেনাকাটা করুন</Button>
      </div>
      <p className="mt-6 text-center text-sm text-ink-subtle">কোনো প্রশ্ন? কল করুন {settings.phone}</p>
    </div>
  )
}

/* ---------- Track ---------- */
export function TrackOrder() {
  const { search } = useLocation()
  const q = new URLSearchParams(search)
  const [number, setNumber] = useState(q.get('number') || '')
  const [phone, setPhone] = useState(q.get('phone') || '')
  const [order, setOrder] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const track = async (e) => {
    e?.preventDefault(); setBusy(true); setErr(''); setOrder(null)
    try { setOrder(await api.shop.trackOrder(number, phone)) } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  useEffect(() => { if (number && phone) track() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="container-x max-w-3xl py-10">
      <Seo title="অর্ডার ট্র্যাক করুন" description="অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে আপনার খেজুরের অর্ডার কোথায় আছে দেখুন।" path="/track-order" />
      <PackageSearch className="size-10 text-brand-700 dark:text-link" aria-hidden />
      <h1 className="mt-3 text-3xl font-bold">অর্ডার ট্র্যাক করুন</h1>
      <p className="mt-1 text-ink-muted">অর্ডারের SMS বা কনফার্মেশন পেজে অর্ডার নম্বর পাবেন।</p>
      <form onSubmit={track} className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Input label="অর্ডার নম্বর" value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="BGM-2612-1047" />
        <Input label="মোবাইল নম্বর" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="01XXXXXXXXX" />
        <Button type="submit" loading={busy}>খুঁজুন</Button>
      </form>
      {err && <Alert type="error" className="mt-5">{err}</Alert>}
      {order && (
        <div className="mt-8 space-y-6 rounded-[var(--radius-lg)] border border-line p-5 md:p-6">
          <div className="flex flex-wrap justify-between gap-2"><div><p className="text-sm text-ink-subtle">অর্ডার</p><p className="text-lg font-bold">{order.order_number}</p></div><div className="text-right"><p className="text-sm text-ink-subtle">তারিখ</p><p>{fmtDate(order.created_at)}</p></div></div>
          <OrderTimeline order={order} />
          <OrderItems order={order} />
        </div>
      )}
    </div>
  )
}
