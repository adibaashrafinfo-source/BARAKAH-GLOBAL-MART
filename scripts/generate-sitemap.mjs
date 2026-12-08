// Static sitemap for the Vercel preview. On cPanel /sitemap.xml is generated live by the PHP API from MySQL.
import { writeFileSync } from 'node:fs'
import { categories, products } from '../src/data/seed.js'
const site = (process.env.VITE_SITE_URL || 'https://barakahglobalmart.com').replace(/\/$/, '')
const urls = [['/', '1.0'], ['/shop', '0.9'], ['/about', '0.5'], ['/contact', '0.5'], ['/faq', '0.5'], ['/track-order', '0.3'],
  ...['delivery-policy', 'return-policy', 'privacy-policy', 'terms'].map((p) => [`/page/${p}`, '0.3']),
  ...categories.filter((c) => c.is_active).map((c) => [`/category/${c.slug}`, '0.8']),
  ...products.filter((p) => p.is_active).map((p) => [`/product/${p.slug}`, '0.9'])]
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `  <url><loc>${site}${u}</loc><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`)
console.log('public/sitemap.xml:', urls.length, 'urls')
