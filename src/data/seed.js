// Demo seed data. The same catalog is in database/seed.sql for MySQL.
// Shapes here == shapes returned by the PHP API.

export const ORIGINS = {
  SA: 'সৌদি আরব',
  JO: 'জর্ডান',
  IR: 'ইরান',
  IQ: 'ইরাক',
  TN: 'তিউনিসিয়া',
  AE: 'সংযুক্ত আরব আমিরাত',
  BD: 'বাংলাদেশ',
}
export const GRADES = { premium: 'প্রিমিয়াম', a: 'এ-গ্রেড', standard: 'স্ট্যান্ডার্ড' }
export const TEXTURES = { soft: 'নরম', semi: 'আধা-শুকনো', dry: 'শুকনো' }
export const SIZES = { small: 'ছোট', medium: 'মাঝারি', large: 'বড়', jumbo: 'জাম্বো' }

export const ORDER_STATUSES = {
  pending: 'পেন্ডিং',
  confirmed: 'কনফার্মড',
  processing: 'প্যাকিং হচ্ছে',
  shipped: 'পাঠানো হয়েছে',
  delivered: 'ডেলিভারড',
  cancelled: 'বাতিল',
  returned: 'রিটার্নড',
}
export const PAYMENT_METHODS = { cod: 'ক্যাশ অন ডেলিভারি', bkash: 'বিকাশ', nagad: 'নগদ' }

export const categories = [
  { id: 1, slug: 'madinah-special', name: 'মদিনার স্পেশাল', name_en: 'Madinah Special', description: 'আজওয়া, সাফাওয়ি, আম্বার — মদিনার বাগান থেকে।', image: '/images/products/ajwa.webp', sort_order: 1, is_active: 1 },
  { id: 2, slug: 'saudi-premium', name: 'সৌদি প্রিমিয়াম', name_en: 'Saudi Premium', description: 'কাসিম ও আল-আহসার সুক্কারি, মাবরুম, কালমি, খালাস।', image: '/images/products/sukkari.webp', sort_order: 2, is_active: 1 },
  { id: 3, slug: 'medjool-jumbo', name: 'মেডজুল ও জাম্বো', name_en: 'Medjool & Jumbo', description: 'বড় সাইজের, নরম ও রসালো মেডজুল।', image: '/images/products/medjool.webp', sort_order: 3, is_active: 1 },
  { id: 4, slug: 'international', name: 'ইরানি, ইরাকি ও আফ্রিকান', name_en: 'International', description: 'মাজাফাতি, মরিয়ম, জাহিদি, ডেগলেট নূর।', image: '/images/products/mazafati.webp', sort_order: 4, is_active: 1 },
  { id: 5, slug: 'deshi-khejur', name: 'দেশি খেজুর', name_en: 'Bangladeshi Dates', description: 'যশোর-চুয়াডাঙ্গার গাছ থেকে সরাসরি।', image: '/images/products/deshi.webp', sort_order: 5, is_active: 1 },
  { id: 6, slug: 'gift-box', name: 'গিফট বক্স', name_en: 'Gift Boxes', description: 'রমজান, ঈদ ও উপহারের জন্য বাছাই করা বক্স।', image: '/images/products/gift-box.webp', sort_order: 6, is_active: 1 },
]

let vid = 100
const v = (product, label, weight_g, price, compare_price, cost_price, stock, reorder_level = 10) => ({
  id: ++vid,
  label,
  weight_g,
  sku: `BGM-${product}-${weight_g >= 1000 ? weight_g / 1000 + 'KG' : weight_g + 'G'}`,
  price,
  compare_price,
  cost_price,
  stock,
  reorder_level,
  is_active: 1,
})

const img = (k) => [`/images/products/${k}.webp`, '/images/products/texture.webp', '/images/products/packaging.webp']

const STORAGE = 'ঠান্ডা ও শুকনো জায়গায় এয়ারটাইট পাত্রে রাখুন। দীর্ঘদিন রাখতে ফ্রিজে (২–৫°C) রাখুন — ৬ মাস পর্যন্ত ভালো থাকে।'

export const products = [
  {
    id: 1, slug: 'ajwa-dates-madinah', name: 'আজওয়া খেজুর', name_en: 'Ajwa Dates (Madinah)', category_id: 1,
    origin: 'SA', origin_city: 'মদিনা', grade: 'premium', texture: 'semi', sweetness: 3, size: 'small',
    short_description: 'মদিনার বিখ্যাত কালো আজওয়া — হালকা মিষ্টি, নরম আঁশ, সুন্নাহ-সম্মত খেজুর।',
    description: 'আজওয়া খেজুর মদিনা মুনাওয়ারার নিজস্ব জাত। ছোট, গোলাকার, প্রায় কালো রঙের এই খেজুরের স্বাদ হালকা মিষ্টি, পেছনে একটু কিশমিশের মতো ঘ্রাণ। আমরা প্রতিটি লট মদিনার বিশ্বস্ত সরবরাহকারী থেকে সরাসরি আমদানি করি এবং বাছাই করে, ধুলামুক্ত করে প্যাক করি।',
    benefits: ['প্রাকৃতিক আয়রন ও পটাশিয়ামের উৎস', 'হজমে সহায়ক ফাইবার', 'সকালে খালি পেটে ৭টি খাওয়ার সুন্নাহ', 'চিনি ছাড়াই প্রাকৃতিক শক্তি'],
    storage: STORAGE, images: img('ajwa'), is_featured: 1, is_active: 1, badge: 'bestseller',
    rating_avg: 4.9, rating_count: 128, sold_count: 1240,
    variants: [v('AJWA', '৫০০ গ্রাম', 500, 1450, 1650, 1050, 42), v('AJWA', '১ কেজি', 1000, 2800, 3200, 2050, 6), v('AJWA', '২ কেজি', 2000, 5450, 6200, 4000, 14, 5)],
  },
  {
    id: 2, slug: 'medjool-jumbo-jordan', name: 'মেডজুল জাম্বো খেজুর', name_en: 'Medjool Jumbo (Jordan)', category_id: 3,
    origin: 'JO', origin_city: 'জর্ডান ভ্যালি', grade: 'premium', texture: 'soft', sweetness: 5, size: 'jumbo',
    short_description: 'হাতের তালুর মতো বড়, ক্যারামেলের মতো নরম — খেজুরের রাজা মেডজুল।',
    description: 'জর্ডান ভ্যালির মেডজুল খেজুর আকারে বড়, মাংসল ও খুবই রসালো। মুখে দিলে ক্যারামেল আর মধুর মতো গলে যায়। উপহার ও ইফতারের টেবিলের জন্য সবচেয়ে জনপ্রিয়। জাম্বো গ্রেড — প্রতি কেজিতে প্রায় ৩৫–৪০টি।',
    benefits: ['উচ্চ প্রাকৃতিক শর্করা — তাৎক্ষণিক শক্তি', 'ম্যাগনেসিয়াম ও পটাশিয়াম সমৃদ্ধ', 'স্মুদি ও ডেজার্টে চিনির বিকল্প'],
    storage: STORAGE, images: img('medjool'), is_featured: 1, is_active: 1, badge: 'bestseller',
    rating_avg: 4.8, rating_count: 96, sold_count: 860,
    variants: [v('MEDJ', '৫০০ গ্রাম', 500, 1350, 1500, 980, 30), v('MEDJ', '১ কেজি', 1000, 2600, 2950, 1900, 22), v('MEDJ', '৫ কেজি বক্স', 5000, 12500, 14000, 9200, 3, 4)],
  },
  {
    id: 3, slug: 'mabroom-dates', name: 'মাবরুম খেজুর', name_en: 'Mabroom Dates', category_id: 2,
    origin: 'SA', origin_city: 'মদিনা', grade: 'premium', texture: 'semi', sweetness: 3, size: 'large',
    short_description: 'লম্বা, লালচে-বাদামি, চিবিয়ে খাওয়ার মজা — কম মিষ্টি পছন্দ যাদের।',
    description: 'মাবরুম খেজুর লম্বাটে গড়নের, চামড়া একটু কুঁচকানো এবং ভেতরটা চিবানোর মতো (chewy)। মিষ্টতা মাঝারি, তাই ডায়াবেটিস-সচেতন পরিবারেও জনপ্রিয় (চিকিৎসকের পরামর্শে পরিমিত পরিমাণে)।',
    benefits: ['মাঝারি মিষ্টতা', 'দীর্ঘক্ষণ পেট ভরা রাখে', 'ভিটামিন বি৬ এর উৎস'],
    storage: STORAGE, images: img('mabroom'), is_featured: 1, is_active: 1, badge: null,
    rating_avg: 4.7, rating_count: 54, sold_count: 410,
    variants: [v('MABR', '৫০০ গ্রাম', 500, 1100, 1250, 790, 25), v('MABR', '১ কেজি', 1000, 2100, 2400, 1520, 18)],
  },
  {
    id: 4, slug: 'sukkari-dates-qassim', name: 'সুক্কারি খেজুর', name_en: 'Sukkari Dates (Qassim)', category_id: 2,
    origin: 'SA', origin_city: 'কাসিম', grade: 'a', texture: 'soft', sweetness: 5, size: 'medium',
    short_description: 'নাম যেমন, স্বাদও তেমন — মধুর মতো সোনালি, মুখে দিলেই গলে যায়।',
    description: 'সুক্কারি মানে "চিনির মতো"। কাসিম অঞ্চলের এই সোনালি খেজুর খুবই নরম, কিছু খেজুরের গায়ে প্রাকৃতিক চিনির দানা জমে থাকে। ইফতারে সবচেয়ে বেশি বিক্রি হওয়া খেজুরগুলোর একটি।',
    benefits: ['খুব নরম — বাচ্চা ও বয়স্কদের জন্য সহজ', 'দ্রুত শক্তি', 'ফাইবার সমৃদ্ধ'],
    storage: STORAGE, images: img('sukkari'), is_featured: 1, is_active: 1, badge: 'ramadan',
    rating_avg: 4.8, rating_count: 142, sold_count: 1580,
    variants: [v('SUKK', '১ কেজি', 1000, 1250, 1400, 880, 64), v('SUKK', '৩ কেজি বক্স', 3000, 3500, 4000, 2500, 9)],
  },
  {
    id: 5, slug: 'safawi-dates', name: 'সাফাওয়ি খেজুর', name_en: 'Safawi Dates', category_id: 1,
    origin: 'SA', origin_city: 'মদিনা', grade: 'a', texture: 'semi', sweetness: 4, size: 'medium',
    short_description: 'মদিনার কালো খেজুর — আজওয়ার চেয়ে একটু বড় ও মিষ্টি, দামে সাশ্রয়ী।',
    description: 'সাফাওয়ি খেজুর মদিনার আরেকটি জনপ্রিয় জাত। গাঢ় বাদামি থেকে কালো রঙের, লম্বাটে, নরম ও মাঝারি মিষ্টি। প্রতিদিনের খাবারের জন্য দারুণ পছন্দ।',
    benefits: ['অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ', 'আয়রনের ভালো উৎস', 'প্রতিদিনের জন্য সাশ্রয়ী'],
    storage: STORAGE, images: img('safawi'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.6, rating_count: 61, sold_count: 520,
    variants: [v('SAFA', '৫০০ গ্রাম', 500, 760, 850, 540, 4), v('SAFA', '১ কেজি', 1000, 1450, 1650, 1040, 33)],
  },
  {
    id: 6, slug: 'kalmi-dates', name: 'কালমি খেজুর', name_en: 'Kalmi Dates', category_id: 2,
    origin: 'SA', origin_city: 'মদিনা', grade: 'a', texture: 'semi', sweetness: 3, size: 'large',
    short_description: 'লম্বা, গাঢ় বাদামি, হালকা মিষ্টি — বাংলাদেশে খুব জনপ্রিয় সৌদি খেজুর।',
    description: 'কালমি খেজুর দেখতে সাফাওয়ির মতো কিন্তু আরো লম্বা। স্বাদ হালকা মিষ্টি ও সুগন্ধি। পরিবারের সবার জন্য, ইফতার ও অতিথি আপ্যায়নে চমৎকার।',
    benefits: ['হালকা মিষ্টি', 'ফাইবার ও খনিজ সমৃদ্ধ'],
    storage: STORAGE, images: img('kalmi'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.5, rating_count: 38, sold_count: 300,
    variants: [v('KALM', '১ কেজি', 1000, 1200, 1350, 850, 28)],
  },
  {
    id: 7, slug: 'mariam-dates', name: 'মরিয়ম খেজুর', name_en: 'Mariam Dates', category_id: 4,
    origin: 'IR', origin_city: 'বাম', grade: 'a', texture: 'soft', sweetness: 4, size: 'medium',
    short_description: 'মসৃণ লালচে-বাদামি, নরম ও রসালো — দামে মানে সেরা।',
    description: 'মরিয়ম খেজুর লম্বাটে, মসৃণ চকচকে চামড়ার। ভেতরটা নরম ও রসালো, মিষ্টি মাঝারি থেকে বেশি। বাংলাদেশে ইফতারের সবচেয়ে পরিচিত খেজুরগুলোর একটি।',
    benefits: ['নরম ও রসালো', 'প্রাকৃতিক শক্তি'],
    storage: STORAGE, images: img('mariam'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.5, rating_count: 47, sold_count: 690,
    variants: [v('MARI', '১ কেজি', 1000, 1000, 1150, 700, 52)],
  },
  {
    id: 8, slug: 'mazafati-dates-iran', name: 'মাজাফাতি খেজুর', name_en: 'Mazafati Dates (Iran)', category_id: 4,
    origin: 'IR', origin_city: 'বাম, কেরমান', grade: 'a', texture: 'soft', sweetness: 4, size: 'medium',
    short_description: 'কালো, চকচকে, চকলেটের মতো নরম — ইরানের সবচেয়ে প্রিয় খেজুর।',
    description: 'মাজাফাতি খেজুর খুব নরম ও আর্দ্র, তাই "ফ্রেশ খেজুর" হিসেবে পরিচিত। স্বাদ গাঢ় ও চকলেটের মতো। ভালো থাকতে অবশ্যই ফ্রিজে রাখুন।',
    benefits: ['খুব নরম ও রসালো', 'বাচ্চাদের প্রিয়', 'অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ'],
    storage: 'অবশ্যই ফ্রিজে (২–৫°C) রাখুন। ঘরের তাপমাত্রায় ৫–৭ দিনের মধ্যে খেয়ে ফেলুন।',
    images: img('mazafati'), is_featured: 1, is_active: 1, badge: null,
    rating_avg: 4.6, rating_count: 73, sold_count: 940,
    variants: [v('MAZA', '৫০০ গ্রাম', 500, 450, 520, 310, 80), v('MAZA', '১ কেজি', 1000, 850, 980, 590, 7)],
  },
  {
    id: 9, slug: 'zahidi-dates-iraq', name: 'জাহিদি খেজুর', name_en: 'Zahidi Dates (Iraq)', category_id: 4,
    origin: 'IQ', origin_city: 'বসরা', grade: 'standard', texture: 'dry', sweetness: 2, size: 'medium',
    short_description: 'সোনালি-হলুদ, শুকনো ও কম মিষ্টি — রান্না ও প্রতিদিনের নাশতায়।',
    description: 'ইরাকের জাহিদি খেজুর শুকনো ধরনের, কম মিষ্টি ও কিছুটা বাদামের মতো স্বাদ। অনেকদিন ভালো থাকে। খেজুরের হালুয়া, পায়েস বা বেকিংয়ে দারুণ।',
    benefits: ['কম মিষ্টি', 'দীর্ঘদিন সংরক্ষণযোগ্য', 'সাশ্রয়ী দাম'],
    storage: STORAGE, images: img('zahidi'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.3, rating_count: 22, sold_count: 260,
    variants: [v('ZAHI', '১ কেজি', 1000, 550, 650, 360, 95)],
  },
  {
    id: 10, slug: 'deglet-noor-tunisia', name: 'ডেগলেট নূর (ডালসহ)', name_en: 'Deglet Noor on Branch (Tunisia)', category_id: 4,
    origin: 'TN', origin_city: 'তোজুর', grade: 'premium', texture: 'semi', sweetness: 3, size: 'medium',
    short_description: 'স্বচ্ছ অ্যাম্বার রঙ, ডালসহ প্যাক — "আলোর খেজুর" খ্যাত তিউনিসিয়ার খেজুর।',
    description: 'ডেগলেট নূর মানে "আলোর আঙুল"। আলোর সামনে ধরলে খেজুরটি প্রায় স্বচ্ছ দেখায়। ডালসহ প্যাক করা হয় বলে দেখতে যেমন সুন্দর, টাটকাও থাকে বেশি দিন।',
    benefits: ['মাঝারি মিষ্টি, হালকা মধুর ঘ্রাণ', 'উপহারের জন্য সুন্দর'],
    storage: STORAGE, images: img('deglet-noor'), is_featured: 1, is_active: 1, badge: 'new',
    rating_avg: 4.7, rating_count: 19, sold_count: 140,
    variants: [v('DEGL', '৫০০ গ্রাম', 500, 700, 800, 480, 36), v('DEGL', '১ কেজি', 1000, 1350, 1550, 940, 12)],
  },
  {
    id: 11, slug: 'khalas-dates', name: 'খালাস খেজুর', name_en: 'Khalas Dates', category_id: 2,
    origin: 'SA', origin_city: 'আল-আহসা', grade: 'a', texture: 'semi', sweetness: 4, size: 'medium',
    short_description: 'ক্যারামেল রঙের মসৃণ খেজুর — আরব দেশে কফির সাথে সবচেয়ে প্রিয়।',
    description: 'খালাস খেজুর আল-আহসার ঐতিহ্যবাহী জাত। মসৃণ, অ্যাম্বার-বাদামি, মুখে ক্যারামেলের মতো স্বাদ। আরব আতিথেয়তায় কাহওয়ার সাথে পরিবেশন করা হয়।',
    benefits: ['মসৃণ ক্যারামেল স্বাদ', 'অতিথি আপ্যায়নে আদর্শ'],
    storage: STORAGE, images: img('khalas'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.6, rating_count: 27, sold_count: 210,
    variants: [v('KHAL', '১ কেজি', 1000, 900, 1050, 630, 44)],
  },
  {
    id: 12, slug: 'segai-dates', name: 'সাগাই খেজুর', name_en: 'Segai Dates', category_id: 2,
    origin: 'SA', origin_city: 'রিয়াদ', grade: 'a', texture: 'dry', sweetness: 3, size: 'medium',
    short_description: 'দুই রঙের খেজুর — মচমচে সোনালি মাথা, নরম বাদামি শরীর।',
    description: 'সাগাই খেজুরের মাথার দিক সোনালি ও মচমচে, নিচের অংশ নরম। এক কামড়ে দুই রকম টেক্সচার — যারা নতুন কিছু চেখে দেখতে চান তাদের জন্য।',
    benefits: ['অনন্য দুই-টেক্সচার', 'মাঝারি মিষ্টি'],
    storage: STORAGE, images: img('segai'), is_featured: 0, is_active: 1, badge: null,
    rating_avg: 4.4, rating_count: 15, sold_count: 120,
    variants: [v('SEGA', '১ কেজি', 1000, 1050, 1200, 740, 9)],
  },
  {
    id: 13, slug: 'ambar-dates-madinah', name: 'আম্বার খেজুর', name_en: 'Ambar Dates (Madinah)', category_id: 1,
    origin: 'SA', origin_city: 'মদিনা', grade: 'premium', texture: 'soft', sweetness: 4, size: 'jumbo',
    short_description: 'মদিনার সবচেয়ে বড় খেজুর — মাংসল, নরম, রাজকীয় উপহার।',
    description: 'আম্বার খেজুর মদিনার বড় আকারের প্রিমিয়াম জাত। পুরু মাংসল অংশ, ছোট আঁটি, নরম ও সুগন্ধি। বিশেষ উপহার ও বিশেষ দিনের জন্য।',
    benefits: ['বড় ও মাংসল', 'ছোট আঁটি', 'প্রিমিয়াম উপহার'],
    storage: STORAGE, images: img('ambar'), is_featured: 1, is_active: 1, badge: null,
    rating_avg: 4.8, rating_count: 33, sold_count: 190,
    variants: [v('AMBR', '৫০০ গ্রাম', 500, 1150, 1300, 830, 20), v('AMBR', '১ কেজি', 1000, 2200, 2500, 1600, 2)],
  },
  {
    id: 14, slug: 'deshi-khejur-jashore', name: 'দেশি খেজুর (যশোর)', name_en: 'Deshi Dates (Jashore)', category_id: 5,
    origin: 'BD', origin_city: 'যশোর', grade: 'standard', texture: 'soft', sweetness: 3, size: 'small',
    short_description: 'যশোরের গাছ থেকে মৌসুমি দেশি খেজুর — টাটকা, ছোট, প্রাকৃতিক মিষ্টি।',
    description: 'বাংলাদেশের যশোর ও চুয়াডাঙ্গার কৃষকদের কাছ থেকে সরাসরি সংগ্রহ করা দেশি খেজুর। আকারে ছোট, রং কমলা-বাদামি, স্বাদে হালকা মিষ্টি। কোনো কেমিক্যাল বা প্রিজারভেটিভ নেই। মৌসুমি পণ্য — স্টক সীমিত।',
    benefits: ['কৃষকের কাছ থেকে সরাসরি', 'কেমিক্যাল-মুক্ত', 'দেশি পণ্যকে সমর্থন'],
    storage: 'ফ্রিজে রাখুন এবং ৭–১০ দিনের মধ্যে খেয়ে ফেলুন।',
    images: img('deshi'), is_featured: 1, is_active: 1, badge: 'new',
    rating_avg: 4.4, rating_count: 18, sold_count: 160,
    variants: [v('DESH', '১ কেজি', 1000, 350, 420, 210, 120, 20), v('DESH', '৫ কেজি', 5000, 1650, 2000, 1000, 15, 5)],
  },
  {
    id: 15, slug: 'barakah-premium-gift-box', name: 'বারাকাহ প্রিমিয়াম গিফট বক্স', name_en: 'Barakah Premium Gift Box', category_id: 6,
    origin: 'SA', origin_city: 'মিক্সড', grade: 'premium', texture: 'semi', sweetness: 4, size: 'large',
    short_description: 'আজওয়া, মেডজুল ও সুক্কারি — তিন সেরা খেজুর এক রাজকীয় বক্সে।',
    description: 'প্রিয়জনকে বারাকাহ উপহার দিন। সবুজ-সোনালি হার্ডবোর্ড বক্সে আজওয়া, মেডজুল জাম্বো ও সুক্কারি খেজুর আলাদা খোপে সাজানো। সাথে আপনার নিজের লেখা শুভেচ্ছা কার্ড (চেকআউটে নোটে লিখুন)।',
    benefits: ['৩ রকম প্রিমিয়াম খেজুর', 'শুভেচ্ছা কার্ড ফ্রি', 'কর্পোরেট অর্ডারে বিশেষ মূল্য'],
    storage: STORAGE, images: ['/images/products/gift-box.webp', '/images/products/ajwa.webp', '/images/products/medjool.webp', '/images/products/sukkari.webp'],
    is_featured: 1, is_active: 1, badge: 'ramadan',
    rating_avg: 4.9, rating_count: 41, sold_count: 330,
    variants: [v('GIFT', '১ কেজি বক্স', 1000, 2450, 2800, 1700, 18, 6), v('GIFT', '১.৫ কেজি বক্স', 1500, 3950, 4500, 2750, 8, 5)],
  },
]

export const suppliers = [
  { id: 1, name: 'Abdullah Al-Harbi', company: 'Al-Madinah Dates Trading Est.', phone: '+966 55 123 4567', email: 'sales@almadinahdates.example', country: 'সৌদি আরব', address: 'Al-Awali, Madinah', notes: 'আজওয়া, সাফাওয়ি, আম্বার', is_active: 1, created_at: '2026-01-10' },
  { id: 2, name: 'Fahad Al-Qassimi', company: 'Qassim Farms Export', phone: '+966 50 987 6543', email: 'export@qassimfarms.example', country: 'সৌদি আরব', address: 'Buraydah, Qassim', notes: 'সুক্কারি, মাবরুম, কালমি, সাগাই', is_active: 1, created_at: '2026-01-12' },
  { id: 3, name: 'Omar Haddad', company: 'Jordan Valley Medjool Co.', phone: '+962 79 555 1122', email: 'info@jvmedjool.example', country: 'জর্ডান', address: 'Jordan Valley', notes: 'মেডজুল জাম্বো/লার্জ', is_active: 1, created_at: '2026-02-01' },
  { id: 4, name: 'Reza Karimi', company: 'Bam Dried Fruits Co.', phone: '+98 912 345 6789', email: 'sales@bamfruits.example', country: 'ইরান', address: 'Bam, Kerman', notes: 'মাজাফাতি, মরিয়ম', is_active: 1, created_at: '2026-02-15' },
  { id: 5, name: 'মোঃ রফিকুল ইসলাম', company: 'চট্টগ্রাম ফ্রুটস ইমপোর্টার্স', phone: '+880 1711-000000', email: 'ctgfruits@example.com', country: 'বাংলাদেশ', address: 'খাতুনগঞ্জ, চট্টগ্রাম', notes: 'জাহিদি, খালাস, ডেগলেট নূর — লোকাল ইমপোর্টার', is_active: 1, created_at: '2026-03-01' },
  { id: 6, name: 'আব্দুল মালেক', company: 'যশোর খেজুর চাষী সমিতি', phone: '+880 1811-000000', email: '', country: 'বাংলাদেশ', address: 'চৌগাছা, যশোর', notes: 'দেশি খেজুর (মৌসুমি)', is_active: 1, created_at: '2026-03-05' },
]

export const coupons = [
  { id: 1, code: 'BARAKAH10', type: 'percent', value: 10, min_order: 1000, max_discount: 300, usage_limit: 500, used_count: 37, starts_at: '2026-01-01', expires_at: '2027-12-31', is_active: 1 },
  { id: 2, code: 'RAMADAN200', type: 'fixed', value: 200, min_order: 2500, max_discount: null, usage_limit: 1000, used_count: 112, starts_at: '2026-01-01', expires_at: '2027-04-30', is_active: 1 },
  { id: 3, code: 'WELCOME50', type: 'fixed', value: 50, min_order: 500, max_discount: null, usage_limit: null, used_count: 64, starts_at: '2026-01-01', expires_at: '2027-12-31', is_active: 1 },
]

export const settings = {
  store_name: 'Barakah Global Mart',
  tagline: 'Shop Halal, Live Blessed',
  phone: '+880 1958-353805',
  whatsapp: '8801958353805',
  email: 'info@barakahglobalmart.com',
  address: 'গেন্ডা, সাভার, ঢাকা',
  address_en: 'Genda, Savar, Dhaka',
  shipping_inside_dhaka: 70,
  shipping_outside_dhaka: 130,
  free_shipping_min: 3000,
  bkash_number: '01958-353805',
  nagad_number: '01958-353805',
  cod_enabled: 1,
  bkash_enabled: 1,
  nagad_enabled: 1,
  low_stock_default: 10,
  facebook: 'https://facebook.com/',
  announcement: '৩,০০০ টাকার বেশি অর্ডারে সারা দেশে ফ্রি ডেলিভারি',
}

const customerSeed = [
  ['রাশেদুল করিম', '01711223344', 'rashed@example.com', 'মিরপুর ১০, ঢাকা', 'inside'],
  ['ফাতেমা আক্তার', '01822334455', 'fatema@example.com', 'ধানমন্ডি ২৭, ঢাকা', 'inside'],
  ['মোঃ সাকিব হাসান', '01933445566', 'sakib@example.com', 'আগ্রাবাদ, চট্টগ্রাম', 'outside'],
  ['নুসরাত জাহান', '01644556677', 'nusrat@example.com', 'সাভার, ঢাকা', 'inside'],
  ['আরিফ হোসেন', '01555667788', 'arif@example.com', 'জিন্দাবাজার, সিলেট', 'outside'],
  ['তানজিলা রহমান', '01766778899', 'tanzila@example.com', 'উত্তরা সেক্টর ৭, ঢাকা', 'inside'],
  ['ইমরান খান', '01877889900', 'imran@example.com', 'সাহেব বাজার, রাজশাহী', 'outside'],
  ['সুমাইয়া ইসলাম', '01988990011', 'sumaiya@example.com', 'বসুন্ধরা আ/এ, ঢাকা', 'inside'],
]

export const users = [
  { id: 1, name: 'Admin', email: 'admin@barakahglobalmart.com', phone: '01958353805', password: 'admin123', role: 'admin', status: 'active', created_at: '2026-01-01T09:00:00Z' },
  { id: 2, name: 'স্টোর ম্যানেজার', email: 'manager@barakahglobalmart.com', phone: '01958000000', password: 'manager123', role: 'manager', status: 'active', created_at: '2026-01-02T09:00:00Z' },
  { id: 3, name: 'ডেমো কাস্টমার', email: 'customer@demo.com', phone: '01700000000', password: '123456', role: 'customer', status: 'active', created_at: '2026-06-01T09:00:00Z' },
  ...customerSeed.map((c, i) => ({ id: 10 + i, name: c[0], phone: c[1], email: c[2], password: null, role: 'customer', status: 'active', created_at: `2026-0${(i % 8) + 2}-1${i}T10:00:00Z` })),
]

export const addresses = [
  { id: 1, user_id: 3, label: 'বাসা', name: 'ডেমো কাস্টমার', phone: '01700000000', zone: 'inside', city: 'ঢাকা', area: 'মোহাম্মদপুর', address_line: 'বাসা ১২, রোড ৫, মোহাম্মদী হাউজিং', is_default: 1 },
]

// Deterministic pseudo random so the demo looks the same each load
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

export function buildOrders() {
  const r = rng(42)
  const now = new Date()
  const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'pending', 'pending', 'cancelled', 'delivered']
  const payments = ['cod', 'cod', 'cod', 'bkash', 'nagad', 'bkash']
  const orders = []
  const allVariants = products.flatMap((p) => p.variants.map((x) => ({ ...x, product: p })))
  const buyers = [...customerSeed.map((c, i) => ({ id: 10 + i, name: c[0], phone: c[1], email: c[2], address: c[3], zone: c[4] })), { id: 3, name: 'ডেমো কাস্টমার', phone: '01700000000', email: 'customer@demo.com', address: 'বাসা ১২, রোড ৫, মোহাম্মদপুর, ঢাকা', zone: 'inside' }]
  for (let i = 0; i < 46; i++) {
    const daysAgo = Math.floor(r() * 30)
    const created = new Date(now.getTime() - daysAgo * 86400000 - Math.floor(r() * 36000000))
    const b = buyers[Math.floor(r() * buyers.length)]
    const n = 1 + Math.floor(r() * 3)
    const items = []
    for (let k = 0; k < n; k++) {
      const vv = allVariants[Math.floor(r() * allVariants.length)]
      if (items.find((x) => x.variant_id === vv.id)) continue
      const qty = 1 + Math.floor(r() * 2)
      items.push({ product_id: vv.product.id, variant_id: vv.id, product_name: vv.product.name, variant_label: vv.label, sku: vv.sku, image: vv.product.images[0], unit_price: vv.price, cost_price: vv.cost_price, qty, line_total: vv.price * qty })
    }
    const subtotal = items.reduce((s, x) => s + x.line_total, 0)
    const shipping = subtotal >= 3000 ? 0 : b.zone === 'inside' ? 70 : 130
    const status = daysAgo > 6 ? statuses[Math.floor(r() * 4)] : statuses[Math.floor(r() * statuses.length)]
    const pm = payments[Math.floor(r() * payments.length)]
    const id = i + 1
    orders.push({
      id,
      order_number: `BGM-${String(created.getFullYear()).slice(2)}${String(created.getMonth() + 1).padStart(2, '0')}-${String(1000 + id)}`,
      user_id: b.id,
      customer_name: b.name, phone: b.phone, email: b.email,
      shipping_zone: b.zone, city: b.zone === 'inside' ? 'ঢাকা' : b.address.split(', ').pop(), area: '', address_line: b.address,
      items, subtotal, discount: 0, shipping_fee: shipping, total: subtotal + shipping, coupon_code: null,
      payment_method: pm, payment_status: status === 'delivered' || pm !== 'cod' ? 'paid' : 'unpaid', transaction_id: pm === 'cod' ? null : 'TX' + Math.floor(r() * 1e8),
      status, notes: '', stock_restored: status === 'cancelled' ? 1 : 0,
      created_at: created.toISOString(), updated_at: created.toISOString(),
      history: [{ status: 'pending', note: 'অর্ডার গ্রহণ করা হয়েছে', created_at: created.toISOString() }, ...(status !== 'pending' ? [{ status, note: '', created_at: new Date(created.getTime() + 86400000).toISOString() }] : [])],
    })
  }
  return orders.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o, i, arr) => ({ ...o, id: arr.length - i }))
}

export const reviews = [
  { id: 1, product_id: 1, user_id: 10, name: 'রাশেদুল করিম', rating: 5, comment: 'আসল আজওয়া, প্যাকিং খুব পরিষ্কার। আম্মা খুব খুশি হয়েছেন।', status: 'approved', created_at: '2026-11-02T10:00:00Z' },
  { id: 2, product_id: 1, user_id: 11, name: 'ফাতেমা আক্তার', rating: 5, comment: 'সাভারে পরের দিনই ডেলিভারি পেয়েছি। খেজুরগুলো টাটকা, কোনো ধুলা নেই।', status: 'approved', created_at: '2026-11-10T10:00:00Z' },
  { id: 3, product_id: 2, user_id: 12, name: 'মোঃ সাকিব হাসান', rating: 5, comment: 'মেডজুলগুলো সত্যিই জাম্বো সাইজ। চট্টগ্রামে ৩ দিনে পেয়েছি।', status: 'approved', created_at: '2026-10-21T10:00:00Z' },
  { id: 4, product_id: 4, user_id: 13, name: 'নুসরাত জাহান', rating: 4, comment: 'খুব নরম আর মিষ্টি। বাচ্চারা পছন্দ করে। দাম আরেকটু কম হলে ভালো হতো।', status: 'approved', created_at: '2026-11-15T10:00:00Z' },
  { id: 5, product_id: 15, user_id: 15, name: 'তানজিলা রহমান', rating: 5, comment: 'অফিসের জন্য ১০টা গিফট বক্স নিয়েছি — বক্সটা দেখতে খুবই প্রিমিয়াম।', status: 'approved', created_at: '2026-11-20T10:00:00Z' },
  { id: 6, product_id: 8, user_id: 14, name: 'আরিফ হোসেন', rating: 5, comment: 'মাজাফাতি একদম চকলেটের মতো নরম। ফ্রিজে রেখে খাচ্ছি।', status: 'approved', created_at: '2026-11-25T10:00:00Z' },
  { id: 7, product_id: 3, user_id: 16, name: 'ইমরান খান', rating: 4, comment: 'মিষ্টি কম, আব্বুর জন্য নিয়েছি। ভালো লেগেছে।', status: 'pending', created_at: '2026-12-05T10:00:00Z' },
]

export const faqs = [
  { q: 'খেজুর কি আসল ও টাটকা?', a: 'প্রতিটি লট আমরা সরাসরি সরবরাহকারী বা বিশ্বস্ত আমদানিকারকের কাছ থেকে সংগ্রহ করি। প্যাকিংয়ের আগে হাতে বাছাই করে নষ্ট বা শুকিয়ে যাওয়া খেজুর আলাদা করা হয়। প্রতিটি প্যাকেটে লট নম্বর থাকে।' },
  { q: 'ডেলিভারি চার্জ ও সময় কত?', a: 'ঢাকা সিটির ভেতরে ৭০ টাকা (২৪–৪৮ ঘণ্টা), ঢাকার বাইরে ১৩০ টাকা (২–৪ দিন)। ৩,০০০ টাকার বেশি অর্ডারে ডেলিভারি ফ্রি।' },
  { q: 'কিভাবে পেমেন্ট করবো?', a: 'পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারি, অথবা বিকাশ/নগদে সেন্ড মানি করে ট্রানজেকশন আইডি দিয়ে অর্ডার করতে পারেন।' },
  { q: 'খেজুর পছন্দ না হলে কী হবে?', a: 'ডেলিভারির সময় প্যাকেট খুলে দেখে নিন। নষ্ট, ভুল বা কম ওজনের পণ্য হলে সাথে সাথে ফেরত দিন, অথবা ২৪ ঘণ্টার মধ্যে ছবিসহ আমাদের জানান — আমরা বদলে দেবো বা টাকা ফেরত দেবো।' },
  { q: 'খেজুর কিভাবে সংরক্ষণ করবো?', a: 'এয়ারটাইট পাত্রে ঠান্ডা, শুকনো জায়গায় রাখুন। মাজাফাতি ও দেশি খেজুরের মতো নরম খেজুর অবশ্যই ফ্রিজে রাখুন।' },
  { q: 'কর্পোরেট বা পাইকারি অর্ডার কি নেন?', a: 'হ্যাঁ। ১০টির বেশি গিফট বক্স বা ২০ কেজির বেশি খেজুরের জন্য বিশেষ মূল্য দেওয়া হয়। +880 1958-353805 নম্বরে কল বা হোয়াটসঅ্যাপ করুন।' },
]
