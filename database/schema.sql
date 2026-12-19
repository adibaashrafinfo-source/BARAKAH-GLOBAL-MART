-- =====================================================================
-- Barakah Global Mart — MySQL schema
-- MySQL 5.7+ / MariaDB 10.3+, utf8mb4 (full Bangla support)
-- Import order: 1) schema.sql  2) seed.sql  3) (optional) demo-data.sql
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS contact_messages, newsletter_subscribers, settings, wishlists, reviews, coupons,
  order_status_history, order_items, orders, stock_movements, purchase_order_items, purchase_orders,
  suppliers, product_variants, products, categories, addresses, login_attempts, users;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------- people ----------
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NULL,
  phone         VARCHAR(20)  NULL,
  password_hash VARCHAR(255) NULL COMMENT 'NULL = guest customer created at checkout',
  role          ENUM('customer','staff','manager','admin') NOT NULL DEFAULT 'customer',
  status        ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at    DATETIME NOT NULL,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_phone (phone),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip           VARCHAR(45) NOT NULL,
  attempted_at DATETIME NOT NULL,
  KEY idx_login_ip (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE addresses (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  label        VARCHAR(40)  NULL,
  name         VARCHAR(120) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  zone         ENUM('inside','outside') NOT NULL DEFAULT 'inside',
  city         VARCHAR(80)  NULL,
  area         VARCHAR(120) NULL,
  address_line VARCHAR(500) NOT NULL,
  is_default   TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_addr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- catalog ----------
CREATE TABLE categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  name_en     VARCHAR(120) NULL,
  slug        VARCHAR(140) NOT NULL,
  description VARCHAR(500) NULL,
  image       VARCHAR(500) NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_cat_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE products (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id       INT UNSIGNED NOT NULL,
  name              VARCHAR(200) NOT NULL COMMENT 'Bangla name',
  name_en           VARCHAR(200) NULL,
  slug              VARCHAR(220) NOT NULL,
  origin            CHAR(2) NOT NULL DEFAULT 'SA' COMMENT 'ISO country: SA, JO, IR, IQ, TN, AE, BD',
  origin_city       VARCHAR(80) NULL,
  grade             ENUM('premium','a','standard') NOT NULL DEFAULT 'a',
  texture           ENUM('soft','semi','dry') NOT NULL DEFAULT 'semi',
  sweetness         TINYINT UNSIGNED NOT NULL DEFAULT 3 COMMENT '1-5',
  size              ENUM('small','medium','large','jumbo') NOT NULL DEFAULT 'medium',
  badge             ENUM('bestseller','new','ramadan') NULL,
  short_description VARCHAR(500) NULL,
  description       TEXT NULL,
  benefits          TEXT NULL COMMENT 'JSON array',
  storage           VARCHAR(500) NULL,
  images            TEXT NULL COMMENT 'JSON array of URLs, first = main',
  is_featured       TINYINT(1) NOT NULL DEFAULT 0,
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  rating_avg        DECIMAL(2,1) NOT NULL DEFAULT 0,
  rating_count      INT UNSIGNED NOT NULL DEFAULT 0,
  sold_count        INT UNSIGNED NOT NULL DEFAULT 0,
  meta_title        VARCHAR(200) NULL,
  meta_description  VARCHAR(300) NULL,
  created_at        DATETIME NOT NULL,
  updated_at        DATETIME NULL,
  UNIQUE KEY uq_prod_slug (slug),
  KEY idx_prod_cat (category_id),
  KEY idx_prod_active (is_active, is_featured),
  CONSTRAINT fk_prod_cat FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Each weight option (500g, 1kg, 5kg box) is a variant with its own SKU, price and stock.
CREATE TABLE product_variants (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id    INT UNSIGNED NOT NULL,
  label         VARCHAR(60) NOT NULL,
  weight_g      INT UNSIGNED NOT NULL DEFAULT 0,
  sku           VARCHAR(60) NOT NULL,
  price         DECIMAL(10,2) NOT NULL,
  compare_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  cost_price    DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock         INT NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 10 COMMENT 'Low-stock alert threshold',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_var_sku (sku),
  KEY idx_var_product (product_id),
  KEY idx_var_stock (stock, reorder_level),
  CONSTRAINT fk_var_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- inventory ----------
CREATE TABLE suppliers (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NULL COMMENT 'Contact person',
  company    VARCHAR(160) NOT NULL,
  phone      VARCHAR(40)  NULL,
  email      VARCHAR(190) NULL,
  country    VARCHAR(80)  NULL,
  address    VARCHAR(300) NULL,
  notes      VARCHAR(1000) NULL,
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE purchase_orders (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  po_number     VARCHAR(30) NOT NULL,
  supplier_id   INT UNSIGNED NOT NULL,
  status        ENUM('draft','ordered','received','cancelled') NOT NULL DEFAULT 'draft',
  order_date    DATE NULL,
  expected_date DATE NULL,
  received_date DATE NULL,
  subtotal      DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipping_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  total         DECIMAL(12,2) NOT NULL DEFAULT 0,
  notes         VARCHAR(1000) NULL,
  created_by    INT UNSIGNED NULL,
  created_at    DATETIME NOT NULL,
  UNIQUE KEY uq_po_number (po_number),
  KEY idx_po_status (status),
  CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE purchase_order_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  po_id        INT UNSIGNED NOT NULL,
  variant_id   INT UNSIGNED NOT NULL,
  qty          INT NOT NULL,
  unit_cost    DECIMAL(10,2) NOT NULL,
  received_qty INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_poi_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_poi_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit trail: every unit in or out. variant.stock always equals the last balance_after.
CREATE TABLE stock_movements (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_id    INT UNSIGNED NOT NULL,
  type          ENUM('opening','purchase','sale','return','damage','adjustment') NOT NULL,
  qty           INT NOT NULL COMMENT 'Signed: + in, - out',
  balance_after INT NOT NULL,
  reference     VARCHAR(60) NULL COMMENT 'Order no / PO no / MANUAL',
  note          VARCHAR(255) NULL,
  user_id       INT UNSIGNED NULL,
  created_at    DATETIME NOT NULL,
  KEY idx_mov_variant (variant_id, id),
  KEY idx_mov_type (type),
  KEY idx_mov_created (created_at),
  CONSTRAINT fk_mov_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- sales ----------
CREATE TABLE orders (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number   VARCHAR(30) NOT NULL,
  user_id        INT UNSIGNED NULL,
  customer_name  VARCHAR(120) NOT NULL,
  phone          VARCHAR(20) NOT NULL,
  email          VARCHAR(190) NULL,
  shipping_zone  ENUM('inside','outside') NOT NULL,
  city           VARCHAR(80) NULL,
  area           VARCHAR(120) NULL,
  address_line   VARCHAR(500) NOT NULL,
  subtotal       DECIMAL(12,2) NOT NULL,
  discount       DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipping_fee   DECIMAL(10,2) NOT NULL DEFAULT 0,
  total          DECIMAL(12,2) NOT NULL,
  coupon_code    VARCHAR(40) NULL,
  payment_method ENUM('cod','bkash','nagad') NOT NULL,
  payment_status ENUM('unpaid','paid','refunded') NOT NULL DEFAULT 'unpaid',
  transaction_id VARCHAR(80) NULL,
  status         ENUM('pending','confirmed','processing','shipped','delivered','cancelled','returned') NOT NULL DEFAULT 'pending',
  notes          VARCHAR(1000) NULL,
  stock_restored TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 after cancel/return put stock back',
  created_at     DATETIME NOT NULL,
  updated_at     DATETIME NOT NULL,
  UNIQUE KEY uq_order_number (order_number),
  KEY idx_order_status (status),
  KEY idx_order_phone (phone),
  KEY idx_order_user (user_id),
  KEY idx_order_created (created_at),
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Snapshot of name/price at purchase time, so editing a product never changes old invoices.
CREATE TABLE order_items (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id      INT UNSIGNED NOT NULL,
  product_id    INT UNSIGNED NULL,
  variant_id    INT UNSIGNED NULL,
  product_name  VARCHAR(200) NOT NULL,
  variant_label VARCHAR(60) NOT NULL,
  sku           VARCHAR(60) NULL,
  image         VARCHAR(500) NULL,
  unit_price    DECIMAL(10,2) NOT NULL,
  cost_price    DECIMAL(10,2) NOT NULL DEFAULT 0,
  qty           INT NOT NULL,
  line_total    DECIMAL(12,2) NOT NULL,
  KEY idx_oi_product (product_id),
  KEY idx_oi_variant (variant_id),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_status_history (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NOT NULL,
  status     VARCHAR(20) NOT NULL,
  note       VARCHAR(500) NULL,
  user_id    INT UNSIGNED NULL,
  created_at DATETIME NOT NULL,
  KEY idx_osh_order (order_id),
  CONSTRAINT fk_osh_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE coupons (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code         VARCHAR(40) NOT NULL,
  type         ENUM('percent','fixed') NOT NULL,
  value        DECIMAL(10,2) NOT NULL,
  min_order    DECIMAL(10,2) NOT NULL DEFAULT 0,
  max_discount DECIMAL(10,2) NULL,
  usage_limit  INT NULL,
  used_count   INT NOT NULL DEFAULT 0,
  starts_at    DATE NULL,
  expires_at   DATE NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_coupon_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reviews (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NULL,
  name       VARCHAR(120) NOT NULL,
  photo      VARCHAR(500) NULL,
  rating     TINYINT UNSIGNED NOT NULL,
  comment    TEXT NOT NULL,
  status     ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL,
  KEY idx_rev_product (product_id, status),
  CONSTRAINT fk_rev_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE wishlists (
  user_id    INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, product_id),
  CONSTRAINT fk_wish_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_wish_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- misc ----------
CREATE TABLE settings (
  `key`   VARCHAR(60) PRIMARY KEY,
  `value` TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE newsletter_subscribers (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(190) NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_nl_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contact_messages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  phone      VARCHAR(30) NULL,
  message    TEXT NOT NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
