
-- ManiDala Image System Schema
-- Generated: 2026-01-14T15:14:22.011Z

-- ============================================
-- Images Table
-- ============================================
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  spu_code TEXT UNIQUE NOT NULL,
  title TEXT,
  artist_id TEXT DEFAULT 'anonymous',
  url_original TEXT,
  url_thumb TEXT,
  url_small TEXT,
  url_medium TEXT,
  file_size INTEGER,
  width INTEGER,
  height INTEGER,
  vector_id TEXT,
  ai_tags TEXT,
  ai_description TEXT,
  ai_status TEXT DEFAULT 'pending',
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_images_spu_code ON images(spu_code);
CREATE INDEX IF NOT EXISTS idx_images_artist ON images(artist_id);
CREATE INDEX IF NOT EXISTS idx_images_status ON images(status);
CREATE INDEX IF NOT EXISTS idx_images_created ON images(created_at DESC);

-- ============================================
-- Tags Table
-- ============================================
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  name_normalized TEXT NOT NULL UNIQUE,
  name_pinyin TEXT,
  tag_type TEXT DEFAULT 'custom',
  category TEXT,
  usage_count INTEGER DEFAULT 0,
  hot_score REAL DEFAULT 0,
  trending_score REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name_normalized);
CREATE INDEX IF NOT EXISTS idx_tags_category ON tags(category);
CREATE INDEX IF NOT EXISTS idx_tags_hot ON tags(hot_score DESC);
CREATE INDEX IF NOT EXISTS idx_tags_type ON tags(tag_type);

-- ============================================
-- Image-Tags Relation Table
-- ============================================
CREATE TABLE IF NOT EXISTS image_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  source TEXT DEFAULT 'ai',
  confidence REAL DEFAULT 1.0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(image_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_image_tags_image ON image_tags(image_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_tag ON image_tags(tag_id);
