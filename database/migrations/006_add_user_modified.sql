-- 添加用户修改追踪字段
-- user_modified: JSON 格式，记录用户修改过的字段和时间
-- 例如: {"english_name": "2026-01-17T10:00:00Z", "price_usd": "2026-01-17T11:00:00Z"}

ALTER TABLE base_products ADD COLUMN user_modified TEXT;
