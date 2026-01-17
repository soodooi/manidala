-- ManiDala D1 数据库增量更新脚本
-- Updated: 2026-01-11
-- 说明: 添加 products 表缺失的字段（不删除数据）

-- ============================================
-- 添加缺失字段（如果不存在）
-- ============================================

-- 添加 category_id 字段
ALTER TABLE products ADD COLUMN category_id INTEGER;

-- 添加 variants 字段
ALTER TABLE products ADD COLUMN variants TEXT;

-- 添加 print_areas 字段
ALTER TABLE products ADD COLUMN print_areas TEXT;

-- 添加 templates 字段
ALTER TABLE products ADD COLUMN templates TEXT;

-- 添加 materials 字段
ALTER TABLE products ADD COLUMN materials TEXT;

-- 添加 weight 字段
ALTER TABLE products ADD COLUMN weight REAL;

-- 添加 dimensions 字段
ALTER TABLE products ADD COLUMN dimensions TEXT;

-- 添加 currency 字段
ALTER TABLE products ADD COLUMN currency TEXT DEFAULT 'USD';

-- 添加 compare_at_price 字段
ALTER TABLE products ADD COLUMN compare_at_price REAL;

-- 添加 features 字段
ALTER TABLE products ADD COLUMN features TEXT;

-- 添加 title_en 字段
ALTER TABLE products ADD COLUMN title_en TEXT;

-- 添加 designer_url 字段
ALTER TABLE products ADD COLUMN designer_url TEXT;

-- 添加 shoplazza_url 字段
ALTER TABLE products ADD COLUMN shoplazza_url TEXT;

-- 添加 spu_code 字段
ALTER TABLE products ADD COLUMN spu_code TEXT;

-- 添加 vendor 字段
ALTER TABLE products ADD COLUMN vendor TEXT;

-- 添加 pod_designer 字段
ALTER TABLE products ADD COLUMN pod_designer TEXT;

-- ============================================
-- 更新索引
-- ============================================
CREATE INDEX
IF NOT EXISTS idx_products_product_id ON products
(product_id);
