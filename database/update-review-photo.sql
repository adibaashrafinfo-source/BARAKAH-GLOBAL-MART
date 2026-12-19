-- Run once on the live database (phpMyAdmin → SQL). Adds the customer photo to reviews.
-- Safe to re-run: it checks the column first.
SET @has := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reviews' AND COLUMN_NAME = 'photo');
SET @sql := IF(@has = 0, 'ALTER TABLE reviews ADD COLUMN photo VARCHAR(500) NULL AFTER name', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;
