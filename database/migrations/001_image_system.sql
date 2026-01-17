-- Image System 数据库迁移脚本
-- Database: manidala-db (ID: 9aa23fdd-5100-413d-94d7-448c709e5abc)
-- Version: v1.0
-- Date: 2026-01-13

-- ============================================
-- 1. 扩展 images 表（添加新字段）
-- ============================================
-- 注意：如果字段已存在会报错，可以忽略

-- 文件信息扩展
-- ALTER TABLE images ADD COLUMN mime_type TEXT DEFAULT 'image/png';

-- 多版本 URL（已在基础schema中）
-- ALTER TABLE images ADD COLUMN url_print TEXT;
-- ALTER TABLE images ADD COLUMN url_thumb TEXT;
-- ALTER TABLE images ADD COLUMN url_small TEXT;
-- ALTER TABLE images ADD COLUMN url_medium TEXT;

-- 图片规格
-- ALTER TABLE images ADD COLUMN width INTEGER;
-- ALTER TABLE images ADD COLUMN height INTEGER;
-- ALTER TABLE images ADD COLUMN dpi INTEGER DEFAULT 300;
-- ALTER TABLE images ADD COLUMN color_space TEXT DEFAULT 'sRGB';
-- ALTER TABLE images ADD COLUMN file_size INTEGER;
-- ALTER TABLE images ADD COLUMN format TEXT;
-- ALTER TABLE images ADD COLUMN has_alpha INTEGER DEFAULT 0;

-- AI 生成内容
-- ALTER TABLE images ADD COLUMN ai_tags TEXT;           -- JSON: 标签数据
-- ALTER TABLE images ADD COLUMN ai_description TEXT;    -- JSON: 描述数据
-- ALTER TABLE images ADD COLUMN ai_status TEXT DEFAULT 'pending'; -- pending/processing/completed/failed

-- 向量索引
-- ALTER TABLE images ADD COLUMN vector_id TEXT;
-- ALTER TABLE images ADD COLUMN vector_indexed INTEGER DEFAULT 0;

-- SPU 信息
-- ALTER TABLE images ADD COLUMN spu_code TEXT UNIQUE;
-- ALTER TABLE images ADD COLUMN artist_id TEXT;

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_images_spu ON images(spu_code);
CREATE INDEX IF NOT EXISTS idx_images_artist ON images(artist_id);
CREATE INDEX IF NOT EXISTS idx_images_ai_status ON images(ai_status);
CREATE INDEX IF NOT EXISTS idx_images_vectorized ON images(vector_indexed);
CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at);

-- ============================================
-- 2. tag_taxonomy 表（标签分类体系）
-- ============================================
CREATE TABLE IF NOT EXISTS tag_taxonomy (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id INTEGER,                    -- 父级分类 ID
    level INTEGER NOT NULL,               -- 层级 (1-10)
    code TEXT UNIQUE NOT NULL,            -- 标签代码 (英文，唯一)
    name_en TEXT NOT NULL,                -- 英文名称
    name_zh TEXT,                         -- 中文名称
    type TEXT DEFAULT 'category',         -- 类型: category, style, color, mood, use_case
    clip_prompts TEXT,                    -- CLIP 提示词 JSON 数组
    usage_count INTEGER DEFAULT 0,        -- 使用次数
    status INTEGER DEFAULT 1,             -- 状态: 1=启用, 0=禁用
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES tag_taxonomy(id)
);

CREATE INDEX IF NOT EXISTS idx_taxonomy_parent ON tag_taxonomy(parent_id);
CREATE INDEX IF NOT EXISTS idx_taxonomy_level ON tag_taxonomy(level);
CREATE INDEX IF NOT EXISTS idx_taxonomy_type ON tag_taxonomy(type);
CREATE INDEX IF NOT EXISTS idx_taxonomy_code ON tag_taxonomy(code);
CREATE INDEX IF NOT EXISTS idx_taxonomy_status ON tag_taxonomy(status);

-- ============================================
-- 3. image_tags 表（图片标签关联）
-- ============================================
CREATE TABLE IF NOT EXISTS image_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    score REAL,                           -- AI 预测置信度 (0-1)
    source TEXT DEFAULT 'ai',             -- 来源: ai, manual, user
    is_primary INTEGER DEFAULT 0,         -- 是否主分类
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id),
    FOREIGN KEY (tag_id) REFERENCES tag_taxonomy(id)
);

CREATE INDEX IF NOT EXISTS idx_image_tags_image ON image_tags(image_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_tag ON image_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_image_tags_score ON image_tags(score DESC);

-- ============================================
-- 4. tag_feedback 表（用户反馈）
-- ============================================
CREATE TABLE IF NOT EXISTS tag_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    action TEXT NOT NULL,                 -- 'confirm', 'reject', 'add', 'remove'
    user_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id),
    FOREIGN KEY (tag_id) REFERENCES tag_taxonomy(id)
);

CREATE INDEX IF NOT EXISTS idx_tag_feedback_image ON tag_feedback(image_id);
CREATE INDEX IF NOT EXISTS idx_tag_feedback_user ON tag_feedback(user_id);

-- ============================================
-- 5. 初始化标签分类数据（24个顶级分类）
-- ============================================

-- Taxonomy 顶级分类 (Level 1)
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(1, NULL, 1, 'art_illustration', 'Art & Illustration', '艺术与插画', 'category', '["art illustration", "digital art", "artwork design"]'),
(2, NULL, 1, 'mandala', 'Mandala', '曼陀罗', 'category', '["mandala pattern", "mandala art", "circular mandala design"]'),
(3, NULL, 1, 'geometric', 'Geometric', '几何图形', 'category', '["geometric pattern", "geometric shapes", "abstract geometric"]'),
(4, NULL, 1, 'nature', 'Nature', '自然', 'category', '["nature scene", "nature elements", "natural landscape"]'),
(5, NULL, 1, 'animals', 'Animals', '动物', 'category', '["animal illustration", "wildlife art", "animal pattern"]'),
(6, NULL, 1, 'abstract', 'Abstract', '抽象', 'category', '["abstract art", "abstract design", "modern abstract"]'),
(7, NULL, 1, 'patterns', 'Patterns & Textures', '图案纹理', 'category', '["pattern design", "textile pattern", "repeating pattern"]'),
(8, NULL, 1, 'typography', 'Typography', '文字设计', 'category', '["typography design", "lettering art", "text art"]'),
(9, NULL, 1, 'spiritual', 'Spiritual', '灵性', 'category', '["spiritual art", "meditation symbols", "healing art"]'),
(10, NULL, 1, 'vintage_retro', 'Vintage & Retro', '复古', 'category', '["vintage style", "retro pattern", "classic design"]'),
(11, NULL, 1, 'minimalist', 'Minimalist', '极简', 'category', '["minimalist design", "simple art", "clean design"]'),
(12, NULL, 1, 'boho', 'Boho', '波西米亚', 'category', '["bohemian style", "boho art", "hippie design"]'),
(13, NULL, 1, 'tribal', 'Tribal', '部落', 'category', '["tribal pattern", "tribal art", "ethnic design"]'),
(14, NULL, 1, 'psychedelic', 'Psychedelic', '迷幻', 'category', '["psychedelic art", "trippy design", "colorful abstract"]'),
(15, NULL, 1, 'watercolor', 'Watercolor', '水彩', 'category', '["watercolor painting", "watercolor style", "soft gradient art"]'),
(16, NULL, 1, 'line_art', 'Line Art', '线条艺术', 'category', '["line art drawing", "line illustration", "minimal line"]'),
(17, NULL, 1, 'cartoon', 'Cartoon', '卡通', 'category', '["cartoon style", "comic art", "illustrated character"]'),
(18, NULL, 1, 'pop_art', 'Pop Art', '波普艺术', 'category', '["pop art style", "pop culture", "bold colors art"]'),
(19, NULL, 1, 'celestial', 'Celestial', '星空宇宙', 'category', '["celestial art", "stars and moon", "universe design"]'),
(20, NULL, 1, 'seasonal', 'Seasonal', '季节节日', 'category', '["seasonal theme", "holiday art", "celebration design"]'),
(21, NULL, 1, 'quotes', 'Quotes', '语录', 'category', '["quote typography", "inspirational text", "sayings art"]'),
(22, NULL, 1, 'cultural', 'Cultural', '文化', 'category', '["cultural art", "traditional design", "heritage pattern"]'),
(23, NULL, 1, 'fantasy', 'Fantasy', '奇幻', 'category', '["fantasy art", "magical design", "mythical creatures"]'),
(24, NULL, 1, 'modern', 'Modern', '现代', 'category', '["modern design", "contemporary art", "urban style"]');

-- Style 风格标签
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(101, NULL, 1, 'watercolor_style', 'Watercolor Style', '水彩风格', 'style', '["watercolor painting style", "soft wash technique", "watercolor effect"]'),
(102, NULL, 1, 'line_art_style', 'Line Art Style', '线条艺术风格', 'style', '["line art drawing", "contour drawing", "ink line style"]'),
(103, NULL, 1, 'flat_design', 'Flat Design', '扁平化设计', 'style', '["flat design illustration", "flat style", "minimal flat"]'),
(104, NULL, 1, '3d_style', '3D Style', '立体效果', 'style', '["3d illustration", "three dimensional", "isometric design"]'),
(105, NULL, 1, 'hand_drawn', 'Hand Drawn', '手绘风格', 'style', '["hand drawn illustration", "sketch style", "handcrafted art"]'),
(106, NULL, 1, 'digital_art', 'Digital Art', '数字艺术', 'style', '["digital illustration", "digital art", "computer graphics"]'),
(107, NULL, 1, 'realistic', 'Realistic', '写实风格', 'style', ["realistic illustration", "photo realistic", "detailed realism"]'),
(108, NULL, 1, 'cartoon_style', 'Cartoon Style', '卡通风格', 'style', '["cartoon illustration", "comic style", "animated style"]'),
(109, NULL, 1, 'sketch_style', 'Sketch Style', '素描风格', 'style', '["sketch drawing", "pencil sketch", "charcoal sketch"]'),
(110, NULL, 1, 'vintage_style', 'Vintage Style', '复古风格', 'style', '["vintage illustration", "retro style", "nostalgic art"]');

-- Color 颜色标签
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(201, NULL, 1, 'colorful', 'Colorful', '多彩', 'color', '["colorful vibrant image", "rainbow colors", "bright palette"]'),
(202, NULL, 1, 'monochrome', 'Monochrome', '单色', 'color', '["monochrome single color", "single hue", "tonal image"]'),
(203, NULL, 1, 'black_white', 'Black & White', '黑白', 'color', '["black and white image", "grayscale", "monochrome contrast"]'),
(204, NULL, 1, 'pastel', 'Pastel', '粉彩色', 'color', '["pastel soft colors", "pastel palette", "gentle colors"]'),
(205, NULL, 1, 'neon', 'Neon', '霓虹色', 'color', '["neon colors", "glowing vibrant", "electric colors"]'),
(206, NULL, 1, 'earth_tones', 'Earth Tones', '大地色', 'color', '["earth tones colors", "natural browns", "warm neutrals"]'),
(207, NULL, 1, 'warm_colors', 'Warm Colors', '暖色调', 'color', '["warm colors", "orange red yellow", "cozy warm palette"]'),
(208, NULL, 1, 'cool_colors', 'Cool Colors', '冷色调', 'color', '["cool colors", "blue green purple", "calm cool palette"]'),
(209, NULL, 1, 'gold', 'Gold', '金色', 'color', '["gold color", "golden hue", "metallic gold"]'),
(210, NULL, 1, 'rainbow', 'Rainbow', '彩虹色', 'color', '["rainbow colors", "full spectrum", "spectral gradient"]');

-- Mood 情绪标签
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(301, NULL, 1, 'peaceful', 'Peaceful', '平静', 'mood', '["peaceful calm", "tranquil serene", "relaxing peaceful"]'),
(302, NULL, 1, 'energetic', 'Energetic', '活力', 'mood', '["energetic vibrant", "dynamic lively", "active energetic"]'),
(303, NULL, 1, 'mysterious', 'Mysterious', '神秘', 'mood', '["mysterious mystical", "enigmatic hidden", "secretive dark"]'),
(304, NULL, 1, 'romantic', 'Romantic', '浪漫', 'mood', '["romantic love", "sweet romantic", "passionate tender"]'),
(305, NULL, 1, 'playful', 'Playful', '俏皮', 'mood', '["playful fun", "cheerful joyful", "whimsical playful"]'),
(306, NULL, 1, 'elegant', 'Elegant', '优雅', 'mood', '["elegant refined", "sophisticated graceful", "classy elegant"]'),
(307, NULL, 1, 'bold', 'Bold', '大胆', 'mood', '["bold striking", "strong powerful", "confident assertive"]'),
(308, NULL, 1, 'dreamy', 'Dreamy', '梦幻', 'mood', '["dreamy ethereal", "fantasy soft", "cloud dreamy"]'),
(309, NULL, 1, 'dark_mood', 'Dark', '暗黑', 'mood', '["dark moody", "gothic dark", "shadow dramatic"]'),
(310, NULL, 1, 'bright', 'Bright', '明亮', 'mood', '["bright sunny", "light airy", "cheerful bright"]'),
(311, NULL, 1, 'spiritual_mood', 'Spiritual', '灵性', 'mood', '["spiritual meditative", "healing peaceful", "mindful sacred"]'),
(312, NULL, 1, 'meditative', 'Meditative', '冥想', 'mood', '["meditative calm", "zen peaceful", "focused centered"]');

-- ============================================
-- 6. Mandala 二级分类示例
-- ============================================
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(501, 2, 2, 'traditional_mandala', 'Traditional Mandala', '传统曼陀罗', 'category', '["traditional mandala", "classic mandala", "religious mandala"]'),
(502, 2, 2, 'floral_mandala', 'Floral Mandala', '花卉曼陀罗', 'category', '["floral mandala", "flower mandala design", "botanical mandala"]'),
(503, 2, 2, 'geometric_mandala', 'Geometric Mandala', '几何曼陀罗', 'category', '["geometric mandala", "sacred geometry", "pattern mandala"]'),
(504, 2, 2, 'animal_mandala', 'Animal Mandala', '动物曼陀罗', 'category', '["animal mandala", "wildlife mandala", "creature mandala"]'),
(505, 2, 2, 'celestial_mandala', 'Celestial Mandala', '星空曼陀罗', 'category', '["celestial mandala", "star mandala", "moon mandala"]'),
(506, 2, 2, 'healing_mandala', 'Healing Mandala', '疗愈曼陀罗', 'category', '["healing mandala", "therapeutic art", "stress relief mandala"]'),
(507, 2, 2, 'zentangle', 'Zentangle', '禅绕曼陀罗', 'category', '["zentangle art", "doodle art", "structured doodle"]'),
(508, 2, 2, 'half_mandala', 'Half Mandala', '半曼陀罗', 'category', '["half mandala", "mandala border", "partial mandala"]'),
(509, 2, 2, 'mandala_frame', 'Mandala Frame', '曼陀罗边框', 'category', '["mandala frame", "mandala border", "circular frame"]'),
(510, 2, 2, 'mandala_elements', 'Mandala Elements', '曼陀罗元素', 'category', '["mandala elements", "mandala fragments", "partial mandala design"]');

-- ============================================
-- 7. Nature 二级分类示例
-- ============================================
INSERT INTO tag_taxonomy (id, parent_id, level, code, name_en, name_zh, type, clip_prompts) VALUES
(601, 4, 2, 'flowers', 'Flowers', '花卉', 'category', '["flower illustration", "botanical flowers", "floral design"]'),
(602, 4, 2, 'plants', 'Plants', '植物', 'category', '["plant illustration", "botanical art", "green plants"]'),
(603, 4, 2, 'landscapes', 'Landscapes', '风景', 'category', '["landscape illustration", "scenic view", "nature scenery"]'),
(604, 4, 2, 'ocean', 'Ocean', '海洋', 'category', '["ocean scene", "sea waves", "underwater art"]'),
(605, 4, 2, 'mountains', 'Mountains', '山脉', 'category', '["mountain illustration", "peak scenery", "mountain landscape"]'),
(606, 4, 2, 'sky', 'Sky', '天空', 'category', '["sky illustration", "clouds sky", "atmospheric sky"]');

-- ============================================
-- 8. 创建唯一的标签关联索引
-- ============================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_image_tags_unique ON image_tags(image_id, tag_id);