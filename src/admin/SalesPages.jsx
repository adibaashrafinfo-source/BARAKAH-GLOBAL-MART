import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Banknote, ShoppingCart, Users, AlertTriangle, Clock, TrendingUp, Plus, Trash2, Printer, ArrowUp, ArrowDown, ExternalLink, Download, Pencil } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Badge, Button, Checkbox, Input, Modal, Select, Spinner, Textarea } from '../components/ui'
import { PageHead, Card, StatCard, BarChart, HBars, DataTable, Pager, SearchInput, useList, ActiveBadge, downloadCsv, RowActions, DeleteDialog } from './kit'
import { OrderQuickView, ProductQuickView, CustomerQuickView } from './QuickViews'
import { OrderEditModal, EDITABLE } from './OrderEdit'
import { STATUS_COLOR } from '../pages/Account'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES, PAYMENT_METHODS, ORIGINS, GRADES, TEXTURES, SIZES } from '../data/seed'

export const StockBadge = ({ status, stock }) => status === 'out' || stock <= 0 ? <Badge color="red">Out of stock</Badge> : status === 'low' ? <Badge color="amber">Low: {stock}</Badge> : <Badge color="green">{stock} in stock</Badge>

/* Dashboard lives in ./Dashboard.jsx */
export { Dashboard } from './Dashboard'

/* ================= Products ================= */
export function Products() {
  const { categories, user, toast } = useApp()
  const nav = useNavigate()
  const { params, set, data, loading, reload } = useList('products')
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  const canDelete = ['admin', 'manager'].includes(user?.role)
  return (
    <div>
      <PageHead title="Products" sub={`${data.total} products`} actions={<Button as={Link} to="/admin/products/new"><Plus className="size-4" />Add product</Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <SearchInput value={params.q || ''} onChange={(v) => set('q', v)} placeholder="Search name or SKU" className="w-full sm:w-64" />
          <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={params.category || ''} onChange={(e) => set('category', e.target.value)} aria-label="Category"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={params.status || ''} onChange={(e) => set('status', e.target.value)} aria-label="Status"><option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
          <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={params.stock || ''} onChange={(e) => set('stock', e.target.value)} aria-label="Stock"><option value="">Any stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
        </div>
        <DataTable loading={loading} rows={data.items} onRowClick={(p) => nav(`/admin/products/${p.id}`)} columns={[
          { key: 'name', label: 'Product', render: (p) => <div className="flex items-center gap-3"><img src={p.images[0]} alt="" className="size-11 rounded-[var(--radius-sm)] object-cover" /><div><b className="block">{p.name}</b><span className="text-xs text-ink-subtle">{p.name_en}</span></div></div> },
          { key: 'category', label: 'Category', render: (p) => p.category?.name },
          { key: 'origin', label: 'Origin', render: (p) => ORIGINS[p.origin] },
          { key: 'variants', label: 'Variants', render: (p) => p.variants.map((v) => v.label).join(', ') },
          { key: 'stock', label: 'Stock', render: (p) => { const s = p.variants.reduce((a, v) => a + Number(v.stock), 0); const low = p.variants.some((v) => v.stock <= v.reorder_level); return <span className={low ? 'font-semibold text-warning-700' : ''}>{s}{low && ' ⚠'}</span> } },
          { key: 'price', label: 'Price', align: 'right', render: (p) => { const ps = p.variants.map((v) => Number(v.price)); return Math.min(...ps) === Math.max(...ps) ? taka(ps[0]) : `${taka(Math.min(...ps))} – ${taka(Math.max(...ps))}` } },
          { key: 'is_active', label: 'Status', render: (p) => <ActiveBadge on={p.is_active} /> },
          { key: 'actions', label: <span className="sr-only">Actions</span>, className: 'w-px', render: (p) => <RowActions name={p.name} onView={() => setView(p)} openTo={`/admin/products/${p.id}`} onDelete={canDelete ? () => setDel(p) : undefined} /> },
        ]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>
      <ProductQuickView product={view} onClose={() => setView(null)} />
      <DeleteDialog open={!!del} title="Delete product?" onClose={() => setDel(null)}
        onConfirm={async () => { await api.admin.remove('products', del.id); toast(`${del.name} deleted`); reload() }}
        fallback={del && { label: 'Make inactive instead', run: async () => { await api.admin.update('products', del.id, { ...del, is_active: 0 }); toast(`${del.name} hidden from the store`); reload() } }}>
        <b className="text-ink">{del?.name}</b> and all its weights, stock and history will be removed permanently. Products that already have orders can't be deleted; you can make them inactive instead.
      </DeleteDialog>
    </div>
  )
}

const NEW_VARIANT = { label: '', weight_g: 1000, sku: '', price: '', compare_price: '', cost_price: '', stock: 0, reorder_level: 10, is_active: 1 }
const NEW_PRODUCT = { name: '', name_en: '', slug: '', category_id: '', origin: 'SA', origin_city: '', grade: 'a', texture: 'semi', sweetness: 3, size: 'medium', badge: '', short_description: '', description: '', benefits: [], storage: '', images: [], is_featured: 0, is_active: 1, meta_title: '', meta_description: '', variants: [{ ...NEW_VARIANT }] }

export function ProductForm() {
  const { id } = useParams()
  const isNew = id === 'new'
  const nav = useNavigate()
  const { categories, toast } = useApp()
  const [p, setP] = useState(isNew ? { ...NEW_PRODUCT, variants: [{ ...NEW_VARIANT }] } : null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  useEffect(() => { if (!isNew) api.admin.get('products', id).then(setP).catch((e) => setErr(e.message)) }, [id, isNew])
  if (!p) return err ? <Alert type="error">{err}</Alert> : <Spinner />

  const up = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value })
  const upV = (i, k) => (e) => { const vs = [...p.variants]; vs[i] = { ...vs[i], [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value }; setP({ ...p, variants: vs }) }
  const moveImg = (i, d) => { const im = [...p.images]; [im[i], im[i + d]] = [im[i + d], im[i]]; setP({ ...p, images: im }) }
  const upload = async (e) => {
    const files = [...(e.target.files || [])]; if (!files.length) return
    setUploading(true)
    try { const urls = []; for (const f of files) urls.push((await api.admin.upload(f)).url); setP((x) => ({ ...x, images: [...x.images, ...urls] })) } catch (ex) { toast(ex.message, 'error') } finally { setUploading(false); e.target.value = '' }
  }
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const payload = { ...p, benefits: typeof p.benefits === 'string' ? p.benefits.split('\n').map((s) => s.trim()).filter(Boolean) : p.benefits, sweetness: Number(p.sweetness) }
      const saved = isNew ? await api.admin.create('products', payload) : await api.admin.update('products', id, payload)
      toast(isNew ? 'Product created' : 'Product saved'); if (isNew) nav(`/admin/products/${saved.id}`, { replace: true }); else setP(saved)
    } catch (ex) { setErr(ex.message); window.scrollTo({ top: 0, behavior: 'smooth' }) } finally { setBusy(false) }
  }
  const remove = async () => { try { await api.admin.remove('products', id); toast('Product deleted', 'info'); nav('/admin/products') } catch (ex) { toast(ex.message, 'error'); setConfirmDel(false) } }
  const benefitsText = Array.isArray(p.benefits) ? p.benefits.join('\n') : p.benefits

  return (
    <form onSubmit={save}>
      <PageHead title={isNew ? 'New product' : p.name} sub={!isNew && <Link to={`/product/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-link hover:underline">View on store <ExternalLink className="size-3.5" /></Link>}
        actions={<>{!isNew && <Button variant="ghost" className="hover:text-danger-600" onClick={() => setConfirmDel(true)}><Trash2 className="size-4" />Delete</Button>}<Button variant="secondary" onClick={() => nav('/admin/products')}>Cancel</Button><Button type="submit" loading={busy}>Save product</Button></>} />
      {err && <Alert type="error" className="mb-5">{err}</Alert>}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card title="Basic information"><div className="grid gap-4 p-5 sm:grid-cols-2">
            <Input label="Name (Bangla)" value={p.name} onChange={up('name')} required placeholder="আজওয়া খেজুর" />
            <Input label="Name (English)" value={p.name_en} onChange={up('name_en')} placeholder="Ajwa Dates" />
            <Input label="URL slug" value={p.slug} onChange={up('slug')} hint="Leave blank to generate from English name" className="sm:col-span-2" />
            <Textarea label="Short description" value={p.short_description} onChange={up('short_description')} className="sm:col-span-2" hint="Shown under the title and in Google results. ~150 characters." />
            <Textarea label="Full description" value={p.description} onChange={up('description')} className="sm:col-span-2" />
            <Textarea label="Benefits (one per line)" value={benefitsText} onChange={(e) => setP({ ...p, benefits: e.target.value })} />
            <Textarea label="Storage instructions" value={p.storage} onChange={up('storage')} />
          </div></Card>

          <Card title="Images" actions={<label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover"><Plus className="size-4" />{uploading ? 'Uploading…' : 'Upload'}<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} /></label>}>
            <div className="p-5">
              {p.images.length === 0 ? <p className="text-sm text-ink-muted">No images yet. The first image is the main photo. Square images (1000×1000) look best.</p> : (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {p.images.map((src, i) => (
                    <li key={i} className="group relative">
                      <img src={src} alt="" className={`aspect-square w-full rounded-[var(--radius-md)] object-cover ${i === 0 ? 'ring-2 ring-brand-600' : ''}`} />
                      {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand-800 px-1.5 text-[10px] font-bold text-white">MAIN</span>}
                      <div className="mt-1 flex justify-center gap-1">
                        <button type="button" disabled={i === 0} onClick={() => moveImg(i, -1)} className="rounded p-1 hover:bg-surface-2 disabled:opacity-30" aria-label="Move left"><ArrowUp className="size-3.5 -rotate-90" /></button>
                        <button type="button" disabled={i === p.images.length - 1} onClick={() => moveImg(i, 1)} className="rounded p-1 hover:bg-surface-2 disabled:opacity-30" aria-label="Move right"><ArrowDown className="size-3.5 -rotate-90" /></button>
                        <button type="button" onClick={() => setP({ ...p, images: p.images.filter((_, k) => k !== i) })} className="rounded p-1 text-danger-600 hover:bg-danger-50" aria-label="Remove image"><Trash2 className="size-3.5" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card title="Variants, prices & stock" actions={<Button size="sm" variant="secondary" onClick={() => setP({ ...p, variants: [...p.variants, { ...NEW_VARIANT }] })}><Plus className="size-4" />Add variant</Button>}>
            {/* phones: one labelled form card per variant */}
            <ul className="grid gap-3 p-3 md:hidden">
              {p.variants.map((v, i) => (
                <li key={i} className="rounded-[var(--radius-md)] border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">Variant {i + 1}</span>
                    <div className="flex items-center gap-1">
                      <label className="inline-flex min-h-11 items-center gap-2 px-2 text-sm">
                        <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={Number(v.is_active) === 1} onChange={upV(i, 'is_active')} />Active
                      </label>
                      <button type="button" disabled={p.variants.length === 1} onClick={() => setP({ ...p, variants: p.variants.filter((_, k) => k !== i) })} className="flex size-11 items-center justify-center rounded-full text-ink-subtle hover:text-danger-600 disabled:opacity-30" aria-label="Remove variant"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <label className="col-span-2 grid gap-1 text-xs text-ink-muted">Label<input className="field" value={v.label} onChange={upV(i, 'label')} required placeholder="১ কেজি" /></label>
                    <label className="grid gap-1 text-xs text-ink-muted">Price ৳<input className="field" type="number" value={v.price} onChange={upV(i, 'price')} required /></label>
                    <label className="grid gap-1 text-xs text-ink-muted">Compare ৳<input className="field" type="number" value={v.compare_price} onChange={upV(i, 'compare_price')} /></label>
                    <label className="grid gap-1 text-xs text-ink-muted">Cost ৳<input className="field" type="number" value={v.cost_price} onChange={upV(i, 'cost_price')} /></label>
                    <label className="grid gap-1 text-xs text-ink-muted">Weight (g)<input className="field" type="number" value={v.weight_g} onChange={upV(i, 'weight_g')} /></label>
                    <label className="col-span-2 grid gap-1 text-xs text-ink-muted">SKU<input className="field font-mono text-sm" value={v.sku} onChange={upV(i, 'sku')} required /></label>
                    <label className="grid gap-1 text-xs text-ink-muted">{isNew ? 'Opening stock' : 'Stock'}
                      {v.id ? <span className="flex min-h-11 items-center px-1 text-sm font-semibold tabular-nums text-ink">{v.stock}</span> : <input className="field" type="number" min="0" value={v.stock} onChange={upV(i, 'stock')} />}
                    </label>
                    <label className="grid gap-1 text-xs text-ink-muted">Reorder at<input className="field" type="number" value={v.reorder_level} onChange={upV(i, 'reorder_level')} /></label>
                  </div>
                </li>
              ))}
            </ul>

            <div className="scrollbar-none relative hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="bg-surface-2 text-xs text-ink-muted"><tr>{['Label', 'Weight (g)', 'SKU', 'Price ৳', 'Compare ৳', 'Cost ৳', isNew ? 'Opening stock' : 'Stock', 'Reorder at', 'Active', ''].map((h) => <th key={h} className="px-2 py-2.5 text-left font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {p.variants.map((v, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="p-1.5"><input className="field" value={v.label} onChange={upV(i, 'label')} required placeholder="১ কেজি" aria-label="Label" /></td>
                      <td className="p-1.5"><input className="field w-24" type="number" value={v.weight_g} onChange={upV(i, 'weight_g')} aria-label="Weight" /></td>
                      <td className="p-1.5"><input className="field w-36 font-mono text-xs" value={v.sku} onChange={upV(i, 'sku')} required aria-label="SKU" /></td>
                      <td className="p-1.5"><input className="field w-24" type="number" value={v.price} onChange={upV(i, 'price')} required aria-label="Price" /></td>
                      <td className="p-1.5"><input className="field w-24" type="number" value={v.compare_price} onChange={upV(i, 'compare_price')} aria-label="Compare price" /></td>
                      <td className="p-1.5"><input className="field w-24" type="number" value={v.cost_price} onChange={upV(i, 'cost_price')} aria-label="Cost price" /></td>
                      <td className="p-1.5">{v.id ? <span className="px-2 tabular-nums">{v.stock}</span> : <input className="field w-20" type="number" min="0" value={v.stock} onChange={upV(i, 'stock')} aria-label="Opening stock" />}</td>
                      <td className="p-1.5"><input className="field w-20" type="number" value={v.reorder_level} onChange={upV(i, 'reorder_level')} aria-label="Reorder level" /></td>
                      <td className="p-1.5 text-center"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={Number(v.is_active) === 1} onChange={upV(i, 'is_active')} aria-label="Active" /></td>
                      <td className="p-1.5"><button type="button" disabled={p.variants.length === 1} onClick={() => setP({ ...p, variants: p.variants.filter((_, k) => k !== i) })} className="flex size-9 items-center justify-center rounded text-ink-subtle hover:text-danger-600 disabled:opacity-30" aria-label="Remove variant"><Trash2 className="size-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line px-5 py-3 text-xs text-ink-subtle">Stock for existing variants changes only through Inventory (adjustments, purchase orders, sales) so every unit has an audit trail.</p>
          </Card>

          <Card title="SEO"><div className="grid gap-4 p-5">
            <Input label="Meta title" value={p.meta_title || ''} onChange={up('meta_title')} hint={`${(p.meta_title || '').length}/60 — blank uses "<name> (<English name>) — দাম ও অর্ডার"`} />
            <Textarea label="Meta description" value={p.meta_description || ''} onChange={up('meta_description')} hint={`${(p.meta_description || '').length}/160 — blank uses short description`} />
          </div></Card>
        </div>

        <div className="space-y-5">
          <Card title="Visibility"><div className="space-y-1 p-5">
            <Checkbox label="Active (visible on store)" checked={Number(p.is_active) === 1} onChange={up('is_active')} />
            <Checkbox label="Featured on homepage" checked={Number(p.is_featured) === 1} onChange={up('is_featured')} />
            <Select label="Badge" value={p.badge || ''} onChange={up('badge')} className="pt-2"><option value="">None</option><option value="bestseller">সবচেয়ে বেশি বিক্রি</option><option value="new">নতুন লট</option><option value="ramadan">রমজান স্পেশাল</option></Select>
          </div></Card>
          <Card title="Organisation"><div className="grid gap-4 p-5">
            <Select label="Category" value={p.category_id} onChange={up('category_id')} required><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            <Select label="Origin country" value={p.origin} onChange={up('origin')}>{Object.entries(ORIGINS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            <Input label="Origin city / region" value={p.origin_city} onChange={up('origin_city')} placeholder="মদিনা" />
            <Select label="Quality grade" value={p.grade} onChange={up('grade')}>{Object.entries(GRADES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          </div></Card>
          <Card title="Taste profile"><div className="grid gap-4 p-5">
            <Select label="Texture" value={p.texture} onChange={up('texture')}>{Object.entries(TEXTURES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            <Select label="Size" value={p.size} onChange={up('size')}>{Object.entries(SIZES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            <div><label htmlFor="sw" className="mb-1.5 block text-sm font-medium">Sweetness: {p.sweetness}/5</label><input id="sw" type="range" min="1" max="5" value={p.sweetness} onChange={up('sweetness')} className="w-full accent-[var(--primary)]" /></div>
          </div></Card>
        </div>
      </div>
      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title="Delete product?" size="sm" footer={<><Button variant="ghost" onClick={() => setConfirmDel(false)}>Keep</Button><Button variant="danger" onClick={remove}>Delete</Button></>}>
        <p className="text-ink-muted">Products with past orders can’t be deleted — set them Inactive instead.</p>
      </Modal>
    </form>
  )
}

/* ================= Orders ================= */
export function Orders() {
  const nav = useNavigate()
  const { user, toast } = useApp()
  const initialStatus = new URLSearchParams(window.location.search).get('status') || ''
  const { params, set, data, loading, reload } = useList('orders', { status: initialStatus })
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  const exportCsv = async () => {
    const all = await api.admin.list('orders', { ...params, page: 1, limit: 10000 })
    downloadCsv('orders.csv', all.items.map((o) => ({ order: o.order_number, date: o.created_at, customer: o.customer_name, phone: o.phone, zone: o.shipping_zone, address: o.address_line, items: o.items.map((i) => `${i.product_name} ${i.variant_label} x${i.qty}`).join('; '), subtotal: o.subtotal, discount: o.discount, shipping: o.shipping_fee, total: o.total, payment: o.payment_method, payment_status: o.payment_status, status: o.status })))
  }
  return (
    <div>
      <PageHead title="Orders" sub={`${data.total} orders`} actions={<><Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Export CSV</Button><Button onClick={() => nav('/admin/orders/new')}><Plus className="size-4" />New order</Button></>} />
      <div className="scrollbar-none mb-3 flex gap-1 overflow-x-auto">
        {[['', 'All'], ...Object.entries(ORDER_STATUSES)].map(([k, l]) => (
          <button key={k} onClick={() => set('status', k)} className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ${params.status === k ? 'bg-brand-800 text-white' : 'bg-surface text-ink-muted hover:text-ink'}`}>{l}</button>
        ))}
      </div>
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <SearchInput value={params.q || ''} onChange={(v) => set('q', v)} placeholder="Order no, name or phone" className="w-full sm:w-72" />
          <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={params.payment_status || ''} onChange={(e) => set('payment_status', e.target.value)} aria-label="Payment"><option value="">Any payment</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select>
        </div>
        <DataTable loading={loading} rows={data.items} onRowClick={(o) => nav(`/admin/orders/${o.id}`)} columns={[
          { key: 'order_number', label: 'Order', render: (o) => <b>{o.order_number}</b> },
          { key: 'created_at', label: 'Date', render: (o) => fmtDate(o.created_at, true) },
          { key: 'customer', label: 'Customer', render: (o) => <div><span className="block">{o.customer_name}</span><span className="text-xs text-ink-subtle">{o.phone}</span></div> },
          { key: 'zone', label: 'Zone', render: (o) => (o.shipping_zone === 'inside' ? 'Dhaka' : 'Outside') },
          { key: 'payment', label: 'Payment', render: (o) => <div><span className="block">{PAYMENT_METHODS[o.payment_method]}</span><Badge color={o.payment_status === 'paid' ? 'green' : 'gray'}>{o.payment_status}</Badge></div> },
          { key: 'status', label: 'Status', render: (o) => <Badge color={STATUS_COLOR[o.status]}>{ORDER_STATUSES[o.status]}</Badge> },
          { key: 'total', label: 'Total', align: 'right', render: (o) => <b>{taka(o.total)}</b> },
          { key: 'actions', label: <span className="sr-only">Actions</span>, className: 'w-px', render: (o) => <RowActions name={o.order_number} onView={() => setView(o)} openTo={`/admin/orders/${o.id}`} onDelete={user?.role === 'admin' ? () => setDel(o) : undefined} /> },
        ]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>
      <OrderQuickView order={view} onClose={() => setView(null)} />
      <DeleteDialog open={!!del} title={`Delete order ${del?.order_number || ''}?`} onClose={() => setDel(null)}
        onConfirm={async () => { await api.admin.remove('orders', del.id); toast(`Order ${del.order_number} deleted`); reload() }}>
        This removes the order, its items and its history permanently, and it will no longer count in reports.
        {del && !del.stock_restored && ['pending', 'confirmed', 'processing'].includes(del.status) && <> It hasn't shipped, so the {del.items.reduce((s, i) => s + i.qty, 0)} item(s) in it go back into stock.</>}
        {del && ['shipped', 'delivered'].includes(del.status) && <> It has already shipped, so stock is not changed.</>}
        <span className="mt-2 block">To keep a record, change the status to <b className="text-ink">Cancelled</b> instead.</span>
      </DeleteDialog>
    </div>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const { toast, settings } = useApp()
  const [o, setO] = useState(null)
  const [status, setStatus] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  useEffect(() => { api.admin.get('orders', id).then((x) => { setO(x); setStatus(x.status) }) }, [id])
  if (!o) return <Spinner />
  const saveStatus = async () => {
    setBusy(true)
    try { const x = await api.admin.updateOrderStatus(id, { status, note }); setO(x); setNote(''); toast(`Order marked ${ORDER_STATUSES[status]}`) } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) }
  }
  const togglePaid = async () => { const x = await api.admin.updateOrderPayment(id, { payment_status: o.payment_status === 'paid' ? 'unpaid' : 'paid' }); setO(x); toast('Payment updated') }
  return (
    <div>
      <div className="no-print"><PageHead title={o.order_number} sub={fmtDate(o.created_at, true)} actions={<><Button variant="secondary" as={Link} to="/admin/orders">Back</Button>{EDITABLE.includes(o.status) && <Button onClick={() => setEditing(true)}><Pencil className="size-4" />Edit order</Button>}<Button variant="secondary" as={Link} to={`/invoice/${o.id}`}><Printer className="size-4" />Invoice</Button></>} /></div>
      <OrderEditModal order={o} open={editing} onClose={() => setEditing(false)} onSaved={(x) => { setO(x); setStatus(x.status) }} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card title="Items">
            <DataTable rows={o.items} rowKey="variant_id" columns={[
              { key: 'p', label: 'Product', render: (i) => <div className="flex items-center gap-3">{i.image && <img src={i.image} alt="" className="size-10 rounded object-cover print:hidden" />}<div><b className="block">{i.product_name}</b><span className="text-xs text-ink-subtle">{i.variant_label} / {i.sku}</span></div></div> },
              { key: 'unit_price', label: 'Price', align: 'right', render: (i) => taka(i.unit_price) },
              { key: 'qty', label: 'Qty', align: 'right' },
              { key: 'line_total', label: 'Total', align: 'right', render: (i) => <b>{taka(i.line_total)}</b> },
            ]} />
            <dl className="space-y-1.5 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>Discount ({o.coupon_code})</dt><dd>−{taka(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery ({o.shipping_zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'})</dt><dd>{taka(o.shipping_fee)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd>{taka(o.total)}</dd></div>
            </dl>
          </Card>
          <Card title="Timeline" className="no-print">
            <ol className="space-y-4 p-5">
              {[...o.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-3"><span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${i === 0 ? 'bg-brand-600' : 'bg-line-strong'}`} /><div><p className="text-sm"><Badge color={STATUS_COLOR[h.status]}>{ORDER_STATUSES[h.status]}</Badge> <span className="ml-1 text-ink-subtle">{fmtDate(h.created_at, true)}{h.user_name && ` by ${h.user_name}`}</span></p>{h.note && <p className="mt-1 text-sm text-ink-muted">{h.note}</p>}</div></li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="space-y-5">
          <Card title="Update status" className="no-print"><div className="space-y-3 p-5">
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{Object.entries(ORDER_STATUSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            <Textarea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Customer confirmed by phone / Courier tracking no." />
            {['cancelled', 'returned'].includes(status) && status !== o.status && <p className="text-xs text-warning-700">Stock for these items will be returned to inventory.</p>}
            <Button className="w-full" onClick={saveStatus} loading={busy} disabled={status === o.status && !note}>Update order</Button>
          </div></Card>
          <Card title="Customer"><div className="space-y-1 p-5 text-sm">
            <p className="font-semibold">{o.customer_name}</p>
            <p><a href={`tel:${o.phone}`} className="text-link hover:underline">{o.phone}</a>{o.email && <> / {o.email}</>}</p>
            <p className="pt-2 text-ink-muted">{o.address_line}{o.area && `, ${o.area}`}{o.city && `, ${o.city}`}</p>
            {o.user_id && <Link to={`/admin/customers/${o.user_id}`} className="no-print inline-block pt-2 text-link hover:underline">Customer profile</Link>}
          </div></Card>
          <Card title="Payment"><div className="space-y-2 p-5 text-sm">
            <p>{PAYMENT_METHODS[o.payment_method]} <Badge color={o.payment_status === 'paid' ? 'green' : 'gray'}>{o.payment_status}</Badge></p>
            {o.transaction_id && <p>TrxID: <b className="font-mono">{o.transaction_id}</b></p>}
            <Button size="sm" variant="secondary" onClick={togglePaid} className="no-print">Mark as {o.payment_status === 'paid' ? 'unpaid' : 'paid'}</Button>
          </div></Card>
          {o.notes && <Card title="Customer note"><p className="p-5 text-sm">{o.notes}</p></Card>}
        </div>
      </div>
    </div>
  )
}

/* ================= Customers ================= */
export function Customers() {
  const nav = useNavigate()
  const { user, toast } = useApp()
  const { params, set, data, loading, reload } = useList('customers')
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  return (
    <div>
      <PageHead title="Customers" sub={`${data.total} customers (registered and guest checkout)`} actions={<Button variant="secondary" onClick={() => downloadCsv('customers.csv', data.items.map((c) => ({ name: c.name, phone: c.phone, email: c.email, orders: c.order_count, spent: c.total_spent, registered: c.registered ? 'yes' : 'guest' })))}><Download className="size-4" />Export CSV</Button>} />
      <Card>
        <div className="border-b border-line p-3"><SearchInput value={params.q || ''} onChange={(v) => set('q', v)} placeholder="Name, phone or email" className="max-w-xs" /></div>
        <DataTable loading={loading} rows={data.items} onRowClick={(c) => nav(`/admin/customers/${c.id}`)} columns={[
          { key: 'name', label: 'Customer', render: (c) => <div><b className="block">{c.name}</b><span className="text-xs text-ink-subtle">{c.email}</span></div> },
          { key: 'phone', label: 'Phone' },
          { key: 'registered', label: 'Type', render: (c) => <Badge color={c.registered ? 'green' : 'gray'}>{c.registered ? 'Registered' : 'Guest'}</Badge> },
          { key: 'order_count', label: 'Orders', align: 'right' },
          { key: 'total_spent', label: 'Spent', align: 'right', render: (c) => taka(c.total_spent) },
          { key: 'last_order_at', label: 'Last order', render: (c) => fmtDate(c.last_order_at) },
          { key: 'actions', label: <span className="sr-only">Actions</span>, className: 'w-px', render: (c) => <RowActions name={c.name} onView={() => setView(c)} openTo={`/admin/customers/${c.id}`} onDelete={user?.role === 'admin' ? () => setDel(c) : undefined} /> },
        ]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>
      <CustomerQuickView customer={view} onClose={() => setView(null)} />
      <DeleteDialog open={!!del} title="Delete customer?" onClose={() => setDel(null)}
        onConfirm={async () => { await api.admin.remove('customers', del.id); toast(`${del.name} deleted`); reload() }}>
        <b className="text-ink">{del?.name}</b>'s account, saved addresses and wishlist will be removed. {del?.order_count > 0 ? `Their ${del.order_count} order(s) stay in Orders for your records, without the account link.` : 'They have no orders.'}
      </DeleteDialog>
    </div>
  )
}

export function CustomerDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [c, setC] = useState(null)
  useEffect(() => { api.admin.get('customers', id).then(setC) }, [id])
  if (!c) return <Spinner />
  return (
    <div>
      <PageHead title={c.name} sub={`Customer since ${fmtDate(c.created_at)}`} actions={<Button variant="secondary" as={Link} to="/admin/customers">Back</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders" value={c.order_count} icon={ShoppingCart} tone="blue" />
        <StatCard label="Total spent" value={taka(c.total_spent)} icon={TrendingUp} />
        <StatCard label="Average order" value={taka(c.order_count ? c.total_spent / c.order_count : 0)} icon={Banknote} tone="gold" />
      </div>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-3">
        <Card title="Contact"><div className="space-y-1 p-5 text-sm"><p><a className="text-link" href={`tel:${c.phone}`}>{c.phone}</a></p><p>{c.email || '—'}</p>{c.addresses.map((a) => <p key={a.id} className="pt-2 text-ink-muted"><b>{a.label}:</b> {a.address_line}, {a.area}, {a.city}</p>)}</div></Card>
        <Card title="Order history" className="xl:col-span-2">
          <DataTable rows={c.orders} onRowClick={(o) => nav(`/admin/orders/${o.id}`)} columns={[
            { key: 'order_number', label: 'Order', render: (o) => <b>{o.order_number}</b> },
            { key: 'created_at', label: 'Date', render: (o) => fmtDate(o.created_at) },
            { key: 'status', label: 'Status', render: (o) => <Badge color={STATUS_COLOR[o.status]}>{ORDER_STATUSES[o.status]}</Badge> },
            { key: 'total', label: 'Total', align: 'right', render: (o) => taka(o.total) },
          ]} />
        </Card>
      </div>
    </div>
  )
}
