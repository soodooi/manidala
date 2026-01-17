-- ============================================
-- 添加 SDS 配置表到 manidala-db
-- 在 Cloudflare Dashboard D1 控制台执行此脚本
-- ============================================

-- 创建 sds_config 表
CREATE TABLE IF NOT EXISTS sds_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app_id TEXT NOT NULL,
  app_secret TEXT NOT NULL,
  merchant_no TEXT DEFAULT 'Pandagooo',
  api_base TEXT DEFAULT 'https://merchantapi.sdspod.com',
  status TEXT DEFAULT 'active',
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_sds_config_status ON sds_config(status);

-- 插入默认 SDS 配置
INSERT OR REPLACE INTO sds_config (
  id, app_id, app_secret, merchant_no, api_base, status, created_at, updated_at
) VALUES (
  1,
  'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo',
  'Pandagooo',
  'https://merchantapi.sdspod.com',
  'active',
  datetime('now'),
  datetime('now')
);

-- 验证配置
SELECT * FROM sds_config WHERE status = 'active';
