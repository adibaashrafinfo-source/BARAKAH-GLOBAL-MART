-- Barakah Global Mart — production seed (catalog, suppliers, coupons, settings, admin)
-- Ratings, sold counts and reviews start at zero: they fill up from real customers.
SET NAMES utf8mb4;

INSERT INTO categories (id, name, name_en, slug, description, image, sort_order, is_active) VALUES
  (1, 'মদিনার স্পেশাল', 'Madinah Special', 'madinah-special', 'আজওয়া, সাফাওয়ি, আম্বার — মদিনার বাগান থেকে।', '/images/products/ajwa.webp', 1, 1),
  (2, 'সৌদি প্রিমিয়াম', 'Saudi Premium', 'saudi-premium', 'কাসিম ও আল-আহসার সুক্কারি, মাবরুম, কালমি, খালাস।', '/images/products/sukkari.webp', 2, 1),
  (3, 'মেডজুল ও জাম্বো', 'Medjool & Jumbo', 'medjool-jumbo', 'বড় সাইজের, নরম ও রসালো মেডজুল।', '/images/products/medjool.webp', 3, 1),
  (4, 'ইরানি, ইরাকি ও আফ্রিকান', 'International', 'international', 'মাজাফাতি, মরিয়ম, জাহিদি, ডেগলেট নূর।', '/images/products/mazafati.webp', 4, 1),
  (5, 'দেশি খেজুর', 'Bangladeshi Dates', 'deshi-khejur', 'যশোর-চুয়াডাঙ্গার গাছ থেকে সরাসরি।', '/images/products/deshi.webp', 5, 1),
  (6, 'গিফট বক্স', 'Gift Boxes', 'gift-box', 'রমজান, ঈদ ও উপহারের জন্য বাছাই করা বক্স।', '/images/products/gift-box.webp', 6, 1);

INSERT INTO products (id, category_id, name, name_en, slug, origin, origin_city, grade, texture, sweetness, size, badge, short_description, description, benefits, storage, images, is_featured, is_active, rating_avg, rating_count, sold_count, created_at, updated_at) VALUES
  (1, 1, 'আজওয়া খেজুর', 'Ajwa Dates (Madinah)', 'ajwa-dates-madinah', 'SA', 'মদিনা', 'premium', 'semi', 3, 'small', 'bestseller', 'মদিনার বিখ্যাত কালো আজওয়া — হালকা মিষ্টি, নরম আঁশ, সুন্নাহ-সম্মত খেজুর।', 'আজওয়া খেজুর মদিনা মুনাওয়ারার নিজস্ব জাত। ছোট, গোলাকার, প্রায় কালো রঙের এই খেজুরের স্বাদ হালকা মিষ্টি, পেছনে একটু কিশমিশের মতো ঘ্রাণ। আমরা প্রতিটি লট মদিনার বিশ্বস্ত সরবরাহকারী থেকে সরাসরি আমদানি করি এবং বাছাই করে, ধুলামুক্ত করে প্যাক করি।', '["প্রাকৃতিক আয়রন ও পটাশিয়ামের উৎস","হজমে সহায়ক ফাইবার","সকালে খালি পেটে ৭টি খাওয়ার সুন্নাহ","চিনি ছাড়াই প্রাকৃতিক শক্তি"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/ajwa.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (2, 3, 'মেডজুল জাম্বো খেজুর', 'Medjool Jumbo (Jordan)', 'medjool-jumbo-jordan', 'JO', 'জর্ডান ভ্যালি', 'premium', 'soft', 5, 'jumbo', 'bestseller', 'হাতের তালুর মতো বড়, ক্যারামেলের মতো নরম — খেজুরের রাজা মেডজুল।', 'জর্ডান ভ্যালির মেডজুল খেজুর আকারে বড়, মাংসল ও খুবই রসালো। মুখে দিলে ক্যারামেল আর মধুর মতো গলে যায়। উপহার ও ইফতারের টেবিলের জন্য সবচেয়ে জনপ্রিয়। জাম্বো গ্রেড — প্রতি কেজিতে প্রায় ৩৫–৪০টি।', '["উচ্চ প্রাকৃতিক শর্করা — তাৎক্ষণিক শক্তি","ম্যাগনেসিয়াম ও পটাশিয়াম সমৃদ্ধ","স্মুদি ও ডেজার্টে চিনির বিকল্প"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/medjool.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (3, 2, 'মাবরুম খেজুর', 'Mabroom Dates', 'mabroom-dates', 'SA', 'মদিনা', 'premium', 'semi', 3, 'large', NULL, 'লম্বা, লালচে-বাদামি, চিবিয়ে খাওয়ার মজা — কম মিষ্টি পছন্দ যাদের।', 'মাবরুম খেজুর লম্বাটে গড়নের, চামড়া একটু কুঁচকানো এবং ভেতরটা চিবানোর মতো (chewy)। মিষ্টতা মাঝারি, তাই ডায়াবেটিস-সচেতন পরিবারেও জনপ্রিয় (চিকিৎসকের পরামর্শে পরিমিত পরিমাণে)।', '["মাঝারি মিষ্টতা","দীর্ঘক্ষণ পেট ভরা রাখে","ভিটামিন বি৬ এর উৎস"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/mabroom.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (4, 2, 'সুক্কারি খেজুর', 'Sukkari Dates (Qassim)', 'sukkari-dates-qassim', 'SA', 'কাসিম', 'a', 'soft', 5, 'medium', 'ramadan', 'নাম যেমন, স্বাদও তেমন — মধুর মতো সোনালি, মুখে দিলেই গলে যায়।', 'সুক্কারি মানে "চিনির মতো"। কাসিম অঞ্চলের এই সোনালি খেজুর খুবই নরম, কিছু খেজুরের গায়ে প্রাকৃতিক চিনির দানা জমে থাকে। ইফতারে সবচেয়ে বেশি বিক্রি হওয়া খেজুরগুলোর একটি।', '["খুব নরম — বাচ্চা ও বয়স্কদের জন্য সহজ","দ্রুত শক্তি","ফাইবার সমৃদ্ধ"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/sukkari.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (5, 1, 'সাফাওয়ি খেজুর', 'Safawi Dates', 'safawi-dates', 'SA', 'মদিনা', 'a', 'semi', 4, 'medium', NULL, 'মদিনার কালো খেজুর — আজওয়ার চেয়ে একটু বড় ও মিষ্টি, দামে সাশ্রয়ী।', 'সাফাওয়ি খেজুর মদিনার আরেকটি জনপ্রিয় জাত। গাঢ় বাদামি থেকে কালো রঙের, লম্বাটে, নরম ও মাঝারি মিষ্টি। প্রতিদিনের খাবারের জন্য দারুণ পছন্দ।', '["অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ","আয়রনের ভালো উৎস","প্রতিদিনের জন্য সাশ্রয়ী"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/safawi.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (6, 2, 'কালমি খেজুর', 'Kalmi Dates', 'kalmi-dates', 'SA', 'মদিনা', 'a', 'semi', 3, 'large', NULL, 'লম্বা, গাঢ় বাদামি, হালকা মিষ্টি — বাংলাদেশে খুব জনপ্রিয় সৌদি খেজুর।', 'কালমি খেজুর দেখতে সাফাওয়ির মতো কিন্তু আরো লম্বা। স্বাদ হালকা মিষ্টি ও সুগন্ধি। পরিবারের সবার জন্য, ইফতার ও অতিথি আপ্যায়নে চমৎকার।', '["হালকা মিষ্টি","ফাইবার ও খনিজ সমৃদ্ধ"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/kalmi.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (7, 4, 'মরিয়ম খেজুর', 'Mariam Dates', 'mariam-dates', 'IR', 'বাম', 'a', 'soft', 4, 'medium', NULL, 'মসৃণ লালচে-বাদামি, নরম ও রসালো — দামে মানে সেরা।', 'মরিয়ম খেজুর লম্বাটে, মসৃণ চকচকে চামড়ার। ভেতরটা নরম ও রসালো, মিষ্টি মাঝারি থেকে বেশি। বাংলাদেশে ইফতারের সবচেয়ে পরিচিত খেজুরগুলোর একটি।', '["নরম ও রসালো","প্রাকৃতিক শক্তি"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/mariam.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (8, 4, 'মাজাফাতি খেজুর', 'Mazafati Dates (Iran)', 'mazafati-dates-iran', 'IR', 'বাম, কেরমান', 'a', 'soft', 4, 'medium', NULL, 'কালো, চকচকে, চকলেটের মতো নরম — ইরানের সবচেয়ে প্রিয় খেজুর।', 'মাজাফাতি খেজুর খুব নরম ও আর্দ্র, তাই "ফ্রেশ খেজুর" হিসেবে পরিচিত। স্বাদ গাঢ় ও চকলেটের মতো। ভালো থাকতে অবশ্যই ফ্রিজে রাখুন।', '["খুব নরম ও রসালো","বাচ্চাদের প্রিয়","অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ"]', 'অবশ্যই ফ্রিজে (২–৫°C) রাখুন। ঘরের তাপমাত্রায় ৫–৭ দিনের মধ্যে খেয়ে ফেলুন।', '["/images/products/mazafati.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (9, 4, 'জাহিদি খেজুর', 'Zahidi Dates (Iraq)', 'zahidi-dates-iraq', 'IQ', 'বসরা', 'standard', 'dry', 2, 'medium', NULL, 'সোনালি-হলুদ, শুকনো ও কম মিষ্টি — রান্না ও প্রতিদিনের নাশতায়।', 'ইরাকের জাহিদি খেজুর শুকনো ধরনের, কম মিষ্টি ও কিছুটা বাদামের মতো স্বাদ। অনেকদিন ভালো থাকে। খেজুরের হালুয়া, পায়েস বা বেকিংয়ে দারুণ।', '["কম মিষ্টি","দীর্ঘদিন সংরক্ষণযোগ্য","সাশ্রয়ী দাম"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/zahidi.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (10, 4, 'ডেগলেট নূর (ডালসহ)', 'Deglet Noor on Branch (Tunisia)', 'deglet-noor-tunisia', 'TN', 'তোজুর', 'premium', 'semi', 3, 'medium', 'new', 'স্বচ্ছ অ্যাম্বার রঙ, ডালসহ প্যাক — "আলোর খেজুর" খ্যাত তিউনিসিয়ার খেজুর।', 'ডেগলেট নূর মানে "আলোর আঙুল"। আলোর সামনে ধরলে খেজুরটি প্রায় স্বচ্ছ দেখায়। ডালসহ প্যাক করা হয় বলে দেখতে যেমন সুন্দর, টাটকাও থাকে বেশি দিন।', '["মাঝারি মিষ্টি, হালকা মধুর ঘ্রাণ","উপহারের জন্য সুন্দর"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/deglet-noor.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (11, 2, 'খালাস খেজুর', 'Khalas Dates', 'khalas-dates', 'SA', 'আল-আহসা', 'a', 'semi', 4, 'medium', NULL, 'ক্যারামেল রঙের মসৃণ খেজুর — আরব দেশে কফির সাথে সবচেয়ে প্রিয়।', 'খালাস খেজুর আল-আহসার ঐতিহ্যবাহী জাত। মসৃণ, অ্যাম্বার-বাদামি, মুখে ক্যারামেলের মতো স্বাদ। আরব আতিথেয়তায় কাহওয়ার সাথে পরিবেশন করা হয়।', '["মসৃণ ক্যারামেল স্বাদ","অতিথি আপ্যায়নে আদর্শ"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/khalas.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (12, 2, 'সাগাই খেজুর', 'Segai Dates', 'segai-dates', 'SA', 'রিয়াদ', 'a', 'dry', 3, 'medium', NULL, 'দুই রঙের খেজুর — মচমচে সোনালি মাথা, নরম বাদামি শরীর।', 'সাগাই খেজুরের মাথার দিক সোনালি ও মচমচে, নিচের অংশ নরম। এক কামড়ে দুই রকম টেক্সচার — যারা নতুন কিছু চেখে দেখতে চান তাদের জন্য।', '["অনন্য দুই-টেক্সচার","মাঝারি মিষ্টি"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/segai.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 0, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (13, 1, 'আম্বার খেজুর', 'Ambar Dates (Madinah)', 'ambar-dates-madinah', 'SA', 'মদিনা', 'premium', 'soft', 4, 'jumbo', NULL, 'মদিনার সবচেয়ে বড় খেজুর — মাংসল, নরম, রাজকীয় উপহার।', 'আম্বার খেজুর মদিনার বড় আকারের প্রিমিয়াম জাত। পুরু মাংসল অংশ, ছোট আঁটি, নরম ও সুগন্ধি। বিশেষ উপহার ও বিশেষ দিনের জন্য।', '["বড় ও মাংসল","ছোট আঁটি","প্রিমিয়াম উপহার"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/ambar.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (14, 5, 'দেশি খেজুর (যশোর)', 'Deshi Dates (Jashore)', 'deshi-khejur-jashore', 'BD', 'যশোর', 'standard', 'soft', 3, 'small', 'new', 'যশোরের গাছ থেকে মৌসুমি দেশি খেজুর — টাটকা, ছোট, প্রাকৃতিক মিষ্টি।', 'বাংলাদেশের যশোর ও চুয়াডাঙ্গার কৃষকদের কাছ থেকে সরাসরি সংগ্রহ করা দেশি খেজুর। আকারে ছোট, রং কমলা-বাদামি, স্বাদে হালকা মিষ্টি। কোনো কেমিক্যাল বা প্রিজারভেটিভ নেই। মৌসুমি পণ্য — স্টক সীমিত।', '["কৃষকের কাছ থেকে সরাসরি","কেমিক্যাল-মুক্ত","দেশি পণ্যকে সমর্থন"]', 'ফ্রিজে রাখুন এবং ৭–১০ দিনের মধ্যে খেয়ে ফেলুন।', '["/images/products/deshi.webp","/images/products/texture.webp","/images/products/packaging.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00'),
  (15, 6, 'বারাকাহ প্রিমিয়াম গিফট বক্স', 'Barakah Premium Gift Box', 'barakah-premium-gift-box', 'SA', 'মিক্সড', 'premium', 'semi', 4, 'large', 'ramadan', 'আজওয়া, মেডজুল ও সুক্কারি — তিন সেরা খেজুর এক রাজকীয় বক্সে।', 'প্রিয়জনকে বারাকাহ উপহার দিন। সবুজ-সোনালি হার্ডবোর্ড বক্সে আজওয়া, মেডজুল জাম্বো ও সুক্কারি খেজুর আলাদা খোপে সাজানো। সাথে আপনার নিজের লেখা শুভেচ্ছা কার্ড (চেকআউটে নোটে লিখুন)।', '["৩ রকম প্রিমিয়াম খেজুর","শুভেচ্ছা কার্ড ফ্রি","কর্পোরেট অর্ডারে বিশেষ মূল্য"]', 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।', '["/images/products/gift-box.webp","/images/products/ajwa.webp","/images/products/medjool.webp","/images/products/sukkari.webp"]', 1, 1, 0, 0, 0, '2026-12-01 00:00:00', '2026-12-01 00:00:00');

INSERT INTO product_variants (id, product_id, label, weight_g, sku, price, compare_price, cost_price, stock, reorder_level, is_active) VALUES
  (101, 1, '৫০০ গ্রাম', 500, 'BGM-AJWA-500G', 1450, 1650, 1050, 42, 10, 1),
  (102, 1, '১ কেজি', 1000, 'BGM-AJWA-1KG', 2800, 3200, 2050, 6, 10, 1),
  (103, 1, '২ কেজি', 2000, 'BGM-AJWA-2KG', 5450, 6200, 4000, 14, 5, 1),
  (104, 2, '৫০০ গ্রাম', 500, 'BGM-MEDJ-500G', 1350, 1500, 980, 30, 10, 1),
  (105, 2, '১ কেজি', 1000, 'BGM-MEDJ-1KG', 2600, 2950, 1900, 22, 10, 1),
  (106, 2, '৫ কেজি বক্স', 5000, 'BGM-MEDJ-5KG', 12500, 14000, 9200, 3, 4, 1),
  (107, 3, '৫০০ গ্রাম', 500, 'BGM-MABR-500G', 1100, 1250, 790, 25, 10, 1),
  (108, 3, '১ কেজি', 1000, 'BGM-MABR-1KG', 2100, 2400, 1520, 18, 10, 1),
  (109, 4, '১ কেজি', 1000, 'BGM-SUKK-1KG', 1250, 1400, 880, 64, 10, 1),
  (110, 4, '৩ কেজি বক্স', 3000, 'BGM-SUKK-3KG', 3500, 4000, 2500, 9, 10, 1),
  (111, 5, '৫০০ গ্রাম', 500, 'BGM-SAFA-500G', 760, 850, 540, 4, 10, 1),
  (112, 5, '১ কেজি', 1000, 'BGM-SAFA-1KG', 1450, 1650, 1040, 33, 10, 1),
  (113, 6, '১ কেজি', 1000, 'BGM-KALM-1KG', 1200, 1350, 850, 28, 10, 1),
  (114, 7, '১ কেজি', 1000, 'BGM-MARI-1KG', 1000, 1150, 700, 52, 10, 1),
  (115, 8, '৫০০ গ্রাম', 500, 'BGM-MAZA-500G', 450, 520, 310, 80, 10, 1),
  (116, 8, '১ কেজি', 1000, 'BGM-MAZA-1KG', 850, 980, 590, 7, 10, 1),
  (117, 9, '১ কেজি', 1000, 'BGM-ZAHI-1KG', 550, 650, 360, 95, 10, 1),
  (118, 10, '৫০০ গ্রাম', 500, 'BGM-DEGL-500G', 700, 800, 480, 36, 10, 1),
  (119, 10, '১ কেজি', 1000, 'BGM-DEGL-1KG', 1350, 1550, 940, 12, 10, 1),
  (120, 11, '১ কেজি', 1000, 'BGM-KHAL-1KG', 900, 1050, 630, 44, 10, 1),
  (121, 12, '১ কেজি', 1000, 'BGM-SEGA-1KG', 1050, 1200, 740, 9, 10, 1),
  (122, 13, '৫০০ গ্রাম', 500, 'BGM-AMBR-500G', 1150, 1300, 830, 20, 10, 1),
  (123, 13, '১ কেজি', 1000, 'BGM-AMBR-1KG', 2200, 2500, 1600, 2, 10, 1),
  (124, 14, '১ কেজি', 1000, 'BGM-DESH-1KG', 350, 420, 210, 120, 20, 1),
  (125, 14, '৫ কেজি', 5000, 'BGM-DESH-5KG', 1650, 2000, 1000, 15, 5, 1),
  (126, 15, '১ কেজি বক্স', 1000, 'BGM-GIFT-1KG', 2450, 2800, 1700, 18, 6, 1),
  (127, 15, '১.৫ কেজি বক্স', 1500, 'BGM-GIFT-1.5KG', 3950, 4500, 2750, 8, 5, 1);

INSERT INTO stock_movements (variant_id, type, qty, balance_after, reference, note, created_at) VALUES
  (101, 'opening', 42, 42, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (102, 'opening', 6, 6, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (103, 'opening', 14, 14, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (104, 'opening', 30, 30, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (105, 'opening', 22, 22, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (106, 'opening', 3, 3, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (107, 'opening', 25, 25, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (108, 'opening', 18, 18, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (109, 'opening', 64, 64, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (110, 'opening', 9, 9, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (111, 'opening', 4, 4, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (112, 'opening', 33, 33, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (113, 'opening', 28, 28, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (114, 'opening', 52, 52, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (115, 'opening', 80, 80, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (116, 'opening', 7, 7, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (117, 'opening', 95, 95, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (118, 'opening', 36, 36, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (119, 'opening', 12, 12, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (120, 'opening', 44, 44, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (121, 'opening', 9, 9, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (122, 'opening', 20, 20, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (123, 'opening', 2, 2, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (124, 'opening', 120, 120, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (125, 'opening', 15, 15, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (126, 'opening', 18, 18, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00'),
  (127, 'opening', 8, 8, 'OPENING', 'Opening stock (edit in Inventory)', '2026-12-01 00:00:00');

INSERT INTO suppliers (id, name, company, phone, email, country, address, notes, is_active, created_at) VALUES
  (1, 'Abdullah Al-Harbi', 'Al-Madinah Dates Trading Est.', '+966 55 123 4567', 'sales@almadinahdates.example', 'সৌদি আরব', 'Al-Awali, Madinah', 'আজওয়া, সাফাওয়ি, আম্বার', 1, '2026-12-01 00:00:00'),
  (2, 'Fahad Al-Qassimi', 'Qassim Farms Export', '+966 50 987 6543', 'export@qassimfarms.example', 'সৌদি আরব', 'Buraydah, Qassim', 'সুক্কারি, মাবরুম, কালমি, সাগাই', 1, '2026-12-01 00:00:00'),
  (3, 'Omar Haddad', 'Jordan Valley Medjool Co.', '+962 79 555 1122', 'info@jvmedjool.example', 'জর্ডান', 'Jordan Valley', 'মেডজুল জাম্বো/লার্জ', 1, '2026-12-01 00:00:00'),
  (4, 'Reza Karimi', 'Bam Dried Fruits Co.', '+98 912 345 6789', 'sales@bamfruits.example', 'ইরান', 'Bam, Kerman', 'মাজাফাতি, মরিয়ম', 1, '2026-12-01 00:00:00'),
  (5, 'মোঃ রফিকুল ইসলাম', 'চট্টগ্রাম ফ্রুটস ইমপোর্টার্স', '+880 1711-000000', 'ctgfruits@example.com', 'বাংলাদেশ', 'খাতুনগঞ্জ, চট্টগ্রাম', 'জাহিদি, খালাস, ডেগলেট নূর — লোকাল ইমপোর্টার', 1, '2026-12-01 00:00:00'),
  (6, 'আব্দুল মালেক', 'যশোর খেজুর চাষী সমিতি', '+880 1811-000000', NULL, 'বাংলাদেশ', 'চৌগাছা, যশোর', 'দেশি খেজুর (মৌসুমি)', 1, '2026-12-01 00:00:00');

INSERT INTO coupons (code, type, value, min_order, max_discount, usage_limit, used_count, starts_at, expires_at, is_active) VALUES
  ('BARAKAH10', 'percent', 10, 1000, 300, 500, 0, '2026-01-01', '2027-12-31', 1),
  ('RAMADAN200', 'fixed', 200, 2500, NULL, 1000, 0, '2026-01-01', '2027-04-30', 1),
  ('WELCOME50', 'fixed', 50, 500, NULL, NULL, 0, '2026-01-01', '2027-12-31', 1);

INSERT INTO settings (`key`, `value`) VALUES
  ('store_name', 'Barakah Global Mart'),
  ('tagline', 'Shop Halal, Live Blessed'),
  ('phone', '+880 1958-353805'),
  ('whatsapp', '8801958353805'),
  ('email', 'info@barakahglobalmart.com'),
  ('address', 'গেন্ডা, সাভার, ঢাকা'),
  ('address_en', 'Genda, Savar, Dhaka'),
  ('shipping_inside_dhaka', '70'),
  ('shipping_outside_dhaka', '130'),
  ('free_shipping_min', '3000'),
  ('bkash_number', '01958-353805'),
  ('nagad_number', '01958-353805'),
  ('cod_enabled', '1'),
  ('bkash_enabled', '1'),
  ('nagad_enabled', '1'),
  ('low_stock_default', '10'),
  ('facebook', 'https://facebook.com/'),
  ('announcement', '৩,০০০ টাকার বেশি অর্ডারে সারা দেশে ফ্রি ডেলিভারি');

-- Admin login: admin@barakahglobalmart.com / Barakah@2026  (CHANGE THIS PASSWORD right after first login: Account > Profile)
INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at) VALUES
  (1, 'Admin', 'admin@barakahglobalmart.com', '01958353805', '$2y$10$nj4WMubB8p8JD9Jid3B1uuoH3c2RW19M0CD2MbN/u3SosXaBFXenO', 'admin', 'active', '2026-12-01 00:00:00');

ALTER TABLE users AUTO_INCREMENT = 100;
ALTER TABLE product_variants AUTO_INCREMENT = 1000;
