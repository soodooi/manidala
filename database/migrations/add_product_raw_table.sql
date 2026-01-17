-- 产品原始数据表 - 存储 SDS/Shoplazza 等来源的原始 JSON 数据
-- 用于数据追溯和调试

CREATE TABLE IF NOT EXISTS product_raw (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,              -- 数据来源: sds, shoplazza
  source_id TEXT NOT NULL,           -- 来源系统的产品ID
  data_type TEXT DEFAULT 'detail',   -- 数据类型: list, detail
  raw_data TEXT NOT NULL,            -- 原始 JSON 数据
  checksum TEXT,                     -- 数据校验和 (MD5)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(source, source_id, data_type)
);

CREATE INDEX IF NOT EXISTS idx_product_raw_source ON product_raw(source);
CREATE INDEX IF NOT EXISTS idx_product_raw_source_id ON product_raw(source_id);
CREATE INDEX IF NOT EXISTS idx_product_raw_created_at ON product_raw(created_at);
