-- ManiDala 数据库 Schema（简化版）
-- Database: manidala-db (ID: 9aa23fdd-5100-413d-94d7-448c709e5abc)
-- Updated: 2026-01-11

-- ============================================
-- 1. accounts（用户账户 - 合并 users, customers, artists）
-- ============================================
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password_hash TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar TEXT,
  bio TEXT,
  role TEXT DEFAULT 'customer',  -- 'admin', 'artist', 'customer'
  status INTEGER DEFAULT 1,
  external_id TEXT,              -- Shoplazza customer ID
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_accounts_email ON accounts(email);
CREATE INDEX IF NOT EXISTS idx_accounts_role ON accounts(role);
CREATE INDEX IF NOT EXISTS idx_accounts_external_id ON accounts(external_id);

-- ============================================
-- 2. products（POD 产品模板）
-- ============================================
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_code TEXT NOT NULL DEFAULT 'sds',
  external_id TEXT,
  raw_data_id INTEGER,
  sku TEXT,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  subcategory TEXT,
  base_price REAL,
  currency TEXT DEFAULT 'USD',
  currency_unit TEXT DEFAULT '$',
  weight REAL,
  dimensions TEXT,              -- JSON: {length, width, height, unit}
  images TEXT,                  -- JSON 数组
  variants TEXT,                -- JSON 数组
  attributes TEXT,              -- JSON
  textures TEXT,                -- JSON 数组
  templates TEXT,               -- JSON 数组
  specifications TEXT,          -- JSON
  status INTEGER DEFAULT 1,
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_products_factory ON products(factory_code);
CREATE INDEX IF NOT EXISTS idx_products_external_id ON products(external_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- ============================================
-- 3. designs（设计成品）
-- ============================================
CREATE TABLE IF NOT EXISTS designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER,
  factory_code TEXT NOT NULL DEFAULT 'sds',
  product_id INTEGER,
  external_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  design_data TEXT,
  preview_image TEXT,
  thumbnail TEXT,
  price REAL,
  currency TEXT DEFAULT 'USD',
  status INTEGER DEFAULT 0,           -- 0:草稿, 1:上架, 2:下架
  sales_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  published_at TEXT,
  created_at TEXT,
  updated_at TEXT,
  FOREIGN KEY (artist_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_designs_artist ON designs(artist_id);
CREATE INDEX IF NOT EXISTS idx_designs_factory ON designs(factory_code);
CREATE INDEX IF NOT EXISTS idx_designs_status ON designs(status);

-- ============================================
-- 4. product_shoplazza_mapping（Shoplazza 映射）
-- ============================================
CREATE TABLE IF NOT EXISTS product_shoplazza_mapping (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  end_product_id INTEGER,
  shoplazza_product_id TEXT,
  shoplazza_product_url TEXT,
  shoplazza_handle TEXT,
  synced INTEGER DEFAULT 0,
  synced_at INTEGER,
  created_at INTEGER,
  updated_at INTEGER,
  FOREIGN KEY (end_product_id) REFERENCES designs(id)
);

CREATE INDEX IF NOT EXISTS idx_mapping_end_product ON product_shoplazza_mapping(end_product_id);
CREATE INDEX IF NOT EXISTS idx_mapping_shoplazza_id ON product_shoplazza_mapping(shoplazza_product_id);

-- ============================================
-- 5. images（图片资源）
-- ============================================
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT DEFAULT 'design',           -- 'design', 'product', 'variant', 'layer', 'texture'
  entity_id INTEGER,
  url TEXT,
  thumbnail TEXT,
  alt_text TEXT,
  metadata TEXT,                        -- JSON: width, height, size
  vector_embedding TEXT,
  created_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_images_type ON images(type);
CREATE INDEX IF NOT EXISTS idx_images_entity ON images(entity_id);

-- ============================================
-- 6. tags（标签系统）
-- ============================================
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  type TEXT DEFAULT 'general',          -- 'style', 'color', 'theme', 'object', 'general'
  language TEXT DEFAULT 'zh',
  confidence REAL DEFAULT 1.0,
  usage_count INTEGER DEFAULT 0,
  created_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
CREATE INDEX IF NOT EXISTS idx_tags_type ON tags(type);

-- ============================================
-- 7. entity_tags（实体标签关联）
-- ============================================
CREATE TABLE IF NOT EXISTS entity_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,            -- 'image', 'design', 'product'
  entity_id INTEGER NOT NULL,
  tag_id INTEGER,
  confidence REAL,
  source TEXT,                          -- 'ai', 'manual', 'user'
  created_at TEXT,
  FOREIGN KEY (tag_id) REFERENCES tags(id)
);

CREATE INDEX IF NOT EXISTS idx_entity_tags_entity ON entity_tags(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_tags_tag ON entity_tags(tag_id);

-- ============================================
-- 8. user_favorites（用户收藏）
-- ============================================
CREATE TABLE IF NOT EXISTS user_favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  entity_type TEXT NOT NULL,            -- 'design', 'product', 'image'
  entity_id INTEGER NOT NULL,
  created_at TEXT,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON user_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_entity ON user_favorites(entity_type, entity_id);

-- ============================================
-- 9. config（配置表）
-- ============================================
CREATE TABLE IF NOT EXISTS config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  category TEXT,
  updated_at TEXT
);

-- ============================================
-- 10. collections（集合/专辑）
-- ============================================
CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  status INTEGER DEFAULT 1,
  created_at TEXT
);

-- ============================================
-- 11. collection_items（集合项）
-- ============================================
CREATE TABLE IF NOT EXISTS collection_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collection_id INTEGER NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT,
  FOREIGN KEY (collection_id) REFERENCES collections(id)
);

CREATE INDEX IF NOT EXISTS idx_collection_items_collection ON collection_items(collection_id);

-- ============================================
-- 保留的 SDS 原始数据表（不修改）
-- ============================================
-- sds_products, sds_products_english, sds_raw_products
-- sds_config, sds_product_variants, sds_product_details, etc.
