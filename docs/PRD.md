# Barakah Global Mart: Product Requirements Document

**Product:** Online store for dates (খেজুর) only, deshi and imported
**Brand:** Barakah Global Mart, "Shop Halal, Live Blessed"
**Business address:** Genda, Savar, Dhaka · +880 1958-353805
**Version:** 1.0 · December 2026
**Stack:** React 18 (Vite) frontend · PHP 8.1 REST API · MySQL / MariaDB, all on your own cPanel hosting

---

## 1. Why this exists

Buying good dates in Bangladesh is a trust problem. Shoppers can't tell Ajwa from a lookalike, old stock from a new shipment, or a fair price from a Ramadan markup. Barakah Global Mart sells **only dates** and makes the differences visible: origin, grade, texture, sweetness, weight and price per kg, shown the same way on every product.

### Goals

| # | Goal | How we measure it |
|---|------|-------------------|
| G1 | A shopper can find the right date for their need (gift, Ramadan iftar, daily, budget) in under a minute | Search/filter → product view rate, time to add-to-cart |
| G2 | Checkout works on a cheap Android phone over 3G, with cash on delivery | Checkout completion rate; mobile LCP < 2.5s |
| G3 | The owner can run the whole business from one admin panel: orders, stock, suppliers, purchase orders | No spreadsheet needed for stock; low-stock items reordered before they hit zero |
| G4 | All data, images and files stay on the owner's own hosting | No third-party database or image CDN |
| G5 | Rank for Bangla date searches ("আজওয়া খেজুর দাম", "মেডজুল খেজুর") | Indexed product pages, rich results (price, rating) |

### Non-goals (v1)
- Selling anything other than dates (the data model and copy are built around dates).
- Multi-vendor marketplace.
- Automated bKash/Nagad payment gateway. v1 uses Send Money plus a transaction ID, which the admin verifies (see Roadmap).
- Courier API integration (Pathao/Steadfast). v1 tracks status manually.

---

## 2. Users

| Persona | Who | What they need |
|---|---|---|
| **Ramadan buyer** | Family shopper, 30–50, buys 2–5 kg before Ramadan, mostly on mobile | Compare price per kg, COD, fast Dhaka delivery, trust signals |
| **Gift buyer** | Buys for Eid, weddings, corporate gifts | Gift boxes, good photos, delivery outside Dhaka |
| **Health-conscious regular** | Eats dates daily, reorders monthly | Saved addresses, order history, reorder in two taps |
| **Store owner / admin** | Runs the business | Dashboard, orders, stock, suppliers, reports |
| **Manager** | Handles day-to-day stock and purchasing | Inventory, POs, suppliers, coupons (no access to staff or settings) |
| **Staff** | Packs and confirms orders | Orders, customers, reviews only |

---

## 3. Catalog model (what makes dates different)

Every product carries the same attributes, so filters and comparisons work:

| Attribute | Values | Shown as |
|---|---|---|
| **Category** | Madinah Special · Saudi Premium · Medjool & Jumbo · International (Iran/Iraq/Africa) · Deshi · Gift Box | Category rail, filters, URL `/category/:slug` |
| **Origin** | Saudi Arabia, Jordan, Iran, Iraq, Tunisia, Algeria, UAE, Bangladesh, etc. + city | Flag/country chip |
| **Grade** | Premium · Standard · Economy | Badge |
| **Texture** | Soft · Semi-dry · Dry | **Texture spectrum** (signature UI element) |
| **Sweetness** | 1–5 | Sweetness meter |
| **Size** | Small · Medium · Large · Jumbo | Chip |
| **Variants** | Weight options (250 g, 500 g, 1 kg, 5 kg, box), each with its own SKU, price, compare price, cost price, stock and reorder level | Weight radio cards with price per kg |

Seeded catalog: 15 varieties (Ajwa, Medjool, Mabroom, Sukkari, Safawi, Kalmi, Mariam, Mazafati, Zahidi, Deglet Noor, Khalas, Segai, Ambar, Deshi, Gift Box) across 6 categories, 27 variants.

---

## 4. Features

### 4.1 Storefront

| Page | Route | Key requirements |
|---|---|---|
| Home | `/` | Hero with one orchestrated entrance animation; trust strip (COD, Dhaka 24–48h, halal, return policy); category rail; **texture spectrum picker** (soft/semi/dry → filtered products); bestsellers; gift box banner; shop by origin; brand promises; real approved customer reviews (hidden when there are none); FAQ with FAQPage schema |
| Shop / category | `/shop`, `/category/:slug` | Filters: category, texture, origin, grade, price range. Sort: popular, newest, price ↑↓, rating. Filters live in the URL (shareable, back button works). Active filter chips. Mobile filter drawer. Load more |
| Search | header combobox | Live suggestions after 2 characters, keyboard navigation (↑ ↓ Enter Esc), searches Bangla and English names |
| Product details | `/product/:slug` | Gallery (swipe on mobile, hover zoom on desktop); badges; rating; price with compare price and **price per kg**; weight radio cards; live stock message (in stock / "only X left" / out of stock); quantity stepper; Add to cart + Buy now; delivery and return info; taste profile (texture + sweetness); share; tabs for description, benefits and reviews (+ write a review); related products; sticky mobile CTA; Product + BreadcrumbList JSON-LD |
| Cart | `/cart` + slide-out drawer | Quantity edit, remove, free-shipping progress bar (free at ৳3,000) |
| Checkout | `/checkout` | **Guest checkout**; saved addresses for logged-in users; inside/outside Dhaka zone (৳70 / ৳130); payment: COD, bKash, Nagad (Send Money instructions + TrxID field); coupon; inline field errors in Bangla; BD phone validation (01[3-9]XXXXXXXX) |
| Order success | `/order-success/:number` | Order number, summary, next steps, WhatsApp link |
| Track order | `/track-order` | Order number + phone → status timeline |
| Static | `/about`, `/contact`, `/faq`, `/page/:slug` | About, contact form, FAQ, delivery / return / privacy / terms |
| Floating WhatsApp | all pages | Opens chat with the store number |

### 4.2 Customer dashboard (`/account`)

- Login with email **or** phone; registration (a guest who ordered with the same phone gets their past orders linked automatically)
- Overview: recent orders, quick links
- Orders list, then order detail with status timeline and a printable invoice
- Saved addresses (add/edit/delete/default)
- Wishlist (syncs from local storage on login)
- Profile and password change

### 4.3 Admin panel (`/admin`)

**Role access:** Staff < Manager < Admin.

| Module | Role | Functions |
|---|---|---|
| **Dashboard** | Staff+ | Low/out-of-stock alert bar; revenue, orders, pending, customers, gross profit (30 days); 30-day sales chart; orders by status; recent orders; low-stock list → "Create PO"; top products |
| **Orders** | Staff+ | Status tabs with counts; search; date filter; CSV export; detail page with status update (pending → confirmed → processing → shipped → delivered / cancelled / returned) and a note; payment status toggle; status history; printable invoice. **Cancel/return restores stock exactly once** |
| **Customers** | Staff+ | List with order count and lifetime value; detail with orders and addresses |
| **Products** | Manager+ | List with stock status; create/edit: basic info, images (upload, reorder, remove), variants table (SKU, price, compare, cost, stock, reorder level), SEO title/description, visibility, featured, badge, taste profile. Variants that have sales are deactivated rather than deleted |
| **Categories** | Manager+ | CRUD, sort order, image, active toggle |
| **Inventory / Stock** | Manager+ | Stock-level table (filter: all/low/out), value at cost; **stock adjustment** (purchase, return, damage, correction, with a reason); **stock movement ledger** (every change: type, qty, balance after, reference, user) |
| **Low-stock alerts** | Staff+ | Per-variant reorder level; shown in sidebar badge, dashboard alert and inventory filter |
| **Purchase orders** | Manager+ | Create PO (auto-filled with low-stock items), supplier, expected date, shipping cost. Statuses: draft → ordered → **received** (adds stock, updates cost price, writes movements) / cancelled. Received POs are locked |
| **Suppliers** | Manager+ | CRUD: company, contact, phone, email, country, varieties supplied, active |
| **Coupons** | Manager+ | Percent or fixed; min order; max discount; usage limit; start/end dates; active |
| **Reviews** | Staff+ | Approve/reject/delete. Product rating recalculates automatically |
| **Reports** | Manager+ | Date range: revenue, orders, AOV, gross profit, sales by day, by product, by category, by payment method; CSV export |
| **Settings** | Admin | Store info, delivery fees and free-shipping threshold, bKash/Nagad numbers, low-stock default |
| **Staff & roles** | Admin | Create staff/manager/admin accounts; disable; an admin cannot remove their own access |

---

## 5. Business rules

| Rule | Value |
|---|---|
| Delivery fee | Inside Dhaka ৳70 · Outside ৳130 · **Free when subtotal minus discount ≥ ৳3,000** (all editable in Settings) |
| Order number | `BGM-YYMM-####` (e.g. BGM-2612-1047) |
| Stock | Deducted when the order is placed (row-locked in a DB transaction so two buyers can't buy the last pack). Restored on cancel/return, once |
| Coupon | Checked again on the server at order time (dates, min order, usage limit) |
| Phone | Normalised to `01XXXXXXXXX`; must match `^01[3-9]\d{8}$` |
| Prices | Always read from the database at order time. The browser's prices are never trusted |
| Login protection | 10 failed attempts per IP per 15 minutes |

---

## 6. Architecture

```
Browser (React SPA)
   │  same domain: barakahglobalmart.com
   ├── /            → public_html/index.html + assets (built React)
   ├── /api/*       → public_html/api/index.php (PHP REST API)
   ├── /uploads/*   → public_html/uploads (product images you upload; PHP execution blocked)
   └── /sitemap.xml → generated by PHP from the products table
                         │
                     MySQL (cPanel)
```

- **Two data modes, one codebase.** If `VITE_API_URL` is not set at build time, the site runs in **demo mode**: data lives in the browser (localStorage), which is ideal for the Vercel preview. With `VITE_API_URL=/api` it talks to PHP + MySQL. Both adapters expose the same functions and return the same shapes.
- **Auth:** HMAC-signed bearer token (HS256), 30-day expiry, `password_hash()` bcrypt.
- **Uploads:** checked with `finfo` (real MIME type, not the extension), jpg/png/webp only, 3 MB max, random file names, saved under `uploads/YYYY/MM/`.

### Data model (19 tables)

`users` · `login_attempts` · `addresses` · `categories` · `products` · `product_variants` · `suppliers` · `purchase_orders` · `purchase_order_items` · `stock_movements` · `orders` · `order_items` (price/name snapshot) · `order_status_history` · `coupons` · `reviews` · `wishlists` · `settings` · `newsletter_subscribers` · `contact_messages`

Full DDL: `database/schema.sql`.

### API (summary)

| Area | Endpoints |
|---|---|
| Public | `GET /products` (filters, sort, paging) · `GET /products/{slug}` · `GET /categories` · `GET /settings` · `GET /reviews/latest` · `POST /coupons/validate` · `POST /orders` · `GET /orders/track` · `POST /reviews` · `POST /newsletter` · `POST /contact` · `GET /sitemap.xml` |
| Auth | `POST /auth/login` · `POST /auth/register` · `GET /auth/me` · `PUT /auth/profile` |
| Customer | `GET /my/orders[/{id}]` · `GET/POST/PUT/DELETE /my/addresses` · `GET /my/wishlist` · `POST /my/wishlist/toggle` |
| Admin | `GET /admin/dashboard` · `GET /admin/reports` · `GET/PUT /admin/settings` · `POST /admin/upload` · `GET /admin/inventory` · `POST /admin/inventory/adjust` · `GET /admin/inventory/movements` · orders (`/status`, `/payment`) · customers · products · purchase-orders (`/status`, `/receive`) · generic CRUD for categories, suppliers, coupons, reviews, users |

---

## 7. Non-functional requirements

| Area | Requirement | Status |
|---|---|---|
| Performance | Admin and account code split from the storefront; hero image preloaded; WebP images with width/height; self-hosted Bangla font (no Google Fonts call) | Built |
| Accessibility | WCAG 2.1 AA contrast, visible focus, 44px touch targets, keyboard-operable search/menus/modals, `prefers-reduced-motion` respected, `lang="bn"` | See DESIGN-SYSTEM.md §6 |
| Security | Prepared statements everywhere; role checks on every admin route; config and lib folders blocked by `.htaccess`; no PHP execution in uploads; HTTPS redirect; security headers; login rate limit | Built |
| Language | Storefront in Bangla; admin labels in English (easier for staff to match with SKUs and reports), order statuses in Bangla | Built |
| Dark mode | Full light/dark token set, user toggle, remembered | Built |
| Browser support | Last 2 versions of Chrome/Android, Safari/iOS, Firefox, Edge | |

---

## 8. SEO

- Clean URLs: `/product/ajwa-dates-madinah`, `/category/madinah-special`
- Per-page `<title>`, meta description, canonical, Open Graph image
- `noindex` on cart, checkout, account, admin
- JSON-LD: `Store` (address, phone), `WebSite` + `SearchAction`, `Product` + `AggregateOffer` (+ `AggregateRating` only once real reviews exist), `BreadcrumbList`, `FAQPage`
- `robots.txt`, `sitemap.xml` (dynamic on cPanel, so new products appear automatically)
- Bangla-first copy with English variety names (people search both ways)

> **Note on the React SPA:** Google renders JavaScript and indexes these pages, but other crawlers (Facebook link previews, some search engines) only see `index.html`. If share previews per product matter later, add PHP pre-rendering of meta tags for `/product/*` (Roadmap).

---

## 9. Roadmap

| Phase | Items |
|---|---|
| **v1.1** | bKash/Nagad payment gateway (merchant API); SMS order confirmation (BD SMS gateway); courier integration (Steadfast/Pathao) with tracking number |
| **v1.2** | Per-product share previews (PHP meta pre-render); abandoned-cart reminders; "notify me when back in stock" |
| **v1.3** | Subscription / monthly refill; bulk / corporate gift orders with quote form; multi-warehouse stock |

---

## 10. Content the owner must confirm before launch

Placeholder copy was written so the site looks complete. **Check each item; change or remove anything that isn't true for your business:**

1. **Lot numbers on every pack** (Home "promises", FAQ). Remove if packs don't carry them.
2. **Hand-sorted before packing at a Genda packing centre** (Home hero, promises, About, FAQ).
3. **Deshi dates sourced directly from Bangladeshi farmers** (About page).
4. **The About story** ("we were cheated buying Ramadan dates ourselves…").
5. **Dhaka delivery in 24–48 hours** (hero, trust strip, delivery policy).
6. **Email `info@barakahglobalmart.com`** and the domain `barakahglobalmart.com` (robots.txt, sitemap, config).
7. **All prices, stock quantities and cost prices** in the seed data.
8. **Suppliers, coupons, customers, orders and purchase orders** start empty (December 2026). Add your real suppliers and any coupons from the admin panel.
9. **Sample reviews** exist only in the demo and in `demo-data.sql`; the live seed has none.
10. **Return policy, privacy policy, terms**: have these reviewed.
11. **Product photos**: AI-generated illustrative images. Replace them with photos of your actual stock before launch (Admin → Products → Images).
