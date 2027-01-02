import { useEffect, useState } from 'react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Button, Input, Spinner, Textarea } from '../components/ui'
import { PageHead, Card, ImageField } from './kit'
import { CMS_DEFAULTS, SOCIALS, cms, safeHref } from '../services/cms'
import { SocialIcon } from '../components/social'

const KEYS = [...Object.keys(CMS_DEFAULTS), ...SOCIALS.map((x) => x.key), 'whatsapp', 'hero_image', 'hero_image_mobile']   // CMS_DEFAULTS already lists the extra slides and side images
const LINK_HINT = 'Start with / for a page on this site (e.g. /shop) or https:// for another site'

/** Site content (CMS): top bar, hero, footer and social links. Blank fields fall back to the default text. */
export default function ContentPage() {
  const { toast, setSettings, user } = useApp()
  const [s, setS] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.admin.settings().then(setS) }, [])
  if (!s) return <Spinner />
  const up = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const set = (k) => (v) => setS({ ...s, [k]: v })
  const isAdmin = user.role === 'admin'
  const bad = [...SOCIALS.map((x) => x.key), 'hero_cta1_link', 'hero_cta2_link', 'hero_side_link', 'hero_cta_link_2', 'hero_cta_link_3', 'hero_cta_link_4', 'hero_cta_link_5', 'announcement_link', 'footer_credit_link'].find((k) => String(s[k] || '').trim() && !safeHref(s[k]))
  const save = async (e) => {
    e.preventDefault()
    if (bad) return toast('One of the links is not valid. Use https:// or start with /', 'error')
    setBusy(true)
    try { const body = {}; KEYS.forEach((k) => { if (k in s || k in CMS_DEFAULTS) body[k] = s[k] ?? '' }); const n = await api.admin.saveSettings(body); setSettings(n); setS(n); toast('Website content saved') }
    catch (ex) { toast(ex.message, 'error') } finally { setBusy(false) }
  }
  const v = cms(s)
  const ph = (k) => CMS_DEFAULTS[k]
  return (
    <form onSubmit={save}>
      <PageHead title="Website content" sub="Edit the text, images and links customers see. Leave a field empty to use the default." actions={<Button type="submit" loading={busy} disabled={!isAdmin}>Save content</Button>} />
      {!isAdmin && <Alert type="warning" className="mb-4">Only admins can change website content.</Alert>}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Card title="Top bar (header text)"><div className="grid gap-4 p-5 sm:grid-cols-2">
            <Input label="Announcement text" value={s.announcement || ''} onChange={up('announcement')} placeholder={ph('announcement')} className="sm:col-span-2" />
            <Input label="Announcement link (optional)" value={s.announcement_link || ''} onChange={up('announcement_link')} placeholder="/shop" hint={LINK_HINT} className="sm:col-span-2" error={s.announcement_link && !safeHref(s.announcement_link) ? 'Link must start with https:// or /' : undefined} />
            <Input label="Phone label" value={s.topbar_phone_label || ''} onChange={up('topbar_phone_label')} placeholder={ph('topbar_phone_label')} hint="Shown before the phone number on desktop" className="sm:col-span-2" />
          </div></Card>

          <Card title="Home page hero — big banner slides"><div className="space-y-3 p-5">
            <p className="text-sm text-ink-subtle">Up to 5 slides, they change every 5 seconds (customers can also click the arrows or dots). Each slide can have its own headline, sub-headline and button. A slide with no text shows just the picture, so use that for banners that already have text on them.</p>
            <details open className="rounded-[var(--radius-md)] border border-line p-4">
              <summary className="cursor-pointer text-sm font-semibold">Slide 1</summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <ImageField label="Image" value={s.hero_image || ''} onChange={set('hero_image')} />
                <ImageField label="Image for phones (optional)" value={s.hero_image_mobile || ''} onChange={set('hero_image_mobile')} />
                <label className="flex items-start gap-3 rounded-[var(--radius-md)] border border-line p-3 sm:col-span-2">
                  <input type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" checked={(s.hero_show_text ?? '1') !== '0'} onChange={(e) => setS({ ...s, hero_show_text: e.target.checked ? '1' : '0' })} />
                  <span><span className="block text-sm font-medium">Show headline, text and buttons on slide 1</span><span className="block text-sm text-ink-subtle">Turn off if the picture already has the text written on it.</span></span>
                </label>
                <Input label="Small line above headline" value={s.hero_eyebrow || ''} onChange={up('hero_eyebrow')} placeholder={ph('hero_eyebrow')} className="sm:col-span-2" />
                <Input label="Headline" value={s.hero_title || ''} onChange={up('hero_title')} placeholder={ph('hero_title')} maxLength={90} className="sm:col-span-2" />
                <Textarea label="Sub-headline" value={s.hero_text || ''} onChange={up('hero_text')} placeholder={ph('hero_text')} rows={3} maxLength={260} className="sm:col-span-2" />
                <Input label="Main button text (CTA)" value={s.hero_cta1_label || ''} onChange={up('hero_cta1_label')} placeholder={ph('hero_cta1_label')} />
                <Input label="Main button link" value={s.hero_cta1_link || ''} onChange={up('hero_cta1_link')} placeholder={ph('hero_cta1_link')} error={s.hero_cta1_link && !safeHref(s.hero_cta1_link) ? 'Link must start with https:// or /' : undefined} />
                <Input label="Second button text" value={s.hero_cta2_label || ''} onChange={up('hero_cta2_label')} placeholder={ph('hero_cta2_label')} />
                <Input label="Second button link" value={s.hero_cta2_link || ''} onChange={up('hero_cta2_link')} placeholder={ph('hero_cta2_link')} error={s.hero_cta2_link && !safeHref(s.hero_cta2_link) ? 'Link must start with https:// or /' : undefined} />
              </div>
            </details>
            {[2, 3, 4, 5].map((n) => (
              <details key={n} open={!!(s['hero_image_' + n] || s['hero_title_' + n])} className="rounded-[var(--radius-md)] border border-line p-4">
                <summary className="cursor-pointer text-sm font-semibold">Slide {n} <span className="font-normal text-ink-subtle">{s['hero_image_' + n] ? '' : '(empty)'}</span></summary>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <ImageField label="Image" value={s['hero_image_' + n] || ''} onChange={set('hero_image_' + n)} className="sm:col-span-2" />
                  <Input label="Headline (optional)" value={s['hero_title_' + n] || ''} onChange={up('hero_title_' + n)} maxLength={90} className="sm:col-span-2" />
                  <Textarea label="Sub-headline (optional)" value={s['hero_text_' + n] || ''} onChange={up('hero_text_' + n)} rows={2} maxLength={260} className="sm:col-span-2" />
                  <Input label="Button text (CTA, optional)" value={s['hero_cta_label_' + n] || ''} onChange={up('hero_cta_label_' + n)} />
                  <Input label="Button link" value={s['hero_cta_link_' + n] || ''} onChange={up('hero_cta_link_' + n)} placeholder="/shop" error={s['hero_cta_link_' + n] && !safeHref(s['hero_cta_link_' + n]) ? 'Link must start with https:// or /' : undefined} />
                </div>
              </details>
            ))}
            <p className="text-sm text-ink-subtle">Best picture size 1970×790 px (wide, 5:2), any JPG/PNG/WEBP (big files are shrunk automatically). With text on the slide, keep the right side of the picture for the product — the text sits on the left.</p>
          </div></Card>

          <Card title="Home page hero — small banner (right)"><div className="grid gap-4 p-5 sm:grid-cols-2">
            <p className="text-sm text-ink-subtle sm:col-span-2">Up to 5 images, they change every 5 seconds. Best size 960×790 px (almost square). On phones it sits under the big banner.</p>
            <ImageField label="Image 1" value={s.hero_side_image || ''} onChange={set('hero_side_image')} />
            {[2, 3, 4, 5].map((n) => <ImageField key={n} label={`Image ${n} (optional)`} value={s['hero_side_image_' + n] || ''} onChange={set('hero_side_image_' + n)} />)}
            <Input label="Small banner link (optional)" value={s.hero_side_link || ''} onChange={up('hero_side_link')} placeholder={ph('hero_side_link')} hint={LINK_HINT} className="sm:col-span-2" error={s.hero_side_link && !safeHref(s.hero_side_link) ? 'Link must start with https:// or /' : undefined} />
          </div></Card>
        </div>

        <div className="space-y-5">
          <Card title="Hero preview"><div className="p-5">
            <div className="on-dark relative isolate overflow-hidden rounded-[var(--radius-md)] bg-brand-950 text-white" style={{ aspectRatio: '16 / 8' }}>
              <img src={v.hero_image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/95 via-brand-950/60 to-transparent" aria-hidden />
              <div className="flex h-full max-w-[70%] flex-col justify-center p-4 sm:p-6">
                <p className="text-[11px] text-brand-200 sm:text-xs">{v.hero_eyebrow}</p>
                <p className="mt-1 text-base font-bold leading-tight sm:text-2xl">{v.hero_title}</p>
                <p className="mt-1.5 line-clamp-2 text-[11px] text-brand-100 sm:text-sm">{v.hero_text}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] sm:text-xs"><span className="rounded-full bg-white px-3 py-1.5 font-semibold text-brand-950">{v.hero_cta1_label}</span><span className="rounded-full border border-white/40 bg-white/10 px-3 py-1.5">{v.hero_cta2_label}</span></div>
              </div>
            </div>
            <p className="mt-2 text-xs text-ink-subtle">Preview is approximate. Save, then open the home page to see the exact result.</p>
          </div></Card>

          <Card title="Footer"><div className="grid gap-4 p-5">
            <Textarea label="About text (under the logo)" value={s.footer_about || ''} onChange={up('footer_about')} placeholder={ph('footer_about')} rows={2} maxLength={200} />
            <Input label="Newsletter heading" value={s.footer_news_title || ''} onChange={up('footer_news_title')} placeholder={ph('footer_news_title')} />
            <Textarea label="Newsletter text" value={s.footer_news_text || ''} onChange={up('footer_news_text')} placeholder={ph('footer_news_text')} rows={2} maxLength={200} />
            <Input label="Copyright line" value={s.footer_copyright || ''} onChange={up('footer_copyright')} placeholder={ph('footer_copyright')} hint="The year is added automatically (© 2026 …)" />
            <Input label="Credit prefix" value={s.footer_credit_prefix || ''} onChange={up('footer_credit_prefix')} placeholder={ph('footer_credit_prefix')} />
            <Input label="Credit name (bottom of footer)" value={s.footer_credit_text || ''} onChange={up('footer_credit_text')} placeholder={ph('footer_credit_text')} />
            <Input label="Credit link (opens in a new tab)" value={s.footer_credit_link || ''} onChange={up('footer_credit_link')} placeholder="https://…" error={s.footer_credit_link && !safeHref(s.footer_credit_link) ? 'Link must start with https://' : undefined} />
            <p className="text-sm text-ink-subtle">Address, phone, WhatsApp and email in the footer come from <b>Settings → Store</b>.</p>
          </div></Card>

          <Card title="Social media links"><div className="grid gap-4 p-5 sm:grid-cols-2">
            {SOCIALS.map((x) => (
              <Input key={x.key} label={<span className="inline-flex items-center gap-1.5"><SocialIcon name={x.key} className="size-4" />{x.label}</span>} value={s[x.key] || ''} onChange={up(x.key)} placeholder={x.placeholder} error={s[x.key] && !safeHref(s[x.key]) ? 'Link must start with https://' : undefined} />
            ))}
            <p className="text-sm text-ink-subtle sm:col-span-2">Only networks with a link are shown in the footer. Leave a field empty to hide that icon.</p>
          </div></Card>
        </div>
      </div>
    </form>
  )
}
