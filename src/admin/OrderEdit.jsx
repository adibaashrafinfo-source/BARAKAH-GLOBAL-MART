// "Edit order" dialog for the admin order page: quantities, items, phone, address, delivery charge, discount.
import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2, Lock } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Button, Input, Modal, QtyStepper, Select, Textarea } from '../components/ui'
import { taka } from '../services/format'
import { shippingFee } from '../services/shared'

export const EDITABLE = ['pending', 'confirmed', 'processing', 'shipped']

export function OrderEditModal({ order, open, onClose, onSaved }) {
  const { toast, settings } = useApp()
  const [f, setF] = useState(null)
  const [items, setItems] = useState([])
  const [stock, setStock] = useState({})     // variant_id -> units on the shelf right now
  const [catalog, setCatalog] = useState([])
  const [pick, setPick] = useState('')
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = order?.status === 'shipped'   // shipped: contact/address/delivery only

  useEffect(() => {
    if (!open || !order) return
    setF({ customer_name: order.customer_name, phone: order.phone, email: order.email || '', shipping_zone: order.shipping_zone, city: order.city || '', area: order.area || '', address_line: order.address_line, shipping_fee: order.shipping_fee, discount: order.discount, notes: order.notes || '' })
    setItems(order.items.map((i) => ({ ...i, orig: i.qty })))
    setErrors({}); setErr(''); setPick('')
    api.admin.inventory().then((rows) => { setCatalog(rows); setStock(Object.fromEntries(rows.map((r) => [r.variant_id, r.stock]))) }).catch(() => {})
  }, [open, order])

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.unit_price * i.qty, 0), [items])
  if (!open || !order || !f) return null
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const discount = Math.max(0, Math.min(Number(f.discount) || 0, subtotal))
  const fee = Number(f.shipping_fee) || 0
  const total = subtotal - discount + fee
  const maxFor = (i) => (stock[i.variant_id] === undefined ? 9999 : stock[i.variant_id] + (i.orig || 0))
  const changeZone = (e) => {
    const zone = e.target.value
    setF({ ...f, shipping_zone: zone, shipping_fee: shippingFee(settings, zone, subtotal - discount) })
  }
  const available = catalog.filter((r) => !items.some((i) => i.variant_id === r.variant_id) && r.stock > 0)
  const addItem = (vid) => {
    const r = catalog.find((x) => x.variant_id === Number(vid)); if (!r) return
    setItems([...items, { variant_id: r.variant_id, product_id: r.product_id, product_name: r.product_name, variant_label: r.label, sku: r.sku, image: r.image || null, unit_price: r.price, qty: 1, orig: 0, isNew: true }])
    setPick('')
  }
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setErrors({})
    try {
      // Items are only sent when they changed, so an order whose product was later deleted can still have its phone/address fixed.
      const itemsChanged = items.length !== order.items.length || items.some((i) => i.isNew || i.qty !== i.orig)
      const saved = await api.admin.editOrder(order.id, { ...f, shipping_fee: fee, discount, ...(itemsChanged ? { items: items.map((i) => ({ variant_id: i.variant_id, qty: i.qty })) } : {}) })
      toast('Order updated'); onSaved(saved); onClose()
    } catch (ex) { setErr(ex.message); setErrors(ex.fields || {}) } finally { setBusy(false) }
  }

  return (
    <Modal open onClose={onClose} size="xl" title={`Edit ${order.order_number}`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" form="order-edit-form" loading={busy}>Save changes</Button></>}>
      <form id="order-edit-form" onSubmit={save} className="space-y-4 text-sm" noValidate>
        {err && <Alert type="error">{err}</Alert>}
        {locked && <Alert type="info" className="flex items-center gap-2"><Lock className="size-4 shrink-0" aria-hidden />Already shipped — items and quantities are locked. Contact, address, delivery charge and discount can still change.</Alert>}

        <section aria-labelledby="oe-items">
          <h3 id="oe-items" className="mb-2 font-semibold">Items</h3>
          <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
            {items.map((i, idx) => (
              <li key={i.variant_id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                {i.image && <img src={i.image} alt="" className="size-10 rounded-[var(--radius-sm)] object-cover" />}
                <div className="min-w-0 flex-1 basis-32"><p className="truncate font-medium">{i.product_name}</p><p className="text-xs text-ink-subtle">{i.variant_label} / {taka(i.unit_price)}{i.isNew && ' / new'}</p></div>
                <QtyStepper size="sm" value={i.qty} min={1} max={maxFor(i)} label={`${i.product_name} quantity`} onChange={(q) => !locked && setItems(items.map((x, k) => (k === idx ? { ...x, qty: Math.max(1, Math.min(maxFor(i), Number(q) || 1)) } : x)))} />
                <b className="w-20 text-right tabular-nums">{taka(i.unit_price * i.qty)}</b>
                <button type="button" disabled={locked || items.length === 1} onClick={() => setItems(items.filter((_, k) => k !== idx))} className="flex size-11 items-center justify-center rounded-full text-ink-subtle hover:text-danger-600 disabled:opacity-30" aria-label={`Remove ${i.product_name}`}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
          {errors.items && <p className="mt-1 text-danger-600" role="alert">{errors.items}</p>}
          {!locked && (
            <div className="mt-2 flex gap-2">
              <select className="field min-h-11 min-w-0 flex-1" value={pick} onChange={(e) => addItem(e.target.value)} aria-label="Add a product to this order" disabled={!available.length}>
                <option value="">{available.length ? 'Add another product…' : 'No other products in stock'}</option>
                {available.map((r) => <option key={r.variant_id} value={r.variant_id}>{r.product_name} — {r.label} ({taka(r.price)}, {r.stock} left)</option>)}
              </select>
              <span className="hidden items-center text-ink-subtle sm:flex"><Plus className="size-4" aria-hidden /></span>
            </div>
          )}
        </section>

        <section aria-labelledby="oe-contact" className="grid gap-3 sm:grid-cols-2">
          <h3 id="oe-contact" className="font-semibold sm:col-span-2">Customer</h3>
          <Input label="Name" value={f.customer_name} onChange={up('customer_name')} error={errors.customer_name} required />
          <Input label="Mobile number" type="tel" value={f.phone} onChange={up('phone')} error={errors.phone} required inputMode="tel" />
          <Input label="Email (optional)" type="email" value={f.email} onChange={up('email')} className="sm:col-span-2" />
        </section>

        <section aria-labelledby="oe-addr" className="grid gap-3 sm:grid-cols-2">
          <h3 id="oe-addr" className="font-semibold sm:col-span-2">Delivery address</h3>
          <Select label="Delivery area" value={f.shipping_zone} onChange={changeZone} error={errors.shipping_zone}><option value="inside">Inside Dhaka</option><option value="outside">Outside Dhaka</option></Select>
          <Input label="District / city" value={f.city} onChange={up('city')} />
          <Input label="Thana / area" value={f.area} onChange={up('area')} className="sm:col-span-2" />
          <Textarea label="Full address" value={f.address_line} onChange={up('address_line')} error={errors.address_line} required className="sm:col-span-2" />
        </section>

        <section aria-labelledby="oe-money" className="grid gap-3 sm:grid-cols-2">
          <h3 id="oe-money" className="font-semibold sm:col-span-2">Charges</h3>
          <Input label="Delivery charge ৳" type="number" min="0" value={f.shipping_fee} onChange={up('shipping_fee')} error={errors.shipping_fee} hint="Changing the area fills the standard rate; you can still type any amount." />
          <Input label={`Discount ৳${order.coupon_code ? ` (${order.coupon_code})` : ''}`} type="number" min="0" value={f.discount} onChange={up('discount')} hint="Fixed amount taken off the items." />
          <Textarea label="Order note (optional)" value={f.notes} onChange={up('notes')} className="sm:col-span-2" />
        </section>

        <dl className="space-y-1 rounded-[var(--radius-md)] bg-surface-2 p-3">
          <div className="flex justify-between"><dt className="text-ink-muted">Subtotal</dt><dd className="tabular-nums">{taka(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between"><dt className="text-ink-muted">Discount</dt><dd className="tabular-nums">−{taka(discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink-muted">Delivery</dt><dd className="tabular-nums">{taka(fee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>New total</dt><dd className="tabular-nums">{taka(total)}{total !== order.total && <span className="ml-2 text-xs font-normal text-ink-subtle">was {taka(order.total)}</span>}</dd></div>
        </dl>
        <p className="text-xs text-ink-subtle">Stock updates automatically: more units are taken from inventory, fewer units go back. Every change is written to the order timeline.</p>
      </form>
    </Modal>
  )
}
