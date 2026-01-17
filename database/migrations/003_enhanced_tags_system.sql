-- 标签系统增强迁移脚本
-- 用于 Cloudflare D1 数据库
-- 运行: npx wrangler d1 execute manidala-db --file=./database/migrations/003_enhanced_tags_system.sql --remote

-- 1. 为 tags 表添加新字段（D1 支持 ALTER TABLE ADD COLUMN）
-- ============================================
ALTER TABLE tags ADD COLUMN name_normalized TEXT DEFAULT '';
ALTER TABLE tags ADD COLUMN name_pinyin TEXT;
ALTER TABLE tags ADD COLUMN tag_type TEXT DEFAULT 'general';
ALTER TABLE tags ADD COLUMN category TEXT;
ALTER TABLE tags ADD COLUMN sub_category TEXT;
ALTER TABLE tags ADD COLUMN embedding_id TEXT;
ALTER TABLE tags ADD COLUMN search_count INTEGER DEFAULT 0;
ALTER TABLE tags ADD COLUMN image_count INTEGER DEFAULT 0;
ALTER TABLE tags ADD COLUMN hot_score REAL DEFAULT 0;
ALTER TABLE tags ADD COLUMN trend_score REAL DEFAULT 0;
ALTER TABLE tags ADD COLUMN last_used_at TEXT;
ALTER TABLE tags ADD COLUMN tag_status TEXT DEFAULT 'active';
ALTER TABLE tags ADD COLUMN updated_at TEXT;

-- 2. 更新规范化字段
-- ============================================
UPDATE tags SET name_normalized = LOWER(name);
UPDATE tags SET name_pinyin = LOWER(name) WHERE name LIKE '%a%' OR name LIKE '%b%' OR name LIKE '%c%' OR name LIKE '%d%' OR name LIKE '%e%' OR name LIKE '%f%' OR name LIKE '%g%' OR name LIKE '%h%' OR name LIKE '%i%' OR name LIKE '%j%' OR name LIKE '%k%' OR name LIKE '%l%' OR name LIKE '%m%' OR name LIKE '%n%' OR name LIKE '%o%' OR name LIKE '%p%' OR name LIKE '%q%' OR name LIKE '%r%' OR name LIKE '%s%' OR name LIKE '%t%' OR name LIKE '%u%' OR name LIKE '%v%' OR name LIKE '%w%' OR name LIKE '%x%' OR name LIKE '%y%' OR name LIKE '%z%';
UPDATE tags SET tag_type = type;
UPDATE tags SET tag_status = 'active';

-- 3. 创建标签搜索历史表
-- ============================================
CREATE TABLE tag_search_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  query TEXT NOT NULL,
  normalized_query TEXT NOT NULL,
  result_count INTEGER DEFAULT 0,
  user_session TEXT,
  created_at TEXT
);

-- 4. 插入初始标签数据（使用 INSERT IGNORE）
-- ============================================
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '水彩', '水彩', 'shuicai', 'style', '风格', 100, 80, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '水彩');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '油画', '油画', 'youhua', 'style', '风格', 100, 80, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '油画');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '水墨', '水墨', 'shuimo', 'style', '风格', 80, 70, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '水墨');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '彩铅', '彩铅', 'caiqian', 'style', '风格', 70, 65, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '彩铅');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '插画', '插画', 'chahua', 'style', '风格', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '插画');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '极简', '极简', 'jijian', 'style', '风格', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '极简');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '线条', '线条', 'xiantiao', 'style', '风格', 75, 68, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '线条');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '手绘', '手绘', 'shouhui', 'style', '风格', 95, 78, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '手绘');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '抽象', '抽象', 'chouxiang', 'style', '风格', 70, 65, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '抽象');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '扁平', '扁平', 'bianping', 'style', '风格', 80, 70, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '扁平');

INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '曼陀罗', '曼陀罗', 'mantuoluo', 'category', '主题', 100, 85, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '曼陀罗');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '几何', '几何', 'jihe', 'category', '主题', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '几何');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '植物', '植物', 'zhiwu', 'category', '主题', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '植物');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '花卉', '花卉', 'huahui', 'category', '主题', 80, 70, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '花卉');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '星空', '星空', 'xingkong', 'category', '主题', 60, 60, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '星空');

INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '治愈', '治愈', 'zhiyu', 'mood', '情绪', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '治愈');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '平静', '平静', 'pingjing', 'mood', '情绪', 70, 65, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '平静');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '梦幻', '梦幻', 'menghuan', 'mood', '情绪', 80, 70, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '梦幻');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '禅意', 'chanyi', 'm意', '禅ood', '情绪', 55, 58, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '禅意');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '浪漫', '浪漫', 'langman', 'mood', '情绪', 75, 68, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '浪漫');

INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '蓝色', '蓝色', 'lanse', 'color', '颜色', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '蓝色');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '粉色', '粉色', 'fense', 'color', '颜色', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '粉色');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '紫色', '紫色', 'zise', 'color', '颜色', 75, 68, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '紫色');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '彩色', '彩色', 'caise', 'color', '颜色', 80, 70, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '彩色');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT '黑白', '黑白', 'heibai', 'color', '颜色', 75, 68, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = '黑白');

-- 英文标签
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'mandala', 'mandala', 'mandala', 'category', 'theme', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'mandala');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'geometric', 'geometric', 'geometric', 'category', 'theme', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'geometric');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'watercolor', 'watercolor', 'watercolor', 'style', 'style', 85, 72, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'watercolor');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'abstract', 'abstract', 'abstract', 'style', 'style', 75, 68, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'abstract');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'minimalist', 'minimalist', 'minimalist', 'style', 'style', 70, 65, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'minimalist');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'zen', 'zen', 'zen', 'mood', 'mood', 55, 58, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'zen');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'pattern', 'pattern', 'pattern', 'category', 'theme', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'pattern');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'art', 'art', 'art', 'general', 'general', 95, 80, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'art');
INSERT INTO tags
    (name, name_normalized, name_pinyin, tag_type, category, usage_count, hot_score, created_at)
SELECT 'design', 'design', 'design', 'general', 'general', 90, 75, datetime('now')
WHERE NOT EXISTS (SELECT 1
FROM tags
WHERE name = 'design');
