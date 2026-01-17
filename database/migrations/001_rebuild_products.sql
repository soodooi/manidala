-- 迁移脚本: 重建产品表
-- 执行: wrangler d1 execute manidala-db --file=./migrations/001_rebuild_products.sql

-- ============================================
-- 1. 删除旧表
-- ============================================
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS sds_products;
DROP TABLE IF EXISTS product_raw;
DROP TABLE IF EXISTS end_products;
DROP TABLE IF EXISTS designs;

-- ============================================
-- 2. base_products（SDS 基础产品 - 字段与 SDS API 一致）
-- ============================================
CREATE TABLE base_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- SDS 基础字段（列表 API 返回）
  sds_id INTEGER UNIQUE,         -- SDS 产品ID
  name TEXT,                     -- 产品名称（中文）
  english_name TEXT,             -- 英文名称
  sku TEXT,                      -- SKU编码
  img_url TEXT,                  -- 主图URL
  thumb_img_url TEXT,            -- 缩略图URL
  parent_id INTEGER,             -- 父产品ID
  category_id INTEGER,           -- 分类ID
  
  -- SDS 详情字段（详情 API 返回）
  cost_price REAL,               -- 成本价 (CNY)
  recommended_price REAL,        -- 建议零售价 (CNY)
  current_price REAL,            -- 当前价格
  original_price REAL,           -- 原价
  description TEXT,              -- 产品描述
  weight REAL,                   -- 重量
  
  -- JSON 字段（存储完整数据）
  categories TEXT,               -- 分类数组 JSON
  texture TEXT,                  -- 材质信息 JSON
  subproducts TEXT,              -- 子产品/规格 JSON
  print_areas TEXT,              -- 印刷区域 JSON
  dimensions TEXT,               -- 尺寸信息 JSON
  images TEXT,                   -- 图片数组 JSON
  
  -- 原始数据（完整保存）
  raw_list_data TEXT,            -- 列表 API 原始 JSON
  raw_detail_data TEXT,          -- 详情 API 原始 JSON
  
  -- 系统字段
  source TEXT DEFAULT 'sds',
  has_detail INTEGER DEFAULT 0,  -- 0=只有列表数据, 1=已获取详情
  status TEXT DEFAULT 'active',
  
  -- 时间
  synced_at TEXT,
  detail_synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_base_products_sds_id ON base_products(sds_id);
CREATE INDEX idx_base_products_sku ON base_products(sku);
CREATE INDEX idx_base_products_category_id ON base_products(category_id);
CREATE INDEX idx_base_products_has_detail ON base_products(has_detail);
CREATE INDEX idx_base_products_status ON base_products(status);

-- ============================================
-- 3. end_products（成品 - 字段与 Shoplazza API 一致）
-- ============================================
CREATE TABLE end_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Shoplazza 字段
  shoplazza_id TEXT UNIQUE,      -- Shoplazza 产品ID
  title TEXT,                    -- 产品标题
  body_html TEXT,                -- 产品描述 HTML
  vendor TEXT,                   -- 供应商
  product_type TEXT,             -- 产品类型
  handle TEXT,                   -- URL handle
  tags TEXT,                     -- 标签
  
  -- 图片
  image_src TEXT,                -- 主图 URL
  images TEXT,                   -- 图片数组 JSON
  
  -- 价格和库存
  price REAL,                    -- 售价
  compare_at_price REAL,         -- 原价
  currency TEXT DEFAULT 'USD',
  
  -- 变体
  variants TEXT,                 -- 变体数组 JSON
  options TEXT,                  -- 选项数组 JSON
  
  -- 状态
  published_at TEXT,             -- 发布时间
  status TEXT DEFAULT 'draft',   -- draft, active, archived
  
  -- 关联
  base_product_id INTEGER,       -- 关联的基础产品 sds_id
  designer_id INTEGER,           -- 设计师ID
  design_data TEXT,              -- 设计数据 JSON
  
  -- 原始数据
  raw_data TEXT,                 -- Shoplazza 原始 JSON
  
  -- 时间
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_end_products_shoplazza ON end_products(shoplazza_id);
CREATE INDEX idx_end_products_base_product ON end_products(base_product_id);
CREATE INDEX idx_end_products_designer ON end_products(designer_id);
CREATE INDEX idx_end_products_status ON end_products(status);
