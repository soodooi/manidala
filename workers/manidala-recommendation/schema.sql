-- ============================================================
-- ManiDala 推荐系统数据库 Schema
-- 创建时间: 2026-01-13
-- ============================================================

-- 用户会话表
CREATE TABLE user_sessions
(
    session_id TEXT PRIMARY KEY,
    visit_count INTEGER DEFAULT 1,
    first_seen_at TEXT,
    last_seen_at TEXT
);

-- 用户行为表 (id 为 INTEGER PRIMARY KEY 时会自动递增)
CREATE TABLE user_behaviors
(
    id INTEGER PRIMARY KEY,
    session_id TEXT,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER,
    weight REAL DEFAULT 1.0,
    metadata TEXT,
    created_at TEXT
);

-- 用户偏好表（直接解析 images.ai_tags JSON 字段）
CREATE TABLE user_preferences
(
    session_id TEXT PRIMARY KEY,
    tag_taxonomy TEXT,
    tag_style TEXT,
    tag_color TEXT,
    tag_mood TEXT,
    last_updated TEXT
);

-- 图片统计表（用于热门推荐）
CREATE TABLE image_stats
(
    image_id INTEGER PRIMARY KEY,
    view_count INTEGER DEFAULT 0,
    click_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    engagement_score REAL DEFAULT 0,
    trending_score REAL DEFAULT 0,
    last_interaction_at TEXT,
    updated_at TEXT
);

-- 索引优化
CREATE INDEX idx_behaviors_session ON user_behaviors(session_id);
CREATE INDEX idx_behaviors_target ON user_behaviors(target_type, target_id);
CREATE INDEX idx_behaviors_created ON user_behaviors(created_at);
CREATE INDEX idx_stats_trending ON image_stats(trending_score);
