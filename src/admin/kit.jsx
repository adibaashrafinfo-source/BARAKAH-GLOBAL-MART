import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, Package, Tags, ShoppingCart, Users, Boxes, Truck, ClipboardList, TicketPercent, MessageSquareText, BarChart3, Settings, UserCog, Menu, X, Store, LogOut, Moon, Sun, Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight, Inbox, Eye, AlertTriangle, PanelLeftClose, PanelLeftOpen, LayoutTemplate } from 'lucide-react'
import api, { isDemo } from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Badge, Button, Checkbox, EmptyState, Input, Logo, Modal, Select, Seo, Skeleton, Spinner, Textarea } from '../components/ui'
import { taka } from '../services/format'
import { ADMIN_ROLES } from '../services/shared'

/* ---------------- Layout ---------------- */
const NAV = [
  ['Overview', [['/admin', 'Dashboard', LayoutDashboard, true], ['/admin/reports', 'Reports', BarChart3]]],
  ['Sales', [['/admin/orders', 'Orders', ShoppingCart], ['/admin/customers', 'Customers', Users], ['/admin/coupons', 'Coupons', TicketPercent], ['/admin/reviews', 'Reviews', MessageSquareText]]],
  ['Catalog', [['/admin/products', 'Products', Package], ['/admin/categories', 'Categories', Tags]]],
  ['Inventory', [['/admin/inventory', 'Stock', Boxes], ['/admin/purchase-orders', 'Purchase Orders', ClipboardList], ['/admin/suppliers', 'Suppliers', Truck]]],
  ['System', [['/admin/content', 'Website content', LayoutTemplate], ['/admin/settings', 'Settings', Settings], ['/admin/users', 'Staff & Roles', UserCog]]],
]

export function AdminLayout() {
  const { user, authReady, logout, theme, toggleTheme } = useApp()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('bgm_admin_sidebar') === 'collapsed' } catch { return false } })
  const toggleCollapsed = () => { setTip(null); setCollapsed((c) => { try { localStorage.setItem('bgm_admin_sidebar', c ? 'open' : 'collapsed') } catch { /* private mode */ } return !c }) }
  const [tip, setTip] = useState(null)
  const loc = useLocation()
  const [counts, setCounts] = useState({})
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!user || !ADMIN_ROLES.includes(user.role)) return
    api.admin.dashboard().then((d) => setCounts({ '/admin/orders': d.kpis.pending, '/admin/inventory': d.kpis.low_stock + d.kpis.out_of_stock, '/admin/reviews': d.pendingReviews })).catch(() => {})
  }, [user, loc.pathname])
  if (!authReady) return <Spinner />
  if (!user) return <Navigate to={`/login?next=${loc.pathname}`} replace />
  if (!ADMIN_ROLES.includes(user.role)) return <Navigate to="/account" replace />

  const sidebar = (compact) => (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className={`flex h-16 items-center ${compact ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Link to="/" className="rounded-[var(--radius-sm)] px-2 py-1" aria-label="Barakah Global Mart হোম" title="Go to the store home page">{compact ? <img src="/logo-mark-light.webp" alt="" className="size-8 object-contain" /> : <Logo className="h-9" onDark />}</Link>
        <button className="flex size-10 items-center justify-center rounded-full text-brand-100 hover:bg-brand-900 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <div className={`scrollbar-none flex-1 overflow-y-auto pb-4 ${compact ? 'px-2' : 'px-3'}`}>
        {NAV.map(([group, items]) => (
          <div key={group} className="mt-4">
            {compact ? <div className="mx-3 mb-2 h-px bg-brand-900" aria-hidden /> : <p className="px-3 pb-1 text-xs font-medium text-brand-300">{group}</p>}
            {items.map(([to, label, Icon, end]) => (
              <NavLink key={to} to={to} end={end} aria-label={compact ? label : undefined}
                onMouseEnter={compact ? (e) => setTip({ label: counts[to] > 0 ? `${label} (${counts[to]})` : label, top: e.currentTarget.getBoundingClientRect().top + 20 }) : undefined}
                onFocus={compact ? (e) => setTip({ label, top: e.currentTarget.getBoundingClientRect().top + 20 }) : undefined}
                onMouseLeave={compact ? () => setTip(null) : undefined} onBlur={compact ? () => setTip(null) : undefined}
                className={({ isActive }) => `group/nav relative flex min-h-10 items-center gap-3 rounded-[var(--radius-md)] text-[15px] transition-colors ${compact ? 'justify-center px-0' : 'px-3'} ${isActive ? 'bg-brand-800 font-semibold text-white' : 'text-brand-100 hover:bg-brand-900 hover:text-white'}`}>
                <Icon className="size-[18px] shrink-0" aria-hidden />{!compact && <span className="truncate">{label}</span>}
                {counts[to] > 0 && (compact
                  ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold-500 ring-2 ring-brand-950" aria-hidden />
                  : <span className="ml-auto rounded-full bg-gold-500 px-1.5 text-xs font-bold text-date-900">{counts[to]}</span>)}
              </NavLink>
            ))}
          </div>
        ))}
      </div>
      <div className={`border-t border-brand-900 ${compact ? 'p-2' : 'p-3'}`}>
        <Link to="/" title={compact ? 'View store' : undefined} className={`flex min-h-10 items-center gap-3 rounded-[var(--radius-md)] text-[15px] text-brand-100 hover:bg-brand-900 ${compact ? 'justify-center' : 'px-3'}`}><Store className="size-[18px]" aria-hidden />{compact ? <span className="sr-only">View store</span> : 'View store'}</Link>
      </div>
    </nav>
  )
  return (
    <div className="min-h-screen bg-surface-2">
      <Seo title="Admin" noindex />
      <aside id="admin-sidebar" className={`on-dark fixed inset-y-0 left-0 z-40 hidden bg-brand-950 transition-[width] duration-300 ease-[cubic-bezier(.16,1,.3,1)] lg:block ${collapsed ? 'w-[76px]' : 'w-64'}`}>{sidebar(collapsed)}</aside>
      {collapsed && tip && <div role="tooltip" className="animate-fade pointer-events-none fixed left-[84px] z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-brand-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-[var(--shadow-3)] ring-1 ring-brand-800 lg:block" style={{ top: tip.top }}>{tip.label}</div>}
      {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} /><aside className="on-dark animate-drawer-left absolute inset-y-0 left-0 w-72 bg-brand-950">{sidebar(false)}</aside></div>}
      <div className={`transition-[padding] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'} min-w-0`}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 md:px-6">
          <button className="-ml-2 flex size-11 items-center justify-center rounded-full hover:bg-surface-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <button className="-ml-2 hidden size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink lg:flex" onClick={toggleCollapsed} aria-controls="admin-sidebar" aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}</button>
          {isDemo && <Badge color="gold" className="hidden sm:inline-flex">Demo mode — data saved in this browser only</Badge>}
          <div className="ml-auto flex items-center gap-1">
            <button onClick={toggleTheme} className="flex size-10 items-center justify-center rounded-full hover:bg-surface-2" aria-label="Toggle theme">{theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}</button>
            <Link to="/account/profile" title="Profile & password" className="ml-2 hidden rounded-[var(--radius-sm)] px-2 py-1 text-right hover:bg-surface-2 sm:block"><p className="text-sm font-semibold leading-tight">{user.name}</p><p className="text-xs text-ink-subtle"><span className="capitalize">{user.role}</span>, change password</p></Link>
            <button onClick={logout} className="ml-2 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-danger-50 hover:text-danger-600" aria-label="Log out"><LogOut className="size-[18px]" /></button>
          </div>
        </header>
        <main className="min-w-0 p-4 md:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

/* ---------------- Page pieces ---------------- */
export function PageHead({ title, sub, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1>{sub && <p className="mt-0.5 text-ink-muted">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
export const Card = ({ className = '', children, title, actions, style }) => (
  <section className={`rounded-[var(--radius-lg)] border border-line bg-surface ${className}`} style={style}>
    {title && <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5"><h2 className="font-semibold">{title}</h2>{actions}</div>}
    {children}
  </section>
)

export function StatCard({ label, value, hint, icon: Icon, tone = 'green', to }) {
  const tones = { green: 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200', gold: 'bg-gold-100 text-gold-700 dark:bg-gold-700/20 dark:text-gold-300', red: 'bg-danger-50 text-danger-600 dark:bg-danger-600/20 dark:text-[#fda29b]', blue: 'bg-info-50 text-info-700 dark:bg-info-700/20 dark:text-[#84caff]' }
  const body = (
    <div className="flex items-start gap-4 p-5">
      {Icon && <span className={`flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${tones[tone]}`}><Icon className="size-5" aria-hidden /></span>}
      <div className="min-w-0"><p className="text-sm text-ink-muted">{label}</p><p className="mt-0.5 text-2xl font-bold tabular-nums">{value}</p>{hint && <p className="mt-0.5 text-xs text-ink-subtle">{hint}</p>}</div>
    </div>
  )
  return <Card className={to ? 'transition-colors hover:border-line-strong' : ''}>{to ? <Link to={to} className="block">{body}</Link> : body}</Card>
}

/** Simple accessible bar chart: one series, brand colour, light grid, hover/focus tooltip. */
export function BarChart({ data, valueKey = 'revenue', labelKey = 'date', height = 220, format = taka, label = 'Revenue by day', animate = false }) {
  const [hover, setHover] = useState(null)
  if (!data?.length) return <EmptyState icon={BarChart3} title="No data in this range" />
  if (data.every((d) => !Number(d[valueKey]))) return <EmptyState icon={BarChart3} title="No sales in this period yet" />
  const max = Math.max(1, ...data.map((d) => d[valueKey]))
  const nice = Math.pow(10, Math.floor(Math.log10(max)))
  let top = Math.ceil(max / nice) * nice
  // small whole-number counts (orders): make every grid line a whole number
  if (top < 20 && data.every((d) => Number.isInteger(Number(d[valueKey])))) top = Math.ceil(top / 4) * 4
  const W = 800, H = height, L = 52, B = 26, T = 10
  const bw = (W - L) / data.length
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top)
  const short = (v) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : Number.isInteger(v) ? v : Math.round(v * 10) / 10)
  const total = data.reduce((s, d) => s + d[valueKey], 0)
  const every = Math.ceil(data.length / 8)
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}. Total ${format(total)} over ${data.length} days. Peak ${format(max)}.`}>
        {ticks.map((t) => { const y = T + (H - B - T) * (1 - t / top); return <g key={t}><line x1={L} x2={W} y1={y} y2={y} stroke="var(--line)" strokeDasharray={t ? '3 4' : undefined} /><text x={L - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--ink-subtle)">{short(t)}</text></g> })}
        {data.map((d, i) => {
          const h = ((H - B - T) * d[valueKey]) / top
          const x = L + i * bw + bw * 0.18
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d[labelKey]}: ${format(d[valueKey])}`}>
              <rect x={L + i * bw} y={T} width={bw} height={H - B - T} fill="transparent" />
              <rect x={x} y={H - B - h} width={bw * 0.64} height={Math.max(h, d[valueKey] ? 2 : 0)} rx="3" fill={hover === i ? 'var(--color-brand-800)' : 'var(--color-brand-500)'} className={animate ? 'bar-grow' : undefined} style={animate ? { animationDelay: `${i * 18}ms` } : undefined} />
              {i % every === 0 && <text x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--ink-subtle)">{String(d[labelKey]).slice(5)}</text>}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-[var(--radius-sm)] bg-brand-950 px-2.5 py-1.5 text-xs text-white shadow-[var(--shadow-2)]" style={{ left: `clamp(0px, calc(${((L + hover * bw + bw / 2) / W) * 100}% - 60px), calc(100% - 120px))` }}>
          <b>{format(data[hover][valueKey])}</b> / {data[hover][labelKey]}{data[hover].orders !== undefined && ` / ${data[hover].orders} orders`}
        </div>
      )}
    </figure>
  )
}

/** Horizontal bars for category / product shares */
export function HBars({ rows, valueKey, labelKey, format = taka }) {
  const max = Math.max(1, ...rows.map((r) => r[valueKey]))
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r[labelKey]}>
          <div className="flex justify-between gap-2 text-sm"><span className="truncate">{r[labelKey]}</span><b className="tabular-nums">{format(r[valueKey])}</b></div>
          <div className="mt-1 h-2 rounded-full bg-surface-3"><div className="bar-x h-full rounded-full bg-brand-600" style={{ width: `${(r[valueKey] / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

/* ---------------- Row actions + delete confirmation ---------------- */
const actBtn = 'flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:bg-surface-2'
/** View (eye) / open / delete buttons for a table row. Clicks don't trigger the row's own click. */
export function RowActions({ name, onView, openTo, onDelete }) {
  const stop = (fn) => (e) => { e.stopPropagation(); fn() }
  return (
    <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
      {onView && <button type="button" onClick={stop(onView)} className={actBtn} aria-label={`Quick view ${name}`} title="Quick view"><Eye className="size-[18px]" /></button>}
      {openTo && <Link to={openTo} className={actBtn} aria-label={`Open ${name}`} title="Open"><Pencil className="size-4" /></Link>}
      {onDelete && <button type="button" onClick={stop(onDelete)} className={`${actBtn} hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-600/20`} aria-label={`Delete ${name}`} title="Delete"><Trash2 className="size-4" /></button>}
    </div>
  )
}

/** Confirm dialog for destructive actions. Errors show inline; `fallback` offers a safer action (e.g. make inactive). */
export function DeleteDialog({ open, title, children, confirmLabel = 'Delete', onClose, onConfirm, fallback }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setErr(''); setBusy(false) } }, [open])
  const run = async (fn) => { setBusy(true); setErr(''); try { await fn(); onClose() } catch (ex) { setErr(ex.message) } finally { setBusy(false) } }
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<>
      <Button variant="ghost" onClick={onClose}>Cancel</Button>
      {err && fallback ? <Button onClick={() => run(fallback.run)} loading={busy}>{fallback.label}</Button>
        : <Button variant="danger" onClick={() => run(onConfirm)} loading={busy}><Trash2 className="size-4" />{confirmLabel}</Button>}
    </>}>
      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger-50 text-danger-600 dark:bg-danger-600/20"><AlertTriangle className="size-5" aria-hidden /></span>
        <div className="text-[15px] text-ink-muted">{children}</div>
      </div>
      {err && <Alert type="error" className="mt-4">{err}</Alert>}
    </Modal>
  )
}

/* ---------------- Data table ---------------- */
export function DataTable({ columns, rows, loading, empty = 'Nothing here yet', onRowClick, rowKey = 'id' }) {
  // Phones (< md): each row becomes a stacked card. Desktop keeps the real table.
  const isAct = (c) => !c.label || c.key === 'actions'
  const titleCol = columns.find((c) => !isAct(c))
  const fieldCols = columns.filter((c) => !isAct(c) && c !== titleCol)
  const actCols = columns.filter(isAct)
  const cell = (c, r) => (c.render ? c.render(r) : r[c.key])
  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-surface-2 text-xs text-ink-muted">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.align === 'right' ? 'text-right' : ''} ${c.className || ''}`}>{c.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? Array.from({ length: 5 }).map((_, i) => <tr key={i}>{columns.map((c) => <td key={c.key} className="px-4 py-3.5"><Skeleton className="h-4" /></td>)}</tr>)
              : rows.length === 0 ? <tr><td colSpan={columns.length}><EmptyState icon={Inbox} title={empty} /></td></tr>
                : rows.map((r) => (
                  <tr key={r[rowKey]} className={onRowClick ? 'cursor-pointer hover:bg-surface-2' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                    {columns.map((c) => <td key={c.key} className={`px-4 py-3 align-middle ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className || ''}`}>{cell(c, r)}</td>)}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden">
        {loading ? (
          <ul className="grid gap-3 p-3">{Array.from({ length: 4 }).map((_, i) => <li key={i} className="rounded-[var(--radius-md)] border border-line p-4"><Skeleton className="h-4 w-2/3" /><Skeleton className="mt-3 h-3 w-full" /></li>)}</ul>
        ) : rows.length === 0 ? (
          <EmptyState icon={Inbox} title={empty} />
        ) : (
          <ul className="grid gap-3 p-3">
            {rows.map((r) => (
              <li key={r[rowKey]} className="rounded-[var(--radius-md)] border border-line bg-surface p-4" onClick={onRowClick ? () => onRowClick(r) : undefined}>
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-[15px] font-semibold">{titleCol && cell(titleCol, r)}</div>
                  {actCols.length > 0 && <div className="shrink-0">{actCols.map((c) => <span key={c.key}>{cell(c, r)}</span>)}</div>}
                </div>
                {fieldCols.length > 0 && (
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line pt-3 text-sm">
                    {fieldCols.map((c) => (
                      <div key={c.key} className={`min-w-0 ${c.align === 'right' ? 'text-right' : ''} ${c.mobileWide ? 'col-span-2' : ''}`}>
                        <dt className="text-xs text-ink-subtle">{c.label}</dt>
                        <dd className="mt-0.5 min-w-0 tabular-nums">{cell(c, r)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export function Pager({ page, total, limit, onPage }) {
  const pages = Math.max(1, Math.ceil(total / limit))
  if (pages <= 1) return null
  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
      <span className="text-ink-muted">{(page - 1) * limit + 1}–{Math.min(total, page * limit)} of {total}</span>
      <div className="flex gap-1">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></Button>
        <span className="flex items-center px-2">{page} / {pages}</span>
        <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="size-4" /></Button>
      </div>
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="field pl-9" />
    </div>
  )
}

export function useList(resource, initial = {}) {
  const [params, setParams] = useState({ page: 1, limit: 20, ...initial })
  const [data, setData] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const reload = useCallback(() => { setLoading(true); return api.admin.list(resource, params).then(setData).finally(() => setLoading(false)) }, [resource, params])
  useEffect(() => { const t = setTimeout(reload, params.q ? 250 : 0); return () => clearTimeout(t) }, [reload, params.q])
  const set = (k, v) => setParams((p) => ({ ...p, [k]: v, page: k === 'page' ? v : 1 }))
  return { params, set, data, loading, reload }
}

export function downloadCsv(filename, rows) {
  if (!rows.length) return
  const keys = Object.keys(rows[0])
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '﻿' + [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = filename; a.click(); URL.revokeObjectURL(a.href)
}

export const ActiveBadge = ({ on }) => <Badge color={Number(on) ? 'green' : 'gray'}>{Number(on) ? 'Active' : 'Inactive'}</Badge>

/* ---------------- Generic CRUD page (categories, suppliers, coupons, staff) ----------------
 * fields: [{ key, label, type: text|number|textarea|select|checkbox|date|password|image, options, required, full, hint }]
 */
export function CrudPage({ resource, title, sub, columns, fields, defaults = {}, searchable = true, canDelete = true }) {
  const { toast } = useApp()
  const { params, set, data, loading, reload } = useList(resource)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState(null)

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      if (edit.id) await api.admin.update(resource, edit.id, edit); else await api.admin.create(resource, edit)
      toast(edit.id ? 'Saved' : 'Created'); setEdit(null); reload()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const remove = async () => {
    try { await api.admin.remove(resource, confirmDel.id); toast('Deleted', 'info'); setConfirmDel(null); reload() } catch (ex) { toast(ex.message, 'error'); setConfirmDel(null) }
  }
  const up = (f) => (e) => setEdit((x) => ({ ...x, [f.key]: f.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value }))

  return (
    <div>
      <PageHead title={title} sub={sub} actions={<Button onClick={() => { setErr(''); setEdit({ ...defaults }) }}><Plus className="size-4" />Add new</Button>} />
      <Card>
        {searchable && <div className="border-b border-line p-3"><SearchInput value={params.q || ''} onChange={(v) => set('q', v)} className="max-w-xs" /></div>}
        <DataTable loading={loading} rows={data.items} columns={[...columns, {
          key: '_a', label: '', align: 'right', render: (r) => (
            <div className="flex justify-end gap-1">
              <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setErr(''); setEdit({ ...r, password: '' }) }} aria-label="Edit"><Pencil className="size-4" /></Button>
              {canDelete && <Button size="sm" variant="ghost" className="hover:text-danger-600" onClick={(e) => { e.stopPropagation(); setConfirmDel(r) }} aria-label="Delete"><Trash2 className="size-4" /></Button>}
            </div>
          ),
        }]} />
        <Pager page={params.page} limit={params.limit} total={data.total} onPage={(p) => set('page', p)} />
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${title.replace(/s$/, '').toLowerCase()}` : `New ${title.replace(/s$/, '').toLowerCase()}`} size="lg"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" form="crud-form" loading={busy}>Save</Button></>}>
        {edit && (
          <form id="crud-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {err && <div className="sm:col-span-2"><p className="rounded-[var(--radius-md)] bg-danger-50 px-3 py-2 text-sm text-danger-600" role="alert">{err}</p></div>}
            {fields.map((f) => {
              const v = edit[f.key] ?? ''
              const cls = f.full ? 'sm:col-span-2' : ''
              if (f.type === 'textarea') return <Textarea key={f.key} label={f.label} value={v} onChange={up(f)} required={f.required} hint={f.hint} className={cls} />
              if (f.type === 'select') return <Select key={f.key} label={f.label} value={v} onChange={up(f)} required={f.required} className={cls}>{!f.required && <option value="">—</option>}{Object.entries(f.options).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
              if (f.type === 'checkbox') return <Checkbox key={f.key} label={f.label} checked={Number(v) === 1} onChange={up(f)} className={cls} />
              if (f.type === 'image') return <ImageField key={f.key} label={f.label} value={v} onChange={(url) => setEdit((x) => ({ ...x, [f.key]: url }))} className={cls} />
              return <Input key={f.key} type={f.type || 'text'} label={f.label} value={v} onChange={up(f)} required={f.required && !(f.type === 'password' && edit.id)} hint={f.hint} className={cls} />
            })}
          </form>
        )}
      </Modal>

      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="Delete this item?" size="sm" footer={<><Button variant="ghost" onClick={() => setConfirmDel(null)}>Keep it</Button><Button variant="danger" onClick={remove}>Delete</Button></>}>
        <p className="text-ink-muted">This can’t be undone.</p>
      </Modal>
    </div>
  )
}

export function ImageField({ label, value, onChange, className = '' }) {
  const { toast } = useApp()
  const [busy, setBusy] = useState(false)
  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    setBusy(true)
    try { const r = await api.admin.upload(file); onChange(r.url) } catch (ex) { toast(ex.message, 'error') } finally { setBusy(false); e.target.value = '' }
  }
  return (
    <div className={className}>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-3">
        {value ? <img src={value} alt="" className="size-16 rounded-[var(--radius-md)] border border-line object-cover" /> : <span className="flex size-16 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-line-strong text-xs text-ink-subtle">No image</span>}
        <label className="inline-flex h-10 cursor-pointer items-center rounded-[var(--radius-md)] border border-line-strong px-3 text-sm font-medium hover:border-brand-700">
          {busy ? 'Uploading…' : 'Upload'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} />
        </label>
        {value && <button type="button" onClick={() => onChange('')} className="text-sm text-ink-muted underline">Remove</button>}
      </div>
    </div>
  )
}
