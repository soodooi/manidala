-- ============================================================
-- ManiDala Creator Hub 数据库 Schema
-- 创建时间: 2026-01-17
-- ============================================================

-- Arts 表（艺术作品）
CREATE TABLE IF NOT EXISTS arts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  
  -- 多语言字段
  title_en TEXT NOT NULL,
  title_zh TEXT,
  title_ja TEXT,
  title_ko TEXT,
  
  description_en TEXT,
  description_zh TEXT,
  description_ja TEXT,
  description_ko TEXT,
  
  tags_en TEXT,                    -- JSON array
  tags_zh TEXT,                    -- JSON array
  tags_ja TEXT,                    -- JSON array
  tags_ko TEXT,                    -- JSON array
  
  -- 图片信息
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  original_image_url TEXT,         -- 原始图片
  
  -- 分类和风格
  category TEXT,                   -- 'abstract', 'animal', 'landscape', 'geometric', 'illustration'
  style TEXT,                      -- 'watercolor', 'oil-painting', 'sketch', 'digital', 'minimalist'
  
  -- 质量和状态
  quality_score REAL DEFAULT 0,   -- 0-1
  status TEXT DEFAULT 'draft',     -- 'draft', 'published', 'archived'
  
  -- 统计数据
  views_count INTEGER DEFAULT 0,
  likes_count INTEGER DEFAULT 0,
  sales_count INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  
  -- 技术参数
  resolution TEXT,                 -- '4000x4000'
  file_size INTEGER,               -- bytes
  format TEXT,                     -- 'PNG', 'JPG'
  has_transparency BOOLEAN DEFAULT FALSE,
  
  -- 向量索引
  vector_embedding TEXT,           -- JSON array of floats
  vector_indexed BOOLEAN DEFAULT FALSE,
  
  -- 时间戳
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  published_at TEXT
);

-- Images 表（普通图片/素材）
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  
  -- 基础信息
  filename TEXT NOT NULL,
  original_filename TEXT,
  
  -- 图片信息
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  
  -- 分类
  category TEXT,                   -- 'reference', 'material', 'draft'
  tags TEXT,                       -- JSON array
  
  -- 技术参数
  resolution TEXT,
  file_size INTEGER,
  format TEXT,
  
  -- 状态
  status TEXT DEFAULT 'active',    -- 'active', 'archived'
  
  -- 是否已转换为 Art
  converted_to_art BOOLEAN DEFAULT FALSE,
  art_id INTEGER,                  -- 关联的 Art ID
  
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广链接表
CREATE TABLE IF NOT EXISTS affiliate_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  code TEXT UNIQUE NOT NULL,
  short_code TEXT UNIQUE,
  target_type TEXT,                -- 'art', 'homepage'
  target_id INTEGER,
  click_count INTEGER DEFAULT 0,
  conversion_count INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  commission REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广点击记录表
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  visitor_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  country TEXT,
  city TEXT,
  device_type TEXT,
  clicked_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广转化记录表
CREATE TABLE IF NOT EXISTS affiliate_conversions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  visitor_id TEXT,
  order_amount REAL,
  commission_amount REAL,
  commission_rate REAL DEFAULT 0.05,
  converted_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 收益记录表
CREATE TABLE IF NOT EXISTS revenue_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  order_id INTEGER,
  type TEXT NOT NULL,              -- 'sale', 'affiliate_commission', 'refund'
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'pending',   -- 'pending', 'completed', 'failed'
  description TEXT,
  metadata TEXT,                   -- JSON
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创作者账户表
CREATE TABLE IF NOT EXISTS artist_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER UNIQUE NOT NULL,
  total_revenue REAL DEFAULT 0,
  available_balance REAL DEFAULT 0,
  frozen_balance REAL DEFAULT 0,
  withdrawn_amount REAL DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 提现申请表
CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  payment_method TEXT NOT NULL,   -- 'stripe', 'paypal', 'bank_transfer'
  payment_account_id TEXT,
  status TEXT DEFAULT 'pending',   -- 'pending', 'processing', 'completed', 'rejected', 'failed'
  reject_reason TEXT,
  transaction_id TEXT,
  processed_by INTEGER,
  processed_at TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创作者资料表
CREATE TABLE IF NOT EXISTS artist_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  display_name TEXT,
  avatar TEXT,
  bio TEXT,
  shop_name TEXT,
  shop_logo TEXT,
  shop_description TEXT,
  payment_method TEXT,
  payment_account TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 索引
-- ============================================================

-- Arts 索引
CREATE INDEX IF NOT EXISTS idx_arts_artist ON arts(artist_id);
CREATE INDEX IF NOT EXISTS idx_arts_status ON arts(status);
CREATE INDEX IF NOT EXISTS idx_arts_category ON arts(category);
CREATE INDEX IF NOT EXISTS idx_arts_style ON arts(style);
CREATE INDEX IF NOT EXISTS idx_arts_quality ON arts(quality_score DESC);
CREATE INDEX IF NOT EXISTS idx_arts_created ON arts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_arts_sales ON arts(sales_count DESC);

-- Images 索引
CREATE INDEX IF NOT EXISTS idx_images_artist ON images(artist_id);
CREATE INDEX IF NOT EXISTS idx_images_status ON images(status);
CREATE INDEX IF NOT EXISTS idx_images_category ON images(category);
CREATE INDEX IF NOT EXISTS idx_images_art ON images(art_id);

-- Affiliate 索引
CREATE INDEX IF NOT EXISTS idx_affiliate_artist ON affiliate_links(artist_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_code ON affiliate_links(code);
CREATE INDEX IF NOT EXISTS idx_clicks_link ON affiliate_clicks(link_id);
CREATE INDEX IF NOT EXISTS idx_clicks_visitor ON affiliate_clicks(visitor_id);
CREATE INDEX IF NOT EXISTS idx_conversions_link ON affiliate_conversions(link_id);
CREATE INDEX IF NOT EXISTS idx_conversions_order ON affiliate_conversions(order_id);

-- Revenue 索引
CREATE INDEX IF NOT EXISTS idx_revenue_artist ON revenue_records(artist_id);
CREATE INDEX IF NOT EXISTS idx_revenue_type ON revenue_records(type);
CREATE INDEX IF NOT EXISTS idx_revenue_created ON revenue_records(created_at DESC);

-- Withdrawal 索引
CREATE INDEX IF NOT EXISTS idx_withdrawal_artist ON withdrawal_requests(artist_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_status ON withdrawal_requests(status);
CREATE INDEX IF NOT EXISTS idx_withdrawal_created ON withdrawal_requests(created_at DESC);

-- ============================================================
-- 初始化数据（可选）
-- ============================================================

-- 插入测试艺术家账户
INSERT OR IGNORE INTO artist_accounts (artist_id, total_revenue, available_balance) 
VALUES (1, 0, 0);

INSERT OR IGNORE INTO artist_profiles (user_id, display_name, bio)
VALUES (1, 'Alice', 'Digital Artist & Illustrator');