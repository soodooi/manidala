-- ManiDala 数据库 Schema
-- Database: manidala-db (ID: 9aa23fdd-5100-413d-94d7-448c709e5abc)
-- Updated: 2026-01-14
-- 说明: 字段名与 SDS API 保持一致

-- ============================================
-- 1. accounts（用户账户）
-- ============================================
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password_hash TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar TEXT,
  bio TEXT,
  role TEXT DEFAULT 'customer',
  status INTEGER DEFAULT 1,
  external_id TEXT,
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_accounts_email ON accounts(email);
CREATE INDEX idx_accounts_role ON accounts(role);
CREATE INDEX idx_accounts_external_id ON accounts(external_id);

-- ============================================
-- 2. base_products（SDS 基础产品 - 字段与 SDS API 一致）
-- ============================================
CREATE TABLE base_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- SDS 基础字段（列表 API）
  sds_id INTEGER UNIQUE,        -- SDS 产品ID
  name TEXT,                    -- 产品名称（中文）
  english_name TEXT,            -- 英文名称
  sku TEXT,                     -- SKU编码
  img_url TEXT,                 -- 主图URL
  thumb_img_url TEXT,           -- 缩略图URL
  parent_id INTEGER,            -- 父产品ID
  category_id INTEGER,          -- 分类ID
  
  -- SDS 详情字段（详情 API）
  cost_price REAL,              -- 成本价 (CNY)
  recommended_price REAL,       -- 建议零售价 (CNY)
  current_price REAL,           -- 当前价格
  original_price REAL,          -- 原价
  description TEXT,             -- 产品描述
  weight REAL,                  -- 重量
  
  -- JSON 字段（存储完整数据）
  categories TEXT,              -- 分类数组 JSON
  texture TEXT,                 -- 材质信息 JSON
  subproducts TEXT,             -- 子产品/规格 JSON
  print_areas TEXT,             -- 印刷区域 JSON
  dimensions TEXT,              -- 尺寸信息 JSON
  images TEXT,                  -- 图片数组 JSON
  
  -- 原始数据（完整保存）
  raw_list_data TEXT,           -- 列表 API 原始 JSON
  raw_detail_data TEXT,         -- 详情 API 原始 JSON
  
  -- 系统字段
  source TEXT DEFAULT 'sds',    -- 数据来源
  has_detail INTEGER DEFAULT 0, -- 是否已获取详情
  status TEXT DEFAULT 'active', -- 状态: active, inactive
  
  -- 时间
  synced_at TEXT,               -- 同步时间
  detail_synced_at TEXT,        -- 详情同步时间
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_base_products_sds_id ON base_products(sds_id);
CREATE INDEX idx_base_products_sku ON base_products(sku);
CREATE INDEX idx_base_products_category_id ON base_products(category_id);
CREATE INDEX idx_base_products_status ON base_products(status);
CREATE INDEX idx_base_products_has_detail ON base_products(has_detail);

-- ============================================
-- 3. end_products（成品 - 字段与 Shoplazza API 一致）
-- ============================================
CREATE TABLE end_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Shoplazza 字段
  shoplazza_id TEXT UNIQUE,     -- Shoplazza 产品ID
  title TEXT,                   -- 产品标题
  body_html TEXT,               -- 产品描述 HTML
  vendor TEXT,                  -- 供应商
  product_type TEXT,            -- 产品类型
  handle TEXT,                  -- URL handle
  tags TEXT,                    -- 标签
  
  -- 图片
  image_src TEXT,               -- 主图 URL
  images TEXT,                  -- 图片数组 JSON
  
  -- 价格和库存
  price REAL,                   -- 售价
  compare_at_price REAL,        -- 原价
  currency TEXT DEFAULT 'USD',
  
  -- 变体
  variants TEXT,                -- 变体数组 JSON
  options TEXT,                 -- 选项数组 JSON
  
  -- 状态
  published_at TEXT,            -- 发布时间
  status TEXT DEFAULT 'draft',  -- draft, active, archived
  
  -- 关联
  base_product_id INTEGER,      -- 关联的基础产品 sds_id
  designer_id INTEGER,          -- 设计师ID
  design_data TEXT,             -- 设计数据 JSON
  
  -- 原始数据
  raw_data TEXT,                -- Shoplazza 原始 JSON
  
  -- 时间
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT,
  
  FOREIGN KEY (base_product_id) REFERENCES base_products(sds_id),
  FOREIGN KEY (designer_id) REFERENCES accounts(id)
);

CREATE INDEX idx_end_products_shoplazza ON end_products(shoplazza_id);
CREATE INDEX idx_end_products_base_product ON end_products(base_product_id);
CREATE INDEX idx_end_products_designer ON end_products(designer_id);
CREATE INDEX idx_end_products_status ON end_products(status);


-- ============================================
-- 4. images（图片资源）
-- ============================================
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT DEFAULT 'design',
  entity_id INTEGER,
  url TEXT,
  thumbnail TEXT,
  alt_text TEXT,
  metadata TEXT,
  spu_code TEXT,
  ai_tags TEXT,
  ai_status TEXT DEFAULT 'pending',
  ai_description TEXT,
  artist_id TEXT DEFAULT 'anonymous',
  source TEXT DEFAULT 'upload',
  status TEXT DEFAULT 'active',
  view_count INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_images_type ON images(type);
CREATE INDEX idx_images_entity ON images(entity_id);
CREATE INDEX idx_images_spu_code ON images(spu_code);

-- ============================================
-- 5. orders（订单 - Shoplazza 同步）
-- ============================================
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shoplazza_id TEXT UNIQUE,
  order_number TEXT,
  email TEXT,
  phone TEXT,
  customer_name TEXT,
  total_price REAL DEFAULT 0,
  subtotal_price REAL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  financial_status TEXT DEFAULT 'pending',
  fulfillment_status TEXT DEFAULT 'unfulfilled',
  line_items TEXT,
  shipping_address TEXT,
  billing_address TEXT,
  note TEXT,
  tags TEXT,
  created_at TEXT,
  updated_at TEXT,
  paid_at TEXT,
  cancelled_at TEXT,
  closed_at TEXT
);

CREATE INDEX idx_orders_shoplazza_id ON orders(shoplazza_id);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_financial_status ON orders(financial_status);

-- ============================================
-- 6. sds_config（SDS API 配置）
-- ============================================
CREATE TABLE sds_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app_id TEXT NOT NULL,
  app_secret TEXT NOT NULL,
  merchant_no TEXT DEFAULT 'Pandagooo',
  api_base TEXT DEFAULT 'https://merchantapi.sdspod.com',
  status TEXT DEFAULT 'active',
  created_at TEXT,
  updated_at TEXT
);

-- ============================================
-- 7. collections（集合）
-- ============================================
CREATE TABLE collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  status INTEGER DEFAULT 1,
  created_at TEXT
);

-- ============================================
-- 8. webhook_logs（Webhook 日志）
-- ============================================
CREATE TABLE webhook_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic TEXT,
  shop_domain TEXT,
  payload TEXT,
  signature TEXT,
  status TEXT DEFAULT 'received',
  processed_at TEXT,
  created_at TEXT
);

CREATE INDEX idx_webhook_logs_topic ON webhook_logs(topic);
