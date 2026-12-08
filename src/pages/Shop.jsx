import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, SearchX } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Breadcrumbs, Button, EmptyState, Seo } from '../components/ui'
import { ProductGrid } from '../components/product'
import { ORIGINS, GRADES, TEXTURES } from '../data/seed'

const SORTS = { popular: 'জনপ্রিয়', newest: 'নতুন', price_asc: 'দাম: কম থেকে বেশি', price_desc: 'দাম: বেশি থেকে কম', rating: 'রেটিং' }
const PRICE_PRESETS = [['', '500', '৳৫০০ এর নিচে'], ['500', '1000', '৳৫০০ – ৳১,০০০'], ['1000', '2000', '৳১,০০০ – ৳২,০০০'], ['2000', '', '৳২,০০০ এর বেশি']]

function CheckGroup({ title, options, value, onChange }) {
  const sel = value ? value.split(',') : []
  const toggle = (k) => onChange((sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]).join(','))
  return (
    <fieldset className="border-b border-line py-4">
      <legend className="mb-2 font-semibold">{title}</legend>
      {Object.entries(options).map(([k, l]) => (
        <label key={k} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
          <input type="checkbox" className="size-[18px] accent-[var(--primary)]" checked={sel.includes(k)} onChange={() => toggle(k)} />{l}
        </label>
      ))}
    </fieldset>
  )
}

export default function Shop() {
  const { slug } = useParams()
  const [sp, setSp] = useSearchParams()
  const { categories } = useApp()
  const [res, setRes] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [drawer, setDrawer] = useState(false)
  const category = categories.find((c) => c.slug === slug)
  const params = useMemo(() => Object.fromEntries(sp.entries()), [sp])
  const LIMIT = 12

  useEffect(() => { setPage(1) }, [sp, slug])
  useEffect(() => {
    setLoading(true)
    api.catalog.products({ ...params, category: slug || params.category, limit: LIMIT * page, page: 1 })
      .then(setRes).finally(() => setLoading(false))
  }, [params, slug, page])

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }) }
  const setPrice = (min, max) => { const n = new URLSearchParams(sp); min ? n.set('min', min) : n.delete('min'); max ? n.set('max', max) : n.delete('max'); setSp(n, { replace: true }) }
  const activeChips = [
    ...(params.q ? [['q', `"${params.q}"`]] : []),
    ...(!slug && params.category ? params.category.split(',').map((c) => ['category', categories.find((x) => x.slug === c)?.name || c, c]) : []),
    ...(params.origin ? params.origin.split(',').map((c) => ['origin', ORIGINS[c], c]) : []),
    ...(params.grade ? params.grade.split(',').map((c) => ['grade', GRADES[c], c]) : []),
    ...(params.texture ? params.texture.split(',').map((c) => ['texture', TEXTURES[c], c]) : []),
    ...(params.min || params.max ? [['price', `৳${params.min || 0} – ${params.max ? '৳' + params.max : 'যেকোনো'}`]] : []),
  ]
  const removeChip = ([k, , val]) => {
    if (k === 'price') return setPrice('', '')
    if (!val) return set(k, '')
    set(k, params[k].split(',').filter((x) => x !== val).join(','))
  }
  const title = category ? category.name : params.q ? `"${params.q}" এর ফলাফল` : 'সব খেজুর'

  const filters = (
    <div>
      {!slug && <CheckGroup title="ক্যাটাগরি" options={Object.fromEntries(categories.map((c) => [c.slug, c.name]))} value={params.category} onChange={(v) => set('category', v)} />}
      <CheckGroup title="টেক্সচার" options={TEXTURES} value={params.texture} onChange={(v) => set('texture', v)} />
      <CheckGroup title="উৎপত্তি দেশ" options={ORIGINS} value={params.origin} onChange={(v) => set('origin', v)} />
      <CheckGroup title="কোয়ালিটি" options={GRADES} value={params.grade} onChange={(v) => set('grade', v)} />
      <fieldset className="py-4">
        <legend className="mb-2 font-semibold">দাম</legend>
        {PRICE_PRESETS.map(([mn, mx, l]) => (
          <label key={l} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
            <input type="radio" name="price" className="size-[18px] accent-[var(--primary)]" checked={(params.min || '') === mn && (params.max || '') === mx} onChange={() => setPrice(mn, mx)} />{l}
          </label>
        ))}
        <div className="mt-2 flex items-center gap-2">
          <input type="number" inputMode="numeric" placeholder="সর্বনিম্ন" aria-label="সর্বনিম্ন দাম" defaultValue={params.min} onBlur={(e) => setPrice(e.target.value, params.max)} className="field h-10 min-h-0" />
          <span aria-hidden>–</span>
          <input type="number" inputMode="numeric" placeholder="সর্বোচ্চ" aria-label="সর্বোচ্চ দাম" defaultValue={params.max} onBlur={(e) => setPrice(params.min, e.target.value)} className="field h-10 min-h-0" />
        </div>
      </fieldset>
    </div>
  )

  return (
    <>
      <Seo title={category ? `${category.name} — দাম ও অনলাইন অর্ডার` : 'সব খেজুর — দাম ও অনলাইন অর্ডার'} description={category?.description || 'আজওয়া, মেডজুল, সুক্কারি, মাবরুম, মাজাফাতি, দেশি খেজুরসহ ১৫ জাতের খেজুরের দাম দেখুন ও অনলাইনে অর্ডার করুন।'} path={slug ? `/category/${slug}` : '/shop'} noindex={!!params.q} />
      <div className="container-x pt-5">
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, ...(category ? [{ label: 'সব খেজুর', to: '/shop' }, { label: category.name }] : [{ label: 'সব খেজুর' }])]} />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
            {category?.description && <p className="mt-1 text-ink-muted">{category.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal className="size-4" />ফিল্টার{activeChips.length > 0 && ` (${activeChips.length})`}</Button>
            <label className="sr-only" htmlFor="sort">সাজান</label>
            <select id="sort" value={params.sort || 'popular'} onChange={(e) => set('sort', e.target.value === 'popular' ? '' : e.target.value)} className="field h-11 w-auto pr-8">
              {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block" aria-label="ফিল্টার">{filters}</aside>
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <p className="mr-2 text-sm text-ink-muted" aria-live="polite">{loading ? 'খোঁজা হচ্ছে…' : `${res.total}টি খেজুর পাওয়া গেছে`}</p>
              {activeChips.map((c, i) => (
                <button key={i} onClick={() => removeChip(c)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-sm text-brand-800 hover:bg-brand-100 dark:bg-surface-3 dark:text-link" aria-label={`${c[1]} ফিল্টার সরান`}>{c[1]}<X className="size-3.5" aria-hidden /></button>
              ))}
              {activeChips.length > 1 && <button onClick={() => setSp({}, { replace: true })} className="min-h-9 text-sm font-medium text-ink-muted underline hover:text-ink">সব মুছুন</button>}
            </div>
            {!loading && res.items.length === 0 ? (
              <EmptyState icon={SearchX} title="এই ফিল্টারে কোনো খেজুর নেই" text="কিছু ফিল্টার সরিয়ে দেখুন, অথবা সব খেজুর দেখুন।" action={<Button as={Link} to="/shop" onClick={() => setSp({})}>সব খেজুর দেখুন</Button>} />
            ) : (
              <ProductGrid products={res.items} loading={loading && page === 1} count={9} className="grid-cols-2 md:grid-cols-3" />
            )}
            {res.items.length < res.total && (
              <div className="mt-8 text-center"><Button variant="secondary" loading={loading} onClick={() => setPage((p) => p + 1)}>আরো দেখুন ({res.total - res.items.length}টি বাকি)</Button></div>
            )}
          </div>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-brand-950/50" onClick={() => setDrawer(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="ফিল্টার" className="animate-drawer absolute inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-lg font-semibold">ফিল্টার</h2><button onClick={() => setDrawer(false)} className="flex size-11 items-center justify-center rounded-full hover:bg-surface-2" aria-label="ফিল্টার বন্ধ করুন"><X className="size-5" /></button></div>
            <div className="flex-1 overflow-y-auto px-4">{filters}</div>
            <div className="grid grid-cols-2 gap-2 border-t border-line p-3">
              <Button variant="secondary" onClick={() => setSp({}, { replace: true })}>রিসেট</Button>
              <Button onClick={() => setDrawer(false)}>{res.total}টি দেখুন</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
