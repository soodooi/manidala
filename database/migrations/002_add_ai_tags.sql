-- ============================================================
-- 迁移脚本: 添加 ai_tags 和相关字段
-- 数据库: manidala-db (D1)
-- 创建时间: 2026-01-14
-- ============================================================

-- 注意: D1 暂时不支持 ALTER TABLE ADD COLUMN
-- 需要通过 wrangler d1 execute 执行或在 Cloudflare 控制台手动执行

-- 如果 D1 支持 ALTER TABLE，执行以下语句：
-- ALTER TABLE images ADD COLUMN spu_code TEXT;
-- ALTER TABLE images ADD COLUMN url_original TEXT;
-- ALTER TABLE images ADD COLUMN url_thumb TEXT;
-- ALTER TABLE images ADD COLUMN url_small TEXT;
-- ALTER TABLE images ADD COLUMN url_medium TEXT;
-- ALTER TABLE images ADD COLUMN ai_tags TEXT;
-- ALTER TABLE images ADD COLUMN ai_status TEXT DEFAULT 'pending';
-- ALTER TABLE images ADD COLUMN artist_id TEXT DEFAULT 'anonymous';
-- ALTER TABLE images ADD COLUMN vector_id TEXT;

-- ============================================================
-- 初始化推荐系统数据库表
-- ============================================================

-- 用户会话表
CREATE TABLE IF NOT EXISTS user_sessions (
    session_id TEXT PRIMARY KEY,
    visit_count INTEGER DEFAULT 1,
    first_seen_at TEXT,
    last_seen_at TEXT
);

-- 用户行为表
CREATE TABLE IF NOT EXISTS user_behaviors (
    id INTEGER PRIMARY KEY,
    session_id TEXT,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER,
    weight REAL DEFAULT 1.0,
    metadata TEXT,
    created_at TEXT
);

-- 用户偏好表
CREATE TABLE IF NOT EXISTS user_preferences (
    session_id TEXT PRIMARY KEY,
    tag_taxonomy TEXT,
    tag_style TEXT,
    tag_color TEXT,
    tag_mood TEXT,
    last_updated TEXT
);

-- 图片统计表
CREATE TABLE IF NOT EXISTS image_stats (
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

-- 索引
CREATE INDEX IF NOT EXISTS idx_behaviors_session ON user_behaviors(session_id);
CREATE INDEX IF NOT EXISTS idx_behaviors_target ON user_behaviors(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_behaviors_created ON user_behaviors(created_at);
CREATE INDEX IF NOT EXISTS idx_stats_trending ON image_stats(trending_score);
