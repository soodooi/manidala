-- API Keys 配置表
-- 用于存储所有系统 API Keys 和 Secrets

CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key_id TEXT UNIQUE NOT NULL,        -- 唯一标识，如 'sds_app_id', 'replicate_api_token'
  service TEXT NOT NULL,               -- 服务名称，如 'SDS', 'Replicate'
  key_name TEXT NOT NULL,              -- Key 名称，如 'App ID', 'API Token'
  key_value TEXT,                      -- 加密后的值
  required INTEGER DEFAULT 0,          -- 是否必填 (0=可选, 1=必填)
  description TEXT,                    -- 描述
  link TEXT,                           -- 获取 token 的链接
  is_custom INTEGER DEFAULT 0,         -- 是否自定义 (0=预定义, 1=用户添加)
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_api_keys_key_id ON api_keys(key_id);
CREATE INDEX idx_api_keys_service ON api_keys(service);
CREATE INDEX idx_api_keys_is_custom ON api_keys(is_custom);

-- 插入预定义的 API Keys
INSERT INTO api_keys (key_id, service, key_name, key_value, required, description, created_at, updated_at) VALUES
('sds_app_id', 'SDS', 'App ID', '', 1, 'POD Factory App ID', datetime('now'), datetime('now')),
('sds_app_secret', 'SDS', 'App Secret', '', 1, 'POD Factory Secret', datetime('now'), datetime('now')),
('sds_merchant_no', 'SDS', 'Merchant No', '', 1, 'Merchant Number', datetime('now'), datetime('now')),
('shoplazza_shop_name', 'Shoplazza', 'Shop Name', '', 1, 'Store Name', datetime('now'), datetime('now')),
('shoplazza_access_token', 'Shoplazza', 'Access Token', '', 1, 'API Access Token', datetime('now'), datetime('now')),
('replicate_api_token', 'Replicate', 'API Token', '', 0, 'Remove Background', datetime('now'), datetime('now')),
('hf_api_token', 'HuggingFace', 'API Token', '', 0, 'AI Models (Optional)', datetime('now'), datetime('now')),
('deepl_api_key', 'DeepL', 'API Key', '', 0, 'Translation (Optional)', datetime('now'), datetime('now')),
('openai_api_key', 'OpenAI', 'API Key', '', 0, 'GPT Models (Optional)', datetime('now'), datetime('now'));
