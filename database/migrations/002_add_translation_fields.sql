-- Migration: Add translation fields to base_products
-- Date: 2026-01-15

-- 添加翻译字段
ALTER TABLE base_products ADD COLUMN name_en TEXT;
ALTER TABLE base_products ADD COLUMN description_en TEXT;
ALTER TABLE base_products ADD COLUMN translated_data TEXT;  -- 完整翻译数据 JSON
ALTER TABLE base_products ADD COLUMN translation_status TEXT DEFAULT 'pending';  -- pending, completed, failed
ALTER TABLE base_products ADD COLUMN translated_at TEXT;

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_base_products_translation_status ON base_products(translation_status);
