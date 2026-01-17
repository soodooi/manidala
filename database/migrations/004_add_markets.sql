-- Migration: Add markets table
-- Date: 2026-01-15

-- 市场表
CREATE TABLE IF NOT EXISTS markets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,        -- US, UK, EU, AU, CA, etc.
  name TEXT NOT NULL,               -- United States, United Kingdom, etc.
  currency TEXT NOT NULL,           -- USD, GBP, EUR, AUD, CAD
  currency_symbol TEXT,             -- $, £, €, etc.
  exchange_rate REAL DEFAULT 1.0,   -- 相对于 USD 的汇率
  price_adjustment REAL DEFAULT 0,  -- 价格调整百分比 (如 0.1 = +10%)
  shipping_fee REAL DEFAULT 0,      -- 默认运费
  is_active INTEGER DEFAULT 1,      -- 是否启用
  is_primary INTEGER DEFAULT 0,     -- 是否主市场
  sort_order INTEGER DEFAULT 0,     -- 排序
  created_at TEXT,
  updated_at TEXT
);

-- 插入默认市场
INSERT OR IGNORE INTO markets (code, name, currency, currency_symbol, exchange_rate, price_adjustment, is_primary, sort_order, created_at, updated_at) VALUES
  ('US', 'United States', 'USD', '$', 1.0, 0, 1, 1, datetime('now'), datetime('now')),
  ('UK', 'United Kingdom', 'GBP', '£', 0.79, -0.1, 0, 2, datetime('now'), datetime('now')),
  ('EU', 'Europe', 'EUR', '€', 0.92, -0.05, 0, 3, datetime('now'), datetime('now')),
  ('AU', 'Australia', 'AUD', 'A$', 1.53, 0.1, 0, 4, datetime('now'), datetime('now')),
  ('CA', 'Canada', 'CAD', 'C$', 1.36, -0.05, 0, 5, datetime('now'), datetime('now'));
