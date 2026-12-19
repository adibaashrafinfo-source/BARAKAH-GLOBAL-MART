# ডিপ্লয়মেন্ট গাইড: Vercel প্রিভিউ এবং cPanel লাইভ

এই প্রজেক্ট দুইভাবে চলে:

| মোড | কখন | ডেটা কোথায় থাকে |
|---|---|---|
| **ডেমো মোড** | Vercel প্রিভিউ, ক্লায়েন্টকে দেখানোর জন্য | ব্রাউজারের localStorage-এ। প্রতিটি ভিজিটরের আলাদা কপি, সার্ভারে কিছু সেভ হয় না |
| **লাইভ মোড** | আপনার cPanel হোস্টিং | আপনার MySQL ডাটাবেস + `public_html/uploads` ফোল্ডারে। কোনো থার্ড-পার্টি ডাটাবেস নেই |

বিল্ড করার সময় `VITE_API_URL` সেট করা থাকলে সাইট লাইভ মোডে চলে, না থাকলে ডেমো মোডে।

---

## ১. Vercel প্রিভিউ (ডেমো মোড)

1. প্রজেক্টটি GitHub-এ পুশ করুন। `.vercelignore` আগে থেকেই `server/`, `database/` আর `docs/` বাদ দেয়।
2. vercel.com → **Add New → Project** → রিপো বেছে নিন।
3. Framework: **Vite** (নিজে থেকেই ধরবে)। Build command `npm run build`, output `dist`।
4. **Environment Variables-এ `VITE_API_URL` দেবেন না।** দিলে সাইট ডেমো মোডে না চলে API খুঁজবে।
5. Deploy করুন। ডেমো লগইন:
   - অ্যাডমিন: `admin@barakahglobalmart.com` / `admin123`
   - ম্যানেজার: `manager@barakahglobalmart.com` / `manager123`
   - কাস্টমার: ডেমোতে কোনো কাস্টমার অ্যাকাউন্ট নেই। "নতুন অ্যাকাউন্ট" থেকে রেজিস্টার করে দেখুন
   - Admin → Settings → "Reset demo data" চাপলে সব আগের অবস্থায় ফিরে যায়।

> ডেমো পাসওয়ার্ডগুলো শুধু ব্রাউজারের ডেমোতে কাজ করে। লাইভ ডাটাবেসে এগুলো নেই।

---

## ২. cPanel-এ লাইভ সাইট (MySQL)

> **সহজ উপায়:** GitHub থেকে FTP দিয়ে অটো-ডিপ্লয় সেট করতে চাইলে [`CPANEL-GITHUB-DEPLOY.md`](CPANEL-GITHUB-DEPLOY.md) দেখুন। একবার সেট করলে push করলেই সাইট আপডেট হয়, নিজের কম্পিউটারে বিল্ড বা হাতে আপলোড করতে হয় না। নিচের ধাপগুলো হাতে আপলোড করার পদ্ধতি।

### যা লাগবে
- PHP **8.1 বা নতুন** (cPanel → *MultiPHP Manager*)। Extension: `pdo_mysql`, `fileinfo`, `mbstring` (সাধারণত চালু থাকে; না থাকলে *Select PHP Version → Extensions*)
- MySQL 5.7+ বা MariaDB 10.3+
- SSL (cPanel → *SSL/TLS Status* → AutoSSL চালান)
- আপনার কম্পিউটারে Node.js 18+ (শুধু বিল্ড করার জন্য)

### ধাপ ১: ফ্রন্টএন্ড বিল্ড (নিজের কম্পিউটারে)

প্রজেক্ট ফোল্ডারে `.env.production` নামে একটি ফাইল বানিয়ে এই দুই লাইন লিখুন:

```
VITE_API_URL=/api
VITE_SITE_URL=https://barakahglobalmart.com
```

তারপর:

```bash
npm install
```

```bash
npm run build
```

এতে `dist/` ফোল্ডার তৈরি হবে।

### ধাপ ২: ডাটাবেস তৈরি
1. cPanel → **MySQL® Databases**
2. *Create New Database*: যেমন `barakah` (cPanel নামের আগে ইউজারনেম বসাবে, যেমন `cpuser_barakah`)
3. *Add New User*: শক্ত পাসওয়ার্ড দিন, লিখে রাখুন
4. *Add User To Database* → **ALL PRIVILEGES**

### ধাপ ৩: টেবিল ও ডেটা ইমপোর্ট
1. cPanel → **phpMyAdmin** → বাম পাশে নতুন ডাটাবেসটি সিলেক্ট করুন
2. **Import** → `database/schema.sql` → Go (১৯টি টেবিল তৈরি হবে)
3. আবার **Import** → `database/seed.sql` → Go (ক্যাটাগরি, ১৫টি প্রোডাক্ট, ২৭টি ভ্যারিয়েন্ট ও স্টক, সেটিংস, অ্যাডমিন অ্যাকাউন্ট। অর্ডার, কাস্টমার, কুপন, সাপ্লায়ার আর পারচেজ অর্ডার খালি থাকে, অ্যাডমিন প্যানেল থেকে আসলগুলো যোগ করবেন)
4. ⚠️ `database/demo-data.sql` **লাইভ সাইটে ইমপোর্ট করবেন না।** এতে টেস্টের জন্য বানানো রিভিউ আছে।

   > 💡 **আগেই পুরনো `seed.sql` বা `demo-data.sql` ইমপোর্ট করে ফেলেছেন?** তাহলে Orders, Customers, Coupons, Purchase Orders আর Suppliers পেজ খালি করতে `database/clear-sales-data.sql` চালান (phpMyAdmin → SQL ট্যাবে পেস্ট → Go)। প্রোডাক্ট, স্টক, ক্যাটাগরি, রিভিউ, সেটিংস আর স্টাফ অ্যাকাউন্ট থেকে যায়, স্টক সংখ্যাও বদলায় না। চালানোর আগে cPanel → Backup থেকে ডাটাবেস ব্যাকআপ নিন, এটা undo করা যায় না।

### ধাপ ৪: ফাইল আপলোড
cPanel → **File Manager** → `public_html`। উপরে ডানে *Settings → Show Hidden Files* চালু করুন, কারণ `.htaccess` ফাইলগুলো লুকানো থাকে।

| আপনার কম্পিউটার থেকে | যাবে এখানে |
|---|---|
| `dist/` ফোল্ডারের **ভেতরের সব কিছু** (`.htaccess` সহ) | `public_html/` |
| `server/api/` ফোল্ডার | `public_html/api/` |
| `server/uploads/` ফোল্ডার (ভেতরে `.htaccess` আছে) | `public_html/uploads/` |

সহজ উপায়: প্রতিটি ফোল্ডার zip করে আপলোড করুন, তারপর File Manager-এ **Extract** করুন।

শেষে ফোল্ডারগুলো এমন দেখাবে:

```
public_html/
├── .htaccess          ← dist থেকে (SPA routing, HTTPS, sitemap)
├── index.html
├── assets/  images/  logo.webp  robots.txt  ...
├── api/
│   ├── .htaccess
│   ├── index.php
│   ├── config.sample.php
│   ├── config.php     ← ধাপ ৫-এ বানাবেন
│   ├── lib/  routes/
└── uploads/
    └── .htaccess      ← এখানে PHP চালানো বন্ধ রাখে
```

### ধাপ ৫: config.php
1. `public_html/api/config.sample.php` কপি করে নাম দিন **`config.php`**
2. Edit করে পূরণ করুন:
   - `db_name`, `db_user`, `db_pass`: ধাপ ২-এর তথ্য
   - `jwt_secret`: লম্বা র‍্যান্ডম স্ট্রিং (কমপক্ষে ৬৪ অক্ষর)। cPanel → *Terminal* থাকলে চালান: `php -r "echo bin2hex(random_bytes(32));"`
   - `site_url`: `https://barakahglobalmart.com`
   - `debug`: `false` রাখুন
3. `uploads` ফোল্ডারের permission **755** রাখুন (File Manager → right click → *Change Permissions*)।

### ধাপ ৬: চেক করুন
1. `https://barakahglobalmart.com/api/health` খুললে দেখাবে `{"ok":true,...,"db":true}`
   - `db` false বা error এলে `config.php`-এর ডাটাবেস তথ্য আবার মেলান
   - 404 এলে `api/.htaccess` আপলোড হয়েছে কিনা দেখুন
2. হোম পেজ খুলুন। ফুটারে "ডেমো মোড" লেখা থাকা উচিত **না**। থাকলে `.env.production` ছাড়াই বিল্ড হয়েছে, ধাপ ১ আবার করুন।
3. `https://barakahglobalmart.com/sitemap.xml` খুললে সব প্রোডাক্টের লিংক দেখা যাবে।

### ধাপ ৭: অ্যাডমিন লগইন এবং পাসওয়ার্ড বদল (জরুরি)
1. `/login` → `admin@barakahglobalmart.com` / **`Barakah@2026`**
2. **সাথে সাথে পাসওয়ার্ড বদলান:** অ্যাডমিন প্যানেলের উপরে ডানে নিজের নামে ক্লিক করুন (অথবা `/account/profile`) → বর্তমান পাসওয়ার্ড + নতুন পাসওয়ার্ড → সেভ। এই ডিফল্ট পাসওয়ার্ড প্রজেক্ট ফাইলে লেখা আছে, তাই না বদলালে যে কেউ লগইন করতে পারবে।
3. চাইলে ইমেইলও নিজের ঠিকানায় বদলে নিন।

### ধাপ ৮: লঞ্চের আগে
- **Admin → Suppliers:** নিজেদের সাপ্লায়ার যোগ করুন (তালিকা খালি দিয়ে শুরু হয়)
- **Admin → Products:** দাম, কস্ট প্রাইস আর ছবি মিলিয়ে নিন। ছবিগুলো AI দিয়ে বানানো উদাহরণ, নিজের স্টকের আসল ছবি দিন
- **Admin → Inventory:** আসল স্টক সংখ্যা বসান (Adjust stock → Correction)
- **Admin → Coupons:** কুপন চালাতে চাইলে এখান থেকে বানান (শুরুতে কোনো কুপন নেই)
- **Admin → Settings:** ডেলিভারি চার্জ, ফ্রি ডেলিভারির সীমা, bKash/Nagad নম্বর
- **Admin → Staff & roles:** স্টাফদের আলাদা অ্যাকাউন্ট দিন (Staff বা Manager রোল)
- `docs/PRD.md`-এর §10-এ যাচাই করার মতো লেখাগুলোর তালিকা আছে

---

## ৩. পরে আপডেট করলে

| কী বদলেছেন | কী করবেন |
|---|---|
| React (ডিজাইন/পেজ) | `npm run build` → `dist/`-এর ভেতরের সব `public_html/`-এ আপলোড (পুরনো `assets/` মুছে দিতে পারেন)। **`api/` আর `uploads/` মুছবেন না** |
| PHP API | `server/api/`-এর ফাইলগুলো `public_html/api/`-এ। **`config.php` ওভাররাইট করবেন না** |
| ডাটাবেস স্ট্রাকচার | নতুন SQL migration phpMyAdmin দিয়ে চালান। `schema.sql` আবার ইমপোর্ট করবেন না, তাতে সব ডেটা মুছে যাবে |

---

## ৪. ব্যাকআপ
- cPanel → **Backup** → *Download a MySQL Database Backup* (সপ্তাহে অন্তত একবার)
- `public_html/uploads/` ফোল্ডারও ব্যাকআপ রাখুন, কারণ আপলোড করা সব প্রোডাক্ট ছবি এখানে থাকে

---

## ৫. (ঐচ্ছিক) Vercel প্রিভিউকে লাইভ ডাটাবেসের সাথে যুক্ত করা
শুধু দরকার হলে করবেন:
1. Vercel → Project → Settings → Environment Variables → `VITE_API_URL` = `https://barakahglobalmart.com/api` → Redeploy
2. `config.php`-এর `cors_origins`-এ Vercel ডোমেইন যোগ করুন, যেমন `'https://barakah-global-mart.vercel.app'`

এতে প্রিভিউ সাইটে দেওয়া অর্ডারও আসল ডাটাবেসে যাবে, তাই সাবধানে ব্যবহার করুন।

---

## ৬. সমস্যা হলে

| সমস্যা | কারণ ও সমাধান |
|---|---|
| পেজ রিফ্রেশ করলে 404 | `public_html/.htaccess` নেই। Hidden files দেখিয়ে আপলোড করুন |
| "সার্ভারে সমস্যা হয়েছে" | `config.php`-এ সাময়িকভাবে `'debug' => true` দিয়ে আসল error দেখুন, তারপর আবার `false` করুন। cPanel → *Errors* লগও দেখুন |
| লগইন হয়, কিন্তু অ্যাডমিন পেজে 401 | হোস্ট Authorization header আটকাচ্ছে। `api/.htaccess` ঠিকমতো আপলোড হয়েছে কিনা দেখুন (এতে header পাস করার নিয়ম আছে) |
| ছবি আপলোড হয় না | `uploads` permission 755 কিনা, আর ছবি ৩ MB-এর কম এবং JPG/PNG/WebP কিনা দেখুন |
| বাংলা লেখা `????` দেখায় | ডাটাবেস collation `utf8mb4_unicode_ci` রাখুন। schema.sql নিজেই এটা সেট করে |
| "অনেকবার ভুল পাসওয়ার্ড" | ১৫ মিনিট পর আবার চেষ্টা করুন (১০ বার ভুল হলে লক হয়) |

---

## ৭. ডেভেলপারদের জন্য

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm run sitemap
```

ডেমো ক্যাটালগ (`src/data/seed.js`) বদলালে SQL আবার বানান। প্রথম আর্গুমেন্ট হলো অ্যাডমিন পাসওয়ার্ডের PHP hash:

```bash
node scripts/generate-sql.mjs "$(php -r 'echo password_hash("YourAdminPassword", PASSWORD_DEFAULT);')"
```

লোকালে PHP API চালাতে MySQL লাগবে, তারপর `server/api/config.php` বানিয়ে `php -S`-এর জন্য একটি router ব্যবহার করুন। সহজ উপায় হলো XAMPP/Laragon দিয়ে cPanel-এর মতো `public_html` কাঠামো সাজানো।

## Upgrading an existing live database

Run these once in phpMyAdmin → SQL (each is safe to re-run):

1. `database/update-remove-jashore.sql` — renames the deshi dates product (if not already done).
2. `database/update-review-photo.sql` — adds `reviews.photo` (customer photo on reviews).

Review photos are saved in `uploads/reviews/YYYY/MM/` next to the other uploads, so that folder must be writable (755) like `uploads/`. Website-content (CMS) edits need no migration.
