// Stand-alone invoice: one A4 sheet, used by admin (/invoice/:id) and by customers for their own orders.
// Lives outside StoreLayout and AdminLayout so Print / Save-as-PDF never include the site chrome.
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Button, Seo, Spinner } from '../components/ui'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES, PAYMENT_METHODS } from '../data/seed'
import { ADMIN_ROLES } from '../services/shared'

const PAGE_W = 794 // A4 at 96dpi

async function buildPdf(el, filename) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
  if (document.fonts?.ready) await document.fonts.ready
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, windowWidth: PAGE_W, logging: false })
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const pw = pdf.internal.pageSize.getWidth(); const ph = pdf.internal.pageSize.getHeight()
  const sliceH = Math.floor((canvas.width * ph) / pw)          // canvas pixels that fit on one PDF page
  for (let y = 0, page = 0; y < canvas.height - 8; y += sliceH, page++) {   // -8: ignore sub-pixel overflow, no blank trailing page
    const h = Math.min(sliceH, canvas.height - y)
    const part = document.createElement('canvas'); part.width = canvas.width; part.height = h
    const ctx = part.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, part.width, part.height)
    ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h)
    if (page > 0) pdf.addPage()
    pdf.addImage(part.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, pw, (h * pw) / canvas.width)
  }
  pdf.save(filename)
}

export default function InvoicePage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, authReady, settings, toast } = useApp()
  const [o, setO] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const sheet = useRef(null), wrap = useRef(null), zoomBox = useRef(null)
  const [scale, setScale] = useState(1)
  const staff = !!user && ADMIN_ROLES.includes(user.role)
  const back = staff ? `/admin/orders/${id}` : `/account/orders/${id}`

  useEffect(() => {
    if (!authReady || !user) return
    const load = staff ? api.admin.get('orders', id) : api.my.order(id)
    load.then(setO).catch((e) => setErr(e.message || 'ইনভয়েস পাওয়া যায়নি'))
  }, [authReady, user, staff, id])

  // On phones the A4-wide sheet is shrunk to fit the screen; print and PDF always use full size.
  useEffect(() => {
    const fit = () => { const w = wrap.current?.clientWidth; if (w) setScale(Math.min(1, (w - 8) / PAGE_W)) }
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [o])

  if (!authReady) return <Spinner className="min-h-[60vh]" />
  if (!user) return <Navigate to={`/login?next=/invoice/${id}`} replace />
  if (err) return <div className="container-x max-w-xl py-16"><Alert type="error">{err}</Alert><Button as={Link} to={back} variant="secondary" className="mt-4">ফিরে যান</Button></div>
  if (!o) return <Spinner className="min-h-[60vh]" />

  const paid = o.payment_status === 'paid'
  const due = paid ? 0 : o.total
  const download = async () => {
    setBusy(true)
    try { if (zoomBox.current) zoomBox.current.style.zoom = 1; await new Promise((r) => requestAnimationFrame(() => r())); await buildPdf(sheet.current, `Invoice-${o.order_number}.pdf`) } catch { toast('PDF তৈরি করা যায়নি। প্রিন্ট করে "Save as PDF" বেছে নিন।', 'error') } finally { if (zoomBox.current) zoomBox.current.style.zoom = scale; setBusy(false) }
  }

  return (
    <div className="invoice-page min-h-screen bg-surface-2 pb-10">
      <Seo title={`Invoice ${o.order_number}`} noindex />
      <div className="no-print sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center gap-2 px-4 py-3">
          <Button variant="ghost" onClick={() => (window.history.length > 1 ? nav(-1) : nav(back))}><ArrowLeft className="size-4" />Back</Button>
          <p className="mr-auto hidden text-sm font-semibold sm:block">Invoice {o.order_number}</p>
          <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" />Print</Button>
          <Button onClick={download} loading={busy}><Download className="size-4" />Download PDF</Button>
        </div>
      </div>

      <div ref={wrap} className="no-print-bg mx-auto mt-5 max-w-[860px] overflow-x-auto px-3 sm:px-4">
        <div ref={zoomBox} className="invoice-zoom" style={{ zoom: scale }}>
        <article ref={sheet} className="invoice-sheet mx-auto" style={{ width: PAGE_W }} aria-label={`Invoice ${o.order_number}`}>
          <header className="inv-head">
            <div>
              <Link to="/" aria-label="হোম পেজ"><img src="/logo.webp" alt={settings.store_name || 'Barakah Global Mart'} className="inv-logo" /></Link>
              <p className="inv-small">{settings.address_en || settings.address}</p>
              <p className="inv-small">{settings.phone}{settings.email && ` · ${settings.email}`}</p>
            </div>
            <div className="inv-meta">
              <h1>INVOICE</h1>
              <dl>
                <div><dt>Invoice no.</dt><dd>{o.order_number}</dd></div>
                <div><dt>Date</dt><dd>{fmtDate(o.created_at, true)}</dd></div>
                <div><dt>Order status</dt><dd>{ORDER_STATUSES[o.status]}</dd></div>
              </dl>
            </div>
          </header>

          <section className="inv-cols">
            <div>
              <h2>Bill to / Deliver to</h2>
              <p className="inv-strong">{o.customer_name}</p>
              <p>{o.phone}{o.email && <><br />{o.email}</>}</p>
              <p className="inv-addr">{[o.address_line, o.area, o.city].filter(Boolean).join(', ')}</p>
              <p className="inv-small">{o.shipping_zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'}</p>
            </div>
            <div>
              <h2>Payment</h2>
              <p className="inv-strong">{PAYMENT_METHODS[o.payment_method]}</p>
              {o.transaction_id && <p className="inv-small">TrxID: {o.transaction_id}</p>}
              <p><span className={`inv-stamp ${paid ? 'is-paid' : 'is-due'}`}>{paid ? 'PAID' : o.payment_status === 'refunded' ? 'REFUNDED' : 'UNPAID'}</span></p>
            </div>
          </section>

          <table className="inv-table">
            <thead><tr><th style={{ width: 34 }}>#</th><th>Item</th><th className="r">Unit price</th><th className="r" style={{ width: 54 }}>Qty</th><th className="r">Amount</th></tr></thead>
            <tbody>
              {o.items.map((i, n) => (
                <tr key={i.variant_id ?? n}>
                  <td>{n + 1}</td>
                  <td><span className="inv-strong">{i.product_name}</span><span className="inv-small block">{i.variant_label}{i.sku && ` · ${i.sku}`}</span></td>
                  <td className="r">{taka(i.unit_price)}</td>
                  <td className="r">{i.qty}</td>
                  <td className="r inv-strong">{taka(i.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="inv-totals">
            <dl>
              <div><dt>Subtotal</dt><dd>{taka(o.subtotal)}</dd></div>
              {o.discount > 0 && <div><dt>Discount{o.coupon_code && ` (${o.coupon_code})`}</dt><dd>−{taka(o.discount)}</dd></div>}
              <div><dt>Delivery charge</dt><dd>{o.shipping_fee ? taka(o.shipping_fee) : 'Free'}</dd></div>
              <div className="grand"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
              <div><dt>{paid ? 'Paid' : 'Amount due'}</dt><dd>{taka(paid ? o.total : due)}</dd></div>
            </dl>
          </div>

          {o.notes && <p className="inv-note"><b>Note:</b> {o.notes}</p>}

          <footer className="inv-foot">
            <p className="inv-strong">ধন্যবাদ! আপনার অর্ডারের জন্য কৃতজ্ঞ। · Shop Halal, Live Blessed</p>
            <p className="inv-small">পণ্যে সমস্যা হলে ডেলিভারির ২৪ ঘণ্টার মধ্যে {settings.phone} নম্বরে জানান। This is a computer-generated invoice and needs no signature.</p>
          </footer>
        </article>
        </div>
      </div>
    </div>
  )
}
