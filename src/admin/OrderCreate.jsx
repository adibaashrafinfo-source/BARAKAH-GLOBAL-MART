// "New order" page: staff type in an order that came by phone, Facebook page, WhatsApp etc.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Search } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Button, Input, QtyStepper, Select, Textarea } from '../components/ui'
import { PageHead, Card } from './kit'
import { taka } from '../services/format'
import { shippingFee } from '../services/shared'

const SOURCES = ['Facebook page', 'WhatsApp', 'Phone call', 'Messenger', 'Instagram', 'In person', 'Other']
const EMPTY = { customer_name: '', phone: '', email: '', shipping_zone: 'inside', city: '', area: '', address_line: '', shipping_fee: '', discount: '', payment_method: 'cod', payment_status: 'unpaid', transaction_id: '', status: 'pending', source: 'Facebook page', notes: '' }

export default function OrderCreate() {
  const { toast, settings } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState(EMPTY)
  const [items, setItems] = useState([])
  const [catalog, setCatalog] = useState([])
  const [q, setQ] = useState('')
  const [feeTouched, setFeeTouched] = useState(false)
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.admin.inventory().then(setCatalog).catch(() => {}) }, [])

  const up = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.unit_price * i.qty, 0), [items])
  const discount = Math.max(0, Math.min(Number(f.discount) || 0, subtotal))
  const stdFee = items.length ? shippingFee(settings, f.shipping_zone, subtotal - discount) : 0
  const fee = feeTouched && f.shipping_fee !== '' ? Number(f.shipping_fee) || 0 : stdFee   // follows the standard rate until staff type their own
  const total = subtotal - discount + fee

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase()
    return catalog.filter((r) => !items.some((i) => i.variant_id === r.variant_id) && (!t || `${r.product_name} ${r.label} ${r.sku}`.toLowerCase().includes(t))).slice(0, 8)
  }, [catalog, items, q])
  const add = (r) => { setItems([...items, { variant_id: r.variant_id, product_name: r.product_name, variant_label: r.label, image: r.image || null, unit_price: r.price, stock: r.stock, qty: 1 }]); setQ('') }

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setErrors({})
    try {
      const o = await api.admin.createOrder({ ...f, shipping_fee: fee, discount, items: items.map((i) => ({ variant_id: i.variant_id, qty: i.qty })) })
      toast(`Order ${o.order_number} created`); nav(`/admin/orders/${o.id}`)
    } catch (ex) { setErr(ex.message); setErrors(ex.fields || {}); window.scrollTo({ top: 0, behavior: 'smooth' }) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHead title="New order" sub="Add an order that came outside the website. Stock is reduced right away." actions={<><Button variant="secondary" type="button" onClick={() => nav('/admin/orders')}>Cancel</Button><Button type="submit" loading={busy}>Create order</Button></>} />
      {err && <Alert type="error" className="mb-4">{err}</Alert>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <Card title="Products">
            <div className="p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a product to add (name, weight, SKU)" aria-label="Search a product to add" className="field pl-9" />
              </div>
              {(q.trim() || !items.length) && (
                <ul className="mt-2 max-h-72 divide-y divide-line overflow-auto rounded-[var(--radius-md)] border border-line">
                  {matches.length === 0 && <li className="p-3 text-sm text-ink-subtle">No matching product</li>}
                  {matches.map((r) => (
                    <li key={r.variant_id}>
                      <button type="button" disabled={r.stock <= 0} onClick={() => add(r)} className="flex w-full items-center gap-3 p-2.5 text-left hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50">
                        {r.image ? <img src={r.image} alt="" className="size-10 rounded-[var(--radius-sm)] object-cover" /> : <span className="size-10 rounded-[var(--radius-sm)] bg-surface-3" />}
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.product_name}</span><span className="text-xs text-ink-subtle">{r.label} · {taka(r.price)} · {r.stock > 0 ? `${r.stock} in stock` : 'Out of stock'}</span></span>
                        <Plus className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.items && <p className="mt-2 text-sm text-danger-600" role="alert">{errors.items}</p>}
              {items.length > 0 && (
                <ul className="mt-3 divide-y divide-line rounded-[var(--radius-md)] border border-line">
                  {items.map((i, idx) => (
                    <li key={i.variant_id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                      {i.image && <img src={i.image} alt="" className="size-10 rounded-[var(--radius-sm)] object-cover" />}
                      <div className="min-w-0 flex-1 basis-32"><p className="truncate font-medium">{i.product_name}</p><p className="text-xs text-ink-subtle">{i.variant_label} / {taka(i.unit_price)} / {i.stock} in stock</p></div>
                      <QtyStepper size="sm" value={i.qty} min={1} max={Math.max(1, i.stock)} label={`${i.product_name} quantity`} onChange={(n) => setItems(items.map((x, k) => (k === idx ? { ...x, qty: Math.max(1, Math.min(x.stock, Number(n) || 1)) } : x)))} />
                      <b className="w-20 text-right tabular-nums">{taka(i.unit_price * i.qty)}</b>
                      <button type="button" onClick={() => setItems(items.filter((_, k) => k !== idx))} className="flex size-11 items-center justify-center rounded-full text-ink-subtle hover:text-danger-600" aria-label={`Remove ${i.product_name}`}><Trash2 className="size-4" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card title="Customer & delivery"><div className="grid gap-4 p-4 sm:grid-cols-2">
            <Input label="Name" value={f.customer_name} onChange={up('customer_name')} error={errors.customer_name} required autoComplete="off" />
            <Input label="Mobile number" type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} error={errors.phone} placeholder="01XXXXXXXXX" required autoComplete="off" />
            <Input label="Email (optional)" type="email" value={f.email} onChange={up('email')} className="sm:col-span-2" />
            <Select label="Delivery area" value={f.shipping_zone} onChange={(e) => { setF({ ...f, shipping_zone: e.target.value }); setFeeTouched(false) }} error={errors.shipping_zone}><option value="inside">Inside Dhaka</option><option value="outside">Outside Dhaka</option></Select>
            <Input label="District / city" value={f.city} onChange={up('city')} />
            <Input label="Thana / area" value={f.area} onChange={up('area')} className="sm:col-span-2" />
            <Textarea label="Full address" value={f.address_line} onChange={up('address_line')} error={errors.address_line} required className="sm:col-span-2" />
          </div></Card>
        </div>

        <div className="space-y-5 xl:sticky xl:top-4 xl:self-start">
          <Card title="Order details"><div className="grid gap-4 p-4">
            <Select label="Where did it come from?" value={f.source} onChange={up('source')}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>
            <Select label="Order status" value={f.status} onChange={up('status')} error={errors.status}>
              <option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="processing">Packing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option>
            </Select>
            <Select label="Payment method" value={f.payment_method} onChange={up('payment_method')} error={errors.payment_method}><option value="cod">Cash on delivery</option><option value="bkash">bKash</option><option value="nagad">Nagad</option></Select>
            <Select label="Payment status" value={f.payment_status} onChange={up('payment_status')} error={errors.payment_status}><option value="unpaid">Unpaid</option><option value="paid">Paid</option></Select>
            {f.payment_method !== 'cod' && <Input label="Transaction ID (optional)" value={f.transaction_id} onChange={up('transaction_id')} />}
            <Input label="Delivery charge ৳" type="number" min="0" value={feeTouched ? f.shipping_fee : String(stdFee)} onChange={(e) => { setFeeTouched(true); setF({ ...f, shipping_fee: e.target.value }) }} error={errors.shipping_fee} hint="Standard rate is filled in; type any amount to change it." />
            <Input label="Discount ৳" type="number" min="0" value={f.discount} onChange={up('discount')} hint="Fixed amount taken off the items." />
            <Textarea label="Order note (optional)" value={f.notes} onChange={up('notes')} rows={2} />
          </div></Card>

          <Card title="Summary"><dl className="space-y-1.5 p-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-muted">Items ({items.reduce((s, i) => s + i.qty, 0)})</dt><dd className="tabular-nums">{taka(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between"><dt className="text-ink-muted">Discount</dt><dd className="tabular-nums">−{taka(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-muted">Delivery</dt><dd className="tabular-nums">{taka(fee)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{taka(total)}</dd></div>
            <Button type="submit" size="lg" className="mt-3 w-full" loading={busy}>Create order</Button>
          </dl></Card>
        </div>
      </div>
    </form>
  )
}
