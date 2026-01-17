-- Migration: Add notes field to products
-- Date: 2026-01-17

-- 给 base_products 添加备注字段
ALTER TABLE base_products ADD COLUMN note TEXT;

-- 给 end_products 添加备注字段
ALTER TABLE end_products ADD COLUMN note TEXT;
