-- 无限标签系统数据库迁移
-- Phase 1: 基础表结构

-- ============================================
-- 标签主表
-- ============================================
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    name_normalized TEXT NOT NULL UNIQUE,
    name_pinyin TEXT,
    parent_id INTEGER,
    type TEXT DEFAULT 'custom',
    
    -- 分类信息
    category TEXT,
    sub_category TEXT,
    
    -- 统计信息
    usage_count INTEGER DEFAULT 0,
    image_count INTEGER DEFAULT 0,
    search_count INTEGER DEFAULT 0,
    
    -- 热度
    hot_score REAL DEFAULT 0,
    trend_score REAL DEFAULT 0,
    last_used_at DATETIME,
    
    -- 语义信息
    embedding_id TEXT,
    synonyms TEXT,
    related_tags TEXT,
    
    -- 状态
    status TEXT DEFAULT 'active',
    merged_to_id INTEGER,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_tags_name_normalized ON tags(name_normalized);
CREATE INDEX IF NOT EXISTS idx_tags_category ON tags(category, sub_category);
CREATE INDEX IF NOT EXISTS idx_tags_hot_score ON tags(hot_score DESC);
CREATE INDEX IF NOT EXISTS idx_tags_trend_score ON tags(trend_score DESC);
CREATE INDEX IF NOT EXISTS idx_tags_type ON tags(type);
CREATE INDEX IF NOT EXISTS idx_tags_status ON tags(status);
CREATE INDEX IF NOT EXISTS idx_tags_last_used ON tags(last_used_at DESC);

-- ============================================
-- 图片标签关联表
-- ============================================
CREATE TABLE IF NOT EXISTS image_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    source TEXT DEFAULT 'ai',
    confidence REAL DEFAULT 1.0,
    relevance_score REAL DEFAULT 0,
    
    bbox_x REAL,
    bbox_y REAL,
    bbox_width REAL,
    bbox_height REAL,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(image_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_image_tags_image_id ON image_tags(image_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_tag_id ON image_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_source ON image_tags(source);

-- ============================================
-- 搜索历史表
-- ============================================
CREATE TABLE IF NOT EXISTS tag_search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT NOT NULL,
    normalized_query TEXT NOT NULL,
    result_count INTEGER DEFAULT 0,
    user_session TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_search_history_query ON tag_search_history(normalized_query);
CREATE INDEX IF NOT EXISTS idx_search_history_created ON tag_search_history(created_at DESC);

-- ============================================
-- 同义词表
-- ============================================
CREATE TABLE IF NOT EXISTS tag_synonyms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    canonical_tag_id INTEGER NOT NULL,
    synonym TEXT NOT NULL,
    is_approved INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_synonym_synonym ON tag_synonyms(synonym);
CREATE INDEX IF NOT EXISTS idx_synonym_canonical ON tag_synonyms(canonical_tag_id);

-- ============================================
-- 初始数据：预定义标签（种子数据）
-- ============================================
INSERT OR IGNORE INTO tags (name, name_normalized, name_pinyin, type, category, usage_count, hot_score) VALUES
('mandala', 'mandala', 'man tu luo', 'official', 'theme', 100, 85.5),
('geometric', 'geometric', 'ji he', 'official', 'theme', 80, 72.3),
('floral', 'floral', 'hua hui', 'official', 'theme', 75, 68.9),
('watercolor', 'watercolor', 'shui cai', 'official', 'style', 90, 78.2),
('line art', 'line art', 'xian tiao yi shu', 'official', 'style', 60, 55.4),
('minimalist', 'minimalist', 'ji jian', 'official', 'style', 55, 52.1),
('peaceful', 'peaceful', 'ping jing', 'official', 'mood', 70, 65.3),
('energetic', 'energetic', 'huo li', 'official', 'mood', 45, 48.7),
('dreamy', 'dreamy', 'meng huan', 'official', 'mood', 50, 51.2),
('colorful', 'colorful', 'cai se', 'official', 'color', 65, 59.8),
('black and white', 'black and white', 'hei bai', 'official', 'color', 55, 53.4),
('pastel', 'pastel', 'fen cai', 'official', 'color', 40, 45.6),
('boho', 'boho', 'bo xi mi ya', 'official', 'style', 35, 42.3),
('tribal', 'tribal', 'bu luo', 'official', 'style', 30, 38.9),
('nature', 'nature', 'zi ran', 'official', 'theme', 70, 64.5),
('abstract', 'abstract', 'chou xiang', 'official', 'theme', 55, 52.8);
