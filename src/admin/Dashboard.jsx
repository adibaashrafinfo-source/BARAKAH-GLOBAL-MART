// Admin dashboard: welcome banner, animated KPI cards, sales chart, status donut, stock and orders.
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, ShoppingCart, Receipt, Boxes, AlertTriangle, Plus, ClipboardList, Clock, MessageSquareText, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Badge, Button, Skeleton } from '../components/ui'
import { Card, BarChart, HBars, DataTable, RowActions } from './kit'
import { OrderQuickView } from './QuickViews'
import { STATUS_COLOR } from '../pages/Account'
import { taka, fmtDate } from '../services/format'
import { ORDER_STATUSES } from '../data/seed'

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Counts from 0 to `to` once, easing out. Shows the final value straight away for reduced-motion users. */
function useCountUp(to, ms = 1100) {
  const [v, setV] = useState(reduced() ? to : 0)
  useEffect(() => {
    if (reduced()) { setV(to); return }
    let raf, start
    const tick = (t) => { start ??= t; const p = Math.min(1, (t - start) / ms); setV(to * (1 - Math.pow(1 - p, 4))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}
const CountUp = ({ value, format = (n) => Math.round(n).toLocaleString('en-IN') }) => <>{format(useCountUp(value))}</>

/** Change of the last 7 days against the 7 before, from the daily series. */
function weekDelta(byDay, key) {
  const cur = byDay.slice(-7).reduce((s, d) => s + d[key], 0)
  const prev = byDay.slice(-14, -7).reduce((s, d) => s + d[key], 0)
  if (!prev) return cur ? { label: 'New this week', dir: 'up' } : { label: 'No change', dir: 'flat' }
  const pct = Math.round(((cur - prev) / prev) * 100)
  return { label: `${pct > 0 ? '+' : ''}${pct}%`, dir: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat' }
}
function DeltaPill({ delta }) {
  const I = delta.dir === 'up' ? ArrowUpRight : delta.dir === 'down' ? ArrowDownRight : Minus
  const tone = delta.dir === 'up' ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/50 dark:text-brand-200' : delta.dir === 'down' ? 'bg-danger-50 text-danger-600 dark:bg-danger-600/20 dark:text-[#fda29b]' : 'bg-surface-2 text-ink-muted'
  return <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}><I className="size-3.5" aria-hidden />{delta.label}<span className="sr-only"> compared with the previous 7 days</span></span>
}

function Sparkline({ values, id }) {
  if (values.length < 2) return null
  const W = 120, H = 36, max = Math.max(1, ...values)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - (v / max) * (H - 6)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-28" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-brand-500)" stopOpacity=".28" /><stop offset="1" stopColor="var(--color-brand-500)" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${id})`} className="dash-fade" />
      <path d={line} fill="none" stroke="var(--color-brand-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="spark-draw" />
    </svg>
  )
}

function KpiCard({ i, icon: Icon, tone, label, value, format, delta, spark, sparkId, foot, to }) {
  const tones = { green: 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200', blue: 'bg-info-50 text-info-700 dark:bg-info-700/20 dark:text-[#84caff]', gold: 'bg-gold-100 text-gold-700 dark:bg-gold-700/20 dark:text-gold-300', brown: 'bg-date-50 text-date-700 dark:bg-date-700/30 dark:text-date-100' }
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex size-9 items-center justify-center rounded-[var(--radius-md)] sm:size-11 ${tones[tone]}`}><Icon className="size-5" aria-hidden /></span>
        {spark && <span className="hidden sm:block"><Sparkline values={spark} id={sparkId} /></span>}
      </div>
      <p className="mt-3 text-[13px] text-ink-muted sm:mt-4 sm:text-sm">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-2"><p className="text-2xl font-bold leading-none tabular-nums sm:text-[1.7rem]"><CountUp value={value} format={format} /></p>{delta && <DeltaPill delta={delta} />}</div>
      {foot && <div className="mt-3 text-xs text-ink-subtle">{foot}</div>}
    </>
  )
  const cls = 'dash-in block h-full rounded-[var(--radius-lg)] border border-line bg-surface p-4 sm:p-5 transition-[box-shadow,translate,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-2)]'
  return to ? <Link to={to} className={cls} style={{ '--i': i }}>{body}</Link> : <div className={cls} style={{ '--i': i }}>{body}</div>
}

const DONUT_COLORS = { pending: '#C8902E', confirmed: '#175CD3', processing: '#7A5AF8', shipped: '#8E5634', delivered: '#2E7D23', cancelled: '#B42318', returned: '#6F7C72' }
function StatusDonut({ counts }) {
  const entries = Object.keys(ORDER_STATUSES).map((k) => [k, counts[k] || 0])
  const total = entries.reduce((s, [, n]) => s + n, 0)
  let acc = 0
  return (
    <div className="flex flex-col items-center gap-5 p-5 sm:flex-row xl:flex-col 2xl:flex-row">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 42 42" className="size-full -rotate-90" role="img" aria-label={`Orders by status, ${total} in the last 30 days: ${entries.filter(([, n]) => n).map(([k, n]) => `${ORDER_STATUSES[k]} ${n}`).join(', ')}`}>
          <defs><mask id="donut-reveal"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#fff" strokeWidth="7" pathLength="100" className="donut-draw" /></mask></defs>
          <circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--surface-3)" strokeWidth="5" />
          <g mask="url(#donut-reveal)">
            {total > 0 && entries.map(([k, n]) => { if (!n) return null; const pct = (n / total) * 100; const el = <circle key={k} cx="21" cy="21" r="15.9" fill="none" stroke={DONUT_COLORS[k]} strokeWidth="5" pathLength="100" strokeDasharray={`${Math.max(pct - 0.6, 0.4)} ${100 - Math.max(pct - 0.6, 0.4)}`} strokeDashoffset={-acc} />; acc += pct; return el })}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-bold tabular-nums"><CountUp value={total} /></span><span className="text-xs text-ink-subtle">orders</span></div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-1 gap-y-0.5 sm:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-1">
        {entries.map(([k, n]) => (
          <li key={k}><Link to={`/admin/orders?status=${k}`} title={`${total ? Math.round((n / total) * 100) : 0}% of orders`} className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-sm hover:bg-surface-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: DONUT_COLORS[k] }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{ORDER_STATUSES[k]}</span>
            <b className="tabular-nums">{n}</b><span className="hidden w-9 text-right text-xs text-ink-subtle tabular-nums sm:inline xl:hidden 2xl:inline">{total ? Math.round((n / total) * 100) : 0}%</span>
          </Link></li>
        ))}
      </ul>
    </div>
  )
}

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

function DashboardSkeleton() {
  return <div className="space-y-5"><Skeleton className="h-44 rounded-[var(--radius-xl)]" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 rounded-[var(--radius-lg)]" />)}</div><Skeleton className="h-80 rounded-[var(--radius-lg)]" /></div>
}

export function Dashboard() {
  const { user } = useApp()
  const nav = useNavigate()
  const [d, setD] = useState(null)
  const [metric, setMetric] = useState('revenue')
  const [view, setView] = useState(null)
  useEffect(() => { api.admin.dashboard().then(setD) }, [])
  const deltas = useMemo(() => d && { revenue: weekDelta(d.byDay, 'revenue'), orders: weekDelta(d.byDay, 'orders') }, [d])
  if (!d) return <DashboardSkeleton />
  const k = d.kpis
  const margin = k.revenue ? Math.round((k.gross_profit / k.revenue) * 100) : 0
  const last14 = d.byDay.slice(-14)
  const metricTotal = d.byDay.reduce((s, x) => s + x[metric], 0)
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-5">
      {/* Welcome banner */}
      <section className="dash-in on-dark relative isolate overflow-hidden rounded-[var(--radius-xl)] bg-brand-950 p-6 text-white md:p-8" style={{ '--i': 0 }}>
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_140%_at_100%_0%,rgba(200,144,46,.28),transparent_55%),radial-gradient(90%_120%_at_0%_100%,rgba(82,176,32,.22),transparent_60%)]" aria-hidden />
        <svg className="dash-orbit absolute -right-16 -top-24 -z-10 size-[420px] text-gold-300/15" viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden>
          {[96, 78, 60, 42].map((r) => <circle key={r} cx="100" cy="100" r={r} strokeWidth=".6" />)}
        </svg>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-brand-200">{today}</p>
            <h1 className="mt-1 text-2xl font-bold md:text-[2rem]">{greeting()}, {user?.name?.split(' ')[0]}</h1>
            <p className="mt-1 text-brand-100">Here's how Barakah Global Mart is doing.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button as={Link} to="/admin/products/new" variant="white" size="sm"><Plus className="size-4" />Add product</Button>
              <Button as={Link} to="/admin/purchase-orders/new" size="sm" className="border border-white/25 bg-white/10 text-white hover:bg-white/20"><ClipboardList className="size-4" />Create PO</Button>
            </div>
          </div>
          <dl className="grid w-full grid-cols-2 gap-3 sm:w-auto sm:grid-cols-4">
            {[
              ['Today’s sales', <CountUp key="r" value={k.today_revenue} format={taka} />, null],
              ['Today’s orders', <CountUp key="o" value={k.today_orders} />, null],
              ['Pending', <CountUp key="p" value={k.pending} />, '/admin/orders?status=pending', Clock],
              ['Reviews waiting', <CountUp key="v" value={d.pendingReviews} />, '/admin/reviews', MessageSquareText],
            ].map(([l, v, to, I]) => {
              const inner = <><dt className="flex items-center gap-1.5 text-xs text-brand-200">{I && <I className="size-3.5" aria-hidden />}{l}</dt><dd className="mt-1 text-xl font-bold tabular-nums">{v}</dd></>
              return to ? <Link key={l} to={to} className="rounded-[var(--radius-md)] bg-white/[.07] px-4 py-3 ring-1 ring-white/10 transition-colors hover:bg-white/[.12]">{inner}</Link> : <div key={l} className="rounded-[var(--radius-md)] bg-white/[.07] px-4 py-3 ring-1 ring-white/10">{inner}</div>
            })}
          </dl>
        </div>
      </section>

      {(k.low_stock + k.out_of_stock > 0) && (
        <Link to="/admin/inventory?status=low" className="dash-in flex items-center gap-3 rounded-[var(--radius-lg)] border border-[#fedf89] bg-warning-50 px-4 py-3 text-sm text-warning-700 transition-colors hover:border-warning-700/40 dark:border-warning-700/40 dark:bg-warning-700/10 dark:text-[#fec84b]" style={{ '--i': 1 }}>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/70 dark:bg-white/10"><AlertTriangle className="size-4" aria-hidden /></span>
          <span className="min-w-0 flex-1"><b>{k.out_of_stock} out of stock, {k.low_stock} running low.</b> Reorder before you lose sales.</span>
          <span className="shrink-0 font-semibold underline underline-offset-2">Review stock</span>
        </Link>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard i={2} icon={Banknote} tone="green" label="Revenue, last 30 days" value={k.revenue} format={taka} delta={deltas.revenue} spark={last14.map((x) => x.revenue)} sparkId="spark-rev" foot="Change: last 7 days vs the 7 before" />
        <KpiCard i={3} icon={ShoppingCart} tone="blue" label="Orders, last 30 days" value={k.orders} delta={deltas.orders} spark={last14.map((x) => x.orders)} sparkId="spark-ord" to="/admin/orders" foot={`${k.pending} waiting for a confirmation call`} />
        <KpiCard i={4} icon={Receipt} tone="gold" label="Average order" value={k.aov} format={taka} foot={<>
          <div className="flex justify-between"><span>Gross profit {taka(k.gross_profit)}</span><b className="text-ink-muted">{margin}% margin</b></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="bar-x h-full rounded-full bg-gold-500" style={{ width: `${Math.max(0, Math.min(100, margin))}%` }} /></div>
        </>} />
        <KpiCard i={5} icon={Boxes} tone="brown" label="Stock value at cost" value={d.inventory?.cost || 0} format={taka} to="/admin/inventory" foot={<>{(d.inventory?.units || 0).toLocaleString('en-IN')} packs, sells for {taka(d.inventory?.retail || 0)}</>} />
      </div>

      {/* Sales + status */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <Card className="dash-in xl:col-span-2" style={{ '--i': 6 }}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div><h2 className="font-semibold">Sales, last 30 days</h2><p className="text-sm text-ink-muted">{metric === 'revenue' ? taka(metricTotal) : `${metricTotal} orders`} in total</p></div>
            <div role="radiogroup" aria-label="Chart metric" className="flex rounded-full bg-surface-2 p-1 text-sm">
              {[['revenue', 'Revenue'], ['orders', 'Orders']].map(([key, l]) => (
                <button key={key} role="radio" aria-checked={metric === key} onClick={() => setMetric(key)} className={`min-h-8 rounded-full px-3.5 font-medium transition-colors ${metric === key ? 'bg-surface text-ink shadow-[var(--shadow-1)]' : 'text-ink-muted hover:text-ink'}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="p-4"><BarChart key={metric} data={d.byDay} valueKey={metric} height={300} animate format={metric === 'revenue' ? taka : (n) => `${n} orders`} label={metric === 'revenue' ? 'Revenue by day' : 'Orders by day'} /></div>
        </Card>
        <Card title="Orders by status" className="dash-in" style={{ '--i': 7 }}><StatusDonut counts={d.statusCounts} /></Card>
      </div>

      {/* Orders + stock */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <Card title="Recent orders" className="dash-in xl:col-span-2" style={{ '--i': 8 }} actions={<Link to="/admin/orders" className="text-sm font-medium text-link hover:underline">All orders</Link>}>
          <DataTable rows={d.recentOrders} onRowClick={(o) => nav(`/admin/orders/${o.id}`)} columns={[
            { key: 'order_number', label: 'Order', render: (o) => <b>{o.order_number}</b> },
            { key: 'customer_name', label: 'Customer' },
            { key: 'created_at', label: 'Date', render: (o) => fmtDate(o.created_at) },
            { key: 'status', label: 'Status', render: (o) => <Badge color={STATUS_COLOR[o.status]}>{ORDER_STATUSES[o.status]}</Badge> },
            { key: 'total', label: 'Total', align: 'right', render: (o) => taka(o.total) },
            { key: 'actions', label: <span className="sr-only">Actions</span>, className: 'w-px', render: (o) => <RowActions name={o.order_number} onView={() => setView(o)} /> },
          ]} />
        </Card>
        <div className="space-y-5">
          <Card title="Low stock" className="dash-in" style={{ '--i': 9 }} actions={<Link to="/admin/purchase-orders/new" className="text-sm font-medium text-link hover:underline">Create PO</Link>}>
            {d.lowStock.length === 0 ? <p className="p-5 text-sm text-ink-muted">Every weight is above its reorder level.</p> : (
              <ul className="divide-y divide-line">
                {d.lowStock.map((it) => {
                  const pct = Math.min(100, (it.stock / Math.max(1, it.reorder_level * 2)) * 100)
                  return (
                    <li key={it.variant_id} className="flex items-center gap-3 px-5 py-3">
                      <img src={it.image} alt="" className="size-10 rounded-[var(--radius-sm)] object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-2 text-sm"><span className="truncate font-medium">{it.product_name}</span><span className={`shrink-0 font-semibold tabular-nums ${it.stock <= 0 ? 'text-danger-600' : 'text-warning-700'}`}>{it.stock <= 0 ? 'Out' : `${it.stock} left`}</span></div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className={`bar-x h-full rounded-full ${it.stock <= 0 ? 'bg-danger-600' : 'bg-gold-500'}`} style={{ width: `${Math.max(pct, it.stock > 0 ? 4 : 0)}%` }} /></div>
                        <p className="mt-1 text-xs text-ink-subtle">{it.label}, reorder at {it.reorder_level}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
          <Card title="Top products" className="dash-in" style={{ '--i': 10 }}><div className="p-5">{d.topProducts.length ? <HBars rows={d.topProducts} valueKey="revenue" labelKey="name" /> : <p className="text-sm text-ink-muted">No sales in the last 30 days yet.</p>}</div></Card>
        </div>
      </div>
      <OrderQuickView order={view} onClose={() => setView(null)} />
    </div>
  )
}
