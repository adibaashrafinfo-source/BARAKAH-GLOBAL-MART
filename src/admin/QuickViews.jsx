// Eye-button quick views for the admin Orders, Products and Customers tables.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Phone, Mail, MapPin } from 'lucide-react'
import api from '../services/api'
import { Badge, Button, Modal, Spinner } from '../components/ui'
import { STATUS_COLOR } from '../pages/Account'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES, PAYMENT_METHODS, ORIGINS, GRADES, TEXTURES } from '../data/seed'

const Row = ({ label, children }) => <div className="flex justify-between gap-4 py-1.5"><dt className="text-ink-muted">{label}</dt><dd className="text-right font-medium">{children}</dd></div>
const stockBadge = (v) => (v.stock <= 0 ? <Badge color="red">Out</Badge> : v.stock <= v.reorder_level ? <Badge color="amber">Low: {v.stock}</Badge> : <Badge color="green">{v.stock}</Badge>)

export function OrderQuickView({ order: o, onClose }) {
  return (
    <Modal open={!!o} onClose={onClose} size="lg" title={o ? <span className="flex flex-wrap items-center gap-2">{o.order_number}<Badge color={STATUS_COLOR[o.status]}>{ORDER_STATUSES[o.status]}</Badge></span> : ''}
      footer={o && <><Button variant="ghost" onClick={onClose}>Close</Button><Button as={Link} to={`/admin/orders/${o.id}`}>Open order</Button></>}>
      {o && (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm text-ink-muted">{fmtDate(o.created_at, true)}</p>
            <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
              {o.items.map((i) => (
                <li key={i.variant_id} className="flex items-center gap-3 p-3">
                  {i.image && <img src={i.image} alt="" className="size-10 rounded-[var(--radius-sm)] object-cover" />}
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{i.product_name}</p><p className="text-xs text-ink-subtle">{i.variant_label} / {taka(i.unit_price)} × {i.qty}</p></div>
                  <b className="tabular-nums">{taka(i.line_total)}</b>
                </li>
              ))}
            </ul>
            <dl className="mt-3 text-sm">
              <Row label="Subtotal">{taka(o.subtotal)}</Row>
              {o.discount > 0 && <Row label={`Discount (${o.coupon_code})`}>−{taka(o.discount)}</Row>}
              <Row label={`Delivery (${o.shipping_zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'})`}>{taka(o.shipping_fee)}</Row>
              <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
            </dl>
          </div>
          <div className="space-y-3 text-sm">
            <section className="rounded-[var(--radius-md)] bg-surface-2 p-4">
              <h3 className="mb-2 font-semibold">Customer</h3>
              <p className="font-medium">{o.customer_name}</p>
              <a href={`tel:${o.phone}`} className="mt-1 flex items-center gap-2 text-link hover:underline"><Phone className="size-4" aria-hidden />{o.phone}</a>
              {o.email && <p className="mt-1 flex items-center gap-2 text-ink-muted"><Mail className="size-4" aria-hidden />{o.email}</p>}
              <p className="mt-2 flex gap-2 text-ink-muted"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />{[o.address_line, o.area, o.city].filter(Boolean).join(', ')}</p>
            </section>
            <section className="rounded-[var(--radius-md)] bg-surface-2 p-4">
              <h3 className="mb-2 font-semibold">Payment</h3>
              <p>{PAYMENT_METHODS[o.payment_method]} <Badge color={o.payment_status === 'paid' ? 'green' : 'gray'}>{o.payment_status}</Badge></p>
              {o.transaction_id && <p className="mt-1">TrxID: <b className="font-mono">{o.transaction_id}</b></p>}
            </section>
            {o.notes && <section className="rounded-[var(--radius-md)] border border-line p-4"><h3 className="mb-1 font-semibold">Customer note</h3><p className="text-ink-muted">{o.notes}</p></section>}
          </div>
        </div>
      )}
    </Modal>
  )
}

export function ProductQuickView({ product: p, onClose }) {
  const [img, setImg] = useState(0)
  useEffect(() => setImg(0), [p])
  return (
    <Modal open={!!p} onClose={onClose} size="lg" title={p?.name || ''}
      footer={p && <><Button variant="ghost" onClick={onClose}>Close</Button><Button variant="secondary" as="a" href={`/product/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="size-4" />View in store</Button><Button as={Link} to={`/admin/products/${p.id}`}>Edit product</Button></>}>
      {p && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <img src={p.images[img] || p.images[0]} alt="" className="size-24 shrink-0 rounded-[var(--radius-md)] bg-surface-2 object-cover" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-ink-muted">{p.name_en}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge color={Number(p.is_active) ? 'green' : 'gray'}>{Number(p.is_active) ? 'Active' : 'Inactive'}</Badge>
                {Number(p.is_featured) ? <Badge color="gold">Featured</Badge> : null}
              </div>
              {p.images.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.images.map((src, i) => <button key={src} type="button" onClick={() => setImg(i)} aria-label={`Image ${i + 1}`} aria-pressed={img === i} className={`size-9 overflow-hidden rounded-[var(--radius-sm)] border-2 ${img === i ? 'border-brand-600' : 'border-transparent'}`}><img src={src} alt="" className="size-full object-cover" /></button>)}
                </div>
              )}
            </div>
          </div>
          <div className="text-sm">
            <dl className="divide-y divide-line border-y border-line">
              <Row label="Category">{p.category?.name || '—'}</Row>
              <Row label="Origin">{ORIGINS[p.origin]}{p.origin_city && `, ${p.origin_city}`}</Row>
              <Row label="Grade">{GRADES[p.grade] || p.grade}</Row>
              <Row label="Texture">{TEXTURES[p.texture] || p.texture}</Row>
              <Row label="Sweetness">{p.sweetness} / 5</Row>
              <Row label="Rating">{Number(p.rating_count) ? `${p.rating_avg} (${p.rating_count})` : 'No reviews yet'}</Row>
            </dl>
            <h3 className="mb-1 mt-4 font-semibold">Variants</h3>
            <table className="w-full text-left">
              <thead className="text-xs text-ink-muted"><tr><th className="pb-1.5 font-semibold">Weight</th><th className="pb-1.5 text-right font-semibold">Price</th><th className="pb-1.5 text-right font-semibold">Stock</th></tr></thead>
              <tbody className="divide-y divide-line">
                {p.variants.map((v) => <tr key={v.id}><td className="py-2">{v.label}<span className="block font-mono text-[11px] text-ink-subtle">{v.sku}</span></td><td className="py-2 text-right tabular-nums">{taka(v.price)}</td><td className="py-2 text-right">{stockBadge(v)}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  )
}

export function CustomerQuickView({ customer, onClose }) {
  const [c, setC] = useState(null)
  useEffect(() => { setC(null); if (customer) api.admin.get('customers', customer.id).then(setC).catch(() => setC({ ...customer, orders: [], addresses: [] })) }, [customer])
  const avg = c && c.order_count ? c.total_spent / c.order_count : 0
  return (
    <Modal open={!!customer} onClose={onClose} size="lg" title={customer ? <span className="flex flex-wrap items-center gap-2">{customer.name}<Badge color={customer.registered ? 'green' : 'gray'}>{customer.registered ? 'Registered' : 'Guest'}</Badge></span> : ''}
      footer={customer && <><Button variant="ghost" onClick={onClose}>Close</Button><Button as={Link} to={`/admin/customers/${customer.id}`}>Full profile</Button></>}>
      {!c ? <Spinner /> : (
        <div className="text-sm">
          <div className="grid grid-cols-3 gap-3">
            {[['Orders', c.order_count], ['Total spent', taka(c.total_spent)], ['Avg. order', taka(avg)]].map(([l, v]) => <div key={l} className="rounded-[var(--radius-md)] bg-surface-2 p-3"><p className="text-xs text-ink-muted">{l}</p><p className="mt-0.5 text-lg font-bold tabular-nums">{v}</p></div>)}
          </div>
          <div className="mt-4 space-y-4">
            <section>
              <h3 className="mb-2 font-semibold">Contact</h3>
              <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-link hover:underline"><Phone className="size-4" aria-hidden />{c.phone}</a>
              <p className="mt-1 flex items-center gap-2 text-ink-muted"><Mail className="size-4" aria-hidden />{c.email || '—'}</p>
              <p className="mt-1 text-ink-subtle">Customer since {fmtDate(c.created_at)}</p>
              {c.addresses?.map((a) => <p key={a.id} className="mt-2 flex gap-2 text-ink-muted"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /><span><b className="text-ink">{a.label}:</b> {a.address_line}, {a.area}, {a.city}</span></p>)}
            </section>
            <section>
              <h3 className="mb-2 font-semibold">Recent orders</h3>
              {c.orders?.length ? (
                <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
                  {c.orders.slice(0, 5).map((o) => <li key={o.id}><Link to={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-surface-2"><span><b className="block">{o.order_number}</b><span className="text-xs text-ink-subtle">{fmtDate(o.created_at)}</span></span><span className="text-right"><Badge color={STATUS_COLOR[o.status]}>{ORDER_STATUSES[o.status]}</Badge><span className="mt-0.5 block tabular-nums">{taka(o.total)}</span></span></Link></li>)}
                </ul>
              ) : <p className="text-ink-muted">No orders yet.</p>}
            </section>
          </div>
        </div>
      )}
    </Modal>
  )
}

