-- Barakah Global Mart: empty the Orders, Customers, Coupons, Purchase Orders and Suppliers pages.
--
-- Keeps: products, weights/prices, stock levels, stock history, categories, reviews,
--        settings, and admin/manager/staff accounts.
-- Stock levels are NOT changed: deleting orders here does not put stock back.
--
-- ⚠ This cannot be undone. Take a backup first:
--   cPanel > Backup > Download a MySQL Database Backup
-- Run in phpMyAdmin: select the database > SQL tab > paste this file > Go.

SET NAMES utf8mb4;
START TRANSACTION;

-- Purchase Orders (their items are removed with them)
DELETE FROM purchase_orders;

-- Suppliers (after purchase orders, which point to them)
DELETE FROM suppliers;

-- Orders (their items and status history are removed with them)
DELETE FROM orders;

-- Coupons
DELETE FROM coupons;

-- Customers: keep their reviews on the Reviews page, but unlink them first.
-- Addresses and wishlists are removed with the accounts. Staff accounts are not touched.
UPDATE reviews SET user_id = NULL WHERE user_id IN (SELECT id FROM users WHERE role = 'customer');
DELETE FROM users WHERE role = 'customer';

COMMIT;

-- New orders and purchase orders start numbering from 1 again.
ALTER TABLE orders AUTO_INCREMENT = 1;
ALTER TABLE purchase_orders AUTO_INCREMENT = 1;
ALTER TABLE suppliers AUTO_INCREMENT = 1;
ALTER TABLE coupons AUTO_INCREMENT = 1;
