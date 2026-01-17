-- 只添加新字段和表

-- 添加翻译状态字段（如果不存在）
-- ALTER TABLE base_products ADD COLUMN translated_at TEXT;
-- ALTER TABLE base_products ADD COLUMN translation_status TEXT DEFAULT 'pending';

-- 创建索引加速查询
CREATE INDEX IF NOT EXISTS idx_base_products_translation_status ON base_products(translation_status);
CREATE INDEX IF NOT EXISTS idx_base_products_translated_at ON base_products(translated_at);

-- 翻译日志表
CREATE TABLE IF NOT EXISTS translation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  sds_id INTEGER NOT NULL,
  status TEXT NOT NULL,           -- success, failed
  error_message TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_translation_logs_product ON translation_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_translation_logs_created ON translation_logs(created_at);
