// Settings API - API Keys 管理
// 提供 API Keys 的读取和保存功能

// 简单的 Base64 编码/解码（用于基本的值混淆，不是真正的加密）
function encodeValue(value) {
  if (!value) return '';
  try {
    return btoa(value);
  } catch {
    return value;
  }
}

function decodeValue(value) {
  if (!value) return '';
  try {
    return atob(value);
  } catch {
    return value;
  }
}

// GET /api/v2/settings/api-keys - 获取所有 API Keys
export async function getApiKeys(db) {
  try {
    // 确保表存在
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key_id TEXT UNIQUE NOT NULL,
        service TEXT NOT NULL,
        key_name TEXT NOT NULL,
        key_value TEXT,
        required INTEGER DEFAULT 0,
        description TEXT,
        link TEXT,
        is_custom INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
      )
    `).run();

    // 检查是否有数据，如果没有则初始化
    const count = await db.prepare('SELECT COUNT(*) as c FROM api_keys').first();
    if (!count || count.c === 0) {
      // 初始化预定义的 API Keys
      const now = new Date().toISOString();
      const predefined = [
        ['sds_app_id', 'SDS', 'App ID', '', 1, 'POD Factory App ID', null],
        ['sds_app_secret', 'SDS', 'App Secret', '', 1, 'POD Factory Secret', null],
        ['sds_merchant_no', 'SDS', 'Merchant No', '', 1, 'Merchant Number', null],
        ['shoplazza_shop_name', 'Shoplazza', 'Shop Name', '', 1, 'Store Name', null],
        ['shoplazza_access_token', 'Shoplazza', 'Access Token', '', 1, 'API Access Token', null],
        ['replicate_api_token', 'Replicate', 'API Token', '', 0, 'Remove Background', 'https://replicate.com/account/api-tokens'],
        ['hf_api_token', 'HuggingFace', 'API Token', '', 0, 'AI Models (Optional)', null],
        ['deepl_api_key', 'DeepL', 'API Key', '', 0, 'Translation (Optional)', null],
        ['openai_api_key', 'OpenAI', 'API Key', '', 0, 'GPT Models (Optional)', null]
      ];

      for (const [keyId, service, keyName, keyValue, required, description, link] of predefined) {
        await db.prepare(`
          INSERT INTO api_keys (key_id, service, key_name, key_value, required, description, link, is_custom, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
        `).bind(keyId, service, keyName, keyValue, required, description, link, now, now).run();
      }
    }

    // 获取所有 API Keys
    const result = await db.prepare('SELECT * FROM api_keys ORDER BY is_custom ASC, id ASC').all();
    const keys = result.results || [];

    // 构建返回数据
    const data = {};
    const customKeys = [];

    for (const key of keys) {
      if (key.is_custom) {
        customKeys.push({
          id: key.key_id,
          service: key.service,
          key_name: key.key_name,
          key_value: decodeValue(key.key_value),
          description: key.description || ''
        });
      } else {
        data[key.key_id] = decodeValue(key.key_value);
      }
    }

    if (customKeys.length > 0) {
      data.custom_keys = customKeys;
    }

    return { code: 200, data };
  } catch (error) {
    console.error('[Settings] Get API keys error:', error);
    return { code: 500, msg: 'Failed to load API keys: ' + error.message };
  }
}

// POST /api/v2/settings/api-keys - 保存 API Keys
export async function saveApiKeys(db, body) {
  try {
    const now = new Date().toISOString();
    const customKeys = body.custom_keys || [];
    
    // 删除 custom_keys 字段，剩下的都是预定义的 keys
    delete body.custom_keys;

    // 更新预定义的 keys
    for (const [keyId, keyValue] of Object.entries(body)) {
      const encoded = encodeValue(keyValue);
      await db.prepare(`
        UPDATE api_keys 
        SET key_value = ?, updated_at = ?
        WHERE key_id = ? AND is_custom = 0
      `).bind(encoded, now, keyId).run();
    }

    // 删除所有旧的自定义 keys
    await db.prepare('DELETE FROM api_keys WHERE is_custom = 1').run();

    // 插入新的自定义 keys
    for (const customKey of customKeys) {
      const encoded = encodeValue(customKey.key_value);
      await db.prepare(`
        INSERT INTO api_keys (key_id, service, key_name, key_value, required, description, is_custom, created_at, updated_at)
        VALUES (?, ?, ?, ?, 0, ?, 1, ?, ?)
      `).bind(
        customKey.id,
        customKey.service,
        customKey.key_name,
        encoded,
        customKey.description || '',
        now,
        now
      ).run();
    }

    return { code: 200, msg: 'API keys saved successfully' };
  } catch (error) {
    console.error('[Settings] Save API keys error:', error);
    return { code: 500, msg: 'Failed to save API keys: ' + error.message };
  }
}

// GET /api/v2/settings/api-keys/:key_id - 获取单个 API Key 的值
export async function getApiKeyValue(db, keyId) {
  try {
    const result = await db.prepare('SELECT key_value FROM api_keys WHERE key_id = ?').bind(keyId).first();
    if (!result) {
      return { code: 404, msg: 'API key not found' };
    }
    return { code: 200, data: { value: decodeValue(result.key_value) } };
  } catch (error) {
    console.error('[Settings] Get API key value error:', error);
    return { code: 500, msg: 'Failed to get API key: ' + error.message };
  }
}
