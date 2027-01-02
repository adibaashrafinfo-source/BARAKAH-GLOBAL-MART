import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Truck, RefreshCcw, PackageCheck, Star, ChevronDown, Banknote } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Avatar, Button, Seo } from '../components/ui'
import { ProductGrid, ProductCard, SectionHead } from '../components/product'
import { faqs, ORIGINS } from '../data/seed'
import { SITE_URL } from '../services/format'
import { cms, heroSlides, safeHref } from '../services/cms'
import HeroSlider from '../components/HeroSlider'

const TEXTURE_STOPS = [
  { key: 'soft', label: 'নরম ও রসালো', hint: 'মুখে দিলেই গলে যায়, মিষ্টি বেশি', at: '8%' },
  { key: 'semi', label: 'আধা-শুকনো', hint: 'চিবিয়ে খাওয়ার মজা, মিষ্টি মাঝারি', at: '50%' },
  { key: 'dry', label: 'শুকনো', hint: 'কম মিষ্টি, অনেকদিন ভালো থাকে', at: '92%' },
]

function TextureSpectrum({ products }) {
  const [sel, setSel] = useState('soft')
  const list = useMemo(() => products.filter((p) => p.texture === sel).slice(0, 4), [products, sel])
  const stop = TEXTURE_STOPS.find((s) => s.key === sel)
  const onKey = (e) => {
    const i = TEXTURE_STOPS.findIndex((s) => s.key === sel)
    if (e.key === 'ArrowRight') setSel(TEXTURE_STOPS[(i + 1) % 3].key)
    if (e.key === 'ArrowLeft') setSel(TEXTURE_STOPS[(i + 2) % 3].key)
  }
  return (
    <section className="container-x mt-20" aria-labelledby="texture-h">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-14">
        <div data-reveal>
          <h2 id="texture-h" className="text-2xl font-bold md:text-[2rem]">আপনি কেমন খেজুর পছন্দ করেন?</h2>
          <p className="mt-2 max-w-lg text-ink-muted">সব খেজুর একরকম না। কেউ চান ক্যারামেলের মতো নরম, কেউ চান কম মিষ্টি আর চিবিয়ে খাওয়ার মতো। টেক্সচার বেছে নিন, মিলিয়ে দেখাচ্ছি।</p>
        </div>
        <div>
          <div data-reveal="bar" className="relative h-3 rounded-full" style={{ background: 'linear-gradient(90deg, var(--color-date-900), var(--color-date-500) 50%, var(--color-gold-300))' }} aria-hidden>
            <span className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-surface bg-brand-800 shadow-[var(--shadow-2)] transition-[left] duration-300" style={{ left: stop.at }} />
          </div>
          <div role="tablist" aria-label="খেজুরের টেক্সচার" onKeyDown={onKey} className="mt-3 grid grid-cols-3 gap-2">
            {TEXTURE_STOPS.map((s, i) => (
              <button key={s.key} role="tab" aria-selected={sel === s.key} aria-controls="texture-panel" tabIndex={sel === s.key ? 0 : -1} onClick={() => setSel(s.key)}
                className={`min-h-11 rounded-[var(--radius-md)] py-2 text-[15px] font-semibold transition-colors ${i === 0 ? 'text-left' : i === 2 ? 'text-right' : 'text-center'} ${sel === s.key ? 'text-brand-800 dark:text-link' : 'text-ink-muted hover:text-ink'}`}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-6 text-[15px] text-ink-muted" aria-live="polite"><b className="text-ink">{stop.label}:</b> {stop.hint}</p>
      <div key={sel} data-reveal="stagger" id="texture-panel" role="tabpanel" aria-label={stop.label} className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {list.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}

// Hero call-to-action: internal paths use the router, full URLs open normally. Invalid links render nothing.
// The small hero image can be a link: site paths use the router, full URLs open normally.
function SideLink({ href, className, children }) {
  return /^https?:/i.test(href) ? <a href={href} className={className}>{children}</a> : <Link to={href} className={className}>{children}</Link>
}

/** Headline, text and buttons laid over one hero slide. Empty parts are skipped. */
function SlideCopy({ copy, first }) {
  const Title = first ? 'h1' : 'h2'
  const btns = (copy.buttons || []).filter(([label, href]) => label && safeHref(href))
  return (
    <>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950 via-brand-950/85 to-brand-950/45 md:bg-gradient-to-r md:from-brand-950/95 md:via-brand-950/75 md:via-55% md:to-transparent" aria-hidden />
      <div className="flex h-full items-end p-6 pb-14 md:items-center md:p-10 lg:p-14">
        <div className="hero-rise max-w-xl text-white">
          {copy.eyebrow && <p className="mb-3 text-brand-200">{copy.eyebrow}</p>}
          {copy.title && <Title className="text-[2rem] font-bold leading-[1.18] sm:text-4xl lg:text-[2.9rem] lg:leading-[1.12]">{copy.title}</Title>}
          {copy.text && <p className="mt-4 max-w-md text-base text-brand-100 lg:text-lg">{copy.text}</p>}
          {btns.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">
              {btns.map(([label, href, primary]) => <HeroButton key={label} to={href} {...(primary ? { variant: 'white' } : { className: 'border border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20' })}>{label}</HeroButton>)}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function HeroButton({ to, children, ...rest }) {
  const href = safeHref(to)
  if (!href) return null
  return /^https?:/i.test(href)
    ? <Button as="a" href={href} size="lg" {...rest}>{children}</Button>
    : <Button as={Link} to={href} size="lg" {...rest}>{children}</Button>
}

export default function Home() {
  const { categories, settings } = useApp()
  const c = useMemo(() => cms(settings), [settings])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviews, setReviews] = useState([])
  const slides = useMemo(() => heroSlides(c, c.hero_show_text !== '0'), [c])
  const hasCopy = slides.main.some((x) => x.copy)
  const h1InSlide = !!slides.main[0]?.copy   // otherwise a hidden h1 keeps the page heading for search engines and screen readers
  const sideHref = safeHref(c.hero_side_link)
  useEffect(() => {
    api.catalog.products({ limit: 100, sort: 'popular' }).then((r) => setProducts(r.items)).finally(() => setLoading(false))
    api.catalog.latestReviews().then(setReviews).catch(() => {})
  }, [])
  const featured = products.filter((p) => Number(p.is_featured)).slice(0, 8)
  const originGroups = useMemo(() => {
    const g = {}
    products.filter((p) => p.category?.slug !== 'gift-box').forEach((p) => { (g[p.origin] = g[p.origin] || []).push(p.name.replace(' খেজুর', '').replace(/ \(.+\)/, '')) })
    return Object.entries(g).sort((a, b) => b[1].length - a[1].length)
  }, [products])

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'Store', name: 'Barakah Global Mart', slogan: 'Shop Halal, Live Blessed', url: SITE_URL, logo: SITE_URL + '/logo.webp', image: SITE_URL + '/images/og-image.jpg', telephone: settings.phone, priceRange: '৳৳', address: { '@type': 'PostalAddress', streetAddress: 'Genda', addressLocality: 'Savar', addressRegion: 'Dhaka', addressCountry: 'BD' }, areaServed: 'BD' },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Barakah Global Mart', url: SITE_URL, potentialAction: { '@type': 'SearchAction', target: SITE_URL + '/shop?q={search_term_string}', 'query-input': 'required name=search_term_string' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ]

  return (
    <>
      <Seo path="/" description="আজওয়া, মেডজুল, সুক্কারি, মাবরুম, মাজাফাতি ও দেশি খেজুর — বাছাই করা প্রিমিয়াম খেজুর অনলাইনে অর্ডার করুন। ঢাকায় ২৪–৪৮ ঘণ্টায় ডেলিভারি, সারা দেশে ক্যাশ অন ডেলিভারি।" jsonLd={jsonLd} />

      {/* HERO: a big slider (left) and a small one (right) inside the page margins, each changes every 5 s */}
      <section aria-label="অফার ও নতুন আসা" className="container-x pt-4 md:pt-6">
        <div className={`grid gap-3 md:gap-4 ${slides.side.length ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}`}>
          <HeroSlider images={slides.main.map((x) => x.src)} overlays={slides.main.map((x, k) => x.copy && <SlideCopy copy={x.copy} first={k === 0} />)} phoneFirst={c.hero_image_mobile} label="প্রধান ব্যানার" className={`on-dark ${hasCopy ? 'h-[460px] md:h-[400px]' : 'aspect-[16/9] md:aspect-[5/2]'}`} />
          {slides.side.length > 0 && (
            sideHref
              ? <SideLink href={sideHref} className="block aspect-[16/9] sm:aspect-[2/1] lg:aspect-auto"><HeroSlider images={slides.side} arrows={false} dots={false} label="ছোট ব্যানার" className="size-full" /></SideLink>
              : <div className="aspect-[16/9] sm:aspect-[2/1] lg:aspect-auto"><HeroSlider images={slides.side} arrows={false} dots={false} label="ছোট ব্যানার" className="size-full" /></div>
          )}
        </div>
        {!h1InSlide && <h1 className="sr-only">{c.hero_title}</h1>}
      </section>

      {/* TRUST STRIP */}
      <section aria-label="আমাদের প্রতিশ্রুতি" className="border-b border-line bg-surface-2">
        <ul data-reveal="stagger" className="container-x grid grid-cols-2 gap-x-4 gap-y-3 py-4 text-sm md:grid-cols-4 md:py-5 md:text-[15px]">
          {[[ShieldCheck, '১০০% হালাল ও খাঁটি'], [Banknote, 'ক্যাশ অন ডেলিভারি'], [Truck, `${'৳' + Number(settings.free_shipping_min).toLocaleString('en-IN')}+ অর্ডারে ফ্রি ডেলিভারি`], [RefreshCcw, 'নষ্ট পেলে বদলে দেবো']].map(([Icon, t]) => (
            <li key={t} className="flex items-center gap-2.5"><Icon className="size-5 shrink-0 text-brand-700 dark:text-link" aria-hidden />{t}</li>
          ))}
        </ul>
      </section>

      {/* CATEGORIES */}
      <section className="container-x mt-14" aria-labelledby="cat-h">
        <SectionHead title={<span id="cat-h">ক্যাটাগরি অনুযায়ী খুঁজুন</span>} action={<Link to="/shop" className="font-medium text-link hover:underline">সব খেজুর দেখুন</Link>} />
        <ul data-reveal="stagger" className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.id} className="w-[42%] shrink-0 snap-start xs:w-[36%] md:w-auto">
              <Link to={`/category/${c.slug}`} className="group block">
                <div className="aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] bg-surface-2">
                  <img src={c.image} alt="" loading="lazy" width="400" height="500" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <h3 className="mt-2.5 font-semibold leading-snug group-hover:text-brand-800 dark:group-hover:text-link">{c.name}</h3>
                <p className="text-sm text-ink-subtle">{c.product_count}টি পণ্য</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* TEXTURE SPECTRUM — signature element */}
      {!loading && <TextureSpectrum products={products} />}

      {/* BESTSELLERS */}
      <section className="container-x mt-20" aria-labelledby="best-h">
        <SectionHead title={<span id="best-h">সবচেয়ে জনপ্রিয়</span>} text="যে খেজুরগুলো গ্রাহকরা বারবার অর্ডার করেন।" action={<Link to="/shop?sort=popular" className="font-medium text-link hover:underline">সব দেখুন</Link>} />
        <ProductGrid products={featured} loading={loading} />
      </section>

      {/* GIFT BOX */}
      <section className="container-x mt-20">
        <div className="grid overflow-hidden on-dark rounded-[var(--radius-xl)] bg-brand-900 text-white md:grid-cols-2">
          <div data-reveal="image" className="overflow-hidden md:h-full" style={{ '--reveal-r': '0px' }}><img src="/images/products/gift-box.webp" alt="সবুজ-সোনালি বক্সে সাজানো আজওয়া, মেডজুল ও সুক্কারি খেজুর" loading="lazy" width="800" height="800" className="aspect-[4/3] size-full object-cover md:aspect-auto" /></div>
          <div data-reveal className="flex flex-col justify-center p-7 md:p-12">
            <h2 className="text-2xl font-bold md:text-4xl">উপহারে দিন বারাকাহ</h2>
            <p className="mt-3 max-w-md text-brand-100">আজওয়া, মেডজুল আর সুক্কারি — তিন সেরা খেজুর এক বক্সে। সাথে আপনার লেখা শুভেচ্ছা কার্ড, কোনো বাড়তি খরচ ছাড়া।</p>
            <ul className="mt-5 space-y-2 text-brand-100">
              <li className="flex gap-2"><PackageCheck className="mt-1 size-5 shrink-0 text-gold-300" aria-hidden />রমজান, ঈদ, বিয়ে ও অফিসের উপহারের জন্য</li>
              <li className="flex gap-2"><PackageCheck className="mt-1 size-5 shrink-0 text-gold-300" aria-hidden />১০টির বেশি বক্সে কর্পোরেট মূল্য — কল করুন {settings.phone}</li>
            </ul>
            <div className="mt-7"><Button as={Link} to="/product/barakah-premium-gift-box" variant="gold" size="lg">গিফট বক্স অর্ডার করুন</Button></div>
          </div>
        </div>
      </section>

      {/* ORIGINS */}
      <section className="container-x mt-20" aria-labelledby="origin-h">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div data-reveal="image" className="overflow-hidden rounded-[var(--radius-xl)]"><img src="/images/orchard.webp" alt="সূর্যাস্তের আলোয় খেজুর বাগান, গাছে ঝুলছে পাকা খেজুরের কাঁদি" loading="lazy" width="1280" height="853" className="aspect-[4/3] w-full rounded-[var(--radius-xl)] object-cover" /></div>
          <div data-reveal>
            <h2 id="origin-h" className="text-2xl font-bold md:text-[2rem]">কোথা থেকে আসে আমাদের খেজুর</h2>
            <p className="mt-2 text-ink-muted">প্রতিটি জাত আমরা তার নিজের দেশ থেকে আনি — মদিনার আজওয়া মদিনা থেকে, মাজাফাতি ইরানের বাম থেকে, দেশি খেজুর বাংলাদেশের কৃষকের কাছ থেকে।</p>
            <ul data-reveal="stagger" className="mt-6 divide-y divide-line border-y border-line">
              {originGroups.map(([code, names]) => (
                <li key={code}><Link to={`/shop?origin=${code}`} className="group flex items-baseline justify-between gap-4 py-3.5 hover:bg-surface-2 md:px-2">
                  <span className="shrink-0 font-semibold group-hover:text-brand-800 dark:group-hover:text-link">{ORIGINS[code]}</span>
                  <span className="text-right text-sm text-ink-muted">{[...new Set(names)].join(', ')}</span>
                </Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* PROMISES */}
      <section className="container-x mt-20" aria-labelledby="promise-h">
        <h2 data-reveal id="promise-h" className="text-2xl font-bold md:text-[2rem]">বারাকাহ-র চারটি কথা</h2>
        <ul data-reveal="stagger" className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, 'হাতে বাছাই', 'প্যাকিংয়ের আগে প্রতিটি লট হাতে বাছাই করা হয় — নষ্ট, শুকিয়ে যাওয়া বা পোকা ধরা খেজুর বাদ।'],
            [PackageCheck, 'ফুড-গ্রেড প্যাক, লট নম্বরসহ', 'সিল করা ফুড-গ্রেড প্যাকেটে লট নম্বর থাকে, তাই কোন চালানের খেজুর পেলেন জানতে পারবেন।'],
            [Banknote, 'হাতে পেয়ে টাকা', 'ক্যাশ অন ডেলিভারি সারা দেশে। চাইলে বিকাশ বা নগদেও আগে পেমেন্ট করতে পারেন।'],
            [RefreshCcw, 'নষ্ট পেলে বদলে দেবো', 'ডেলিভারির সময় খুলে দেখুন। সমস্যা পেলে ফেরত দিন বা ২৪ ঘণ্টার মধ্যে ছবি পাঠান।'],
          ].map(([Icon, t, d]) => (
            <li key={t} className="border-t-2 border-brand-500 pt-4">
              <Icon className="size-6 text-brand-700 dark:text-link" aria-hidden />
              <h3 className="mt-3 text-lg font-semibold">{t}</h3>
              <p className="mt-1 text-[15px] text-ink-muted">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* REVIEWS — real approved reviews only; hidden until the first one exists */}
      {reviews.length > 0 && (
        <section className="mt-20 bg-surface-2 py-16" aria-labelledby="review-h">
          <div className="container-x">
            <h2 data-reveal id="review-h" className="text-2xl font-bold md:text-[2rem]">গ্রাহকরা যা বলছেন</h2>
            <div data-reveal="stagger" className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.map((t) => (
                <figure key={t.id} className="flex flex-col rounded-[var(--radius-lg)] bg-surface p-6">
                  <div className="flex gap-0.5" role="img" aria-label={`${t.rating} তারকা`}>{Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="size-4 fill-gold-500 text-gold-500" aria-hidden />)}</div>
                  <blockquote className="mt-3 flex-1 text-[1.05rem] leading-relaxed">“{t.comment}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3 text-sm">
                    <Avatar name={t.name} src={t.photo} />
                    <span className="min-w-0"><b className="block truncate">{t.name}</b>{t.product_name && <Link to={`/product/${t.product_slug}`} className="block truncate text-ink-subtle hover:text-link hover:underline">{t.product_name}</Link>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="container-x mt-20" aria-labelledby="faq-h"><div data-reveal className="max-w-3xl">
        <h2 id="faq-h" className="text-2xl font-bold md:text-[2rem]">সাধারণ প্রশ্ন</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {faqs.slice(0, 5).map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[1.05rem] font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}<ChevronDown className="size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-4 text-ink-muted">{f.a}</p>
            </details>
          ))}
        </div>
        <Link to="/faq" className="mt-4 inline-block font-medium text-link hover:underline">আরো প্রশ্ন ও উত্তর</Link>
      </div></section>
    </>
  )
}
