-- ManiDala 推荐系统预计算索引表 (简化版)
-- Migration: 005_recommendation_buckets_v2
-- Date: 2026-01-15

-- 1. 标签桶
CREATE TABLE IF NOT EXISTS tag_buckets (
  tag_code TEXT PRIMARY KEY,
  tag_category TEXT,
  image_ids TEXT,
  scores TEXT,
  image_count INTEGER DEFAULT 0,
  updated_at TEXT
);

-- 2. SPU 桶
CREATE TABLE IF NOT EXISTS spu_buckets (
  spu_code TEXT PRIMARY KEY,
  spu_prefix TEXT,
  image_ids TEXT,
  image_count INTEGER DEFAULT 0,
  primary_image_id INTEGER,
  artist_id TEXT,
  style_tags TEXT,
  total_views INTEGER DEFAULT 0,
  total_downloads INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

-- 3. 用户桶
CREATE TABLE IF NOT EXISTS user_buckets (
  user_id INTEGER PRIMARY KEY,
  username TEXT,
  email TEXT,
  avatar TEXT,
  bio TEXT,
  role TEXT,
  image_ids TEXT,
  image_count INTEGER DEFAULT 0,
  spu_codes TEXT,
  spu_count INTEGER DEFAULT 0,
  design_ids TEXT,
  design_count INTEGER DEFAULT 0,
  follower_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  total_views INTEGER DEFAULT 0,
  total_downloads INTEGER DEFAULT 0,
  total_likes INTEGER DEFAULT 0,
  total_score REAL DEFAULT 0,
  style_tags TEXT,
  primary_style TEXT,
  featured_image_ids TEXT,
  cover_image_id INTEGER,
  first_upload_at TEXT,
  last_upload_at TEXT,
  updated_at TEXT
);

-- 4. 热门排行榜
CREATE TABLE IF NOT EXISTS trending_lists (
  list_type TEXT PRIMARY KEY,
  item_ids TEXT,
  scores TEXT,
  item_count INTEGER DEFAULT 0,
  updated_at TEXT
);

-- 5. 用户推荐缓存
CREATE TABLE IF NOT EXISTS user_rec_cache (
  session_id TEXT PRIMARY KEY,
  rec_type TEXT,
  image_ids TEXT,
  product_ids TEXT,
  design_ids TEXT,
  artist_ids TEXT,
  expires_at TEXT,
  created_at TEXT
);

-- 6. 实体标签关联表
CREATE TABLE IF NOT EXISTS entity_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  tag_code TEXT NOT NULL,
  tag_category TEXT,
  score REAL DEFAULT 0.5,
  created_at TEXT
);

-- 7. 产品分类桶
CREATE TABLE IF NOT EXISTS category_buckets (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT,
  category_name_en TEXT,
  parent_id INTEGER,
  product_ids TEXT,
  product_count INTEGER DEFAULT 0,
  design_ids TEXT,
  design_count INTEGER DEFAULT 0,
  total_views INTEGER DEFAULT 0,
  avg_price REAL DEFAULT 0,
  updated_at TEXT
);

-- 8. 风格组合桶
CREATE TABLE IF NOT EXISTS style_buckets (
  bucket_key TEXT PRIMARY KEY,
  style_tags TEXT,
  image_ids TEXT,
  image_count INTEGER DEFAULT 0,
  avg_score REAL DEFAULT 0,
  updated_at TEXT
);