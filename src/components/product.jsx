import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag, Zap } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Badge, Button, Price, Rating, Skeleton, SweetnessMeter } from './ui'
import { productPricing } from '../services/format'
import { ORIGINS, GRADES, TEXTURES } from '../data/seed'

export const BADGES = { bestseller: ['সবচেয়ে বেশি বিক্রি', 'gold'], new: ['নতুন লট', 'green'], ramadan: ['রমজান স্পেশাল', 'brown'] }

export function ProductCard({ product: p, priority = false }) {
  const { addToCart, wishlist, toggleWishlist } = useApp()
  const nav = useNavigate()
  const { price, compare, inStock } = productPricing(p)
  const firstAvailable = p.variants.filter((v) => Number(v.stock) > 0 && Number(v.is_active) !== 0).sort((a, b) => a.price - b.price)[0]
  const wished = wishlist.includes(p.id)
  const buyNow = () => { if (!firstAvailable) return; addToCart(p, firstAvailable, 1, { open: false }); nav('/checkout') }
  const badge = BADGES[p.badge]
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[var(--shadow-2)]">
      <Link to={`/product/${p.slug}`} className="relative block aspect-square overflow-hidden bg-surface-2" tabIndex={-1} aria-hidden>
        <img src={p.images[0]} alt="" loading={priority ? 'eager' : 'lazy'} decoding="async" width="600" height="600" className={`size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${!inStock ? 'opacity-60 grayscale-[40%]' : ''}`} />
        {!inStock && <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1.5 text-center text-sm font-semibold text-white">স্টক শেষ</span>}
      </Link>
      {badge && <Badge color={badge[1]} className="absolute left-3 top-3 shadow-[var(--shadow-1)]">{badge[0]}</Badge>}
      <button onClick={() => toggleWishlist(p)} aria-pressed={wished} aria-label={wished ? `${p.name} উইশলিস্ট থেকে সরান` : `${p.name} উইশলিস্টে রাখুন`}
        className="absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-full sm:size-10 bg-surface/90 text-ink-muted shadow-[var(--shadow-1)] backdrop-blur transition hover:text-danger-600">
        <Heart className={`size-[18px] ${wished ? 'fill-danger-600 text-danger-600' : ''}`} />
      </button>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-xs text-ink-subtle">{ORIGINS[p.origin]}{p.origin_city && p.origin_city !== 'মিক্সড' ? `, ${p.origin_city}` : ''} <span aria-hidden>/</span> {GRADES[p.grade]}</p>
        <h3 className="mt-1 text-[1.05rem] font-semibold leading-snug">
          <Link to={`/product/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-brand-800 dark:hover:text-link">{p.name}</Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <SweetnessMeter value={p.sweetness} showLabel={false} />
          <span className="text-xs text-ink-muted">{TEXTURES[p.texture]}</span>
          {p.rating_count > 0 && <Rating value={p.rating_avg} count={p.rating_count} />}
        </div>
        <div className="mt-auto flex flex-col gap-3 pt-3">
          <div>
            {p.variants.length > 1 && <span className="block text-xs text-ink-subtle">শুরু</span>}
            <Price price={price} compare={compare} size="sm" />
          </div>
          <div className="relative z-10 grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" disabled={!firstAvailable} onClick={() => firstAvailable && addToCart(p, firstAvailable)}
              aria-label={firstAvailable ? `${p.name} ${firstAvailable.label} কার্টে যোগ করুন` : `${p.name} স্টকে নেই`} className="w-full whitespace-nowrap px-2">
              <ShoppingBag className="hidden size-4 sm:block" aria-hidden />কার্টে যোগ
            </Button>
            <Button size="sm" variant="gold" disabled={!firstAvailable} onClick={buyNow}
              aria-label={firstAvailable ? `${p.name} ${firstAvailable.label} এখনই কিনুন` : `${p.name} স্টকে নেই`} className="w-full whitespace-nowrap px-2">
              <Zap className="hidden size-4 sm:block" aria-hidden />কিনুন
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products, loading, count = 8, className = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' }) {
  return (
    <div key={loading ? 'loading' : 'ready'} data-reveal={loading ? undefined : 'stagger'} className={`grid gap-3 sm:gap-5 ${className}`}>
      {loading
        ? Array.from({ length: count }).map((_, i) => <div key={i} className="overflow-hidden rounded-[var(--radius-lg)] border border-line"><Skeleton className="aspect-square rounded-none" /><div className="space-y-2 p-4"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-5 w-1/3" /></div></div>)
        : products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
    </div>
  )
}

export function SectionHead({ title, text, action }) {
  return (
    <div data-reveal className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-bold md:text-[2rem]">{title}</h2>
        {text && <p className="mt-1.5 text-ink-muted">{text}</p>}
      </div>
      {action}
    </div>
  )
}
