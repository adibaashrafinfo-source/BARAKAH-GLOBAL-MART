import { forwardRef, useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Loader2, Minus, Plus, Star, X } from 'lucide-react'
import { taka, discountPct, SITE_URL } from '../services/format'

/* ---------------- Button ----------------
 * variants: primary | secondary | ghost | danger | gold
 * sizes: sm (36px, dense admin tables only) | md (44px) | lg (52px)
 * states: hover, focus-visible ring, active press, disabled, loading
 */
const BTN_BASE = 'inline-flex items-center justify-center gap-2 font-semibold rounded-[var(--radius-md)] transition-[background,color,border-color,transform] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0 select-none whitespace-nowrap'
const BTN_VARIANTS = {
  primary: 'bg-primary text-primary-ink hover:bg-primary-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-brand-700 hover:text-brand-800 dark:hover:text-link',
  ghost: 'text-ink-muted hover:bg-surface-2 hover:text-ink',
  danger: 'bg-danger-600 text-white hover:bg-[#912018]',
  gold: 'bg-gold-500 text-date-900 hover:bg-gold-300',
  white: 'bg-white text-brand-900 hover:bg-brand-50',
}
const BTN_SIZES = { sm: 'h-11 px-3 text-sm sm:h-9', md: 'h-11 px-5 text-[0.95rem]', lg: 'h-13 px-7 text-base' }

export const Button = forwardRef(function Button({ as: As = 'button', variant = 'primary', size = 'md', loading, disabled, className = '', children, ...props }, ref) {
  const cls = `${BTN_BASE} ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`
  if (As === 'button') {
    return (
      <button ref={ref} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props} type={props.type || 'button'}>
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {children}
      </button>
    )
  }
  return <As ref={ref} className={cls} {...props}>{children}</As>
})

export function IconButton({ label, children, className = '', badge, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={`relative inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 ${className}`} {...props}>
      {children}
      {badge > 0 && <span className="absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold leading-5 text-date-900">{badge > 99 ? '99+' : badge}</span>}
    </button>
  )
}

/* ---------------- Form fields ---------------- */
export function Field({ label, error, hint, required, children, className = '' }) {
  const id = useId()
  const child = typeof children === 'function' ? children({ id, 'aria-invalid': !!error || undefined, 'aria-describedby': error || hint ? id + '-d' : undefined }) : children
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}{required && <span className="text-danger-600" aria-hidden> *</span>}</label>}
      {child}
      {(error || hint) && <p id={id + '-d'} className={`mt-1.5 text-sm ${error ? 'text-danger-600' : 'text-ink-subtle'}`}>{error || hint}</p>}
    </div>
  )
}
export const Input = forwardRef(function Input({ label, error, hint, required, className = '', ...props }, ref) {
  return <Field label={label} error={error} hint={hint} required={required} className={className}>{(a) => <input ref={ref} className="field" required={required} {...a} {...props} />}</Field>
})
export function Select({ label, error, hint, required, className = '', children, ...props }) {
  return <Field label={label} error={error} hint={hint} required={required} className={className}>{(a) => <select className="field pr-8" required={required} {...a} {...props}>{children}</select>}</Field>
}
export function Textarea({ label, error, hint, required, className = '', ...props }) {
  return <Field label={label} error={error} hint={hint} required={required} className={className}>{(a) => <textarea className="field min-h-24" required={required} {...a} {...props} />}</Field>
}
export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm ${className}`}>
      <input type="checkbox" className="size-5 rounded accent-[var(--primary)]" {...props} />
      <span>{label}</span>
    </label>
  )
}

/* ---------------- Feedback ---------------- */
export function Spinner({ label = 'লোড হচ্ছে', className = '' }) {
  return <div role="status" className={`flex items-center justify-center gap-2 py-10 text-ink-muted ${className}`}><Loader2 className="size-5 animate-spin" aria-hidden /><span className="text-sm">{label}…</span></div>
}
export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-[var(--radius-md)] bg-surface-3 ${className}`} aria-hidden />

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-800 dark:bg-surface-3 dark:text-link"><Icon className="size-7" aria-hidden /></span>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-ink-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Alert({ type = 'info', children, className = '' }) {
  const s = { info: 'bg-info-50 text-info-700 border-info-700/20', warning: 'bg-warning-50 text-warning-700 border-warning-700/20', error: 'bg-danger-50 text-danger-600 border-danger-600/20', success: 'bg-brand-50 text-brand-800 border-brand-800/20' }[type]
  return <div role={type === 'error' ? 'alert' : undefined} className={`rounded-[var(--radius-md)] border px-4 py-3 text-sm ${s} ${className}`}>{children}</div>
}

const BADGE = {
  green: 'bg-brand-50 text-brand-800 dark:bg-brand-900/50 dark:text-brand-200',
  gold: 'bg-gold-100 text-gold-700 dark:bg-gold-700/25 dark:text-gold-300',
  brown: 'bg-date-50 text-date-700 dark:bg-date-700/30 dark:text-date-100',
  red: 'bg-danger-50 text-danger-600 dark:bg-danger-600/20 dark:text-[#fda29b]',
  amber: 'bg-warning-50 text-warning-700 dark:bg-warning-700/20 dark:text-[#fec84b]',
  blue: 'bg-info-50 text-info-700 dark:bg-info-700/20 dark:text-[#84caff]',
  gray: 'bg-surface-3 text-ink-muted',
}
export const Badge = ({ color = 'green', className = '', children }) => <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[color]} ${className}`}>{children}</span>

/* ---------------- Modal (focus-trapped, Esc to close) ---------------- */
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const el = ref.current
    el?.querySelector('input,select,textarea,button:not([data-close])')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && el) {
        const f = el.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  const w = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' }[size]
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="animate-fade absolute inset-0 bg-brand-950/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`animate-toast relative flex max-h-[min(85dvh,640px)] w-full ${w} flex-col rounded-[var(--radius-lg)] bg-surface shadow-[var(--shadow-3)]`}>
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 className="min-w-0 text-base font-semibold">{title}</h2>
          <IconButton label="বন্ধ করুন" onClick={onClose} data-close className="-mr-2"><X className="size-5" /></IconButton>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 py-3">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-2.5">{footer}</div>}
      </div>
    </div>
  )
}

/** Round customer photo; falls back to the first letter of the name. */
export function Avatar({ name = '', src, size = 'md', className = '' }) {
  const dim = { sm: 'size-8 text-xs', md: 'size-11 text-base', lg: 'size-14 text-lg' }[size]
  const initial = (String(name).trim()[0] || '?').toUpperCase()
  return src
    ? <img src={src} alt="" loading="lazy" className={`${dim} shrink-0 rounded-full border border-line object-cover ${className}`} />
    : <span aria-hidden className={`${dim} flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800 ${className}`}>{initial}</span>
}

/* ---------------- Commerce atoms ---------------- */
export function Rating({ value = 0, count, size = 'sm', className = '' }) {
  const s = size === 'lg' ? 'size-5' : 'size-4'
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="flex" aria-label={`৫ এর মধ্যে ${value} রেটিং`} role="img">
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`${s} ${i <= Math.round(value) ? 'fill-gold-500 text-gold-500' : 'fill-surface-3 text-surface-3'}`} aria-hidden />)}
      </span>
      {count !== undefined && <span className="text-sm text-ink-subtle">({count})</span>}
    </span>
  )
}

export function Price({ price, compare, size = 'md' }) {
  const pct = discountPct(price, compare)
  const big = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }[size]
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`${big} font-bold text-ink`}>{taka(price)}</span>
      {pct > 0 && <><s className="text-sm text-ink-subtle" aria-label={`আগের দাম ${taka(compare)}`}>{taka(compare)}</s><span className="text-sm font-semibold text-gold-700 dark:text-gold-300">{pct}% ছাড়</span></>}
    </span>
  )
}

export function QtyStepper({ value, onChange, max = 99, min = 1, size = 'md', label = 'পরিমাণ' }) {
  const h = size === 'sm' ? 'h-9' : 'h-11'
  return (
    <div className={`inline-flex ${h} items-center rounded-[var(--radius-md)] border border-line-strong bg-surface`} role="group" aria-label={label}>
      <button type="button" className={`flex ${h} w-10 items-center justify-center text-ink-muted hover:text-ink disabled:opacity-40`} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="কমান"><Minus className="size-4" /></button>
      <input type="number" inputMode="numeric" value={value} min={min} max={max} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))} className="h-full w-10 bg-transparent text-center font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none" aria-label={label} />
      <button type="button" className={`flex ${h} w-10 items-center justify-center text-ink-muted hover:text-ink disabled:opacity-40`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="বাড়ান"><Plus className="size-4" /></button>
    </div>
  )
}

/** Sweetness meter — 5 date-shaped pips. Text label always present (not colour-only). */
export function SweetnessMeter({ value, showLabel = true }) {
  const words = ['', 'খুব কম', 'কম', 'মাঝারি', 'বেশি', 'খুব বেশি']
  return (
    <span className="inline-flex items-center gap-2" aria-label={`মিষ্টতা: ${words[value]}`}>
      <span className="flex gap-[3px]" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2.5 w-[7px] rounded-full ${i <= value ? 'bg-date-500' : 'bg-surface-3'}`} />)}
      </span>
      {showLabel && <span className="text-xs text-ink-muted">মিষ্টি {words[value]}</span>}
    </span>
  )
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-subtle">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.to ? <Link to={it.to} className="inline-flex min-h-8 items-center hover:text-link hover:underline">{it.label}</Link> : <span aria-current="page" className="text-ink-muted">{it.label}</span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json">{JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, ...(it.to ? { item: SITE_URL + it.to } : {}) })) })}</script>
    </nav>
  )
}

export function Logo({ className = 'h-11', variant = 'full', onDark = false }) {
  const mark = variant === 'mark'
  const file = mark ? '/logo-mark' : '/logo'
  const img = {
    alt: mark ? 'Barakah Global Mart' : 'Barakah Global Mart — Shop Halal, Live Blessed',
    width: mark ? 44 : 1600,
    height: mark ? 44 : 572,
  }
  const cls = `${className} ${mark ? 'rounded-[var(--radius-sm)]' : 'w-auto'}`
  if (onDark) return <img src={`${file}-light.webp`} className={cls} {...img} />
  // Both files are in the page, so a theme switch shows the other one at once.
  return (
    <>
      <img src={`${file}.webp`} className={`${cls} dark:hidden`} {...img} />
      <img src={`${file}-light.webp`} className={`${cls} hidden dark:block`} {...img} />
    </>
  )
}

/* ---------------- SEO ---------------- */
export function Seo({ title, description, image, path, type = 'website', noindex, jsonLd }) {
  const full = title ? `${title} | Barakah Global Mart` : 'Barakah Global Mart — দেশি ও বিদেশি প্রিমিয়াম খেজুর'
  const url = SITE_URL + (path ?? (typeof window !== 'undefined' ? window.location.pathname : '/'))
  const img = image ? (image.startsWith('http') || image.startsWith('data:') ? image : SITE_URL + image) : SITE_URL + '/images/og-image.jpg'
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta property="og:image" content={img} />
      <meta property="og:locale" content="bn_BD" />
      <meta name="twitter:card" content="summary_large_image" />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  )
}
