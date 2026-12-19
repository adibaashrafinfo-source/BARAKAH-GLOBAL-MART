import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Boxes, AlertTriangle, PackageX, Wallet, Plus, Trash2, PackageCheck, Download, Check, X, RotateCcw } from 'lucide-react'
import api, { isDemo } from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Badge, Button, Checkbox, Input, Modal, Select, Spinner, Textarea, Rating, Avatar } from '../components/ui'
import { PageHead, Card, StatCard, BarChart, HBars, DataTable, Pager, SearchInput, useList, CrudPage, ActiveBadge, downloadCsv, ImageField } from './kit'
import { StockBadge } from './SalesPages'
import { taka, fmtDate } from '../services/format'
import { PAYMENT_METHODS } from '../data/seed'

/* ================= Inventory ================= */
const MOVE_TYPES = { opening: ['Opening', 'gray'], purchase: ['Purchase in', 'green'], sale: ['Sale', 'blue'], return: ['Return in', 'gold'], damage: ['Damage / expired', 'red'], adjustment: ['Adjustment', 'amber'] }

export function Inventory() {
  const { toast } = useApp()
  const [sp, setSp] = useSearchParams()
  const tab = sp.get('tab') || 'stock'
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(sp.get('status') || '')
  const [adj, setAdj] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = () => api.admin.inventory({}).then(setRows)
  useEffect(() => { load() }, [])
  const filtered = useMemo(() => (rows || []).filter((r) => (!status || (status === 'low' ? r.status !== 'ok' : r.status === status)) && (!q || `${r.product_name} ${r.sku}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, status])
  const totals = useMemo(() => (rows || []).reduce((a, r) => ({ units: a.units + r.stock, cost: a.cost + r.stock * r.cost_price, retail: a.retail + r.stock * r.price, low: a.low + (r.status === 'low'), out: a.out + (r.status === 'out') }), { units: 0, cost: 0, retail: 0, low: 0, out: 0 }), [rows])

  const saveAdj = async (e) => {
    e.preventDefault(); setBusy(true)
    try { await api.admin.adjustStock(adj); toast('Stock updated'); setAdj(null); load() } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) }
  }
  return (
    <div>
      <PageHead title="Inventory" sub="Stock levels per variant, adjustments and full movement history"
        actions={<><Button variant="secondary" onClick={() => downloadCsv('stock.csv', (rows || []).map((r) => ({ product: r.product_name, variant: r.label, sku: r.sku, stock: r.stock, reorder_level: r.reorder_level, cost: r.cost_price, value: r.stock * r.cost_price })))}><Download className="size-4" />Export</Button><Button as={Link} to="/admin/purchase-orders/new"><Plus className="size-4" />New purchase order</Button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Units in stock" value={totals.units.toLocaleString('en-IN')} icon={Boxes} />
        <StatCard label="Stock value (cost)" value={taka(totals.cost)} hint={`Retail value ${taka(totals.retail)}`} icon={Wallet} tone="blue" />
        <StatCard label="Low stock" value={totals.low} hint="At or below reorder level" icon={AlertTriangle} tone="gold" />
        <StatCard label="Out of stock" value={totals.out} icon={PackageX} tone="red" />
      </div>
      <div className="mt-6 flex gap-1 border-b border-line">
        {[['stock', 'Stock levels'], ['movements', 'Movement history']].map(([k, l]) => <button key={k} onClick={() => setSp({ tab: k })} className={`-mb-px min-h-11 border-b-2 px-4 font-semibold ${tab === k ? 'border-brand-700 text-ink' : 'border-transparent text-ink-subtle hover:text-ink'}`}>{l}</button>)}
      </div>
      {tab === 'stock' ? (
        <Card className="mt-4">
          <div className="flex flex-wrap gap-2 border-b border-line p-3">
            <SearchInput value={q} onChange={setQ} placeholder="Product or SKU" className="w-full sm:w-64" />
            <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Stock status"><option value="">All</option><option value="low">Needs reorder (low + out)</option><option value="out">Out of stock</option><option value="ok">Healthy</option></select>
          </div>
          <DataTable loading={!rows} rows={filtered} rowKey="variant_id" columns={[
            { key: 'p', label: 'Product', render: (r) => <div className="flex items-center gap-3"><img src={r.image} alt="" className="size-10 rounded object-cover" /><div><Link to={`/admin/products/${r.product_id}`} className="font-semibold hover:text-link">{r.product_name}</Link><span className="block text-xs text-ink-subtle">{r.label}</span></div></div> },
            { key: 'sku', label: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
            { key: 'stock', label: 'On hand', align: 'right', render: (r) => <b>{r.stock}</b> },
            { key: 'reorder_level', label: 'Reorder at', align: 'right' },
            { key: 'cost_price', label: 'Unit cost', align: 'right', render: (r) => taka(r.cost_price) },
            { key: 'value', label: 'Value', align: 'right', render: (r) => taka(r.stock * r.cost_price) },
            { key: 'status', label: 'Status', render: (r) => <StockBadge status={r.status} stock={r.stock} /> },
            { key: 'a', label: '', align: 'right', render: (r) => <Button size="sm" variant="secondary" onClick={() => setAdj({ variant_id: r.variant_id, name: `${r.product_name} (${r.label})`, current: r.stock, type: 'purchase', qty: '', note: '' })}>Adjust</Button> },
          ]} />
        </Card>
      ) : <Movements />}

      <Modal open={!!adj} onClose={() => setAdj(null)} title="Adjust stock" footer={<><Button variant="ghost" onClick={() => setAdj(null)}>Cancel</Button><Button type="submit" form="adj-form" loading={busy}>Save adjustment</Button></>}>
        {adj && (
          <form id="adj-form" onSubmit={saveAdj} className="space-y-4">
            <p className="text-sm"><b>{adj.name}</b><br /><span className="text-ink-muted">Current stock: {adj.current}</span></p>
            <Select label="Reason" value={adj.type} onChange={(e) => setAdj({ ...adj, type: e.target.value })}>
              <option value="purchase">Stock received (add)</option>
              <option value="return">Customer return (add)</option>
              <option value="damage">Damaged / expired (remove)</option>
              <option value="adjustment">Stock count correction (+ or −)</option>
            </Select>
            <Input label={adj.type === 'adjustment' ? 'Quantity (use − to remove)' : 'Quantity'} type="number" value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: e.target.value })} required
              hint={adj.qty ? `New stock will be ${adj.current + (adj.type === 'damage' ? -Math.abs(adj.qty) : adj.type === 'adjustment' ? Number(adj.qty) : Math.abs(adj.qty))}` : undefined} />
            <Textarea label="Note" value={adj.note} onChange={(e) => setAdj({ ...adj, note: e.target.value })} placeholder="e.g. Lot #A-112 from Qassim / 3 packs damaged in rain" />
          </form>
        )}
      </Modal>
    </div>
  )
}

function Movements() {
  const [params, setParams] = useState({ page: 1, limit: 25, type: '', q: '' })
  const [data, setData] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => { setLoading(true); const t = setTimeout(() => api.admin.movements(params).then(setData).finally(() => setLoading(false)), params.q ? 250 : 0); return () => clearTimeout(t) }, [params])
  return (
    <Card className="mt-4">
      <div className="flex flex-wrap gap-2 border-b border-line p-3">
        <SearchInput value={params.q} onChange={(v) => setParams({ ...params, q: v, page: 1 })} placeholder="Product, SKU or reference" className="w-full sm:w-64" />
        <select className="field min-h-11 min-w-0 flex-1 sm:flex-none sm:w-auto" value={params.type} onChange={(e) => setParams({ ...params, type: e.target.value, page: 1 })} aria-label="Type"><option value="">All types</option>{Object.entries(MOVE_TYPES).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <DataTable loading={loading} rows={data.items} columns={[
        { key: 'created_at', label: 'Date', render: (m) => fmtDate(m.created_at, true) },
        { key: 'p', label: 'Product', render: (m) => <div><b className="block">{m.product_name}</b><span className="text-xs text-ink-subtle">{m.label} / {m.sku}</span></div> },
        { key: 'type', label: 'Type', render: (m) => <Badge color={MOVE_TYPES[m.type]?.[1]}>{MOVE_TYPES[m.type]?.[0] || m.type}</Badge> },
        { key: 'qty', label: 'Qty', align: 'right', render: (m) => <b className={m.qty < 0 ? 'text-danger-600' : 'text-brand-700 dark:text-link'}>{m.qty > 0 ? '+' : ''}{m.qty}</b> },
        { key: 'balance_after', label: 'Balance', align: 'right' },
        { key: 'reference', label: 'Reference', render: (m) => <span className="font-mono text-xs">{m.reference}</span> },
        { key: 'note', label: 'Note / by', render: (m) => <span className="text-xs text-ink-muted">{m.note}{m.note && m.user_name ? ' / ' : ''}{m.user_name}</span> },
      ]} />
      <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => setParams({ ...params, page: p })} />
    </Card>
  )
}

/* ================= Purchase orders ================= */
const PO_STATUS = { draft: ['Draft', 'gray'], ordered: ['Ordered', 'blue'], received: ['Received', 'green'], cancelled: ['Cancelled', 'red'] }

export function PurchaseOrders() {
  const nav = useNavigate()
  const { params, set, data, loading } = useList('purchase-orders')
  return (
    <div>
      <PageHead title="Purchase orders" sub="Order stock from suppliers. Receiving a PO adds the quantities to inventory and updates unit cost." actions={<Button as={Link} to="/admin/purchase-orders/new"><Plus className="size-4" />New purchase order</Button>} />
      <div className="mb-3 flex gap-1">{[['', 'All'], ...Object.entries(PO_STATUS).map(([k, [l]]) => [k, l])].map(([k, l]) => <button key={k} onClick={() => set('status', k)} className={`min-h-9 rounded-full px-3.5 text-sm font-medium ${(params.status || '') === k ? 'bg-brand-800 text-white' : 'bg-surface text-ink-muted hover:text-ink'}`}>{l}</button>)}</div>
      <Card>
        <DataTable loading={loading} rows={data.items} onRowClick={(p) => nav(`/admin/purchase-orders/${p.id}`)} empty="No purchase orders yet" columns={[
          { key: 'po_number', label: 'PO', render: (p) => <b>{p.po_number}</b> },
          { key: 'supplier', label: 'Supplier', render: (p) => p.supplier?.company || '—' },
          { key: 'order_date', label: 'Ordered', render: (p) => fmtDate(p.order_date) },
          { key: 'expected_date', label: 'Expected', render: (p) => fmtDate(p.expected_date) },
          { key: 'items', label: 'Items', align: 'right', render: (p) => p.items.reduce((s, i) => s + i.qty, 0) },
          { key: 'total', label: 'Total', align: 'right', render: (p) => taka(p.total) },
          { key: 'status', label: 'Status', render: (p) => <Badge color={PO_STATUS[p.status][1]}>{PO_STATUS[p.status][0]}</Badge> },
        ]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>
    </div>
  )
}

export function PurchaseOrderForm() {
  const { id } = useParams()
  const isNew = id === 'new'
  const nav = useNavigate()
  const { toast } = useApp()
  const [po, setPo] = useState(null)
  const [suppliers, setSuppliers] = useState([])
  const [variants, setVariants] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    api.admin.list('suppliers', { limit: 500 }).then((r) => setSuppliers(r.items.filter((s) => Number(s.is_active))))
    api.admin.inventory({}).then((rows) => {
      setVariants(rows)
      if (isNew) {
        const low = rows.filter((r) => r.status !== 'ok').map((r) => ({ variant_id: r.variant_id, qty: Math.max(r.reorder_level * 2 - r.stock, 1), unit_cost: r.cost_price }))
        setPo({ supplier_id: '', order_date: new Date().toISOString().slice(0, 10), expected_date: '', shipping_cost: 0, notes: '', status: 'draft', items: low.length ? low : [{ variant_id: '', qty: 1, unit_cost: 0 }] })
      }
    })
    if (!isNew) api.admin.get('purchase-orders', id).then(setPo)
  }, [id, isNew])
  if (!po) return <Spinner />
  const readOnly = ['received', 'cancelled'].includes(po.status)
  const upI = (i, k) => (e) => { const items = [...po.items]; items[i] = { ...items[i], [k]: e.target.value }; if (k === 'variant_id') { const v = variants.find((x) => x.variant_id === Number(e.target.value)); if (v) items[i].unit_cost = v.cost_price } setPo({ ...po, items }) }
  const subtotal = po.items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.unit_cost || 0), 0)
  const save = async (status) => {
    setBusy(true); setErr('')
    try {
      const payload = { ...po, status: status || po.status }
      const saved = isNew ? await api.admin.create('purchase-orders', payload) : await api.admin.update('purchase-orders', id, payload)
      toast('Purchase order saved'); if (isNew) nav(`/admin/purchase-orders/${saved.id}`, { replace: true }); else setPo(saved)
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const receive = async () => { if (!confirm('Receive all items into stock? This cannot be undone.')) return; setBusy(true); try { setPo(await api.admin.receivePO(id)); toast('Stock received and inventory updated') } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) } }
  const cancel = async () => { try { setPo(await api.admin.setPOStatus(id, 'cancelled')); toast('PO cancelled', 'info') } catch (ex) { toast(ex.message, 'error') } }
  return (
    <div>
      <PageHead title={isNew ? 'New purchase order' : po.po_number} sub={!isNew && <Badge color={PO_STATUS[po.status][1]}>{PO_STATUS[po.status][0]}</Badge>}
        actions={<>
          <Button variant="secondary" as={Link} to="/admin/purchase-orders">Back</Button>
          {!readOnly && <Button variant="secondary" onClick={() => save()} loading={busy}>Save {isNew ? 'draft' : ''}</Button>}
          {!readOnly && po.status === 'draft' && <Button onClick={() => save('ordered')} loading={busy}>Mark as ordered</Button>}
          {!isNew && po.status === 'ordered' && <Button onClick={receive} loading={busy}><PackageCheck className="size-4" />Receive stock</Button>}
          {!isNew && !readOnly && <Button variant="ghost" className="hover:text-danger-600" onClick={cancel}>Cancel PO</Button>}
        </>} />
      {err && <Alert type="error" className="mb-4">{err}</Alert>}
      {isNew && po.items.length > 1 && <Alert type="info" className="mb-4">Pre-filled with every low and out-of-stock variant (qty = 2× reorder level − stock). Edit as needed.</Alert>}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Items" className="xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-surface-2 text-xs text-ink-muted"><tr>{['Variant', 'Qty', 'Unit cost ৳', 'Line total', po.status === 'received' ? 'Received' : ''].map((h) => <th key={h} className="px-3 py-2.5 text-left font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {po.items.map((it, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="p-2">{readOnly ? <span>{it.product_name || variants.find((v) => v.variant_id === it.variant_id)?.product_name} <span className="text-ink-subtle">({it.label || variants.find((v) => v.variant_id === it.variant_id)?.label})</span></span> : (
                      <select className="field" value={it.variant_id} onChange={upI(i, 'variant_id')} required aria-label="Variant"><option value="">Choose product…</option>{variants.map((v) => <option key={v.variant_id} value={v.variant_id}>{v.product_name} — {v.label} (stock {v.stock})</option>)}</select>
                    )}</td>
                    <td className="p-2"><input disabled={readOnly} className="field w-24" type="number" min="1" value={it.qty} onChange={upI(i, 'qty')} aria-label="Quantity" /></td>
                    <td className="p-2"><input disabled={readOnly} className="field w-28" type="number" min="0" value={it.unit_cost} onChange={upI(i, 'unit_cost')} aria-label="Unit cost" /></td>
                    <td className="p-2 font-semibold tabular-nums">{taka(it.qty * it.unit_cost)}</td>
                    <td className="p-2">{po.status === 'received' ? <Badge>{it.received_qty}</Badge> : !readOnly && <button type="button" onClick={() => setPo({ ...po, items: po.items.filter((_, k) => k !== i) })} className="flex size-9 items-center justify-center text-ink-subtle hover:text-danger-600" aria-label="Remove"><Trash2 className="size-4" /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!readOnly && <div className="border-t border-line p-3"><Button size="sm" variant="secondary" onClick={() => setPo({ ...po, items: [...po.items, { variant_id: '', qty: 1, unit_cost: 0 }] })}><Plus className="size-4" />Add item</Button></div>}
        </Card>
        <div className="space-y-5">
          <Card title="Details"><div className="grid gap-4 p-5">
            <Select label="Supplier" value={po.supplier_id} onChange={(e) => setPo({ ...po, supplier_id: e.target.value })} required disabled={readOnly}><option value="">Choose supplier…</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.company}</option>)}</Select>
            <Input label="Order date" type="date" value={po.order_date || ''} onChange={(e) => setPo({ ...po, order_date: e.target.value })} disabled={readOnly} />
            <Input label="Expected delivery" type="date" value={po.expected_date || ''} onChange={(e) => setPo({ ...po, expected_date: e.target.value })} disabled={readOnly} />
            {po.received_date && <p className="text-sm">Received on <b>{fmtDate(po.received_date)}</b></p>}
            <Input label="Shipping / customs cost ৳" type="number" value={po.shipping_cost} onChange={(e) => setPo({ ...po, shipping_cost: e.target.value })} disabled={readOnly} />
            <Textarea label="Notes" value={po.notes || ''} onChange={(e) => setPo({ ...po, notes: e.target.value })} disabled={readOnly} />
          </div></Card>
          <Card><dl className="space-y-2 p-5 text-sm">
            <div className="flex justify-between"><dt>Items subtotal</dt><dd>{taka(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping / customs</dt><dd>{taka(po.shipping_cost)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd>{taka(subtotal + Number(po.shipping_cost || 0))}</dd></div>
          </dl></Card>
        </div>
      </div>
    </div>
  )
}

/* ================= Simple CRUD screens ================= */
export const Suppliers = () => (
  <CrudPage resource="suppliers" title="Suppliers" sub="Importers, farms and wholesalers you buy dates from" defaults={{ is_active: 1, country: 'বাংলাদেশ' }}
    columns={[
      { key: 'company', label: 'Company', render: (s) => <div><b className="block">{s.company}</b><span className="text-xs text-ink-subtle">{s.name}</span></div> },
      { key: 'phone', label: 'Phone' }, { key: 'country', label: 'Country' },
      { key: 'notes', label: 'Supplies', render: (s) => <span className="text-ink-muted">{s.notes}</span> },
      { key: 'is_active', label: 'Status', render: (s) => <ActiveBadge on={s.is_active} /> },
    ]}
    fields={[{ key: 'company', label: 'Company name', required: true }, { key: 'name', label: 'Contact person' }, { key: 'phone', label: 'Phone', required: true }, { key: 'email', label: 'Email', type: 'email' }, { key: 'country', label: 'Country' }, { key: 'address', label: 'Address' }, { key: 'notes', label: 'Notes / varieties supplied', type: 'textarea', full: true }, { key: 'is_active', label: 'Active', type: 'checkbox' }]} />
)

export const Categories = () => (
  <CrudPage resource="categories" title="Categories" sub="Shown in the store menu in sort order" searchable={false} defaults={{ is_active: 1, sort_order: 10 }}
    columns={[
      { key: 'name', label: 'Category', render: (c) => <div className="flex items-center gap-3">{c.image && <img src={c.image} alt="" className="size-10 rounded object-cover" />}<div><b className="block">{c.name}</b><span className="text-xs text-ink-subtle">/{c.slug}</span></div></div> },
      { key: 'product_count', label: 'Products', align: 'right' }, { key: 'sort_order', label: 'Order', align: 'right' },
      { key: 'is_active', label: 'Status', render: (c) => <ActiveBadge on={c.is_active} /> },
    ]}
    fields={[{ key: 'name', label: 'Name (Bangla)', required: true }, { key: 'name_en', label: 'Name (English)' }, { key: 'slug', label: 'URL slug', hint: 'Blank = from English name' }, { key: 'sort_order', label: 'Sort order', type: 'number' }, { key: 'description', label: 'Description', type: 'textarea', full: true }, { key: 'image', label: 'Image', type: 'image', full: true }, { key: 'is_active', label: 'Active', type: 'checkbox' }]} />
)

export const Coupons = () => (
  <CrudPage resource="coupons" title="Coupons" sub="Discount codes customers enter at checkout" defaults={{ type: 'percent', is_active: 1, min_order: 0 }}
    columns={[
      { key: 'code', label: 'Code', render: (c) => <b className="font-mono">{c.code}</b> },
      { key: 'value', label: 'Discount', render: (c) => (c.type === 'percent' ? `${c.value}%${c.max_discount ? ` (max ${taka(c.max_discount)})` : ''}` : taka(c.value)) },
      { key: 'min_order', label: 'Min order', render: (c) => taka(c.min_order) },
      { key: 'used', label: 'Used', render: (c) => `${c.used_count}${c.usage_limit ? ' / ' + c.usage_limit : ''}` },
      { key: 'expires_at', label: 'Expires', render: (c) => fmtDate(c.expires_at) },
      { key: 'is_active', label: 'Status', render: (c) => <ActiveBadge on={c.is_active} /> },
    ]}
    fields={[{ key: 'code', label: 'Code', required: true, hint: 'Letters and numbers, e.g. EID2027' }, { key: 'type', label: 'Type', type: 'select', required: true, options: { percent: 'Percent %', fixed: 'Fixed amount ৳' } }, { key: 'value', label: 'Value', type: 'number', required: true }, { key: 'max_discount', label: 'Max discount ৳ (percent only)', type: 'number' }, { key: 'min_order', label: 'Minimum order ৳', type: 'number' }, { key: 'usage_limit', label: 'Usage limit (blank = unlimited)', type: 'number' }, { key: 'starts_at', label: 'Starts', type: 'date' }, { key: 'expires_at', label: 'Expires', type: 'date' }, { key: 'is_active', label: 'Active', type: 'checkbox' }]} />
)

export const Staff = () => (
  <CrudPage resource="users" title="Staff & roles" sub="Admin: everything. Manager: everything except settings and staff. Staff: orders, inventory and customers." searchable={false} defaults={{ role: 'staff', status: 'active' }}
    columns={[
      { key: 'name', label: 'Name', render: (u) => <div><b className="block">{u.name}</b><span className="text-xs text-ink-subtle">{u.email}</span></div> },
      { key: 'phone', label: 'Phone' },
      { key: 'role', label: 'Role', render: (u) => <Badge color={u.role === 'admin' ? 'gold' : 'blue'} className="capitalize">{u.role}</Badge> },
      { key: 'status', label: 'Status', render: (u) => <ActiveBadge on={u.status === 'active'} /> },
    ]}
    fields={[{ key: 'name', label: 'Name', required: true }, { key: 'email', label: 'Email', type: 'email', required: true }, { key: 'phone', label: 'Phone' }, { key: 'role', label: 'Role', type: 'select', required: true, options: { admin: 'Admin', manager: 'Manager', staff: 'Staff' } }, { key: 'status', label: 'Status', type: 'select', required: true, options: { active: 'Active', disabled: 'Disabled' } }, { key: 'password', label: 'Password', type: 'password', required: true, hint: 'Leave blank to keep current password' }]} />
)

/* ================= Reviews ================= */
export function Reviews() {
  const { toast } = useApp()
  const { params, set, data, loading, reload } = useList('reviews', { status: 'pending' })
  const act = async (r, status) => { await api.admin.update('reviews', r.id, { status }); toast(status === 'approved' ? 'Review published' : 'Review hidden'); reload() }
  const del = async (r) => { await api.admin.remove('reviews', r.id); toast('Review deleted', 'info'); reload() }
  return (
    <div>
      <PageHead title="Reviews" sub="Approving a review publishes the customer’s name, photo and comment on the product page and home page" />
      <div className="mb-3 flex gap-1">{[['pending', 'Pending'], ['approved', 'Published'], ['rejected', 'Hidden'], ['', 'All']].map(([k, l]) => <button key={k} onClick={() => set('status', k)} className={`min-h-9 rounded-full px-3.5 text-sm font-medium ${(params.status || '') === k ? 'bg-brand-800 text-white' : 'bg-surface text-ink-muted hover:text-ink'}`}>{l}</button>)}</div>
      <Card>
        <DataTable loading={loading} rows={data.items} empty="No reviews here" columns={[
          { key: 'product_name', label: 'Product', render: (r) => <b>{r.product_name}</b> },
          { key: 'name', label: 'Customer', render: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.name} src={r.photo} size="sm" /><span><b>{r.name}</b>{r.user_id ? <span className="block text-xs text-ink-subtle">Registered customer</span> : <span className="block text-xs text-ink-subtle">Guest</span>}</span></span> },
          { key: 'rating', label: 'Rating', render: (r) => <Rating value={r.rating} /> },
          { key: 'comment', label: 'Comment', className: 'max-w-md', render: (r) => <span className="text-ink-muted">{r.comment}</span> },
          { key: 'created_at', label: 'Date', render: (r) => fmtDate(r.created_at) },
          { key: 'a', label: '', align: 'right', render: (r) => (
            <div className="flex justify-end gap-1">
              {r.status !== 'approved' && <Button size="sm" variant="secondary" onClick={() => act(r, 'approved')}><Check className="size-4" />Publish</Button>}
              {r.status !== 'rejected' && <Button size="sm" variant="ghost" onClick={() => act(r, 'rejected')}><X className="size-4" />Hide</Button>}
              <Button size="sm" variant="ghost" className="hover:text-danger-600" onClick={() => del(r)} aria-label="Delete"><Trash2 className="size-4" /></Button>
            </div>
          ) },
        ]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>
    </div>
  )
}

/* ================= Reports ================= */
export function Reports() {
  const today = new Date().toISOString().slice(0, 10)
  const [range, setRange] = useState({ from: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10), to: today })
  const [r, setR] = useState(null)
  useEffect(() => { setR(null); api.admin.reports(range).then(setR) }, [range])
  const preset = (days) => setRange({ from: new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10), to: today })
  return (
    <div>
      <PageHead title="Reports" sub="Sales, profit and inventory value"
        actions={r && <Button variant="secondary" onClick={() => downloadCsv(`sales-${range.from}-to-${range.to}.csv`, r.byDay)}><Download className="size-4" />Export daily sales</Button>} />
      <Card className="mb-5"><div className="flex flex-wrap items-end gap-3 p-4">
        <Input label="From" type="date" value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <Input label="To" type="date" value={range.to} min={range.from} max={today} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        <div className="flex gap-1">{[[7, '7 days'], [30, '30 days'], [90, '90 days']].map(([d, l]) => <Button key={d} size="sm" variant="ghost" onClick={() => preset(d)}>{l}</Button>)}</div>
      </div></Card>
      {!r ? <Spinner /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Revenue" value={taka(r.summary.revenue)} hint={`${r.summary.orders} orders, ${r.summary.cancelled} cancelled/returned`} />
            <StatCard label="Average order" value={taka(r.summary.aov)} tone="blue" />
            <StatCard label="Cost of goods" value={taka(r.summary.cogs)} hint={`Discounts given ${taka(r.summary.discounts)}`} tone="gold" />
            <StatCard label="Gross profit" value={taka(r.summary.gross_profit)} hint={r.summary.revenue ? `${Math.round((r.summary.gross_profit / r.summary.revenue) * 100)}% margin (after delivery fees)` : ''} />
          </div>
          <Card title="Revenue by day" className="mt-5"><div className="p-4"><BarChart data={r.byDay} /></div></Card>
          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            <Card title="By category"><div className="p-5"><HBars rows={r.byCategory} valueKey="revenue" labelKey="name" /></div></Card>
            <Card title="By payment method"><div className="p-5"><HBars rows={r.byPayment.map((p) => ({ ...p, label: PAYMENT_METHODS[p.method] }))} valueKey="total" labelKey="label" /></div></Card>
            <Card title="Inventory value now"><dl className="space-y-3 p-5 text-sm">
              <div className="flex justify-between"><dt>Units on hand</dt><dd className="font-bold">{r.inventory.units}</dd></div>
              <div className="flex justify-between"><dt>At cost</dt><dd className="font-bold">{taka(r.inventory.cost)}</dd></div>
              <div className="flex justify-between"><dt>At retail</dt><dd className="font-bold">{taka(r.inventory.retail)}</dd></div>
              <div className="flex justify-between border-t border-line pt-3"><dt>Potential margin</dt><dd className="font-bold">{taka(r.inventory.retail - r.inventory.cost)}</dd></div>
            </dl></Card>
          </div>
          <Card title="Product performance" className="mt-5" actions={<Button size="sm" variant="ghost" onClick={() => downloadCsv('product-sales.csv', r.byProduct)}><Download className="size-4" />CSV</Button>}>
            <DataTable rows={r.byProduct} rowKey="product_id" columns={[{ key: 'name', label: 'Product', render: (p) => <b>{p.name}</b> }, { key: 'qty', label: 'Units sold', align: 'right' }, { key: 'revenue', label: 'Revenue', align: 'right', render: (p) => taka(p.revenue) }, { key: 'share', label: 'Share', align: 'right', render: (p) => `${r.summary.revenue ? Math.round((p.revenue / r.summary.revenue) * 100) : 0}%` }]} />
          </Card>
        </>
      )}
    </div>
  )
}

/* ================= Settings ================= */
export function SettingsPage() {
  const { toast, setSettings, user } = useApp()
  const [s, setS] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.admin.settings().then(setS) }, [])
  if (!s) return <Spinner />
  const up = (k) => (e) => setS({ ...s, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value })
  const save = async (e) => { e.preventDefault(); setBusy(true); try { const n = await api.admin.saveSettings(s); setSettings(n); toast('Settings saved') } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) } }
  const reset = async () => { if (!confirm('Reset all demo data to the original sample data?')) return; await api.admin.resetDemo(); window.location.reload() }
  return (
    <form onSubmit={save}>
      <PageHead title="Settings" actions={<Button type="submit" loading={busy} disabled={user.role !== 'admin'}>Save settings</Button>} />
      {user.role !== 'admin' && <Alert type="warning" className="mb-4">Only admins can change settings.</Alert>}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Store"><div className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Store name" value={s.store_name} onChange={up('store_name')} />
          <Input label="Tagline" value={s.tagline} onChange={up('tagline')} />
          <Input label="Phone" value={s.phone} onChange={up('phone')} />
          <Input label="WhatsApp (digits, with 880)" value={s.whatsapp} onChange={up('whatsapp')} />
          <Input label="Email" type="email" value={s.email} onChange={up('email')} className="sm:col-span-2" />
          <Input label="Address (Bangla)" value={s.address} onChange={up('address')} />
          <Input label="Address (English)" value={s.address_en} onChange={up('address_en')} />
          <Input label="Facebook page URL" value={s.facebook} onChange={up('facebook')} className="sm:col-span-2" />
          <Input label="Announcement bar text" value={s.announcement} onChange={up('announcement')} className="sm:col-span-2" />
        </div></Card>
        <div className="space-y-5">
          <Card title="Delivery"><div className="grid gap-4 p-5 sm:grid-cols-3">
            <Input label="Inside Dhaka ৳" type="number" value={s.shipping_inside_dhaka} onChange={up('shipping_inside_dhaka')} />
            <Input label="Outside Dhaka ৳" type="number" value={s.shipping_outside_dhaka} onChange={up('shipping_outside_dhaka')} />
            <Input label="Free delivery from ৳" type="number" value={s.free_shipping_min} onChange={up('free_shipping_min')} hint="0 = never free" />
          </div></Card>
          <Card title="Payments"><div className="grid gap-4 p-5 sm:grid-cols-2">
            <Checkbox label="Cash on delivery" checked={Number(s.cod_enabled) === 1} onChange={up('cod_enabled')} className="sm:col-span-2" />
            <Checkbox label="bKash (manual Send Money)" checked={Number(s.bkash_enabled) === 1} onChange={up('bkash_enabled')} />
            <Input label="bKash number" value={s.bkash_number} onChange={up('bkash_number')} />
            <Checkbox label="Nagad (manual Send Money)" checked={Number(s.nagad_enabled) === 1} onChange={up('nagad_enabled')} />
            <Input label="Nagad number" value={s.nagad_number} onChange={up('nagad_number')} />
          </div></Card>
          <Card title="Inventory"><div className="p-5">
            <Input label="Default reorder level for new variants" type="number" value={s.low_stock_default} onChange={up('low_stock_default')} />
          </div></Card>
          {isDemo && <Card title="Demo data"><div className="flex items-center justify-between gap-3 p-5"><p className="text-sm text-ink-muted">Restore the original sample products, orders and stock.</p><Button variant="secondary" onClick={reset}><RotateCcw className="size-4" />Reset demo</Button></div></Card>}
        </div>
      </div>
    </form>
  )
}
