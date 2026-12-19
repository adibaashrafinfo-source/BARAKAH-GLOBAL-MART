import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Heart, Truck, Banknote, RefreshCcw, Check, Share2, PackageX, Star, Camera } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Avatar, Badge, Breadcrumbs, Button, EmptyState, Price, QtyStepper, Rating, Seo, Skeleton, SweetnessMeter, Textarea, Input } from '../components/ui'
import { ProductGrid, BADGES } from '../components/product'
import { ORIGINS, GRADES, TEXTURES, SIZES } from '../data/seed'
import { taka, perKg, fmtDate, SITE_URL, productPricing } from '../services/format'

function Gallery({ images, name }) {
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(null)
  useEffect(() => setI(0), [images])
  return (
    <div className="lg:sticky lg:top-40">
      {/* mobile: swipe */}
      <div data-reveal className="scrollbar-none -mx-4 flex snap-x snap-mandatory overflow-x-auto md:hidden" onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((src, k) => <img key={k} src={src} alt={k === 0 ? name : `${name} — ছবি ${k + 1}`} className="aspect-square w-full shrink-0 snap-center object-cover" width="800" height="800" loading={k ? 'lazy' : 'eager'} />)}
      </div>
      <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>{images.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-brand-800' : 'w-1.5 bg-line-strong'}`} />)}</div>
      {/* desktop: hover zoom */}
      <div className="hidden md:block">
        <div data-reveal="image" className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[var(--radius-xl)] bg-surface-2"
          onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }) }}
          onMouseLeave={() => setZoom(null)}>
          <img src={images[i]} alt={name} width="800" height="800" className="size-full object-cover transition-transform duration-200" style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
        </div>
        <div data-reveal="stagger" className="mt-3 grid grid-cols-5 gap-3" role="tablist" aria-label="পণ্যের ছবি">
          {images.map((src, k) => (
            <button key={k} role="tab" aria-selected={k === i} aria-label={`ছবি ${k + 1}`} onClick={() => setI(k)} className={`aspect-square overflow-hidden rounded-[var(--radius-md)] border-2 bg-surface-2 transition ${k === i ? 'border-brand-700' : 'border-transparent opacity-75 hover:opacity-100'}`}>
              <img src={src} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ReviewForm({ productId, onDone }) {
  const { user, toast } = useApp()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [name, setName] = useState(user?.name || '')
  const [photo, setPhoto] = useState('')
  const [upBusy, setUpBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (user?.name) setName((n) => n || user.name) }, [user])
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setUpBusy(true); setErr('')
    try { const r = await api.shop.uploadReviewPhoto(file); setPhoto(r.url) } catch (ex) { setErr(ex.message) } finally { setUpBusy(false) }
  }
  const submit = async (e) => {
    e.preventDefault()
    if (!rating) return setErr('তারকা বেছে নিন')
    setBusy(true); setErr('')
    try { await api.shop.review({ product_id: productId, rating, comment, name: name.trim(), photo }); toast('রিভিউ জমা হয়েছে। যাচাইয়ের পর নাম ও ছবিসহ প্রকাশ করা হবে।'); setRating(0); setComment(''); setPhoto(''); onDone?.() }
    catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="rounded-[var(--radius-lg)] border border-line p-5">
      <h3 className="font-semibold">আপনার অভিজ্ঞতা লিখুন</h3>
      <fieldset className="mt-3">
        <legend className="mb-1 text-sm">রেটিং</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-1">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <Star className={`size-7 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500 ${n <= rating ? 'fill-gold-500 text-gold-500' : 'text-line-strong'}`} aria-hidden />
              <span className="sr-only">{n} তারকা</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Input className="mt-3" label="আপনার নাম" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" hint="রিভিউ প্রকাশ হলে এই নামটি দেখানো হবে" />
      <div className="mt-3">
        <p className="mb-1.5 text-sm font-medium">আপনার ছবি <span className="font-normal text-ink-subtle">(ঐচ্ছিক)</span></p>
        <div className="flex items-center gap-3">
          <Avatar name={name} src={photo} size="lg" />
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-line-strong px-3 text-sm font-medium focus-within:outline-2 focus-within:outline-brand-500 hover:border-brand-700">
            <Camera className="size-4" aria-hidden />{upBusy ? 'আপলোড হচ্ছে…' : photo ? 'ছবি বদলান' : 'ছবি যোগ করুন'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pickPhoto} disabled={upBusy} />
          </label>
          {photo && <button type="button" onClick={() => setPhoto('')} className="min-h-11 text-sm text-ink-muted underline">সরান</button>}
        </div>
      </div>
      <Textarea className="mt-3" label="মন্তব্য" value={comment} onChange={(e) => setComment(e.target.value)} required placeholder="স্বাদ, টাটকা ভাব, প্যাকিং, ডেলিভারি কেমন লাগলো?" />
      {err && <p className="mt-2 text-sm text-danger-600" role="alert">{err}</p>}
      <Button type="submit" className="mt-4" loading={busy} disabled={upBusy}>রিভিউ জমা দিন</Button>
    </form>
  )
}


export default function ProductDetails() {
  const { slug } = useParams()
  const nav = useNavigate()
  const { addToCart, wishlist, toggleWishlist, settings, toast } = useApp()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [variantId, setVariantId] = useState(null)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('desc')

  useEffect(() => {
    setData(null); setError(null); setQty(1); setTab('desc')
    api.catalog.product(slug).then((d) => {
      setData(d)
      const first = d.product.variants.find((v) => Number(v.stock) > 0) || d.product.variants[0]
      setVariantId(first?.id)
    }).catch((e) => setError(e))
  }, [slug])

  const p = data?.product
  const variant = useMemo(() => p?.variants.find((v) => v.id === variantId), [p, variantId])

  if (error) return <div className="container-x py-16"><EmptyState icon={PackageX} title="পণ্যটি পাওয়া যায়নি" text="লিংকটি পুরনো হতে পারে বা পণ্যটি সরিয়ে নেওয়া হয়েছে।" action={<Button as={Link} to="/shop">সব খেজুর দেখুন</Button>} /></div>
  if (!p) return (
    <div className="container-x grid gap-10 py-8 md:grid-cols-2"><Skeleton className="aspect-square rounded-[var(--radius-xl)]" /><div className="space-y-4"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-10 w-3/4" /><Skeleton className="h-8 w-1/4" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div></div>
  )

  const stock = Number(variant?.stock || 0)
  const low = stock > 0 && stock <= Number(variant.reorder_level || 10)
  const wished = wishlist.includes(p.id)
  const { price: minP } = productPricing(p)
  const maxP = Math.max(...p.variants.map((v) => Number(v.price)))
  const badge = BADGES[p.badge]
  const add = () => { addToCart(p, variant, qty); setQty(1) }
  const buyNow = () => { addToCart(p, variant, qty, { open: false }); nav('/checkout') }
  const share = async () => {
    const url = window.location.href
    try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); toast('লিংক কপি হয়েছে', 'info') } } catch { /* cancelled */ }
  }

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: `${p.name} — ${p.name_en}`, description: p.short_description,
    image: p.images.map((x) => SITE_URL + x), sku: p.variants[0]?.sku, brand: { '@type': 'Brand', name: 'Barakah Global Mart' },
    countryOfOrigin: ORIGINS[p.origin], category: p.category?.name,
    offers: { '@type': 'AggregateOffer', priceCurrency: 'BDT', lowPrice: minP, highPrice: maxP, offerCount: p.variants.length, availability: p.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: SITE_URL + '/product/' + p.slug },
    ...(p.rating_count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating_avg, reviewCount: p.rating_count } } : {}),
    review: data.reviews.slice(0, 3).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name }, reviewRating: { '@type': 'Rating', ratingValue: r.rating }, reviewBody: r.comment })),
  }

  return (
    <>
      <Seo title={p.meta_title || `${p.name} (${p.name_en}) — দাম ও অর্ডার`} description={p.meta_description || `${p.short_description} দাম ${taka(minP)} থেকে শুরু। ঢাকায় ২৪–৪৮ ঘণ্টায় ডেলিভারি, ক্যাশ অন ডেলিভারি।`} image={p.images[0]} path={`/product/${p.slug}`} type="product" jsonLd={jsonLd} />
      <div className="container-x pb-28 pt-5 md:pb-10">
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'সব খেজুর', to: '/shop' }, ...(p.category ? [{ label: p.category.name, to: `/category/${p.category.slug}` }] : []), { label: p.name }]} />

        <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-14">
          <Gallery images={p.images} name={p.name} />

          <div data-reveal="stagger">
            <div className="flex flex-wrap gap-2">
              {badge && <Badge color={badge[1]}>{badge[0]}</Badge>}
              <Badge color="green">{GRADES[p.grade]}</Badge>
              <Badge color="gray">{ORIGINS[p.origin]}</Badge>
            </div>
            <h1 className="mt-3 text-3xl font-bold md:text-[2.4rem] md:leading-tight">{p.name}</h1>
            <p className="mt-1 text-ink-subtle">{p.name_en}</p>
            {p.rating_count > 0 && <a href="#reviews" onClick={() => setTab('reviews')} className="mt-2 inline-flex items-center gap-2 text-sm hover:underline"><Rating value={p.rating_avg} /><span className="text-ink-muted">{p.rating_avg} ({p.rating_count}টি রিভিউ)</span><span className="text-ink-subtle">/ {p.sold_count}+ বিক্রি</span></a>}

            <p className="mt-4 max-w-prose text-[1.05rem] text-ink-muted">{p.short_description}</p>

            <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
              <Price price={variant.price} compare={variant.compare_price} size="lg" />
              {perKg(variant) && variant.weight_g !== 1000 && <span className="pb-1 text-sm text-ink-subtle">প্রতি কেজি {taka(perKg(variant))}</span>}
            </div>

            {/* weight selector */}
            <fieldset className="mt-6">
              <legend className="mb-2.5 font-semibold">ওজন বেছে নিন</legend>
              <div className="flex flex-wrap gap-2.5" role="radiogroup">
                {p.variants.filter((v) => Number(v.is_active) !== 0).map((v) => {
                  const sel = v.id === variantId; const out = Number(v.stock) <= 0
                  return (
                    <label key={v.id} className={`relative flex min-h-14 min-w-28 cursor-pointer flex-col justify-center rounded-[var(--radius-md)] border-2 px-4 py-2 transition ${sel ? 'border-brand-700 bg-brand-50 dark:bg-surface-3' : 'border-line hover:border-line-strong'} ${out ? 'opacity-60' : ''}`}>
                      <input type="radio" name="variant" className="sr-only" checked={sel} onChange={() => { setVariantId(v.id); setQty(1) }} />
                      <span className="font-semibold">{v.label}</span>
                      <span className="text-sm text-ink-muted">{out ? 'স্টক শেষ' : taka(v.price)}</span>
                      {sel && <Check className="absolute right-1.5 top-1.5 size-4 text-brand-700 dark:text-link" aria-hidden />}
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <p className="mt-4 text-sm font-medium" aria-live="polite">
              {stock <= 0 ? <span className="text-danger-600">এই ওজনটি এখন স্টকে নেই — অন্য ওজন বেছে নিন বা কল করুন {settings.phone}</span>
                : low ? <span className="text-warning-700">তাড়াতাড়ি করুন — মাত্র {stock}টি বাকি</span>
                  : <span className="text-brand-700 dark:text-link">স্টকে আছে</span>}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <QtyStepper value={qty} onChange={setQty} max={Math.max(1, stock)} />
              <Button size="lg" className="flex-1" onClick={add} disabled={stock <= 0}>কার্টে যোগ করুন</Button>
              <button onClick={() => toggleWishlist(p)} aria-pressed={wished} aria-label={wished ? 'উইশলিস্ট থেকে সরান' : 'উইশলিস্টে রাখুন'} className="flex size-13 items-center justify-center rounded-[var(--radius-md)] border border-line-strong hover:border-danger-600 hover:text-danger-600">
                <Heart className={`size-5 ${wished ? 'fill-danger-600 text-danger-600' : ''}`} />
              </button>
            </div>
            <Button size="lg" variant="gold" className="mt-3 w-full" onClick={buyNow} disabled={stock <= 0}>এখনই কিনুন — {taka(variant.price * qty)}</Button>

            {/* delivery */}
            <ul className="mt-7 divide-y divide-line rounded-[var(--radius-lg)] border border-line text-[15px]">
              <li className="flex gap-3 p-4"><Truck className="mt-0.5 size-5 shrink-0 text-brand-700 dark:text-link" aria-hidden /><div><b>ডেলিভারি</b><p className="text-ink-muted">ঢাকা সিটি {taka(settings.shipping_inside_dhaka)} (২৪–৪৮ ঘণ্টা) / ঢাকার বাইরে {taka(settings.shipping_outside_dhaka)} (২–৪ দিন)। {taka(settings.free_shipping_min)}+ অর্ডারে ফ্রি।</p></div></li>
              <li className="flex gap-3 p-4"><Banknote className="mt-0.5 size-5 shrink-0 text-brand-700 dark:text-link" aria-hidden /><div><b>পেমেন্ট</b><p className="text-ink-muted">ক্যাশ অন ডেলিভারি, বিকাশ বা নগদ।</p></div></li>
              <li className="flex gap-3 p-4"><RefreshCcw className="mt-0.5 size-5 shrink-0 text-brand-700 dark:text-link" aria-hidden /><div><b>বদলে নেওয়া</b><p className="text-ink-muted">ডেলিভারির সময় খুলে দেখুন। নষ্ট বা ভুল পণ্য হলে ফেরত দিন।</p></div></li>
            </ul>

            {/* taste profile */}
            <h2 className="mt-8 text-lg font-semibold">স্বাদের পরিচয়</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
              <div><dt className="text-ink-subtle">মিষ্টতা</dt><dd className="mt-1"><SweetnessMeter value={p.sweetness} /></dd></div>
              <div><dt className="text-ink-subtle">টেক্সচার</dt><dd className="mt-0.5 font-medium">{TEXTURES[p.texture]}</dd></div>
              <div><dt className="text-ink-subtle">আকার</dt><dd className="mt-0.5 font-medium">{SIZES[p.size]}</dd></div>
              <div><dt className="text-ink-subtle">উৎপত্তি</dt><dd className="mt-0.5 font-medium">{p.origin_city && p.origin_city !== 'মিক্সড' ? `${p.origin_city}, ` : ''}{ORIGINS[p.origin]}</dd></div>
            </dl>
            <button onClick={share} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"><Share2 className="size-4" aria-hidden />শেয়ার করুন</button>
          </div>
        </div>

        {/* tabs */}
        <section id="reviews" data-reveal className="mt-14 scroll-mt-40">
          <div role="tablist" aria-label="পণ্যের তথ্য" className="scrollbar-none flex gap-6 overflow-x-auto border-b border-line">
            {[['desc', 'বিবরণ'], ['benefits', 'উপকারিতা ও সংরক্ষণ'], ['reviews', `রিভিউ (${data.reviews.length})`]].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} aria-controls={`tab-${k}`} onClick={() => setTab(k)} className={`-mb-px min-h-12 shrink-0 border-b-2 text-[1.05rem] font-semibold transition-colors ${tab === k ? 'border-brand-700 text-ink' : 'border-transparent text-ink-subtle hover:text-ink'}`}>{l}</button>
            ))}
          </div>
          <div className="py-6">
            {tab === 'desc' && <div id="tab-desc" role="tabpanel" className="tab-in prose-bn max-w-3xl text-[1.05rem] leading-[1.85]"><p>{p.description}</p></div>}
            {tab === 'benefits' && (
              <div id="tab-benefits" role="tabpanel" className="tab-in grid max-w-4xl gap-8 md:grid-cols-2">
                <div><h3 className="mb-2 font-semibold">উপকারিতা</h3><ul className="space-y-2">{(p.benefits || []).map((b) => <li key={b} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-brand-600" aria-hidden />{b}</li>)}</ul><p className="mt-3 text-sm text-ink-subtle">এই তথ্য সাধারণ জ্ঞানের জন্য, চিকিৎসা পরামর্শ নয়।</p></div>
                <div><h3 className="mb-2 font-semibold">কিভাবে সংরক্ষণ করবেন</h3><p className="text-ink-muted">{p.storage}</p></div>
              </div>
            )}
            {tab === 'reviews' && (
              <div id="tab-reviews" role="tabpanel" className="tab-in grid gap-8 lg:grid-cols-[1fr_380px]">
                <div>
                  {data.reviews.length === 0 ? <p className="text-ink-muted">এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই লিখুন।</p> : (
                    <ul className="divide-y divide-line">
                      {data.reviews.map((r) => (
                        <li key={r.id} className="py-4 first:pt-0">
                          <div className="flex items-start gap-3">
                            <Avatar name={r.name} src={r.photo} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2"><b className="truncate">{r.name}</b><span className="shrink-0 text-sm text-ink-subtle">{fmtDate(r.created_at)}</span></div>
                              <Rating value={r.rating} className="mt-0.5" />
                              <p className="mt-2 text-ink-muted">{r.comment}</p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <ReviewForm productId={p.id} />
              </div>
            )}
          </div>
        </section>

        {data.related.length > 0 && (
          <section className="mt-10" aria-labelledby="rel-h">
            <h2 data-reveal id="rel-h" className="mb-6 text-2xl font-bold">এগুলোও পছন্দ হতে পারে</h2>
            <ProductGrid products={data.related} />
          </section>
        )}
        {stock <= 0 && <Alert type="info" className="mt-8">স্টক এলে জানতে চাইলে হোয়াটসঅ্যাপ করুন: {settings.phone}</Alert>}
      </div>

      {/* sticky mobile CTA */}
      <div className="cta-up no-print fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="min-w-0 flex-1"><p className="truncate text-xs text-ink-subtle">{p.name} / {variant.label}</p><p className="font-bold">{taka(variant.price * qty)}</p></div>
        <Button onClick={add} disabled={stock <= 0} className="px-4">কার্টে যোগ</Button>
        <Button onClick={buyNow} disabled={stock <= 0} variant="gold" className="px-4">কিনুন</Button>
      </div>
    </>
  )
}
