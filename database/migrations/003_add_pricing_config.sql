-- Migration: Add pricing configuration
-- Date: 2026-01-15

-- 定价配置表
CREATE TABLE IF NOT EXISTS pricing_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TEXT
);

-- 插入默认配置
INSERT OR REPLACE INTO pricing_config (key, value, description, updated_at) VALUES
  ('cny_to_usd_rate', '0.14', 'CNY to USD exchange rate', datetime('now')),
  ('profit_margin', '0.5', 'Default profit margin (50%)', datetime('now')),
  ('shipping_fee_us', '4.99', 'US shipping fee', datetime('now')),
  ('region_multiplier_us', '1.0', 'US price multiplier', datetime('now')),
  ('region_multiplier_uk', '0.9', 'UK price multiplier', datetime('now')),
  ('region_multiplier_eu', '0.95', 'EU price multiplier', datetime('now')),
  ('region_multiplier_au', '1.1', 'AU price multiplier', datetime('now')),
  ('region_multiplier_ca', '0.95', 'CA price multiplier', datetime('now'));

-- 给 base_products 添加 USD 价格字段
ALTER TABLE base_products ADD COLUMN price_usd REAL;
ALTER TABLE base_products ADD COLUMN compare_at_price_usd REAL;
