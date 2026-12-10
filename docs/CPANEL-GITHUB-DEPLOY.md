# cPanel-এ লাইভ সাইট: ডাটাবেস + GitHub → FTP অটো-ডিপ্লয়

এই গাইড একবার শেষ করলে এরপর থেকে GitHub-এর `main` ব্রাঞ্চে কিছু push করলেই ২-৩ মিনিটের মধ্যে সাইট নিজে থেকে cPanel-এ আপডেট হবে।

```
আপনি push করেন ─► GitHub Actions React বিল্ড করে (লাইভ মোড) ─► FTP দিয়ে public_html-এ আপলোড ─► /api/health চেক
```

| কী আপলোড হয় | কী **কখনো** আপলোড বা মোছা হয় না |
|---|---|
| React সাইট (`index.html`, `assets/`, ছবি, `.htaccess`) | `api/config.php` (ডাটাবেস পাসওয়ার্ড, শুধু সার্ভারে থাকে) |
| PHP API (`api/`) | `uploads/`-এ অ্যাডমিন থেকে আপলোড করা প্রোডাক্টের ছবি |
| `uploads/.htaccess` | ডাটাবেস (SQL শুধু একবার, হাতে ইমপোর্ট করবেন) |

ওয়ার্কফ্লো ফাইল: `.github/workflows/deploy-cpanel.yml`। Vercel প্রিভিউ আগের মতোই ডেমো মোডে চলবে, এতে কোনো প্রভাব পড়বে না।

> **যা যাচাই করা হয়েছে:** লোকাল FTPS সার্ভারে একই FTP লাইব্রেরি (`@samkirkland/ftp-deploy` 1.2.5) দিয়ে দুইবার ডিপ্লয় করা হয়েছে। প্রথমবার সব ফাইল ঠিক জায়গায় গেছে, দ্বিতীয়বার শুধু বদলানো ফাইল গেছে। আগে থেকে থাকা `config.php` আর আপলোড করা ছবি দুইবারই অক্ষত ছিল। আপলোড হওয়া ফোল্ডার PHP + MariaDB দিয়ে চালিয়ে দেখা হয়েছে: API চালু, sitemap-এ ৩১টি লিংক, অ্যাডমিন লগইন হয়, ১৫টি প্রোডাক্ট দেখায়, `config.php` ব্রাউজার থেকে খোলা যায় না (403)। **আপনার আসল হোস্টিং আর GitHub-এ এখনো চালানো হয়নি।**

---

## শুরুর আগে যা হাতে রাখবেন

- cPanel লগইন (সাধারণত `https://আপনার-ডোমেইন/cpanel` বা হোস্টিং কোম্পানির দেওয়া লিংক)
- GitHub অ্যাকাউন্ট, যেখানে `BARAKAH-GLOBAL-MART` রিপো আছে
- একটা পাসওয়ার্ড ম্যানেজার বা নোট, যেখানে তিনটা জিনিস লিখে রাখবেন: **ডাটাবেস পাসওয়ার্ড**, **FTP পাসওয়ার্ড**, **jwt_secret**
- ডোমেইন: নিচে সব জায়গায় `barakahglobalmart.com` লেখা আছে। আপনার আসল ডোমেইন আলাদা হলে সেটা বসাবেন।

---

## ধাপ ১: cPanel প্রস্তুত করা

1. **PHP ভার্সন:** cPanel → *MultiPHP Manager* (বা *Select PHP Version*) → ডোমেইনের জন্য **PHP 8.1 বা নতুন** বেছে নিন।
2. **Extension:** *Select PHP Version → Extensions*-এ `pdo_mysql`, `fileinfo`, `mbstring` টিক দেওয়া আছে কিনা দেখুন।
3. **SSL:** cPanel → *SSL/TLS Status* → **Run AutoSSL**। `https://` চালু না থাকলে সাইট খুলবে না, কারণ `.htaccess` সব ভিজিটরকে https-এ পাঠায়।
4. **ডোমেইনের ফোল্ডার:** cPanel → *Domains*-এ দেখুন ডোমেইনের **Document Root** কোনটা। মেইন ডোমেইনের জন্য সাধারণত `public_html`। Addon ডোমেইন হলে আলাদা হতে পারে (যেমন `barakahglobalmart.com/`)। ধাপ ৪-এ এই ফোল্ডারটাই লাগবে।

## ধাপ ২: MySQL ডাটাবেস তৈরি

cPanel → **MySQL® Databases**:

1. **Create New Database:** নাম দিন `barakah`। cPanel সামনে ইউজারনেম বসাবে, যেমন `cpuser_barakah`। **পুরো নামটা** লিখে রাখুন।
2. **MySQL Users → Add New User:** নাম `barakah` (হবে `cpuser_barakah`)। **Password Generator** দিয়ে শক্ত পাসওয়ার্ড বানিয়ে পাসওয়ার্ড ম্যানেজারে রাখুন।
3. **Add User To Database:** ইউজার আর ডাটাবেস বেছে **ALL PRIVILEGES** → Make Changes।

## ধাপ ৩: টেবিল ও শুরুর ডেটা ইমপোর্ট

ফাইল দুটো আগে নিজের কম্পিউটারে নামান। GitHub-এ ফাইলটা খুলে উপরে ডানে **Download raw file** (⬇) চাপুন:
- `database/schema.sql` (১৯টি টেবিল)
- `database/seed.sql` (ক্যাটাগরি, ১৫টি প্রোডাক্ট, ২৭টি ভ্যারিয়েন্ট ও স্টক, সেটিংস, অ্যাডমিন অ্যাকাউন্ট। অর্ডার, কাস্টমার, কুপন, সাপ্লায়ার আর পারচেজ অর্ডার খালি থাকে, অ্যাডমিন প্যানেল থেকে আসলগুলো যোগ করবেন)

তারপর cPanel → **phpMyAdmin**:
1. বাম পাশে `cpuser_barakah` ডাটাবেসে ক্লিক করুন।
2. **Import** → *Choose File* → `schema.sql` → নিচে **Import / Go**। "Import has been successfully finished" আসবে।
3. আবার **Import** → `seed.sql` → Go।
4. বাম পাশে ১৯টি টেবিল দেখা যাবে। `products` টেবিলে ১৫টি সারি থাকবে।

> ⚠️ `database/demo-data.sql` **লাইভে ইমপোর্ট করবেন না।** এতে টেস্টের জন্য বানানো রিভিউ আছে।
> 💡 **আগেই পুরনো `seed.sql` বা `demo-data.sql` ইমপোর্ট করে ফেলেছেন?** তাহলে Orders, Customers, Coupons, Purchase Orders আর Suppliers পেজ খালি করতে `database/clear-sales-data.sql` চালান (phpMyAdmin → SQL ট্যাবে পেস্ট → Go)। প্রোডাক্ট, স্টক, ক্যাটাগরি, রিভিউ, সেটিংস আর স্টাফ অ্যাকাউন্ট থেকে যায়, স্টক সংখ্যাও বদলায় না। চালানোর আগে cPanel → Backup থেকে ডাটাবেস ব্যাকআপ নিন, এটা undo করা যায় না।

> ⚠️ পরে কখনো `schema.sql` আবার ইমপোর্ট করবেন না। এটা সব টেবিল মুছে নতুন করে বানায়, ফলে সব অর্ডার আর কাস্টমার হারিয়ে যাবে।

## ধাপ ৪: ডিপ্লয়ের জন্য আলাদা FTP অ্যাকাউন্ট

মূল cPanel পাসওয়ার্ড GitHub-এ দেবেন না। শুধু সাইটের ফোল্ডারে ঢোকার অনুমতি আছে এমন একটা আলাদা FTP অ্যাকাউন্ট বানান।

cPanel → **FTP Accounts** → *Add FTP Account*:

| ঘর | কী দেবেন |
|---|---|
| Log In | `deploy` |
| Domain | আপনার ডোমেইন |
| Password | Password Generator দিয়ে বানান, পাসওয়ার্ড ম্যানেজারে রাখুন |
| **Directory** | ⚠️ cPanel নিজে থেকে `public_html/deploy` বসায়। **মুছে শুধু `public_html` লিখুন** (বা ধাপ ১.৪-এর Document Root) |
| Quota | Unlimited |

**Create FTP Account** চাপুন। তারপর তালিকায় নতুন অ্যাকাউন্টের পাশে **Configure FTP Client** খুলে দুটো তথ্য লিখে রাখুন:
- **FTP Username:** যেমন `deploy@barakahglobalmart.com` (পুরোটা, `@` সহ)
- **FTP Server:** যেমন `ftp.barakahglobalmart.com` (Port 21)

## ধাপ ৫: GitHub-এ গোপন তথ্য রাখা

1. **রিপো private করুন (জোরালো পরামর্শ):** রিপো → *Settings* → *General* → একদম নিচে *Danger Zone* → **Change visibility → Private**। Private রিপোতেও GitHub Actions কাজ করে (ফ্রি অ্যাকাউন্টে মাসে ২,০০০ মিনিট, প্রতি ডিপ্লয়ে লাগে ২-৩ মিনিট)।
2. রিপো → *Settings* → **Secrets and variables → Actions**।
3. **Secrets** ট্যাবে → *New repository secret*, তিনবার:

| Name | Secret |
|---|---|
| `FTP_SERVER` | `ftp.barakahglobalmart.com` (শুধু হোস্টনেম, `ftp://` বা `/` ছাড়া) |
| `FTP_USERNAME` | `deploy@barakahglobalmart.com` |
| `FTP_PASSWORD` | ধাপ ৪-এর FTP পাসওয়ার্ড |

4. **Variables** ট্যাবে → *New repository variable*:

| Name | Value | দরকার? |
|---|---|---|
| `SITE_URL` | `https://barakahglobalmart.com` (শেষে `/` ছাড়া) | হ্যাঁ। sitemap/SEO লিংক আর ডিপ্লয়ের পরের হেলথ চেকে লাগে |
| `FTP_PROTOCOL` | `ftp` | শুধু FTPS কাজ না করলে (নিচে "সমস্যা হলে" দেখুন) |
| `FTP_SERVER_DIR` | যেমন `public_html/` | শুধু তখন, যদি FTP অ্যাকাউন্টের Directory `public_html` না রেখে হোম ফোল্ডার রাখেন। শেষে `/` দিতে হবে |

Secret একবার সেভ করলে GitHub আর দেখায় না। ভুল হলে *Update* করে আবার লিখুন।

## ধাপ ৬: প্রথম ডিপ্লয়

1. রিপো → **Actions** ট্যাব। প্রথমবার চাইলে *I understand my workflows, go ahead and enable them* চাপুন।
2. বাম পাশে **Deploy to cPanel** → ডানে **Run workflow** → Branch `main` → **Run workflow**।
3. রানটা খুলে দেখুন। সব ধাপে সবুজ ✓ আসবে। প্রথমবার পুরো সাইট আপলোড হয় (প্রায় ৫০টি ফাইল, ৪ MB), পরেরবার থেকে শুধু বদলানো ফাইল।
4. শেষ ধাপ "Check the live API"-তে হলুদ warning আসবে যে `db:true` পাওয়া যায়নি। **প্রথমবার এটাই স্বাভাবিক**, কারণ `config.php` এখনো বানানো হয়নি। পরের ধাপে বানাবেন।

## ধাপ ৭: সার্ভারে config.php তৈরি (শুধু একবার)

**jwt_secret বানান:** যেকোনো ব্রাউজারে F12 চেপে **Console** খুলুন, এটা পেস্ট করে Enter দিন। যে ৬৪ অক্ষরের লেখা আসবে, সেটা পাসওয়ার্ড ম্যানেজারে রাখুন:

```js
[...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('')
```

তারপর cPanel → **File Manager** → উপরে ডানে *Settings* → **Show Hidden Files** টিক → Save।

1. `public_html/api/` ফোল্ডারে যান।
2. `config.sample.php`-এ right-click → **Copy** → নতুন নাম `public_html/api/config.php` → Copy File।
3. `config.php`-এ right-click → **Edit** → এই ঘরগুলো বদলান:

```php
'db_name' => 'cpuser_barakah',        // ধাপ ২-এর পুরো ডাটাবেস নাম
'db_user' => 'cpuser_barakah',        // ধাপ ২-এর পুরো ইউজার নাম
'db_pass' => 'ডাটাবেস পাসওয়ার্ড',
'jwt_secret' => 'উপরে বানানো ৬৪ অক্ষর',
'site_url' => 'https://barakahglobalmart.com',
'cors_origins' => ['https://barakahglobalmart.com', 'https://www.barakahglobalmart.com'],
'debug' => false,
```

4. **Save Changes**।
5. `public_html/uploads` ফোল্ডারে right-click → *Change Permissions* → **755**।

GitHub ডিপ্লয় এই ফাইল কখনো ছোঁয় না, তাই এটা একবারই বানাতে হবে।

## ধাপ ৮: চেক করুন

| খুলুন | যা দেখার কথা |
|---|---|
| `https://barakahglobalmart.com/api/health` | `{"ok":true,...,"db":true}` |
| `https://barakahglobalmart.com/` | হোম পেজ, প্রোডাক্ট দেখা যায়। উপরে বা ফুটারে **"ডেমো মোড" লেখা নেই** |
| `https://barakahglobalmart.com/sitemap.xml` | প্রোডাক্টের লিংকের তালিকা |
| `https://barakahglobalmart.com/api/config.php` | 403 / Forbidden (এটাই ঠিক) |
| যেকোনো প্রোডাক্ট পেজে গিয়ে Refresh | পেজ আবার খোলে, 404 আসে না |

তারপর GitHub → Actions → **Re-run all jobs** চালালে শেষ ধাপেও সবুজ ✓ আসবে ("Live site and database are working")।

## ধাপ ৯: অ্যাডমিন পাসওয়ার্ড বদল (জরুরি)

1. `https://barakahglobalmart.com/login` → `admin@barakahglobalmart.com` / `Barakah@2026`
2. **সাথে সাথে বদলান:** অ্যাডমিন প্যানেলের উপরে ডানে নিজের নামে ক্লিক → বর্তমান পাসওয়ার্ড + নতুন পাসওয়ার্ড → সেভ। এই ডিফল্ট পাসওয়ার্ড প্রজেক্ট ফাইলে লেখা আছে।
3. চাইলে ইমেইলও নিজের ঠিকানায় বদলে নিন।
4. এরপর `docs/DEPLOYMENT.md`-এর "ধাপ ৮: লঞ্চের আগে" তালিকা ধরে সাপ্লায়ার, দাম, আসল স্টক, ছবি আর bKash/Nagad নম্বর ঠিক করুন।

---

## এরপর প্রতিদিনের কাজ

| কী করবেন | কী হবে |
|---|---|
| কোড বদলে `main`-এ push | ২-৩ মিনিটে লাইভ সাইট আপডেট। Actions ট্যাবে সবুজ ✓ দেখুন |
| অ্যাডমিন থেকে প্রোডাক্ট/ছবি/অর্ডার | সরাসরি ডাটাবেস আর `uploads/`-এ যায়। ডিপ্লয়ের সাথে কোনো সম্পর্ক নেই |
| ডাটাবেসে নতুন কলাম বা টেবিল লাগলে | নতুন migration SQL phpMyAdmin → SQL ট্যাবে চালান। `schema.sql` না |
| ব্যাকআপ | cPanel → *Backup* → MySQL ডাটাবেস + `public_html/uploads` (সপ্তাহে একবার) |

File Manager-এ হাতে `assets/` বা `api/`-এর ফাইল বদলাবেন না। পরের push সেগুলো আবার রিপোর ভার্সন দিয়ে ঢেকে দেবে। সার্ভারে `.ftp-deploy-sync-state.json` ফাইলটা মুছবেন না। এটা দেখে ডিপ্লয় বোঝে কোন ফাইল বদলেছে। মুছলে পরের ডিপ্লয় সব ফাইল আবার আপলোড করবে, তাতে ক্ষতি নেই, শুধু সময় বেশি লাগে।

---

## সমস্যা হলে

| GitHub Actions-এ যা দেখছেন | কারণ ও সমাধান |
|---|---|
| "FTP secrets are not set yet" warning | ধাপ ৫-এর তিনটা Secret নেই বা নামে বানান ভুল (বড় হাতের অক্ষরে হুবহু লিখতে হবে) |
| `530 Login authentication failed` | Username পুরোটা দিন (`deploy@ডোমেইন`)। পাসওয়ার্ড ভুল হলে cPanel → FTP Accounts → *Change Password* করে Secret আপডেট করুন |
| `ECONNREFUSED`, `ETIMEDOUT`, `Timeout` | FTP_SERVER ভুল, অথবা হোস্টের ফায়ারওয়াল বিদেশি IP (GitHub-এর সার্ভার) আটকাচ্ছে। হোস্টিং সাপোর্টকে বলুন: "FTP port 21 and passive ports are blocked for GitHub Actions IPs, please allow" |
| TLS / SSL / `ftps` সংক্রান্ত error | হোস্ট FTPS সাপোর্ট করে না। Variables-এ `FTP_PROTOCOL` = `ftp` দিন (পাসওয়ার্ড তখন এনক্রিপশন ছাড়া যায়, তাই সম্ভব হলে হোস্টকে FTPS চালু করতে বলুন) |
| সবুজ ✓, কিন্তু সাইট বদলায়নি | ফাইল ভুল ফোল্ডারে গেছে। File Manager-এ `public_html/public_html/` বা `public_html/deploy/` আছে কিনা দেখুন। FTP অ্যাকাউন্টের Directory ঠিক করুন, ভুল ফোল্ডার মুছে আবার Run workflow চালান |
| "Build came out in demo mode" | ওয়ার্কফ্লো ফাইল বদলানো হয়েছে। `VITE_API_URL=/api` লাইনটা ফিরিয়ে আনুন |

| লাইভ সাইটে যা দেখছেন | কারণ ও সমাধান |
|---|---|
| `/api/health`-এ error বা `db:false` | `config.php`-এর ডাটাবেস নাম, ইউজার বা পাসওয়ার্ড মেলেনি, অথবা ইউজারকে ডাটাবেসে যোগ করা হয়নি (ধাপ ২.৩) |
| `/api/health`-এ 404 | `api/.htaccess` নেই। Show Hidden Files চালু করে দেখুন, না থাকলে আবার Run workflow |
| প্রোডাক্ট পেজ refresh করলে 404 | `public_html/.htaccess` নেই বা হোস্টে `mod_rewrite` বন্ধ |
| লগইন হয় কিন্তু অ্যাডমিনে 401 | হোস্ট Authorization header আটকাচ্ছে। হোস্টিং সাপোর্টকে বলুন `CGIPassAuth On` বা `HTTP_AUTHORIZATION` পাস করতে |
| "সার্ভারে সমস্যা হয়েছে" | সাময়িকভাবে `config.php`-এ `'debug' => true` দিয়ে আসল error দেখুন, তারপর আবার `false` |

আরও বিস্তারিত সমস্যা ও সমাধান: `docs/DEPLOYMENT.md` → "সমস্যা হলে"।

---

## Claude ব্রাউজার এক্সটেনশন দিয়ে করানোর নিয়ম

Claude in Chrome এক্সটেনশন cPanel আর GitHub-এর পেজে ক্লিক, ফর্ম পূরণ আর চেক করে দিতে পারবে। কাজটা নিরাপদ রাখতে তিনটা নিয়ম মানুন:

1. **পাসওয়ার্ড নিজে টাইপ করবেন।** ডাটাবেস পাসওয়ার্ড, FTP পাসওয়ার্ড, jwt_secret আর cPanel লগইন কখনো Claude-এর চ্যাটে লিখবেন না। নিচের নির্দেশে Claude পাসওয়ার্ডের ঘরে এসে থামবে, আপনি টাইপ করে বলবেন "done"।
2. **ফাইল আপনি বেছে দেবেন।** phpMyAdmin-এ SQL ফাইল বাছার ডায়ালগ খুললে আপনি নিজে ফাইল বেছে দেবেন।
3. **এক ধাপ শেষ হলে নিজে দেখে নিন,** তারপর পরের নির্দেশ দিন। আগে থেকে cPanel আর GitHub-এ নিজে লগইন করে রাখুন।

প্রতিটা নির্দেশ আলাদাভাবে এক্সটেনশনে পেস্ট করুন। `barakahglobalmart.com` আর `cpuser` আপনার আসল তথ্য দিয়ে বদলে নিন।

### নির্দেশ ১: cPanel প্রস্তুতি ও ডাটাবেস

```text
I'm already logged in to my cPanel in this browser. Help me prepare it for a PHP + MySQL website. Work step by step and tell me what you see after each step.

1. Open MultiPHP Manager (or "Select PHP Version"). Tell me the PHP version for barakahglobalmart.com. If it is below 8.1, set it to 8.1 or newer.
2. Check that the PHP extensions pdo_mysql, fileinfo and mbstring are enabled. Report which ones are on; enable any that are off.
3. Open SSL/TLS Status and run AutoSSL if the domain has no valid certificate.
4. Open Domains and tell me the Document Root of barakahglobalmart.com.
5. Open "MySQL Databases". Create a database named "barakah". Tell me the full name cPanel gives it.
6. Create a MySQL user named "barakah". When you reach the password fields, STOP and tell me. I will type or generate the password myself and say "done".
7. Add that user to that database with ALL PRIVILEGES.
8. Open phpMyAdmin, select the new database, and open the Import tab. STOP there: I will choose the file schema.sql myself. After I say "done", click Import/Go and report the result. Then repeat for seed.sql.
9. Confirm the database now has 19 tables and that the products table has 15 rows.

Rules: never import demo-data.sql. Never drop, empty or delete any existing database, table or file. Never type any password yourself. If anything looks different from what I described, stop and ask me.
```

### নির্দেশ ২: FTP অ্যাকাউন্ট

```text
In my cPanel, open "FTP Accounts" and create an FTP account for automatic deploys.

- Log In: deploy
- Domain: barakahglobalmart.com
- Directory: cPanel will prefill "public_html/deploy". Clear it and set it to exactly the Document Root you found earlier (normally "public_html"). Show me the value before you create the account.
- Quota: Unlimited
- When you reach the password fields, STOP. I will generate and save the password myself and say "done".

After it's created, open "Configure FTP Client" for this account and tell me the exact FTP Username, FTP Server and port. Do not create any other accounts and do not change existing ones.
```

### নির্দেশ ৩: GitHub secrets ও প্রথম ডিপ্লয়

```text
Open my GitHub repository adibaashrafinfo-source/BARAKAH-GLOBAL-MART (I'm logged in).

1. Go to Settings > General > Danger Zone. Tell me whether the repository is public or private. If it is public, click "Change visibility" and STOP before the final confirmation so I can confirm it myself.
2. Go to Settings > Secrets and variables > Actions > Secrets. Create these repository secrets:
   - FTP_SERVER = [the FTP Server from cPanel, hostname only, e.g. ftp.barakahglobalmart.com]
   - FTP_USERNAME = [the full FTP Username, e.g. deploy@barakahglobalmart.com]
   - FTP_PASSWORD: open the form, type the name FTP_PASSWORD, then STOP. I will paste the value myself and click "Add secret".
3. On the Variables tab, create the repository variable SITE_URL = https://barakahglobalmart.com (no trailing slash).
4. Open the Actions tab. If workflows are disabled, enable them. Open "Deploy to cPanel", click "Run workflow" on branch main, and watch the run until it finishes.
5. Tell me the result of each step. If a step fails, copy the exact error lines. A yellow warning on the last step "Check the live API" is expected on the first deploy.

Rules: do not edit any code or workflow file, do not delete anything, and do not change other repository settings.
```

### নির্দেশ ৪: config.php এবং চূড়ান্ত চেক

```text
In my cPanel, open File Manager. In Settings, turn on "Show Hidden Files".

1. Go to public_html/api/ and list the files you see. I expect .htaccess, index.php, config.sample.php, lib and routes.
2. Copy config.sample.php to a new file public_html/api/config.php. Do not rename or delete config.sample.php.
3. Open config.php in the editor. Set these values:
   - db_name and db_user = [the full database and user names from step 1, e.g. cpuser_barakah]
   - site_url = https://barakahglobalmart.com
   - cors_origins = ['https://barakahglobalmart.com', 'https://www.barakahglobalmart.com']
   - debug = false
   Leave db_pass and jwt_secret as they are and STOP. I will type those two values myself and click Save, then say "done".
4. Set the permissions of public_html/uploads to 755.
5. Open these pages and report what each shows:
   - https://barakahglobalmart.com/api/health (should include "db":true)
   - https://barakahglobalmart.com/ (the page must NOT say "ডেমো মোড" or "Demo mode")
   - https://barakahglobalmart.com/sitemap.xml
   - https://barakahglobalmart.com/api/config.php (should be 403 Forbidden)
   - open any product page, then reload it (must not be 404)
6. In GitHub, open the latest "Deploy to cPanel" run and click "Re-run all jobs". Report whether the last step now says "Live site and database are working."

Rules: never delete, move or overwrite any other file. Never print or repeat the database password or jwt_secret.
```

এরপর ধাপ ৯ (অ্যাডমিন পাসওয়ার্ড বদল) নিজে করুন। নতুন পাসওয়ার্ড এক্সটেনশনকে দেবেন না।
