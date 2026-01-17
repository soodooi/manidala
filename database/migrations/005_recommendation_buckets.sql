-- ManiDala 推荐系统预计算索引表
-- Migration: 005_recommendation_buckets
-- Date: 2026-01-15
-- 
-- 索引维度:
-- 1. 按标签 (tag_code) - 图片分类检索
-- 2. 按 SPU (spu_code) - 同系列图片聚合
-- 3. 按艺术家 (artist_id → accounts.id) - 创作者作品聚合
-- 4. 按产品分类 (category_id) - 产品分类检索

-- ============================================
-- 1. 标签桶 (tag_buckets)
-- 每个标签一个桶，存储该标签下的图片 ID 列表
-- ============================================
CREATE TABLE IF NOT EXISTS tag_buckets (
  tag_code TEXT PRIMARY KEY,           -- 标签代码: mandala, geometric
  tag_category TEXT,                   -- 分类: taxonomy, style, color, mood
  image_ids TEXT,                      -- JSON: [id1, id2, ...] 按分数排序
  scores TEXT,                         -- JSON: {id: score}
  image_count INTEGER DEFAULT 0,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_tag_buckets_category ON tag_buckets(tag_category);
CREATE INDEX IF NOT EXISTS idx_tag_buckets_count ON tag_buckets(image_count DESC);

-- ============================================
-- 2. SPU 桶 (spu_buckets)
-- 按 SPU 编码聚合同系列图片
-- SPU 格式: MND-{年月}-{序号}，如 MND-2601-0001
-- ============================================
CREATE TABLE IF NOT EXISTS spu_buckets (
  spu_code TEXT PRIMARY KEY,           -- SPU 编码
  spu_prefix TEXT,                     -- SPU 前缀 (MND-2601)，用于按月份查询
  image_ids TEXT,                      -- JSON: 图片 ID 列表（按创建时间倒序）
  image_count INTEGER DEFAULT 0,
  primary_image_id INTEGER,            -- 主图 ID
  artist_id TEXT,                      -- 所属艺术家
  style_tags TEXT,                     -- JSON: 风格标签
  total_views INTEGER DEFAULT 0,
  total_downloads INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_spu_buckets_prefix ON spu_buckets(spu_prefix);
CREATE INDEX IF NOT EXISTS idx_spu_buckets_artist ON spu_buckets(artist_id);
CREATE INDEX IF NOT EXISTS idx_spu_buckets_views ON spu_buckets(total_views DESC);

-- ============================================
-- 3. 用户桶 (user_buckets)
-- 统一用 accounts.id 作为用户标识
-- 艺术家、设计师、普通用户都是用户，通过 role 区分
-- ============================================
CREATE TABLE IF NOT EXISTS user_buckets (
  user_id INTEGER PRIMARY KEY,         -- 用户 ID = accounts.id
  
  -- 基础信息 (冗余存储，避免 JOIN)
  username TEXT,
  email TEXT,
  avatar TEXT,
  bio TEXT,
  role TEXT,                           -- customer, artist, designer, admin
  
  -- 图片相关 (作为艺术家上传的图片)
  image_ids TEXT,                      -- JSON: 图片 ID 列表（按时间倒序）
  image_count INTEGER DEFAULT 0,
  spu_codes TEXT,                      -- JSON: SPU 列表
  spu_count INTEGER DEFAULT 0,
  
  -- 成品相关 (作为设计师创建的成品)
  design_ids TEXT,                     -- JSON: end_products.id 列表
  design_count INTEGER DEFAULT 0,
  
  -- 社交
  follower_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  
  -- 统计
  total_views INTEGER DEFAULT 0,
  total_downloads INTEGER DEFAULT 0,
  total_likes INTEGER DEFAULT 0,
  total_score REAL DEFAULT 0,          -- 综合热度分
  
  -- 风格画像 (基于上传的图片标签统计)
  style_tags TEXT,                     -- JSON: {"mandala": 10, "geometric": 5}
  primary_style TEXT,                  -- 主要风格
  
  -- 展示
  featured_image_ids TEXT,             -- JSON: 代表作 ID (Top 6)
  cover_image_id INTEGER,              -- 封面图 ID
  
  -- 时间
  first_upload_at TEXT,
  last_upload_at TEXT,
  updated_at TEXT,
  
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_user_buckets_role ON user_buckets(role);
CREATE INDEX IF NOT EXISTS idx_user_buckets_score ON user_buckets(total_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_buckets_images ON user_buckets(image_count DESC);
CREATE INDEX IF NOT EXISTS idx_user_buckets_designs ON user_buckets(design_count DESC);
CREATE INDEX IF NOT EXISTS idx_user_buckets_style ON user_buckets(primary_style);

-- ============================================
-- 3. 热门排行榜 (trending_lists)
-- 预计算的各类排行榜
-- ============================================
CREATE TABLE IF NOT EXISTS trending_lists (
  list_type TEXT PRIMARY KEY,          -- 榜单类型
  item_ids TEXT,                       -- JSON: ID 列表（已排序）
  scores TEXT,                         -- JSON: 对应分数
  item_count INTEGER DEFAULT 0,
  updated_at TEXT
);

-- 预设榜单类型:
-- images_hourly    - 小时热门图片
-- images_daily     - 今日热门图片
-- images_weekly    - 本周热门图片
-- images_new       - 最新图片
-- artists_hot      - 热门艺术家
-- artists_active   - 活跃艺术家
-- artists_new      - 新晋艺术家
-- designs_hot      - 热门成品
-- designs_new      - 最新成品
-- products_hot     - 热门产品

-- ============================================
-- 4. 风格组合桶 (style_buckets)
-- 支持多标签组合查询
-- ============================================
CREATE TABLE IF NOT EXISTS style_buckets (
  bucket_key TEXT PRIMARY KEY,         -- 组合键: "mandala+blackwhite" (排序后)
  style_tags TEXT,                     -- JSON: ["mandala", "black-white"]
  image_ids TEXT,                      -- JSON: 图片 ID 列表
  image_count INTEGER DEFAULT 0,
  avg_score REAL DEFAULT 0,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_style_buckets_count ON style_buckets(image_count DESC);

-- ============================================
-- 5. 用户推荐缓存 (user_rec_cache)
-- 缓存用户的个性化推荐结果
-- ============================================
CREATE TABLE IF NOT EXISTS user_rec_cache (
  session_id TEXT PRIMARY KEY,
  rec_type TEXT,                       -- 推荐类型: images, products, designs
  image_ids TEXT,                      -- JSON: 推荐的图片 ID
  product_ids TEXT,                    -- JSON: 推荐的产品 ID
  design_ids TEXT,                     -- JSON: 推荐的成品 ID
  artist_ids TEXT,                     -- JSON: 推荐的艺术家 ID
  expires_at TEXT,                     -- 过期时间
  created_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_user_rec_cache_expires ON user_rec_cache(expires_at);

-- ============================================
-- 6. 实体标签关联表 (entity_tags)
-- 用于快速标签查询，替代 LIKE 扫描
-- ============================================
CREATE TABLE IF NOT EXISTS entity_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,           -- image, design, product
  entity_id INTEGER NOT NULL,
  tag_code TEXT NOT NULL,
  tag_category TEXT,                   -- taxonomy, style, color, mood
  score REAL DEFAULT 0.5,              -- 标签置信度
  created_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_entity_tags_unique 
  ON entity_tags(entity_type, entity_id, tag_code);
CREATE INDEX IF NOT EXISTS idx_entity_tags_tag 
  ON entity_tags(tag_code, score DESC);
CREATE INDEX IF NOT EXISTS idx_entity_tags_entity 
  ON entity_tags(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_tags_category 
  ON entity_tags(tag_category, tag_code);

-- ============================================
-- 7. 产品分类桶 (category_buckets)
-- 按 SDS 产品分类聚合
-- ============================================
CREATE TABLE IF NOT EXISTS category_buckets (
  category_id INTEGER PRIMARY KEY,     -- SDS 分类 ID
  category_name TEXT,                  -- 分类名称
  category_name_en TEXT,               -- 英文名称
  parent_id INTEGER,                   -- 父分类 ID
  
  -- 产品列表
  product_ids TEXT,                    -- JSON: base_products.id 列表
  product_count INTEGER DEFAULT 0,
  
  -- 成品列表
  design_ids TEXT,                     -- JSON: end_products.id 列表
  design_count INTEGER DEFAULT 0,
  
  -- 统计
  total_views INTEGER DEFAULT 0,
  avg_price REAL DEFAULT 0,
  
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_category_buckets_parent ON category_buckets(parent_id);
CREATE INDEX IF NOT EXISTS idx_category_buckets_count ON category_buckets(product_count DESC);

-- ============================================
-- 8. 给 images 表添加索引（如果不存在）
-- ============================================
CREATE INDEX IF NOT EXISTS idx_images_artist_id ON images(artist_id);
CREATE INDEX IF NOT EXISTS idx_images_ai_status ON images(ai_status);
CREATE INDEX IF NOT EXISTS idx_images_status ON images(status);
CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at DESC);

-- ============================================
-- 9. 给 accounts 表添加艺术家索引
-- ============================================
CREATE INDEX IF NOT EXISTS idx_accounts_artist ON accounts(role) WHERE role = 'artist';
