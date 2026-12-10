# Code review & verification report

Date: December 2026. Scope: the whole project (React frontend, PHP API, MySQL schema and seed).

## How it was verified

| Check | Method | Result |
|---|---|---|
| Frontend compiles | `npm run build` (Vite 6), demo and live builds | Pass. Storefront JS about 53 KB gzip plus 60 KB vendor; admin is split into its own chunks |
| Database | `schema.sql` → `seed.sql` → `demo-data.sql` imported into **MariaDB 10.11** | All 19 tables created; 15 products and 27 variants; Bangla text stored correctly as utf8mb4 |
| PHP API | `php -l` on every file, then **67 HTTP requests** against the real database (`scripts/api-smoke-test.mjs`) | 67/67 pass |
| Live build in a browser | React built with `VITE_API_URL=/api` and served in the same layout as cPanel (`public_html/` + `api/` + `uploads/`), driven by Playwright | Order placed from the storefront appears in admin; all 15 admin screens load; 0 console errors; 0 PHP warnings |
| Demo build in a browser | Playwright against `vite preview` | Purchase flow, stock deduction (64→63), cancel restores stock (64), PO receive clears low stock |
| Contrast | Measured with the WCAG formula | Two failures found and fixed (see below) |

### What the API test covers
Catalog filters and search (Bangla), 404s, coupon validation, guest order with coupon, invalid phone rejected, ordering more than stock rejected (409), order tracking with a wrong phone rejected, registration linking an earlier guest order, addresses, wishlist, review submit, customer blocked from admin (403), anonymous blocked (401), wrong password (401), every admin list endpoint, stock deducted on order, **stock restored on cancel**, payment status, manual stock adjustment, product create/update/delete with variants, supplier create, PO create → ordered → **received (stock +20)**, **double receive blocked**, review approval → shows on home page, coupon create, settings save, image upload served from `/uploads`, **PHP file disguised as PNG rejected**.

## Bugs found and fixed in this review

| # | Severity | Issue | Fix |
|---|---|---|---|
| 1 | High | Creating a purchase order without a `status` field crashed with a 500 (`status` cannot be null) | `save_po` now defaults to `draft`; missing dates no longer raise warnings |
| 2 | Medium | Home page showed hard-coded "customer testimonials" that would appear on the live site as if real | Replaced with real approved reviews from the database (`GET /reviews/latest`); the section hides itself when there are none. Production seed starts with 0 ratings, 0 sold, no reviews |
| 3 | Medium | `ink-subtle` text colour was 4.37:1 on white and 3.98:1 on the page background (fails WCAG AA) | `#6F7C72` → `#5F6C62` (5.5:1 / 5.0:1) |
| 4 | Medium | Focus ring (leaf green) was 2.77:1 against white (fails the 3:1 rule for UI components) | Ring is now `#2E7D23` (5.1:1); dark-green sections use `#B0D8A6` via `.on-dark` |
| 5 | Low | PHP warning "Undefined array key compare_price" when a variant had no compare price | Uses `?? 0` |
| 6 | Low | No way to find "change password" from the admin panel (the seeded admin password is public in the repo) | Admin header name now links to Profile & password |
| 7 | Low | No sitemap | Dynamic `/sitemap.xml` from MySQL on cPanel; static copy for the Vercel preview |
| 8 | Low | "Ships today if ordered before 2 pm" claim on product pages had no basis | Removed; shows plain stock status |
| 9 | Medium | (Found while adding order delete) a first draft returned stock for **every** deleted order, including delivered ones, which would have inflated stock | Stock goes back only for orders that never left the warehouse (pending, confirmed, processing) and weren't already restocked |

Fixed earlier in the build: a stock-movement bug in demo mode (opening stock read after it was deleted), an invalid `<dl>` structure, the mobile menu sliding in from the wrong side, and a non-hook named `useAddress`.

## Admin delete rules

Added in December 2026 with the eye (quick view) and delete buttons on Orders, Products and Customers. The same rules run in the PHP API and in demo mode.

| Delete | Who | What happens | Verified |
|---|---|---|---|
| Order | Admin only | Order, items and status history removed. Stock returns only if the order hadn't shipped. A coupon's use count goes down by one | MariaDB: pending 4→5, shipped 80→80, delivered 18→18, coupon 3→2, manager 403, missing 404 |
| Customer | Admin only | Account, addresses and wishlist removed. **Orders are kept** (unlinked) so sales reports stay correct; their reviews stay without a name link | MariaDB: 3 orders kept; staff/admin accounts can't be deleted through this route (404) |
| Product | Manager and admin | Removed with its weights and history. Products with orders are blocked (409); the dialog offers **Make inactive instead** | Browser and MariaDB |

Staff see the eye button but no delete buttons. Cancelling an order is still the better choice when you want to keep a record.

## Security review

**Good:**
- Every query uses PDO prepared statements; no string-built SQL with user input.
- Prices, discounts and delivery fees are recalculated on the server from the database. The browser's numbers are ignored.
- Stock is locked with `SELECT … FOR UPDATE` inside a transaction, so two buyers can't both get the last pack.
- Role check on every admin route (staff < manager < admin); an admin can't remove their own access.
- Passwords use `password_hash` (bcrypt). Tokens are HMAC-SHA256 signed and compared with `hash_equals`.
- Uploads: real MIME type checked with `finfo` (JPG/PNG/WebP only), the saved extension comes from the detected type rather than the uploaded file name, random names, 3 MB limit, and `uploads/.htaccess` blocks PHP execution.
- `config.php`, `lib/` and `routes/` are blocked from direct web access.
- Login rate limit: 10 failures per IP per 15 minutes.

**Known limitations (acceptable for v1, worth knowing):**
- **Tokens can't be revoked individually.** A stolen token works until it expires (30 days). Changing a password does not log out other devices. To log everyone out, change `jwt_secret` in `config.php`. *Improvement:* store a `token_version` per user.
- **Login rate limit is per IP.** Many Bangladeshi mobile users share carrier IPs, so a busy period could lock out real users for 15 minutes. Watch for complaints; switch to per-account limiting if needed.
- **The token is stored in localStorage**, so an XSS bug would expose it. React escapes output and there is no `dangerouslySetInnerHTML` with user content, but keep it that way.
- **Demo mode stores demo passwords in plain text in the browser.** This is by design (demo only); it never touches the live database.
- **No CSRF token** is needed, because auth uses a bearer header rather than cookies.

## Code quality notes

- **One interface, two adapters** (`mockApi` / `httpApi`) keeps the UI ignorant of where data comes from. Business rules (shipping, coupons, phone, order number) are written twice, in `src/services/shared.js` and `server/api/lib/core.php`. **If you change a rule, change both.**
- `src/data/seed.js` is the single source for the demo data **and** `database/seed.sql` (`scripts/generate-sql.mjs`), so they can't drift apart.
- No automated test suite runs in CI yet. `scripts/api-smoke-test.mjs` is a solid start; wire it into GitHub Actions with a MariaDB service container when the project gets a repo.
- SEO: the site is a client-rendered SPA. Google indexes it, but Facebook/WhatsApp link previews show the default OG image for every product. Add PHP meta pre-rendering for `/product/*` if per-product previews matter (PRD roadmap v1.2).
