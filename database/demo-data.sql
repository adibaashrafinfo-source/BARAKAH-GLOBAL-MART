-- DEMO / TEST DATA ONLY — sample product reviews to try the Reviews page.
-- Do NOT import on the live store, or remove them before launch:  DELETE FROM reviews;
SET NAMES utf8mb4;

INSERT INTO reviews (product_id, user_id, name, rating, comment, status, created_at) VALUES
  (1, NULL, 'রাশেদুল করিম', 5, 'আসল আজওয়া, প্যাকিং খুব পরিষ্কার। আম্মা খুব খুশি হয়েছেন।', 'approved', '2026-11-02 10:00:00'),
  (1, NULL, 'ফাতেমা আক্তার', 5, 'সাভারে পরের দিনই ডেলিভারি পেয়েছি। খেজুরগুলো টাটকা, কোনো ধুলা নেই।', 'approved', '2026-11-10 10:00:00'),
  (2, NULL, 'মোঃ সাকিব হাসান', 5, 'মেডজুলগুলো সত্যিই জাম্বো সাইজ। চট্টগ্রামে ৩ দিনে পেয়েছি।', 'approved', '2026-10-21 10:00:00'),
  (4, NULL, 'নুসরাত জাহান', 4, 'খুব নরম আর মিষ্টি। বাচ্চারা পছন্দ করে। দাম আরেকটু কম হলে ভালো হতো।', 'approved', '2026-11-15 10:00:00'),
  (15, NULL, 'তানজিলা রহমান', 5, 'অফিসের জন্য ১০টা গিফট বক্স নিয়েছি — বক্সটা দেখতে খুবই প্রিমিয়াম।', 'approved', '2026-11-20 10:00:00'),
  (8, NULL, 'আরিফ হোসেন', 5, 'মাজাফাতি একদম চকলেটের মতো নরম। ফ্রিজে রেখে খাচ্ছি।', 'approved', '2026-11-25 10:00:00'),
  (3, NULL, 'ইমরান খান', 4, 'মিষ্টি কম, আব্বুর জন্য নিয়েছি। ভালো লেগেছে।', 'pending', '2026-12-05 10:00:00');

UPDATE products p SET rating_avg = COALESCE((SELECT ROUND(AVG(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved'), 0), rating_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved');
