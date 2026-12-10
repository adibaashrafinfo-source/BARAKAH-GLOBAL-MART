# Barakah Global Mart: Online date store

**Shop Halal, Live Blessed** · Genda, Savar, Dhaka · +880 1958-353805

A complete e-commerce site for dates (খেজুর), deshi and imported, with a customer dashboard and a full admin panel: orders, products, inventory, low-stock alerts, suppliers, purchase orders, coupons, reviews, reports and staff roles.

| | |
|---|---|
| Frontend | React 18 · Vite 6 · Tailwind CSS 4 · React Router · self-hosted Anek Bangla font |
| Backend | PHP 8.1+ REST API (no framework; runs on any cPanel host) |
| Database | MySQL 5.7+ / MariaDB 10.3+ on your own hosting |
| Images | Stored on your hosting (`public_html/uploads`) |

## Quick start

```bash
npm install
```

```bash
npm run dev
```

Without `VITE_API_URL` the site runs in **demo mode**, with data in the browser. Demo logins: `admin@barakahglobalmart.com` / `admin123`, `manager@barakahglobalmart.com` / `manager123`. To see the customer side, register a new account. Orders, customers, coupons, suppliers and purchase orders start empty.

## Folders

```
src/            React app
  pages/        Storefront and customer account
  admin/        Admin panel (sales, inventory)
  components/   UI kit, layout, product cards
  services/     api.js chooses mockApi (demo) or httpApi (live PHP)
  data/seed.js  Catalog used by demo mode AND to generate seed.sql
server/api/     PHP REST API → upload to public_html/api
server/uploads/ → public_html/uploads
database/       schema.sql, seed.sql (production), demo-data.sql (sample reviews, testing only), clear-sales-data.sql (empties orders, customers, coupons, POs, suppliers), update-remove-jashore.sql (renames the deshi dates product on an existing live database)
scripts/        generate-sql.mjs, generate-sitemap.mjs, api-smoke-test.mjs
docs/           PRD, design system, deployment guide (বাংলা), code review
```

## Documents

- [docs/PRD.md](docs/PRD.md): product requirements, features, business rules, data model, API, roadmap, **content to verify before launch**
- [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md): tokens, components, screen specs, accessibility checklist
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Vercel preview and cPanel go-live, step by step (বাংলায়)
- [docs/CPANEL-GITHUB-DEPLOY.md](docs/CPANEL-GITHUB-DEPLOY.md): MySQL setup and automatic GitHub → FTP deploys to cPanel, with step-by-step prompts for the Claude browser extension (বাংলায়)
- [docs/CODE-REVIEW.md](docs/CODE-REVIEW.md): what was tested, bugs fixed, security notes

## Live admin login (after importing seed.sql)

`admin@barakahglobalmart.com` / `Barakah@2026`. **Change this password right after the first login** (click your name at the top right of the admin panel).
