# Barakah Global Mart: Design System & Handoff

Source of truth: `src/styles/index.css` (tokens) and `src/components/ui.jsx` (components).
Screens use **semantic** utilities (`bg-surface`, `text-ink`, `border-line`, `bg-primary`). Raw hex values appear only in the token file.

---

## 1. Direction

**Concept: "From the orchard to the open hand."** The brand greens from the logo carry the structure (header, buttons, admin chrome). Ajwa-skin browns and ripe-Sukkari gold are reserved for the product itself: badges, price highlights and the gift range. The page background is "palm ash" (`#F3F5EF`), a greenish off-white, which keeps it out of the generic cream-and-serif look.

**One bold element:** the **texture spectrum**, a horizontal soft → semi-dry → dry scale. It appears on the Home page as a picker and on every product page as the taste profile, next to the sweetness meter. Dates are bought by texture, and no Bangladeshi date shop shows it. Everything around it stays quiet.

**Motion:** a page-load hero entrance (`hero-rise`) plus restrained scroll motion (`src/components/motion.js`). Only `transform`, `opacity` and `clip-path` are animated (GPU-friendly, no layout shift). One easing curve everywhere, `--ease-premium: cubic-bezier(.16,1,.3,1)`, with durations of 0.7–1.4s.

| Effect | Where | Spec |
|---|---|---|
| Hero parallax | Home hero | Image drifts at 0.3× scroll speed (scale 1.06 hides edges); copy moves 0.12× and fades to 40% by the hero's end. rAF-throttled, passive listener |
| Reveal (`data-reveal`) | Section heads, text blocks, FAQ | Opacity 0→1, rise 18px, fires when the element's top crosses 88% of the viewport. Plays once |
| Stagger (`data-reveal="stagger"`) | Product grids, categories, trust strip, origins, promises, reviews, product page thumbnails and buy box | Children rise 22px, 70ms apart (capped at 8 steps). The texture panel restaggers when the user changes texture |
| Image unveil (`data-reveal="image"`) | Gift banner, orchard photo, product page main photo | Frame opens from a 7% inset to full while the photo settles from scale 1.1 to 1 |
| Spectrum draw (`data-reveal="bar"`) | Texture spectrum bar | Draws left to right over 1.4s |
| Header elevation | Sticky header | `shadow-2` after 8px of scroll |
| Product page | Tabs, related products, mobile buy bar | Tab panels fade up 8px when switched (`tab-in`); the mobile buy bar slides up once on load (`cta-up`) |

Hidden states apply only under `html.motion-ok`, set in `index.html` when IntersectionObserver exists and the user has **not** asked for reduced motion. Reduced-motion users, print and old browsers see everything, static. After each entrance (2.2s) the styles step aside with `revert-layer`, so hover effects work normally. Account screens have no scroll motion, to keep them fast.

**Admin dashboard motion** plays once on load and never on scroll: cards rise in sequence (`dash-in`, 60ms apart via `--i`), numbers count up (easeOutQuart, 0.9s), sparklines draw, the status donut sweeps open, and chart bars grow from the baseline (`bar-grow`, 18ms apart). The banner's gold rings drift slowly (`dash-orbit`, 40s). All of it is off under reduced motion, where numbers show their final value at once.

**Admin sidebar** collapses to a 76px icon rail with the toggle beside the page title (`aria-expanded`, `aria-controls`). The choice is saved in `localStorage` (`bgm_admin_sidebar`). In the rail, each icon shows its name in a tooltip on hover and keyboard focus, and count badges become dots. On phones the sidebar is always the full drawer.

---

## 2. Tokens

### 2.1 Colour: primitives

| Token | Hex | Use |
|---|---|---|
| `brand-50` | `#EEF6EC` | Tinted backgrounds, success badges |
| `brand-100` | `#D7EBD2` | Text on dark green, selection |
| `brand-200` | `#B0D8A6` | Focus ring on dark sections |
| `brand-500` **Leaf** | `#52B020` | Logo "Global Mart" green. **Decorative only** (2.8:1 on white): progress fills, chart bars, icons beside text |
| `brand-600` | `#2E7D23` | Primary in dark mode, focus ring (light) |
| `brand-800` **Barakah** | `#1B5E20` | Primary buttons, links, header accents |
| `brand-900` / `950` | `#123F16` / `#0B2A0E` | Announcement bar, hero, footer, admin sidebar |
| `date-50…900` | `#F8F1EC` → `#331709` | Product badges ("Ramadan special"), gift range |
| `gold-500` | `#C8902E` | Stars, decorative accents (2.8:1, not for text) |
| `gold-700` | `#8A5A12` | Gold **text** (5.9:1) |
| `danger-600` / `warning-700` / `info-700` | `#B42318` / `#B54708` / `#175CD3` | Feedback |

### 2.2 Colour: semantic (light / dark)

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FFFFFF` | `#0D1810` |
| `--surface` | `#FFFFFF` | `#132016` |
| `--surface-2` (palm ash) | `#F3F5EF` | `#19291D` |
| `--surface-3` | `#E8EDE2` | `#213426` |
| `--line` / `--line-strong` | `#E1E6DC` / `#C9D2C3` | `#2A3D2E` / `#3A5240` |
| `--ink` | `#182A1C` | `#E9F0E6` |
| `--ink-muted` | `#56645A` | `#B0BFB3` |
| `--ink-subtle` | `#5F6C62` | `#94A598` |
| `--primary` / `--primary-hover` | `#1B5E20` / `#123F16` | `#2E7D23` / `#236B1F` |
| `--link` | `#1B5E20` | `#8FD17A` |
| `--focus` | `#2E7D23` (`.on-dark` sections: `#B0D8A6`) | `#8FD17A` |

### 2.3 Typography

- **Family:** Anek Bangla Variable (self-hosted via `@fontsource-variable`). One family for Bangla and Latin; hierarchy comes from weight (400 / 500 / 600 / 700) and size, not from a second typeface.
- **Body:** 16px, line-height **1.7** (Bangla conjuncts and matras need the extra room); headings 1.15–1.25.
- **Scale:** `xs` 12 · `sm` 14 · `base` 16 · `lg` 18 · `xl` 20 · `2xl` 24 · `3xl` 30 · `4xl` 38 · `5xl` 48 · `6xl` 60 (px).
- Headings use `text-wrap: balance`, paragraphs `pretty`. Line length is capped at about 70ch for long copy.
- Numbers in the storefront use Bangla digits (`bnDigits`); the admin uses Latin digits for SKUs and reports.

### 2.4 Spacing, layout, radius, elevation

- **Spacing:** Tailwind 4px scale. Section rhythm is `py-16 md:py-24`; cards are padded 20–24px.
- **Container:** `.container-x` = max 1280px, 16px gutters (24px from `md`).
- **Breakpoints:** `xs` 420 · `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.
- **Radius hierarchy** (control < card < media): `sm` 6 (inputs, chips) · `md` 10 (buttons, small cards) · `lg` 16 (cards) · `xl` 24 (hero media, banners) · `full` (pills, icon buttons).
- **Elevation:** green-tinted, never grey. `shadow-1` hairline · `shadow-2` cards on hover and popovers · `shadow-3` modals and drawers.

---

## 3. Components (`src/components/ui.jsx`)

| Component | Variants / props | States |
|---|---|---|
| **Button** | `primary` · `secondary` (outline) · `ghost` · `danger` · `gold` · `white` (on dark); sizes `sm` 36px · `md` 44px · `lg` 52px | default, hover (darker), focus-visible (3px ring, 2px offset), active (scale .98), disabled (50% opacity, no pointer), **loading** (spinner, `aria-busy`, disabled) |
| **IconButton** | `label` (required → `aria-label`) | 44×44 hit area; same states |
| **Input / Select / Textarea** (`Field`) | `label`, `hint`, `error`, `required` | default, hover border, focus (primary border + leaf halo), **error** (red border, message linked with `aria-describedby`, `aria-invalid`), disabled |
| **Checkbox** | | checked, focus, disabled |
| **Badge** | `green` · `gold` · `brown` · `red` · `gray` · `blue` | static |
| **Alert** | `info` · `success` · `warning` · `error` | `role="alert"` for errors |
| **Modal** | `title`, `footer` | Focus is trapped, Esc closes, focus returns to the trigger, body scroll locked |
| **Toast** | success / error | Auto-dismisses after 3.8s, in a `role="status"` `aria-live="polite"` region |
| **Skeleton** | | Loading placeholder for cards, tables and the PDP |
| **EmptyState** | icon, title, text, action | Every list has one, and each tells the user what to do next |
| **Rating** | read-only display | Announced as one image with a label ("৫ এর মধ্যে X রেটিং") |
| **Price** | price, compare price, `perKg` | Sale price in primary; strikethrough compare price in ink-subtle |
| **QtyStepper** | min / max (max = stock) | − is disabled at min, + disabled at stock |
| **SweetnessMeter** | 1–5 | Has a text label, so meaning isn't carried by colour alone |
| **Texture spectrum** (`Home.jsx`, `ProductDetails.jsx`) | soft / semi / dry | The Home picker is an ARIA tablist with roving tabindex (arrow keys move between textures), and the hint updates in a polite live region. The active position is shown by a marker **and** the label |
| **ProductCard** (`product.jsx`) | | hover: stronger border and shadow plus a 4% image zoom; wishlist toggle (`aria-pressed`, labelled per product); quick add (cheapest in-stock variant); out of stock = dimmed image plus a text label |
| **Admin kit** (`admin/kit.jsx`) | StatCard, BarChart (SVG `role="img"` with a text summary: total, days, peak), DataTable, Pager, SearchInput, CrudPage | loading skeleton rows, empty state, error alert |

**Anti-patterns to avoid:** leaf green (`brand-500`) or `gold-500` as text on white; a new button colour per page; icon-only buttons without `label`; showing stock status by colour alone (always include the text).

---

## 4. Screen specs

### Home
1. **Announcement bar** (`brand-900`): free-delivery threshold · call number.
2. **Header** (64px mobile / 76px desktop, sticky): logo · search combobox (max 576px) · theme · account · wishlist · cart with count. Below it, the category nav (48px; on mobile it moves into the left drawer).
3. **Hero** (full-bleed photo, `brand-950` gradient from the bottom on mobile and from the left on desktop; min-height 560 / 600 / 640px at mobile / md / lg): headline, subline, two CTAs (Shop all · Gift box), 3 trust facts.
4. Trust strip (4 items) · category rail (horizontal scroll on mobile, snap) · **texture spectrum** (bar + 4-column product grid) · bestsellers (4-col / 2-col) · gift banner (`brand-900` split) · shop by origin · promises · reviews (only when approved reviews exist) · FAQ (max 768px, accordion).

### Product details
- Desktop: two columns, gallery 7/12 and buy box 5/12, with the buy box sticky at the top.
- Mobile: gallery (swipe, dots) → title → price → weight cards (2-col) → qty + CTAs. A **sticky bottom bar** (name/weight, total, Add to cart, Buy now) is always visible below `md`.
- Weight cards: label, price, price per kg; selected = 2px primary border + check; out of stock = disabled with a note.
- Stock message: "স্টকে আছে" (green) · "মাত্র Xটি বাকি" (warning, X ≤ reorder level) · "স্টক শেষ" (danger, CTA disabled).

### Checkout
- Single page, two columns (form 7/12, summary 5/12, summary sticky); on mobile the summary collapses above the button.
- Order: contact → address (zone radio cards showing the fee) → payment (radio cards; bKash/Nagad reveal Send Money steps and a TrxID field) → notes → coupon → **"অর্ডার কনফার্ম করুন"**.
- Errors: inline under each field, with focus moved to the first invalid field.

### Admin
- 256px sidebar (`brand-950`), grouped Overview / Sales / Catalog / Inventory / System, with count badges (pending orders, pending reviews, low stock). On mobile the sidebar becomes a drawer.
- Page: `PageHead` (title, subtitle, primary action on the right) → content cards on `surface-2`. Cards align to the top (`items-start`) so they don't stretch.

---

## 5. Handoff notes

- **Images:** product images are 1:1 WebP, 1024×1024 (cards display them at about 300px); hero 1536×1024 plus a 768×512 mobile variant (`hero-sm.webp`); OG image 1200×630 JPG. Admin uploads accept JPG/PNG/WebP up to 3 MB. Export product photos square, on a neutral background.
- **Icons:** lucide-react, 20px in UI and 16px inline, default 2px stroke, `aria-hidden` when next to text.
- **Logo:** `public/logo.webp` (full lockup) and `logo-mark.webp` (icon only) are for light surfaces, the invoice and structured data; `logo-mark.webp` is also the source for the icon. `logo-light.webp` and `logo-mark-light.webp` are the same artwork with the dark-green parts in `brand-50`, for dark surfaces: the dark theme, the footer and the admin sidebar (the light mark when it is collapsed). All four are transparent: never put a white box behind the logo. In code use `<Logo>`, which swaps files with the theme; add `onDark` on sections that are dark in both themes. Keep clear space equal to the cart icon's height.
- **Adding a colour:** add a primitive in `@theme`, map it to a semantic var in `:root` and `[data-theme=dark]`, run the contrast check in §6, and only then use it in a screen.

---

## 6. Accessibility checklist

Contrast was **measured with a script** (WCAG 2.1 relative luminance formula), not estimated.

| Pair | Ratio | Needs | Result |
|---|---|---|---|
| ink on white | 15.14 | 4.5 | Pass |
| ink-muted on white | 6.24 | 4.5 | Pass |
| ink-subtle on white | 5.51 | 4.5 | Pass (**fixed**: was 4.37 with `#6F7C72`) |
| ink-subtle on surface-2 | 5.02 | 4.5 | Pass (**fixed**: was 3.98) |
| white on brand-800 (primary button) | 7.87 | 4.5 | Pass |
| white on brand-600 (dark-mode primary) | 5.15 | 4.5 | Pass |
| gold-700 text on white | 5.91 | 4.5 | Pass |
| danger-600 on white | 6.57 | 4.5 | Pass |
| warning-700 on warning-50 | 5.20 | 4.5 | Pass |
| brand-100 on brand-900 (hero/footer text) | 9.55 | 4.5 | Pass |
| Dark: ink / ink-muted / ink-subtle / link on surface | 15.64 / 8.79 / 6.50 / 9.29 | 4.5 | Pass |
| Focus ring `#2E7D23` vs white | 5.15 | 3.0 | Pass (**fixed**: leaf `#52B020` was 2.77) |
| Focus ring `#B0D8A6` vs brand-950 (`.on-dark`) | > 10 | 3.0 | Pass |
| Leaf `#52B020` / gold-500 on white | 2.77 / 2.81 | n/a | Decorative only, never text |

### Checked in a real browser (Chromium via Playwright)
- Keyboard order on Home: skip link → call link → logo → search → theme → login → wishlist → cart → category nav. Logical, and every stop shows a visible 3px ring.
- Search combobox: arrow keys, Enter and Esc work.
- No console errors on Home, Shop, Product, Cart, Checkout, Account, and all 15 admin screens (demo and live builds).
- Full purchase flow at desktop size against the real PHP + MariaDB backend: add to cart → checkout → order success → order appears in admin. Home and Product pages checked at 390px.
- Layout checked by screenshot at 1366px and 390px (no horizontal scroll, no clipped text).

### Built to spec but not tested with assistive technology
- Screen reader announcements (NVDA/TalkBack/VoiceOver) were **not** tested. ARIA roles, labels and live regions are in place but should get a 15-minute pass on an Android phone with TalkBack.
- Modal focus trap, return focus and Esc are implemented in `Modal` but were not exercised in automated tests. Checkout moves focus to the first invalid field (implemented, not automated-tested).
- 200% zoom and Windows high-contrast mode were not tested.
- Touch targets: buttons and icon buttons are 44px minimum by spec; not measured on every element.
