// Editable storefront content ("CMS"). Everything lives in the settings table; an empty value falls back to the
// default below, so the site always looks complete even before the owner edits anything.
export const CMS_DEFAULTS = {
  announcement: '৩,০০০ টাকার বেশি অর্ডারে সারা দেশে ফ্রি ডেলিভারি',
  announcement_link: '',
  topbar_phone_label: 'অর্ডার করতে কল',
  hero_image: '/images/hero.webp',
  hero_image_mobile: '/images/hero-sm.webp',
  hero_image_2: '', hero_image_3: '', hero_image_4: '', hero_image_5: '',          // more big slides (optional)
  // per-slide text for slides 2-5 (slide 1 uses the headline/text/buttons above); a slide with none of these shows only its picture
  hero_title_2: '', hero_text_2: '', hero_cta_label_2: '', hero_cta_link_2: '',
  hero_title_3: '', hero_text_3: '', hero_cta_label_3: '', hero_cta_link_3: '',
  hero_title_4: '', hero_text_4: '', hero_cta_label_4: '', hero_cta_link_4: '',
  hero_title_5: '', hero_text_5: '', hero_cta_label_5: '', hero_cta_link_5: '',
  hero_side_image: '/images/orchard.webp',                                           // small image beside the big slider
  hero_side_image_2: '', hero_side_image_3: '', hero_side_image_4: '', hero_side_image_5: '',
  hero_side_link: '/shop',
  hero_show_text: '1',                                                                // '0' = banners carry their own text
  hero_eyebrow: 'Shop Halal, Live Blessed',
  hero_title: 'খাঁটি খেজুর, ঘরে বসেই অর্ডার করুন',
  hero_text: '১৫ জাতের দেশি ও বিদেশি খেজুর, হাতে বাছাই করে ফুড-গ্রেড প্যাকে। ঢাকায় ২৪–৪৮ ঘণ্টায়, সারা দেশে ক্যাশ অন ডেলিভারি।',
  hero_cta1_label: 'খেজুর বেছে নিন',
  hero_cta1_link: '/shop',
  hero_cta2_label: 'গিফট বক্স দেখুন',
  hero_cta2_link: '/category/gift-box',
  footer_about: 'বাছাই করা দেশি ও বিদেশি খেজুর, যত্নে প্যাক করে আপনার দরজায়।',
  footer_news_title: 'নতুন লট ও অফারের খবর',
  footer_news_text: 'নতুন চালান এলে ও রমজান অফার শুরু হলে ইমেইলে জানাবো। মাসে ২টির বেশি নয়।',
  footer_copyright: 'Barakah Global Mart. Shop Halal, Live Blessed.',
  footer_credit_prefix: 'Design by:',
  footer_credit_text: 'AbrarIT',
  footer_credit_link: 'https://www.abrarit.com',   // editable in Admin → Website content
}

export const SOCIALS = [
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourpage' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourpage' },
  { key: 'twitter', label: 'X (Twitter)', placeholder: 'https://x.com/yourpage' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/yourpage' },
]

/** Settings merged over the defaults (blank = default). */
export function cms(settings = {}) {
  const out = {}
  for (const k of Object.keys(CMS_DEFAULTS)) { const v = settings[k]; out[k] = v == null || String(v).trim() === '' ? CMS_DEFAULTS[k] : String(v).trim() }
  if (!String(settings.hero_image_mobile || '').trim() && String(settings.hero_image || '').trim()) out.hero_image_mobile = out.hero_image   // one custom image serves both sizes
  return out
}

/** Home hero slides. Slide 1 uses the main headline/text/buttons; slides 2-5 use their own (a slide with no text shows just its picture). */
export function heroSlides(c, showFirstText = true) {
  const main = []
  ;['hero_image', 'hero_image_2', 'hero_image_3', 'hero_image_4', 'hero_image_5'].forEach((k, i) => {
    if (!c[k]) return
    const n = i + 1
    const copy = n === 1
      ? (showFirstText ? { eyebrow: c.hero_eyebrow, title: c.hero_title, text: c.hero_text, buttons: [[c.hero_cta1_label, c.hero_cta1_link, true], [c.hero_cta2_label, c.hero_cta2_link, false]] } : null)
      : ((c['hero_title_' + n] || c['hero_text_' + n] || c['hero_cta_label_' + n])
        ? { title: c['hero_title_' + n], text: c['hero_text_' + n], buttons: [[c['hero_cta_label_' + n], c['hero_cta_link_' + n], true]] } : null)
    main.push({ src: c[k], copy })
  })
  const side = ['hero_side_image', 'hero_side_image_2', 'hero_side_image_3', 'hero_side_image_4', 'hero_side_image_5'].map((k) => c[k]).filter(Boolean)
  return { main, side }
}

/** Only http(s) and site-relative links are rendered; anything else (javascript:, data:) is dropped. */
export function safeHref(v) { const s = String(v || '').trim(); return /^(https?:\/\/|\/(?!\/))/i.test(s) ? s : '' }
export const isExternal = (href) => /^https?:\/\//i.test(href)

/** Social links that have a valid URL, in display order. */
export function socialLinks(settings = {}) { return SOCIALS.map((s) => ({ ...s, href: safeHref(settings[s.key]) })).filter((s) => s.href) }
