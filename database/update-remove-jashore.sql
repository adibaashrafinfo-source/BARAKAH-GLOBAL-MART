-- Barakah Global Mart: remove "যশোর" from the deshi dates product and category on a live database
-- that was set up with the older seed.sql. Text only; prices, stock and orders are not touched.
-- Each update changes a row only if it still has the original text, so edits you made in the
-- admin panel are kept.
-- Run in phpMyAdmin: select the database > SQL tab > paste this file > Go.

SET NAMES utf8mb4;

UPDATE categories
SET description = 'বাংলাদেশের কৃষকের গাছ থেকে সরাসরি।'
WHERE slug = 'deshi-khejur' AND description = 'যশোর-চুয়াডাঙ্গার গাছ থেকে সরাসরি।';

UPDATE products
SET name = 'দেশি খেজুর (মৌসুমি)', name_en = 'Deshi Dates (Seasonal)', slug = 'deshi-khejur-seasonal', origin_city = ''
WHERE slug = 'deshi-khejur-jashore';

UPDATE products
SET short_description = 'দেশের গাছ থেকে মৌসুমি দেশি খেজুর — টাটকা, ছোট, প্রাকৃতিক মিষ্টি।'
WHERE slug = 'deshi-khejur-seasonal' AND short_description = 'যশোরের গাছ থেকে মৌসুমি দেশি খেজুর — টাটকা, ছোট, প্রাকৃতিক মিষ্টি।';

UPDATE products
SET description = REPLACE(description, 'বাংলাদেশের যশোর ও চুয়াডাঙ্গার কৃষকদের কাছ থেকে', 'বাংলাদেশের কৃষকদের কাছ থেকে')
WHERE slug = 'deshi-khejur-seasonal';

-- Check: should return 0
SELECT COUNT(*) AS rows_still_mentioning_jashore FROM products
WHERE name LIKE '%যশোর%' OR origin_city LIKE '%যশোর%' OR short_description LIKE '%যশোর%' OR description LIKE '%যশোর%';
