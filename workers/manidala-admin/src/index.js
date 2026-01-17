// ManiDala Admin Worker - 精简版
// 表: base_products (SDS), end_products (Shoplazza), orders

// CORS 响应头
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, X-Shoplazza-Hmac-Sha256, X-Shoplazza-Topic, X-Shoplazza-Shop-Domain"
};

// SDS 分类名称映射（从 SDS API 获取的分类）
const CATEGORY_NAMES = {
  1: 'T-Shirts',
  2: 'Hoodies',
  3: 'Sweatshirts',
  4: 'Tank Tops',
  5: 'Polo Shirts',
  6: 'Long Sleeve',
  7: 'Kids',
  8: 'Accessories',
  9: 'Home & Living',
  10: 'Bags',
  11: 'Hats',
  12: 'Phone Cases',
  13: 'Mugs',
  14: 'Posters',
  15: 'Stickers',
  16: 'Canvas',
  17: 'Blankets',
  18: 'Pillows',
  19: 'Towels',
  20: 'Aprons'
};

function getCategoryNameById(id) {
  return CATEGORY_NAMES[id] || `Category ${id}`;
}

// CORS 预检响应
function handleCORS() {
  return new Response(null, { headers: CORS_HEADERS });
}

// JSON 响应（带 CORS）
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { 
    status, 
    headers: { 
      ...CORS_HEADERS,
      "Content-Type": "application/json"
    } 
  });
}

// ========== AI 翻译函数 ==========
async function translateProductData(ai, data) {
  // 构建需要翻译的内容
  const productDetails = data.product_details || {};
  
  const prompt = `You are a professional translator specializing in e-commerce product descriptions. Translate the following Chinese product information to English. Keep translations concise and professional.

Product Name: ${data.name || 'N/A'}
Material Description: ${productDetails.material_description || 'N/A'}
Production Process: ${productDetails.production_process || 'N/A'}
Accessory Construction: ${productDetails.accessory_construction || 'N/A'}
Product Performance: ${productDetails.product_performance || 'N/A'}
Applicable Scenarios: ${productDetails.applicable_scenarios || 'N/A'}
Washing Instructions: ${productDetails.washing_instructions || 'N/A'}
Special Description: ${productDetails.special_description || 'N/A'}
Design Explanation: ${productDetails.design_explanation || 'N/A'}
Design Area: ${productDetails.design_area || 'N/A'}
Design Remind: ${productDetails.design_remind || 'N/A'}

Respond ONLY with a valid JSON object (no markdown, no explanation):
{
  "name_en": "English product name",
  "material_description_en": "English material description",
  "production_process_en": "English production process",
  "accessory_construction_en": "English accessory info",
  "product_performance_en": "English product features",
  "applicable_scenarios_en": "English usage scenarios",
  "washing_instructions_en": "English care instructions",
  "special_description_en": "English special notes",
  "design_explanation_en": "English design notes",
  "design_area_en": "English design area",
  "design_remind_en": "English design reminder"
}`;

  try {
    const result = await ai.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500
    });
    
    const responseText = result.response || '';
    
    // 尝试解析 JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        name_en: parsed.name_en || '',
        material_description_en: parsed.material_description_en || '',
        production_process_en: parsed.production_process_en || '',
        accessory_construction_en: parsed.accessory_construction_en || '',
        product_performance_en: parsed.product_performance_en || '',
        applicable_scenarios_en: parsed.applicable_scenarios_en || '',
        washing_instructions_en: parsed.washing_instructions_en || '',
        special_description_en: parsed.special_description_en || '',
        design_explanation_en: parsed.design_explanation_en || '',
        design_area_en: parsed.design_area_en || '',
        design_remind_en: parsed.design_remind_en || ''
      };
    }
    
    // 如果无法解析，返回空
    return { name_en: data.name || '' };
  } catch (e) {
    console.error('Translation error:', e);
    return { name_en: data.english_name || data.name || '' };
  }
}

// ========== 配置读取辅助函数 ==========
// 从数据库读取 API Keys 配置
async function getApiKey(db, keyId) {
  try {
    const result = await db.prepare('SELECT key_value FROM api_keys WHERE key_id = ?').bind(keyId).first();
    return result?.key_value || '';
  } catch (e) {
    console.error(`[Config] Failed to get ${keyId}:`, e.message);
    return '';
  }
}

// 获取 SDS 配置
async function getSdsConfig(db, env) {
  const appId = await getApiKey(db, 'sds_app_id') || env.SDS_APP_ID;
  const appSecret = await getApiKey(db, 'sds_app_secret') || env.SDS_APP_SECRET;
  const merchantNo = await getApiKey(db, 'sds_merchant_no') || env.SDS_MERCHANT_NO;
  return { appId, appSecret, merchantNo };
}

// 获取 Shoplazza 配置
async function getShoplazzaConfig(db, env) {
  const shopName = await getApiKey(db, 'shoplazza_shop_name') || env.SHOPLAZZA_SHOP_NAME;
  const accessToken = await getApiKey(db, 'shoplazza_access_token') || env.SHOPLAZZA_ACCESS_TOKEN;
  const appUid = await getApiKey(db, 'shoplazza_app_uid');
  const appSecret = await getApiKey(db, 'shoplazza_app_secret');
  const webhookSecret = await getApiKey(db, 'shoplazza_webhook_secret');
  const apiVersion = await getApiKey(db, 'shoplazza_api_version') || '2022-01';
  return { shopName, accessToken, appUid, appSecret, webhookSecret, apiVersion };
}

// ========== MD5 实现 (来自 best-practices) ==========
function md5(string) {
  function rotateLeft(value, shift) { return (value << shift) | (value >>> (32 - shift)); }
  function addUnsigned(x, y) { const lsw = (x & 0xFFFF) + (y & 0xFFFF); const msw = (x >> 16) + (y >> 16) + (lsw >> 16); return (msw << 16) | (lsw & 0xFFFF); }
  function md5cmn(q, a, b, x, s, t) { return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, q), addUnsigned(x, t)), s), b); }
  function md5ff(a, b, c, d, x, s, t) { return md5cmn((b & c) | ((~b) & d), a, b, x, s, t); }
  function md5gg(a, b, c, d, x, s, t) { return md5cmn((b & d) | (c & (~d)), a, b, x, s, t); }
  function md5hh(a, b, c, d, x, s, t) { return md5cmn(b ^ c ^ d, a, b, x, s, t); }
  function md5ii(a, b, c, d, x, s, t) { return md5cmn(c ^ (b | (~d)), a, b, x, s, t); }
  function convertToWordArray(string) {
    const wordArray = [];
    for (let i = 0; i < string.length * 8; i += 8) {
      wordArray[i >> 5] |= (string.charCodeAt(i / 8) & 255) << i % 32;
    }
    return wordArray;
  }
  function wordToHex(value) {
    let hex = "";
    for (let i = 0; i < 4; i++) {
      hex += (value >> i * 8 & 255).toString(16).padStart(2, "0");
    }
    return hex;
  }
  const x = convertToWordArray(string);
  let a = 1732584193, b = 4023233417, c = 2562383102, d = 271733878;
  x[string.length >> 2] |= 128 << string.length % 4 * 8;
  x[(string.length + 8 >> 6) * 16 + 14] = string.length * 8;
  for (let i = 0; i < x.length; i += 16) {
    const oldA = a, oldB = b, oldC = c, oldD = d;
    a = md5ff(a, b, c, d, x[i + 0], 7, 3614090360); d = md5ff(d, a, b, c, x[i + 1], 12, 3905402710);
    c = md5ff(c, d, a, b, x[i + 2], 17, 606105819); b = md5ff(b, c, d, a, x[i + 3], 22, 3250441966);
    a = md5ff(a, b, c, d, x[i + 4], 7, 4118548399); d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
    c = md5ff(c, d, a, b, x[i + 6], 17, 2821735955); b = md5ff(b, c, d, a, x[i + 7], 22, 4249261313);
    a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416); d = md5ff(d, a, b, c, x[i + 9], 12, 2336552879);
    c = md5ff(c, d, a, b, x[i + 10], 17, 4294925233); b = md5ff(b, c, d, a, x[i + 11], 22, 2304563134);
    a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682); d = md5ff(d, a, b, c, x[i + 13], 12, 4254626195);
    c = md5ff(c, d, a, b, x[i + 14], 17, 2792965006); b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);
    a = md5gg(a, b, c, d, x[i + 1], 5, 4129170786); d = md5gg(d, a, b, c, x[i + 6], 9, 3225465664);
    c = md5gg(c, d, a, b, x[i + 11], 14, 643717713); b = md5gg(b, c, d, a, x[i + 0], 20, 3921069994);
    a = md5gg(a, b, c, d, x[i + 5], 5, 3593408605); d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
    c = md5gg(c, d, a, b, x[i + 15], 14, 3634488961); b = md5gg(b, c, d, a, x[i + 4], 20, 3889429448);
    a = md5gg(a, b, c, d, x[i + 9], 5, 568446438); d = md5gg(d, a, b, c, x[i + 14], 9, 3275163606);
    c = md5gg(c, d, a, b, x[i + 3], 14, 4107603335); b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
    a = md5gg(a, b, c, d, x[i + 13], 5, 2850285829); d = md5gg(d, a, b, c, x[i + 2], 9, 4243563512);
    c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473); b = md5gg(b, c, d, a, x[i + 12], 20, 2368359562);
    a = md5hh(a, b, c, d, x[i + 5], 4, 4294588738); d = md5hh(d, a, b, c, x[i + 8], 11, 2272392833);
    c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562); b = md5hh(b, c, d, a, x[i + 14], 23, 4259657740);
    a = md5hh(a, b, c, d, x[i + 1], 4, 2763975236); d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
    c = md5hh(c, d, a, b, x[i + 7], 16, 4139469664); b = md5hh(b, c, d, a, x[i + 10], 23, 3200236656);
    a = md5hh(a, b, c, d, x[i + 13], 4, 681279174); d = md5hh(d, a, b, c, x[i + 0], 11, 3936430074);
    c = md5hh(c, d, a, b, x[i + 3], 16, 3572445317); b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
    a = md5hh(a, b, c, d, x[i + 9], 4, 3654602809); d = md5hh(d, a, b, c, x[i + 12], 11, 3873151461);
    c = md5hh(c, d, a, b, x[i + 15], 16, 530742520); b = md5hh(b, c, d, a, x[i + 2], 23, 3299628645);
    a = md5ii(a, b, c, d, x[i + 0], 6, 4096336452); d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
    c = md5ii(c, d, a, b, x[i + 14], 15, 2878612391); b = md5ii(b, c, d, a, x[i + 5], 21, 4237533241);
    a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571); d = md5ii(d, a, b, c, x[i + 3], 10, 2399980690);
    c = md5ii(c, d, a, b, x[i + 10], 15, 4293915773); b = md5ii(b, c, d, a, x[i + 1], 21, 2240044497);
    a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359); d = md5ii(d, a, b, c, x[i + 15], 10, 4264355552);
    c = md5ii(c, d, a, b, x[i + 6], 15, 2734768916); b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
    a = md5ii(a, b, c, d, x[i + 4], 6, 4149444226); d = md5ii(d, a, b, c, x[i + 11], 10, 3174756917);
    c = md5ii(c, d, a, b, x[i + 2], 15, 718787259); b = md5ii(b, c, d, a, x[i + 9], 21, 3951481745);
    a = addUnsigned(a, oldA); b = addUnsigned(b, oldB); c = addUnsigned(c, oldC); d = addUnsigned(d, oldD);
  }
  return wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
}

// ========== SDS API ==========
// 签名生成 - 按 best-practices 规范
// 签名参数：_appid, _appsecret, _timestamp, _merchantCode + 业务参数（按 ASCII 顺序）
function sdsSign(appId, appSecret, merchantCode, timestamp, params = {}) {
  const signParams = {
    _appid: appId,
    _appsecret: appSecret,
    _timestamp: timestamp,
    _merchantCode: merchantCode,
    ...params
  };
  // 删除空值
  Object.keys(signParams).forEach(k => {
    if (signParams[k] === '' || signParams[k] === null || signParams[k] === undefined) delete signParams[k];
  });
  // 按 ASCII 顺序排序，格式 key=value&key=value
  const sortedKeys = Object.keys(signParams).sort();
  const signString = sortedKeys.map(k => `${k}=${signParams[k]}`).join('&');
  return md5(signString);
}

async function callSds(db, env, endpoint, params = {}) {
  // 从数据库获取配置
  const config = await getSdsConfig(db, env);
  
  // 检查必要的配置
  if (!config.appSecret) {
    console.error('[SDS] Missing SDS App Secret - please configure in Settings');
    return { ret: -1, msg: 'SDS App Secret not configured. Please configure in Settings > API Keys' };
  }
  
  const ts = Date.now().toString();
  const sign = sdsSign(config.appId, config.appSecret, config.merchantNo, ts, params);
  
  // 构建 URL 参数
  const urlParams = new URLSearchParams({
    _appid: config.appId,
    _timestamp: ts,
    _sign: sign,
    _merchantCode: config.merchantNo
  });
  // 添加业务参数
  Object.keys(params).forEach(k => {
    if (params[k] !== '' && params[k] !== null && params[k] !== undefined) {
      urlParams.append(k, params[k]);
    }
  });
  
  const url = `${env.SDS_API_BASE}${endpoint}?${urlParams.toString()}`;
  console.log('[SDS] Calling:', endpoint);
  
  const res = await fetch(url, { 
    method: 'GET',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    signal: AbortSignal.timeout(30000) 
  });
  
  const text = await res.text();
  try {
    const data = JSON.parse(text);
    if (data.ret) {
      console.error('[SDS] API Error:', data.ret, data.msg);
    }
    return data;
  } catch (e) {
    console.error('[SDS] Response not JSON:', text.substring(0, 200));
    return { ret: -1, msg: 'Invalid response: ' + text.substring(0, 100) };
  }
}

// 辅助函数：将 undefined 转换为 null（D1 不支持 undefined）
function toNull(value) {
  return value === undefined ? null : value;
}

// 辅助函数：安全的 JSON.stringify（处理 undefined）
function safeJsonStringify(value) {
  if (value === undefined || value === null) return null;
  try {
    return JSON.stringify(value);
  } catch (e) {
    return null;
  }
}

// ========== Shoplazza API ==========
async function callShoplazza(db, env, endpoint, method = 'GET', body = null) {
  // 从数据库获取配置
  const config = await getShoplazzaConfig(db, env);
  
  if (!config.shopName || !config.accessToken) {
    throw new Error('Shoplazza 配置缺失 - 请在系统设置中配置');
  }
  
  const url = `https://${config.shopName}.myshoplaza.com/openapi/${config.apiVersion}${endpoint}`;
  const options = {
    method,
    headers: { 'Access-Token': config.accessToken, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000)
  };
  
  if (body && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(body);
  }
  
  const res = await fetch(url, options);
  const text = await res.text();
  
  try {
    return JSON.parse(text);
  } catch (e) {
    return { ok: false, status: res.status, error: text.substring(0, 500) };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return handleCORS();
    
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const db = env.DB;
    const params = url.searchParams;

    try {
      // ==================== 基础产品 (SDS) ====================
      
      // GET /api/v2/base-products - 列表
      if (method === 'GET' && path === '/api/v2/base-products') {
        const page = parseInt(params.get('page') || '1');
        const limit = Math.min(parseInt(params.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        const search = params.get('search');
        const hasDetail = params.get('has_detail');
        const categoryId = params.get('category_id');
        const categoryIds = params.get('category_ids'); // 支持多个分类 ID，逗号分隔
        const status = params.get('status');
        const marketIds = params.get('market_ids'); // 市场分类 ID 列表，逗号分隔
        
        let where = '1=1';
        const binds = [];
        if (search) { where += ' AND (name LIKE ? OR english_name LIKE ? OR sku LIKE ?)'; binds.push(`%${search}%`, `%${search}%`, `%${search}%`); }
        if (hasDetail !== null && hasDetail !== '') { where += ' AND has_detail = ?'; binds.push(parseInt(hasDetail)); }
        
        // 支持单个或多个分类 ID
        if (categoryIds) {
          const ids = categoryIds.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
          if (ids.length > 0) {
            where += ` AND category_id IN (${ids.map(() => '?').join(',')})`;
            binds.push(...ids);
          }
        } else if (categoryId) {
          where += ' AND category_id = ?';
          binds.push(parseInt(categoryId));
        }
        
        if (status) { where += ' AND status = ?'; binds.push(status); }
        if (marketIds) {
          const ids = marketIds.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
          if (ids.length > 0) {
            where += ` AND category_id IN (${ids.map(() => '?').join(',')})`;
            binds.push(...ids);
          }
        }
        
        const countSql = `SELECT COUNT(*) as total FROM base_products WHERE ${where}`;
        const dataSql = `SELECT * FROM base_products WHERE ${where} ORDER BY sds_id DESC LIMIT ? OFFSET ?`;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare(countSql).bind(...binds).first(),
          db.prepare(dataSql).bind(...binds, limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // GET /api/v2/categories - 获取分类列表（树形结构）
      if (method === 'GET' && path === '/api/v2/categories') {
        // 直接从数据库统计每个 category_id 的产品数量
        const stats = await db.prepare(`
          SELECT category_id, COUNT(*) as count
          FROM base_products 
          WHERE category_id IS NOT NULL AND category_id > 0
          GROUP BY category_id
          ORDER BY count DESC
        `).all();
        
        // 获取每个不同 category_id 的一条记录来解析分类层级
        // 使用 GROUP BY 确保每个 category_id 只取一条
        const sampleProducts = await db.prepare(`
          SELECT category_id, raw_list_data
          FROM base_products 
          WHERE category_id IS NOT NULL AND category_id > 0 AND raw_list_data IS NOT NULL
          GROUP BY category_id
        `).all();
        
        // 构建分类映射
        const categoryMap = new Map(); // id -> { id, name, parent_id, count }
        const countMap = new Map(); // category_id -> count
        
        // 先建立计数映射
        for (const s of (stats.results || [])) {
          countMap.set(s.category_id, s.count);
        }
        
        // 从 raw_list_data 解析分类层级信息
        for (const p of (sampleProducts.results || [])) {
          if (p.raw_list_data) {
            try {
              const rawData = JSON.parse(p.raw_list_data);
              // SDS API 返回的分类是数组，包含完整的层级链
              const categories = rawData.categories || rawData.category_list || [];
              if (Array.isArray(categories)) {
                for (const cat of categories) {
                  if (cat.id && !categoryMap.has(cat.id)) {
                    categoryMap.set(cat.id, {
                      id: cat.id,
                      name: cat.name || `Category ${cat.id}`,
                      parent_id: cat.parent_id || cat.parentId || 0,
                      count: countMap.get(cat.id) || 0
                    });
                  }
                }
              }
            } catch (e) {
              console.error('Parse category error:', e.message);
            }
          }
        }
        
        // 如果没有从 raw_list_data 解析到分类，直接用 category_id 创建
        for (const [catId, count] of countMap) {
          if (!categoryMap.has(catId)) {
            categoryMap.set(catId, {
              id: catId,
              name: getCategoryNameById(catId),
              parent_id: 0,
              count: count
            });
          }
        }
        
        // 构建树形结构
        const allCategories = Array.from(categoryMap.values());
        const childrenMap = new Map(); // parent_id -> children[]
        
        // 按 parent_id 分组
        for (const cat of allCategories) {
          const parentId = cat.parent_id || 0;
          if (!childrenMap.has(parentId)) {
            childrenMap.set(parentId, []);
          }
          childrenMap.get(parentId).push(cat);
        }
        
        // 递归构建树，并累计子分类的产品数量
        function buildTree(parentId, depth = 0) {
          if (depth > 3) return []; // 最多3层
          const children = childrenMap.get(parentId) || [];
          return children.map(cat => {
            const subChildren = buildTree(cat.id, depth + 1);
            const childCount = subChildren.reduce((sum, c) => sum + (c.totalCount || c.count || 0), 0);
            return {
              id: cat.id,
              name: cat.name,
              parent_id: cat.parent_id,
              count: cat.count || 0,
              totalCount: (cat.count || 0) + childCount,
              children: subChildren.length > 0 ? subChildren : undefined
            };
          }).sort((a, b) => (b.totalCount || 0) - (a.totalCount || 0));
        }
        
        const tree = buildTree(0);
        
        // 扁平列表（有产品的分类）
        const flatList = allCategories
          .filter(c => c.count > 0)
          .sort((a, b) => (b.count || 0) - (a.count || 0))
          .slice(0, 50);
        
        return json({ code: 200, data: { tree, flat: flatList } });
      }

      // GET /api/v2/base-products/:id - 详情（从 raw_detail_data 解析所有 SDS 字段）
      if (method === 'GET' && path.match(/^\/api\/v2\/base-products\/\d+$/)) {
        const sdsId = path.split('/').pop();
        const product = await db.prepare('SELECT * FROM base_products WHERE sds_id = ?').bind(sdsId).first();
        if (!product) return json({ code: 404, msg: '产品不存在' }, 404);
        
        // 如果有 raw_detail_data，解析并合并所有 SDS 字段
        if (product.raw_detail_data) {
          try {
            const detailData = JSON.parse(product.raw_detail_data);
            // 合并所有 SDS 返回的字段到 product
            Object.assign(product, detailData);
          } catch {}
        }
        
        // 解析 raw_list_data
        if (product.raw_list_data) {
          try {
            product._list_data = JSON.parse(product.raw_list_data);
          } catch {}
        }
        
        return json({ code: 200, data: product });
      }

      // GET /api/v2/base-products/duplicates - 检查重复产品
      if (method === 'GET' && path === '/api/v2/base-products/duplicates') {
        try {
          // 检查 SDS ID 重复
          const bySdsId = await db.prepare(`
            SELECT sds_id, COUNT(*) as count 
            FROM base_products 
            GROUP BY sds_id 
            HAVING count > 1
            ORDER BY count DESC
            LIMIT 50
          `).all();
          
          // 检查 SKU 重复
          const bySku = await db.prepare(`
            SELECT sku, COUNT(*) as count 
            FROM base_products 
            WHERE sku IS NOT NULL AND sku != ''
            GROUP BY sku 
            HAVING count > 1
            ORDER BY count DESC
            LIMIT 50
          `).all();
          
          // 检查名称重复
          const byName = await db.prepare(`
            SELECT name, COUNT(*) as count 
            FROM base_products 
            WHERE name IS NOT NULL AND name != ''
            GROUP BY name 
            HAVING count > 1
            ORDER BY count DESC
            LIMIT 50
          `).all();
          
          return json({
            code: 200,
            data: {
              bySdsId: bySdsId.results || [],
              bySku: bySku.results || [],
              byName: byName.results || []
            }
          });
        } catch (error) {
          console.error('Duplicate check error:', error);
          return json({ code: 500, msg: error.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/status - 更新产品状态（上架/下架）
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/status$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const status = body.status === 'active' ? 'active' : 'inactive';
        const now = new Date().toISOString();
        
        await db.prepare('UPDATE base_products SET status=?, updated_at=? WHERE sds_id=?')
          .bind(status, now, sdsId).run();
        
        return json({ code: 200, msg: '状态更新成功', data: { sds_id: sdsId, status } });
      }

      // POST /api/v2/sync/base-products - 同步 SDS 列表
      // 支持增量同步：根据数据库已有数量计算起始页
      if (method === 'POST' && path === '/api/v2/sync/base-products') {
        const body = await request.json().catch(() => ({}));
        const pagesToSync = Math.min(parseInt(body.pages) || 5, 50);
        const now = new Date().toISOString();
        let created = 0, updated = 0, total = 0;

        // 计算起始页：根据数据库已有产品数量
        const dbCount = await db.prepare('SELECT COUNT(*) as c FROM base_products').first();
        const existingCount = dbCount?.c || 0;
        const startPage = Math.floor(existingCount / 100) + 1;
        const endPage = startPage + pagesToSync - 1;
        
        console.log(`[SDS Sync] 已有 ${existingCount} 产品，从第 ${startPage} 页开始，同步 ${pagesToSync} 页`);

        for (let p = startPage; p <= endPage; p++) {
          const data = await callSds(env, '/gateway/products', { page: p.toString(), size: '100' });
          if (data.ret) { console.error('SDS API error:', data); break; }
          
          total = data.totalCount || total;
          const items = data.items || [];
          if (!items.length) break;

          for (const item of items) {
            const raw = JSON.stringify(item);
            // 处理 undefined 值，D1 不支持 undefined，使用 toNull 辅助函数
            const sdsId = item.id || 0;
            const name = toNull(item.name) || '';
            const englishName = toNull(item.english_name);
            const sku = toNull(item.sku);
            const imgUrl = toNull(item.img_url);
            const thumbImgUrl = toNull(item.thumb_img_url);
            const parentId = toNull(item.parent_id);
            const categoryId = toNull(item.category_id);
            
            const exists = await db.prepare('SELECT id FROM base_products WHERE sds_id = ?').bind(sdsId).first();
            
            if (exists) {
              // 只更新 SDS 元数据，不更新任何用户可能修改的字段
              // 不更新: name, english_name, status, note, market, shipping_fee, price_usd, current_price, original_price, cost_price
              await db.prepare(`UPDATE base_products SET sku=?, img_url=?, thumb_img_url=?, 
                parent_id=?, category_id=?, raw_list_data=?, synced_at=?, updated_at=? WHERE sds_id=?`)
                .bind(sku, imgUrl, thumbImgUrl, parentId, categoryId, raw, now, now, sdsId).run();
              updated++;
            } else {
              // 新产品：english_name 留空，等用户翻译或手动填写
              // SDS 的 english_name 字段实际是中文，不使用
              await db.prepare(`INSERT INTO base_products (sds_id, name, sku, img_url, thumb_img_url,
                parent_id, category_id, raw_list_data, synced_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
                .bind(sdsId, name, sku, imgUrl, thumbImgUrl, parentId, categoryId, raw, now, now, now).run();
              created++;
            }
          }
          if (items.length < 100) break;
          await new Promise(r => setTimeout(r, 200));
        }

        return json({ code: 200, msg: '同步完成', data: { created, updated, total } });
      }

      // POST /api/v2/sync/base-products/detail - 从 SDS API 获取产品详情
      if (method === 'POST' && path === '/api/v2/sync/base-products/detail') {
        const body = await request.json().catch(() => ({}));
        const batchSize = Math.min(parseInt(body.batchSize) || 10, 50);
        const now = new Date().toISOString();
        
        // 获取没有详情的产品
        const pending = await db.prepare('SELECT sds_id FROM base_products WHERE has_detail = 0 LIMIT ?').bind(batchSize).all();
        const items = pending.results || [];
        
        if (!items.length) return json({ code: 200, msg: '无待处理详情', data: { synced: 0, pending: 0 } });

        let synced = 0;
        const errors = [];
        
        for (const item of items) {
          try {
            // 调用 SDS 详情 API
            const data = await callSds(env, `/gateway/products/${item.sds_id}`, {});
            
            if (data.ret) {
              errors.push({ sds_id: item.sds_id, error: data.msg });
              continue;
            }
            
            // 提取价格数据
            let currentPrice = data.currentPrice;
            let originalPrice = data.originalPrice;
            let supplyPrice = null;
            let weight = data.weight || data.weightMin;
            
            // 从 subproducts 获取更详细的价格
            if (data.subproducts) {
              const subs = typeof data.subproducts === 'string' ? JSON.parse(data.subproducts) : data.subproducts;
              const subItems = subs.items || subs || [];
              if (subItems.length > 0) {
                const firstItem = subItems[0];
                currentPrice = currentPrice || firstItem.currentPrice;
                originalPrice = originalPrice || firstItem.originalPrice;
                weight = weight || firstItem.weight;
                // 获取 supply_price
                if (firstItem.supply) {
                  supplyPrice = firstItem.supply.price_min || firstItem.supply.supply_price;
                }
              }
            }
            
            // 压缩详情数据 - 移除大字段避免 SQLITE_TOOBIG 错误
            const compactData = {
              id: data.id,
              name: data.name,
              english_name: data.english_name,
              sku: data.sku,
              category_id: data.category_id,
              currentPrice: data.currentPrice,
              originalPrice: data.originalPrice,
              weight: data.weight,
              weightMin: data.weightMin,
              weightMax: data.weightMax,
              // 保留 subproducts 的精简版本（只保留价格和尺寸信息）
              subproducts: data.subproducts ? (() => {
                const subs = typeof data.subproducts === 'string' ? JSON.parse(data.subproducts) : data.subproducts;
                const subItems = (subs.items || subs || []).slice(0, 20); // 最多保留20个变体
                return subItems.map(s => ({
                  id: s.id,
                  sku: s.sku,
                  currentPrice: s.currentPrice,
                  originalPrice: s.originalPrice,
                  weight: s.weight,
                  supply: s.supply ? { price_min: s.supply.price_min, supply_price: s.supply.supply_price } : null,
                  attrs: s.attrs // 尺寸/颜色属性
                }));
              })() : null,
              // 保留产品详情文本（但不保留 HTML 描述）
              product_details: data.product_details,
              // 不保存: images, description, raw HTML 等大字段
            };
            const raw = JSON.stringify(compactData);
            
            await db.prepare(`UPDATE base_products SET 
              raw_detail_data=?, 
              current_price=?, 
              original_price=?, 
              cost_price=?, 
              weight=?,
              has_detail=1, 
              detail_synced_at=?, 
              updated_at=? 
              WHERE sds_id=?`)
              .bind(raw, currentPrice, originalPrice, supplyPrice, weight, now, now, item.sds_id).run();
            synced++;
            
            // 添加延迟避免 API 限制
            await new Promise(r => setTimeout(r, 300));
          } catch (e) {
            errors.push({ sds_id: item.sds_id, error: e.message });
          }
        }

        const pendingCount = await db.prepare('SELECT COUNT(*) as c FROM base_products WHERE has_detail = 0').first();
        return json({ 
          code: 200, 
          msg: '详情同步完成', 
          data: { 
            synced, 
            pending: pendingCount?.c || 0,
            errors: errors.length > 0 ? errors : undefined
          } 
        });
      }

      // POST /api/v2/sync/base-products/prices - 从 raw_detail_data 提取价格更新到数据库
      if (method === 'POST' && path === '/api/v2/sync/base-products/prices') {
        const body = await request.json().catch(() => ({}));
        const batchSize = Math.min(parseInt(body.batchSize) || 100, 500);
        const now = new Date().toISOString();
        
        // 获取有详情但没有价格的产品
        const pending = await db.prepare(
          'SELECT sds_id, raw_detail_data FROM base_products WHERE has_detail = 1 AND raw_detail_data IS NOT NULL AND (cost_price IS NULL OR current_price IS NULL) LIMIT ?'
        ).bind(batchSize).all();
        const items = pending.results || [];
        
        if (!items.length) return json({ code: 200, msg: '无待更新价格', data: { updated: 0 } });

        let updated = 0;
        for (const item of items) {
          try {
            const data = JSON.parse(item.raw_detail_data);
            
            let currentPrice = data.currentPrice;
            let originalPrice = data.originalPrice;
            let supplyPrice = null;
            let weight = data.weight || data.weightMin;
            
            // 从 subproducts 获取价格
            if (data.subproducts) {
              const subs = typeof data.subproducts === 'string' ? JSON.parse(data.subproducts) : data.subproducts;
              const subItems = subs.items || subs || [];
              if (subItems.length > 0) {
                const firstItem = subItems[0];
                currentPrice = currentPrice || firstItem.currentPrice;
                originalPrice = originalPrice || firstItem.originalPrice;
                weight = weight || firstItem.weight;
                if (firstItem.supply) {
                  supplyPrice = firstItem.supply.price_min || firstItem.supply.supply_price;
                }
              }
            }
            
            await db.prepare(`UPDATE base_products SET current_price=?, original_price=?, cost_price=?, weight=?, updated_at=? WHERE sds_id=?`)
              .bind(currentPrice, originalPrice, supplyPrice, weight, now, item.sds_id).run();
            updated++;
          } catch (e) {
            console.error(`Failed to update price for ${item.sds_id}:`, e.message);
          }
        }

        return json({ code: 200, msg: '价格更新完成', data: { updated } });
      }

      // POST /api/v2/sync/base-products/all - 同步列表+详情（一键同步）
      if (method === 'POST' && path === '/api/v2/sync/base-products/all') {
        const body = await request.json().catch(() => ({}));
        const pages = Math.min(parseInt(body.pages) || 5, 50);
        const now = new Date().toISOString();
        let listCreated = 0, listUpdated = 0, detailSynced = 0, total = 0;
        const errors = [];

        // 第一步：同步列表
        for (let p = 1; p <= pages; p++) {
          const data = await callSds(env, '/gateway/products', { page: p.toString(), size: '100' });
          if (data.ret) { errors.push({ step: 'list', page: p, error: data.msg }); break; }
          
          total = data.totalCount || total;
          const items = data.items || [];
          if (!items.length) break;

          for (const item of items) {
            const raw = JSON.stringify(item);
            const sdsId = item.id || 0;
            const exists = await db.prepare('SELECT id FROM base_products WHERE sds_id = ?').bind(sdsId).first();
            
            if (exists) {
              await db.prepare(`UPDATE base_products SET name=?, english_name=?, sku=?, img_url=?, thumb_img_url=?, 
                parent_id=?, category_id=?, raw_list_data=?, synced_at=?, updated_at=? WHERE sds_id=?`)
                .bind(toNull(item.name) || '', toNull(item.english_name), toNull(item.sku), toNull(item.img_url), 
                  toNull(item.thumb_img_url), toNull(item.parent_id), toNull(item.category_id), raw, now, now, sdsId).run();
              listUpdated++;
            } else {
              await db.prepare(`INSERT INTO base_products (sds_id, name, english_name, sku, img_url, thumb_img_url,
                parent_id, category_id, raw_list_data, synced_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
                .bind(sdsId, toNull(item.name) || '', toNull(item.english_name), toNull(item.sku), toNull(item.img_url),
                  toNull(item.thumb_img_url), toNull(item.parent_id), toNull(item.category_id), raw, now, now, now).run();
              listCreated++;
            }
          }
          if (items.length < 100) break;
          await new Promise(r => setTimeout(r, 200));
        }

        // 第二步：同步详情（批量获取无详情的产品）
        const batchSize = Math.min(parseInt(body.detailBatchSize) || 20, 50);
        const pending = await db.prepare('SELECT sds_id FROM base_products WHERE has_detail = 0 LIMIT ?').bind(batchSize).all();
        const ids = pending.results?.map(r => r.sds_id) || [];

        for (const sdsId of ids) {
          try {
            const data = await callSds(env, `/gateway/products/${sdsId}`, {});
            if (data.ret) { errors.push({ step: 'detail', sdsId, error: data.msg }); continue; }
            
            const raw = JSON.stringify(data);
            await db.prepare(`UPDATE base_products SET raw_detail_data=?, has_detail=1, detail_synced_at=?, updated_at=? WHERE sds_id=?`)
              .bind(raw, now, now, sdsId).run();
            detailSynced++;
          } catch (e) {
            errors.push({ step: 'detail', sdsId, error: e.message });
          }
          await new Promise(r => setTimeout(r, 300));
        }

        const stats = await db.prepare('SELECT COUNT(*) as total, SUM(CASE WHEN has_detail=1 THEN 1 ELSE 0 END) as withDetail FROM base_products').first();
        return json({ 
          code: 200, 
          msg: '同步完成', 
          data: { 
            list: { created: listCreated, updated: listUpdated, total },
            detail: { synced: detailSynced, pending: (stats?.total || 0) - (stats?.withDetail || 0) },
            errors: errors.length > 0 ? errors : undefined
          } 
        });
      }

      // ==================== 成品 (Shoplazza) ====================
      
      // GET /api/v2/end-products - 列表
      if (method === 'GET' && path === '/api/v2/end-products') {
        const page = parseInt(params.get('page') || '1');
        const limit = Math.min(parseInt(params.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) as total FROM end_products').first(),
          db.prepare('SELECT * FROM end_products ORDER BY id DESC LIMIT ? OFFSET ?').bind(limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // GET /api/v2/end-products/:id
      if (method === 'GET' && path.match(/^\/api\/v2\/end-products\/\d+$/)) {
        const id = path.split('/').pop();
        const product = await db.prepare('SELECT * FROM end_products WHERE id = ?').bind(id).first();
        if (!product) return json({ code: 404, msg: '成品不存在' }, 404);
        return json({ code: 200, data: product });
      }

      // POST /api/v2/end-products - 从 Designer 创建成品
      if (method === 'POST' && path === '/api/v2/end-products') {
        const body = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        
        const {
          base_product_id,
          title,
          price,
          variant_id,
          variant_info,
          design_data,
          used_materials,
          spu_codes,
          artist_ids,
          session_id
        } = body;
        
        if (!base_product_id) {
          return json({ code: 400, msg: '缺少 base_product_id' }, 400);
        }
        
        try {
          // 确保表有必要的字段
          try { await db.prepare('ALTER TABLE end_products ADD COLUMN spu_codes TEXT').run(); } catch {}
          try { await db.prepare('ALTER TABLE end_products ADD COLUMN artist_ids TEXT').run(); } catch {}
          try { await db.prepare('ALTER TABLE end_products ADD COLUMN used_materials TEXT').run(); } catch {}
          try { await db.prepare('ALTER TABLE end_products ADD COLUMN session_id TEXT').run(); } catch {}
          
          const result = await db.prepare(`
            INSERT INTO end_products (
              base_product_id, title, price, design_data, 
              spu_codes, artist_ids, used_materials, session_id,
              status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
          `).bind(
            base_product_id,
            title || 'Custom Design',
            price || 0,
            design_data ? JSON.stringify(design_data) : null,
            spu_codes ? JSON.stringify(spu_codes) : null,
            artist_ids ? JSON.stringify(artist_ids) : null,
            used_materials ? JSON.stringify(used_materials) : null,
            session_id || null,
            now, now
          ).run();
          
          const newId = result.meta?.last_row_id;
          console.log(`[Designer] 创建成品 ID=${newId}, base_product=${base_product_id}, spu_codes=${spu_codes?.join(',')}`);
          
          return json({ 
            code: 200, 
            msg: '成品创建成功', 
            data: { 
              id: newId, 
              base_product_id, 
              title,
              spu_codes,
              artist_ids
            } 
          });
        } catch (e) {
          console.error('[Designer] 创建成品失败:', e);
          return json({ code: 500, msg: '创建失败: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/end-products/:id/status - 更新成品状态（上架/下架）
      if (method === 'PUT' && path.match(/^\/api\/v2\/end-products\/\d+\/status$/)) {
        const id = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const status = ['active', 'draft', 'archived'].includes(body.status) ? body.status : 'draft';
        const now = new Date().toISOString();
        
        await db.prepare('UPDATE end_products SET status=?, updated_at=? WHERE id=?')
          .bind(status, now, id).run();
        
        return json({ code: 200, msg: '状态更新成功', data: { id, status } });
      }

      // PUT /api/v2/end-products/:id/note - 更新成品备注
      if (method === 'PUT' && path.match(/^\/api\/v2\/end-products\/\d+\/note$/)) {
        const id = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const note = body.note || '';
        const now = new Date().toISOString();
        
        try {
          // 确保 note 字段存在
          try { await db.prepare('ALTER TABLE end_products ADD COLUMN note TEXT').run(); } catch {}
          await db.prepare('UPDATE end_products SET note=?, updated_at=? WHERE id=?')
            .bind(note, now, id).run();
          return json({ code: 200, msg: 'Note updated', data: { id, note } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/sync/end-products - 从 Shoplazza 同步（增量同步）
      if (method === 'POST' && path === '/api/v2/sync/end-products') {
        const body = await request.json().catch(() => ({}));
        const pagesToSync = Math.min(parseInt(body.pages) || 5, 50);
        const limit = Math.min(parseInt(body.limit) || 50, 100);
        const now = new Date().toISOString();

        // 计算起始页：根据数据库已有产品数量
        const dbCount = await db.prepare('SELECT COUNT(*) as c FROM end_products').first();
        const existingCount = dbCount?.c || 0;
        const startPage = Math.floor(existingCount / limit) + 1;
        
        console.log(`[Shoplazza Sync] 已有 ${existingCount} 成品，从第 ${startPage} 页开始，同步 ${pagesToSync} 页`);

        let created = 0, updated = 0, total = 0;
        
        for (let p = startPage; p < startPage + pagesToSync; p++) {
          const data = await callShoplazza(env, `/products?page=${p}&limit=${limit}`);
          const products = data.products || [];
          if (!products.length) break;
          
          total += products.length;
          
          for (const prod of products) {
            const raw = JSON.stringify(prod);
            const imageSrc = prod.image?.src || prod.images?.[0]?.src || '';
            const price = parseFloat(prod.variants?.[0]?.price || 0);
            const comparePrice = parseFloat(prod.variants?.[0]?.compare_at_price || 0);
            const status = prod.published_at ? 'active' : 'draft';

            const exists = await db.prepare('SELECT id FROM end_products WHERE shoplazza_id = ?').bind(prod.id.toString()).first();
            
            if (exists) {
              await db.prepare(`UPDATE end_products SET title=?, body_html=?, vendor=?, product_type=?, handle=?, tags=?,
                image_src=?, images=?, price=?, compare_at_price=?, variants=?, options=?, published_at=?, status=?,
                raw_data=?, synced_at=?, updated_at=? WHERE shoplazza_id=?`)
                .bind(
                  prod.title || '', 
                  prod.body_html || '', 
                  prod.vendor || '', 
                  prod.product_type || '', 
                  prod.handle || '', 
                  prod.tags || '',
                  imageSrc, 
                  JSON.stringify(prod.images || []), 
                  price, 
                  comparePrice, 
                  JSON.stringify(prod.variants || []), 
                  JSON.stringify(prod.options || []),
                  prod.published_at || null, 
                  status, 
                  raw, 
                  now, 
                  now, 
                  prod.id.toString()
                ).run();
              updated++;
            } else {
              await db.prepare(`INSERT INTO end_products (shoplazza_id, title, body_html, vendor, product_type, handle, tags,
                image_src, images, price, compare_at_price, variants, options, published_at, status, raw_data, synced_at, created_at, updated_at)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
                .bind(
                  prod.id.toString(), 
                  prod.title || '', 
                  prod.body_html || '', 
                  prod.vendor || '', 
                  prod.product_type || '', 
                  prod.handle || '', 
                  prod.tags || '',
                  imageSrc, 
                  JSON.stringify(prod.images || []), 
                  price, 
                  comparePrice, 
                  JSON.stringify(prod.variants || []), 
                  JSON.stringify(prod.options || []),
                  prod.published_at || null, 
                  status, 
                  raw, 
                  now, 
                  now, 
                  now
                ).run();
              created++;
            }
          }
          
          if (products.length < limit) break;
          await new Promise(r => setTimeout(r, 200));
        }

        return json({ code: 200, msg: '同步完成', data: { created, updated, total, startPage } });
      }

      // GET /api/v2/end-products/sync/status
      if (method === 'GET' && path === '/api/v2/end-products/sync/status') {
        const total = await db.prepare('SELECT COUNT(*) as c FROM end_products').first();
        const active = await db.prepare("SELECT COUNT(*) as c FROM end_products WHERE status = 'active'").first();
        const last = await db.prepare('SELECT synced_at FROM end_products ORDER BY synced_at DESC LIMIT 1').first();
        
        return json({ code: 200, data: {
          totalProducts: total?.c || 0,
          syncedProducts: active?.c || 0,
          lastSyncAt: last?.synced_at || null
        }});
      }

      // POST /api/v2/webhook/shoplazza - Webhook
      if (method === 'POST' && path === '/api/v2/webhook/shoplazza') {
        const topic = request.headers.get('X-Shoplazza-Topic');
        const payload = await request.text();
        const now = new Date().toISOString();
        
        await db.prepare('INSERT INTO webhook_logs (topic, payload, created_at) VALUES (?,?,?)').bind(topic, payload, now).run();

        const data = JSON.parse(payload);
        
        if (topic === 'products/create' || topic === 'products/update') {
          const p = data;
          const imageSrc = p.image?.src || p.images?.[0]?.src || '';
          const price = parseFloat(p.variants?.[0]?.price || 0);
          const status = p.published_at ? 'active' : 'draft';

          await db.prepare(`INSERT INTO end_products (shoplazza_id, title, body_html, vendor, product_type, image_src, price, status, raw_data, synced_at, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(shoplazza_id) DO UPDATE SET title=excluded.title, body_html=excluded.body_html,
            image_src=excluded.image_src, price=excluded.price, status=excluded.status, raw_data=excluded.raw_data, synced_at=excluded.synced_at, updated_at=excluded.updated_at`)
            .bind(p.id.toString(), p.title, p.body_html, p.vendor, p.product_type, imageSrc, price, status, JSON.stringify(p), now, now, now).run();
        }
        
        if (topic === 'products/delete') {
          await db.prepare('DELETE FROM end_products WHERE shoplazza_id = ?').bind(data.id.toString()).run();
        }

        return json({ success: true, topic });
      }

      // ==================== 订单 ====================
      
      // GET /api/v2/orders
      if (method === 'GET' && path === '/api/v2/orders') {
        const page = parseInt(params.get('page') || '1');
        const limit = Math.min(parseInt(params.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) as total FROM orders').first(),
          db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT ? OFFSET ?').bind(limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // POST /api/v2/sync/orders - 从 Shoplazza 同步订单
      if (method === 'POST' && path === '/api/v2/sync/orders') {
        const body = await request.json().catch(() => ({}));
        const page = parseInt(body.page) || 1;
        const limit = Math.min(parseInt(body.limit) || 50, 100);
        const now = new Date().toISOString();

        const data = await callShoplazza(env, `/orders?page=${page}&limit=${limit}`);
        const orders = data.orders || [];
        
        let created = 0, updated = 0;
        for (const o of orders) {
          const exists = await db.prepare('SELECT id FROM orders WHERE shoplazza_id = ?').bind(o.id.toString()).first();
          
          if (exists) {
            await db.prepare(`UPDATE orders SET order_number=?, email=?, total_price=?, financial_status=?, fulfillment_status=?,
              line_items=?, shipping_address=?, updated_at=? WHERE shoplazza_id=?`)
              .bind(o.order_number, o.email, o.total_price, o.financial_status, o.fulfillment_status,
                JSON.stringify(o.line_items), JSON.stringify(o.shipping_address), now, o.id.toString()).run();
            updated++;
          } else {
            await db.prepare(`INSERT INTO orders (shoplazza_id, order_number, email, total_price, financial_status, fulfillment_status,
              line_items, shipping_address, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
              .bind(o.id.toString(), o.order_number, o.email, o.total_price, o.financial_status, o.fulfillment_status,
                JSON.stringify(o.line_items), JSON.stringify(o.shipping_address), now, now).run();
            created++;
          }
        }

        return json({ code: 200, msg: '同步完成', data: { created, updated, total: orders.length } });
      }

      // ==================== Dashboard ====================
      
      // GET /api/v2/dashboard/stats
      if (method === 'GET' && path === '/api/v2/dashboard/stats') {
        const [baseCount, endCount, orderCount] = await Promise.all([
          db.prepare('SELECT COUNT(*) as c FROM base_products').first(),
          db.prepare('SELECT COUNT(*) as c FROM end_products').first(),
          db.prepare('SELECT COUNT(*) as c FROM orders').first()
        ]);
        
        return json({ code: 200, data: {
          baseProducts: baseCount?.c || 0,
          endProducts: endCount?.c || 0,
          orders: orderCount?.c || 0
        }});
      }

      // GET /health
      if (path === '/health') return json({ status: 'ok', worker: 'manidala-admin', version: '2.0' });

      // ==================== API 状态检查 ====================
      
      // GET /api/v1/status/db - 数据库状态检查
      if (method === 'GET' && path === '/api/v1/status/db') {
        try {
          const totalProducts = await db.prepare('SELECT COUNT(*) as c FROM base_products').first();
          const withCategory = await db.prepare('SELECT COUNT(*) as c FROM base_products WHERE category_id IS NOT NULL AND category_id > 0').first();
          const withDetail = await db.prepare('SELECT COUNT(*) as c FROM base_products WHERE has_detail = 1').first();
          const categoryStats = await db.prepare('SELECT category_id, COUNT(*) as count FROM base_products WHERE category_id > 0 GROUP BY category_id ORDER BY count DESC LIMIT 10').all();
          
          // 检查 pricing_config 表
          let pricingConfig = {};
          try {
            const configs = await db.prepare('SELECT key, value FROM pricing_config').all();
            for (const row of (configs.results || [])) {
              pricingConfig[row.key] = row.value;
            }
          } catch (e) {
            pricingConfig = { error: 'Table not found' };
          }
          
          return json({
            code: 200,
            data: {
              totalProducts: totalProducts?.c || 0,
              withCategory: withCategory?.c || 0,
              withDetail: withDetail?.c || 0,
              topCategories: categoryStats.results || [],
              pricingConfig
            }
          });
        } catch (e) {
          return json({ code: 500, data: { error: e.message } });
        }
      }
      
      // GET /api/v1/status/sds - SDS 列表 API 状态
      if (method === 'GET' && path === '/api/v1/status/sds') {
        try {
          const data = await callSds(env, '/gateway/products', { page: '1', size: '1' });
          const dbCount = await db.prepare('SELECT COUNT(*) as c FROM base_products').first();
          return json({
            code: 200,
            data: {
              api: data.ret ? 'error' : 'ok',
              apiMessage: data.msg || null,
              totalInSds: data.totalCount || 0,
              totalInDb: dbCount?.c || 0,
              config: { appId: env.SDS_APP_ID, apiBase: env.SDS_API_BASE }
            }
          });
        } catch (e) {
          return json({ code: 500, data: { api: 'error', error: e.message } });
        }
      }

      // GET /api/v1/status/sds-total - 获取 SDS 产品总数
      if (method === 'GET' && path === '/api/v1/status/sds-total') {
        try {
          // 调用 SDS API 获取第一页，从返回的 totalCount 获取总数
          const data = await callSds(env, '/gateway/products', { page: '1', size: '1' });
          if (data.ret) {
            return json({ code: 200, data: { total: 0, error: data.msg } });
          }
          return json({ code: 200, data: { total: data.totalCount || 0 } });
        } catch (e) {
          return json({ code: 500, data: { total: 0, error: e.message } });
        }
      }

      // GET /api/v1/status/sds-detail - SDS 详情 API 状态
      if (method === 'GET' && path === '/api/v1/status/sds-detail') {
        try {
          // 获取一个有效的产品 ID 来测试详情 API
          const product = await db.prepare('SELECT sds_id FROM base_products LIMIT 1').first();
          if (!product) {
            return json({
              code: 200,
              data: {
                api: 'unknown',
                apiMessage: '数据库中暂无产品，无法测试详情 API',
                totalWithDetail: 0,
                totalInDb: 0
              }
            });
          }
          
          const data = await callSds(env, `/gateway/products/${product.sds_id}`, {});
          const dbCount = await db.prepare('SELECT COUNT(*) as c FROM base_products').first();
          const detailCount = await db.prepare('SELECT COUNT(*) as c FROM base_products WHERE has_detail = 1').first();
          
          return json({
            code: 200,
            data: {
              api: data.ret ? 'error' : 'ok',
              apiMessage: data.msg || null,
              totalWithDetail: detailCount?.c || 0,
              totalInDb: dbCount?.c || 0,
              config: { appId: env.SDS_APP_ID, apiBase: env.SDS_API_BASE }
            }
          });
        } catch (e) {
          return json({ code: 500, data: { api: 'error', error: e.message } });
        }
      }

      // GET /api/v1/status/shoplazza - Shoplazza API 状态
      if (method === 'GET' && path === '/api/v1/status/shoplazza') {
        try {
          const data = await callShoplazza(env, '/products/count');
          const dbCount = await db.prepare('SELECT COUNT(*) as c FROM end_products').first();
          return json({
            code: 200,
            data: {
              api: 'ok',
              totalProducts: data.count || 0,
              totalInDb: dbCount?.c || 0,
              config: { shopName: env.SHOPLAZZA_SHOP_NAME }
            }
          });
        } catch (e) {
          return json({ code: 500, data: { api: 'error', error: e.message, totalProducts: 0 } });
        }
      }

      // ==================== 产品分类 ====================
      
      // GET /api/v2/categories - 获取分类列表
      if (method === 'GET' && path === '/api/v2/categories') {
        const categories = await db.prepare(
          "SELECT DISTINCT category_id, JSON_EXTRACT(categories, '$[0].name') as name FROM base_products WHERE category_id IS NOT NULL ORDER BY category_id"
        ).all();
        return json({ code: 200, data: categories.results || [] });
      }

      // ==================== 用户/账户 ====================
      
      // GET /api/v2/accounts - 用户列表
      if (method === 'GET' && path === '/api/v2/accounts') {
        const page = parseInt(params.get('page') || '1');
        const limit = Math.min(parseInt(params.get('limit') || '20'), 100);
        const offset = (page - 1) * limit;
        
        const [countRes, dataRes] = await Promise.all([
          db.prepare('SELECT COUNT(*) as total FROM accounts').first(),
          db.prepare('SELECT id, email, username, first_name, last_name, role, status, created_at FROM accounts ORDER BY id DESC LIMIT ? OFFSET ?').bind(limit, offset).all()
        ]);
        
        return json({ code: 200, data: dataRes.results, meta: { page, limit, total: countRes?.total || 0 } });
      }

      // POST /api/v2/sync/accounts - 从 Shoplazza 同步用户
      if (method === 'POST' && path === '/api/v2/sync/accounts') {
        const body = await request.json().catch(() => ({}));
        const page = parseInt(body.page) || 1;
        const limit = Math.min(parseInt(body.limit) || 50, 100);
        const now = new Date().toISOString();

        const data = await callShoplazza(env, `/customers?page=${page}&limit=${limit}`);
        const customers = data.customers || [];
        
        let created = 0, updated = 0;
        for (const c of customers) {
          const exists = await db.prepare('SELECT id FROM accounts WHERE external_id = ?').bind(c.id.toString()).first();
          
          if (exists) {
            await db.prepare(`UPDATE accounts SET email=?, first_name=?, last_name=?, synced_at=?, updated_at=? WHERE external_id=?`)
              .bind(c.email, c.first_name, c.last_name, now, now, c.id.toString()).run();
            updated++;
          } else {
            await db.prepare(`INSERT INTO accounts (external_id, email, first_name, last_name, role, status, synced_at, created_at, updated_at)
              VALUES (?,?,?,?,?,?,?,?,?)`)
              .bind(c.id.toString(), c.email, c.first_name, c.last_name, 'customer', 1, now, now, now).run();
            created++;
          }
        }

        return json({ code: 200, msg: '同步完成', data: { created, updated, total: customers.length } });
      }

      // ==================== 翻译 API ====================
      
      // POST /api/v2/base-products/:id/translate - 翻译单个产品名称（简化版）
      if (method === 'POST' && path.match(/^\/api\/v2\/base-products\/\d+\/translate$/)) {
        const sdsId = path.split('/')[4];
        const product = await db.prepare('SELECT sds_id, name, english_name FROM base_products WHERE sds_id = ?').bind(sdsId).first();
        if (!product) return json({ code: 404, msg: 'Product not found' }, 404);
        
        try {
          // 使用 AI 翻译产品名称
          const response = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
            messages: [
              { role: 'system', content: 'You are a translator. Translate Chinese product names to English. Output ONLY the English translation, nothing else. Keep it concise and professional.' },
              { role: 'user', content: product.name }
            ],
            max_tokens: 100
          });
          
          const englishName = (response.response || '').trim();
          if (!englishName) throw new Error('Translation returned empty');
          
          const now = new Date().toISOString();
          await db.prepare('UPDATE base_products SET english_name=?, updated_at=? WHERE sds_id=?')
            .bind(englishName, now, sdsId).run();
          
          return json({ code: 200, msg: 'Translated', data: { sds_id: parseInt(sdsId), english_name: englishName } });
        } catch (e) {
          return json({ code: 500, msg: 'Translation failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/translate/product - 翻译单个产品（完整版）
      if (method === 'POST' && path === '/api/v2/translate/product') {
        const body = await request.json().catch(() => ({}));
        const sdsId = body.sds_id;
        
        if (!sdsId) {
          return json({ code: 400, msg: '缺少 sds_id' }, 400);
        }
        
        const product = await db.prepare('SELECT * FROM base_products WHERE sds_id = ?').bind(sdsId).first();
        if (!product) {
          return json({ code: 404, msg: '产品不存在' }, 404);
        }
        
        try {
          // 解析原始数据
          let sdsData = {};
          if (product.raw_list_data) {
            try { Object.assign(sdsData, JSON.parse(product.raw_list_data)); } catch {}
          }
          if (product.raw_detail_data) {
            try { Object.assign(sdsData, JSON.parse(product.raw_detail_data)); } catch {}
          }
          
          // 获取 product_details
          let productDetails = sdsData.product_details || {};
          if (!productDetails.production_process && sdsData.subproducts) {
            const subs = typeof sdsData.subproducts === 'string' ? JSON.parse(sdsData.subproducts) : sdsData.subproducts;
            const items = subs.items || subs || [];
            if (items.length > 0 && items[0].product_details) {
              productDetails = items[0].product_details;
            }
          }
          
          // 准备翻译内容
          const toTranslate = {
            name: sdsData.name || product.name || '',
            english_name: sdsData.english_name,
            product_details: productDetails
          };
          
          // 调用 AI 翻译
          const translatedData = await translateProductData(env.AI, toTranslate);
          
          // 保存翻译结果
          const now = new Date().toISOString();
          await db.prepare(`UPDATE base_products SET 
            name_en = ?, 
            description_en = ?, 
            translated_data = ?, 
            translation_status = 'completed',
            translated_at = ?,
            updated_at = ?
            WHERE sds_id = ?`)
            .bind(
              translatedData.name_en || '',
              translatedData.product_performance_en || '',
              JSON.stringify(translatedData),
              now,
              now,
              sdsId
            ).run();
          
          return json({ 
            code: 200, 
            msg: '翻译完成', 
            data: { sds_id: sdsId, ...translatedData }
          });
        } catch (e) {
          // 标记翻译失败
          await db.prepare(`UPDATE base_products SET translation_status = 'failed', updated_at = ? WHERE sds_id = ?`)
            .bind(new Date().toISOString(), sdsId).run();
          return json({ code: 500, msg: '翻译失败: ' + e.message }, 500);
        }
      }

      // POST /api/v2/translate/batch - 批量翻译产品
      if (method === 'POST' && path === '/api/v2/translate/batch') {
        const body = await request.json().catch(() => ({}));
        const batchSize = Math.min(parseInt(body.batch_size) || 5, 20);
        
        // 获取待翻译的产品
        const pending = await db.prepare(
          `SELECT sds_id, name, description, raw_list_data, raw_detail_data 
           FROM base_products 
           WHERE translation_status = 'pending' OR translation_status IS NULL
           LIMIT ?`
        ).bind(batchSize).all();
        
        const products = pending.results || [];
        if (products.length === 0) {
          return json({ code: 200, msg: '没有待翻译的产品', data: { translated: 0, pending: 0 } });
        }
        
        let translated = 0;
        const errors = [];
        
        for (const product of products) {
          try {
            // 解析原始数据
            let sdsData = {};
            if (product.raw_list_data) {
              try { Object.assign(sdsData, JSON.parse(product.raw_list_data)); } catch {}
            }
            if (product.raw_detail_data) {
              try { Object.assign(sdsData, JSON.parse(product.raw_detail_data)); } catch {}
            }
            
            // 获取 product_details
            let productDetails = sdsData.product_details || {};
            if (!productDetails.production_process && sdsData.subproducts) {
              const subs = typeof sdsData.subproducts === 'string' ? JSON.parse(sdsData.subproducts) : sdsData.subproducts;
              const items = subs.items || subs || [];
              if (items.length > 0 && items[0].product_details) {
                productDetails = items[0].product_details;
              }
            }
            
            const toTranslate = {
              name: sdsData.name || product.name || '',
              english_name: sdsData.english_name,
              product_details: productDetails
            };
            
            // 调用 AI 翻译
            const translatedData = await translateProductData(env.AI, toTranslate);
            
            // 保存翻译结果
            const now = new Date().toISOString();
            await db.prepare(`UPDATE base_products SET 
              name_en = ?, 
              description_en = ?, 
              translated_data = ?, 
              translation_status = 'completed',
              translated_at = ?,
              updated_at = ?
              WHERE sds_id = ?`)
              .bind(
                translatedData.name_en || '',
                translatedData.product_performance_en || '',
                JSON.stringify(translatedData),
                now,
                now,
                product.sds_id
              ).run();
            
            translated++;
            
            // 添加延迟避免 API 限制
            await new Promise(r => setTimeout(r, 500));
          } catch (e) {
            errors.push({ sds_id: product.sds_id, error: e.message });
            await db.prepare(`UPDATE base_products SET translation_status = 'failed', updated_at = ? WHERE sds_id = ?`)
              .bind(new Date().toISOString(), product.sds_id).run();
          }
        }
        
        // 获取剩余待翻译数量
        const pendingCount = await db.prepare(
          `SELECT COUNT(*) as c FROM base_products WHERE translation_status = 'pending' OR translation_status IS NULL`
        ).first();
        
        return json({ 
          code: 200, 
          msg: '批量翻译完成', 
          data: { 
            translated, 
            pending: pendingCount?.c || 0,
            errors: errors.length > 0 ? errors : undefined
          }
        });
      }

      // GET /api/v2/translate/status - 翻译状态统计
      if (method === 'GET' && path === '/api/v2/translate/status') {
        const stats = await db.prepare(`
          SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN translation_status = 'completed' THEN 1 ELSE 0 END) as completed,
            SUM(CASE WHEN translation_status = 'pending' OR translation_status IS NULL THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN translation_status = 'failed' THEN 1 ELSE 0 END) as failed
          FROM base_products
        `).first();
        
        return json({ code: 200, data: stats });
      }

      // ==================== 定价配置 API ====================
      
      // GET /api/v2/pricing/config - 获取定价配置
      if (method === 'GET' && path === '/api/v2/pricing/config') {
        try {
          // 确保表存在
          await db.prepare(`CREATE TABLE IF NOT EXISTS pricing_config (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            description TEXT,
            updated_at TEXT
          )`).run();
          
          const configs = await db.prepare('SELECT key, value FROM pricing_config').all();
          const result = {};
          for (const row of (configs.results || [])) {
            result[row.key] = row.value;
          }
          // 如果没有数据，返回默认值
          if (Object.keys(result).length === 0) {
            return json({ code: 200, data: {
              cny_to_usd_rate: '0.14',
              profit_margin: '0.5'
            }});
          }
          return json({ code: 200, data: result });
        } catch (e) {
          console.error('Get pricing config error:', e);
          return json({ code: 200, data: {
            cny_to_usd_rate: '0.14',
            profit_margin: '0.5'
          }});
        }
      }

      // PUT /api/v2/pricing/config - 更新定价配置
      if (method === 'PUT' && path === '/api/v2/pricing/config') {
        const body = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        
        try {
          // 确保表存在
          await db.prepare(`CREATE TABLE IF NOT EXISTS pricing_config (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            description TEXT,
            updated_at TEXT
          )`).run();
          
          for (const [key, value] of Object.entries(body)) {
            await db.prepare(
              'INSERT OR REPLACE INTO pricing_config (key, value, updated_at) VALUES (?, ?, ?)'
            ).bind(key, value.toString(), now).run();
          }
          return json({ code: 200, msg: '配置已保存' });
        } catch (e) {
          console.error('Save pricing config error:', e);
          return json({ code: 500, msg: '保存失败: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/price - 更新单个产品的 USD 价格
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/price$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const priceUsd = parseFloat(body.price_usd);
        const now = new Date().toISOString();
        
        if (isNaN(priceUsd)) {
          return json({ code: 400, msg: 'Invalid price' }, 400);
        }
        
        try {
          await db.prepare('UPDATE base_products SET price_usd=?, updated_at=? WHERE sds_id=?')
            .bind(priceUsd, now, sdsId).run();
          return json({ code: 200, msg: 'Price updated', data: { sds_id: sdsId, price_usd: priceUsd } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/shipping - 更新单个产品的运费
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/shipping$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const shippingFee = parseFloat(body.shipping_fee);
        const now = new Date().toISOString();
        
        if (isNaN(shippingFee)) {
          return json({ code: 400, msg: 'Invalid shipping fee' }, 400);
        }
        
        try {
          await db.prepare('UPDATE base_products SET shipping_fee=?, updated_at=? WHERE sds_id=?')
            .bind(shippingFee, now, sdsId).run();
          return json({ code: 200, msg: 'Shipping fee updated', data: { sds_id: sdsId, shipping_fee: shippingFee } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/name - 更新单个产品的英文名称
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/name$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const englishName = body.english_name || '';
        const now = new Date().toISOString();
        
        try {
          await db.prepare('UPDATE base_products SET english_name=?, updated_at=? WHERE sds_id=?')
            .bind(englishName, now, sdsId).run();
          return json({ code: 200, msg: 'Name updated', data: { sds_id: sdsId, english_name: englishName } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/note - 更新单个产品的备注
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/note$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const note = body.note || '';
        const now = new Date().toISOString();
        
        try {
          // 确保 note 字段存在
          try { await db.prepare('ALTER TABLE base_products ADD COLUMN note TEXT').run(); } catch {}
          await db.prepare('UPDATE base_products SET note=?, updated_at=? WHERE sds_id=?')
            .bind(note, now, sdsId).run();
          return json({ code: 200, msg: 'Note updated', data: { sds_id: sdsId, note } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/market - 更新单个产品的市场
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/market$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const market = body.market || null;
        const now = new Date().toISOString();
        
        try {
          await db.prepare('UPDATE base_products SET market=?, updated_at=? WHERE sds_id=?')
            .bind(market, now, sdsId).run();
          return json({ code: 200, msg: 'Market updated', data: { sds_id: sdsId, market } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/base-products/batch/market - 批量更新市场
      if (method === 'POST' && path === '/api/v2/base-products/batch/market') {
        const body = await request.json().catch(() => ({}));
        const sdsIds = body.sds_ids || [];
        const market = body.market || null;
        const now = new Date().toISOString();
        
        if (!sdsIds.length) return json({ code: 400, msg: 'No products selected' }, 400);
        
        try {
          const placeholders = sdsIds.map(() => '?').join(',');
          await db.prepare(`UPDATE base_products SET market=?, updated_at=? WHERE sds_id IN (${placeholders})`)
            .bind(market, now, ...sdsIds).run();
          return json({ code: 200, msg: 'Batch market updated', data: { count: sdsIds.length } });
        } catch (e) {
          return json({ code: 500, msg: 'Batch update failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/base-products/batch/status - 批量更新状态
      if (method === 'POST' && path === '/api/v2/base-products/batch/status') {
        const body = await request.json().catch(() => ({}));
        const sdsIds = body.sds_ids || [];
        const status = body.status === 'active' ? 'active' : 'inactive';
        const now = new Date().toISOString();
        
        if (!sdsIds.length) return json({ code: 400, msg: 'No products selected' }, 400);
        
        try {
          const placeholders = sdsIds.map(() => '?').join(',');
          await db.prepare(`UPDATE base_products SET status=?, updated_at=? WHERE sds_id IN (${placeholders})`)
            .bind(status, now, ...sdsIds).run();
          return json({ code: 200, msg: 'Batch status updated', data: { count: sdsIds.length } });
        } catch (e) {
          return json({ code: 500, msg: 'Batch update failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/base-products/batch/shipping - 批量更新运费
      if (method === 'POST' && path === '/api/v2/base-products/batch/shipping') {
        const body = await request.json().catch(() => ({}));
        const sdsIds = body.sds_ids || [];
        const shippingFee = parseFloat(body.shipping_fee);
        const now = new Date().toISOString();
        
        if (!sdsIds.length) return json({ code: 400, msg: 'No products selected' }, 400);
        if (isNaN(shippingFee)) return json({ code: 400, msg: 'Invalid shipping fee' }, 400);
        
        try {
          const placeholders = sdsIds.map(() => '?').join(',');
          await db.prepare(`UPDATE base_products SET shipping_fee=?, updated_at=? WHERE sds_id IN (${placeholders})`)
            .bind(shippingFee, now, ...sdsIds).run();
          return json({ code: 200, msg: 'Batch shipping updated', data: { count: sdsIds.length } });
        } catch (e) {
          return json({ code: 500, msg: 'Batch update failed: ' + e.message }, 500);
        }
      }

      // PUT /api/v2/base-products/:id/price - 更新单个产品的 USD 价格
      if (method === 'PUT' && path.match(/^\/api\/v2\/base-products\/\d+\/price$/)) {
        const sdsId = path.split('/')[3];
        const body = await request.json().catch(() => ({}));
        const priceUsd = parseFloat(body.price_usd);
        const now = new Date().toISOString();
        
        if (isNaN(priceUsd)) {
          return json({ code: 400, msg: 'Invalid price' }, 400);
        }
        
        try {
          await db.prepare('UPDATE base_products SET price_usd=?, updated_at=? WHERE sds_id=?')
            .bind(priceUsd, now, sdsId).run();
          return json({ code: 200, msg: 'Price updated', data: { sds_id: sdsId, price_usd: priceUsd } });
        } catch (e) {
          return json({ code: 500, msg: 'Update failed: ' + e.message }, 500);
        }
      }

      // POST /api/v2/pricing/recalculate - 重新计算所有产品的 USD 价格（只更新未手动修改的）
      if (method === 'POST' && path === '/api/v2/pricing/recalculate') {
        const now = new Date().toISOString();
        const body = await request.json().catch(() => ({}));
        const forceAll = body.forceAll === true; // 是否强制更新所有（包括手动修改过的）
        
        try {
          // 获取定价配置
          let rate = 0.14, margin = 0.5;
          try {
            const configs = await db.prepare('SELECT key, value FROM pricing_config WHERE key IN (?, ?)').bind('cny_to_usd_rate', 'profit_margin').all();
            for (const row of (configs.results || [])) {
              if (row.key === 'cny_to_usd_rate') rate = parseFloat(row.value) || 0.14;
              if (row.key === 'profit_margin') margin = parseFloat(row.value) || 0.5;
            }
          } catch {}
          
          // 毛利率公式：售价 = 成本 / (1 - 毛利率)
          // 例如：成本 10 USD，毛利率 50%，售价 = 10 / (1 - 0.5) = 20 USD
          // 验证：毛利 = (20 - 10) / 20 = 50%
          let result;
          if (forceAll) {
            // 强制更新所有产品
            result = await db.prepare(`
              UPDATE base_products 
              SET price_usd = ROUND(current_price * ? / (1 - ?), 2), updated_at = ?
              WHERE current_price IS NOT NULL AND current_price > 0
            `).bind(rate, margin, now).run();
          } else {
            // 只更新 price_usd 为空的产品（未手动修改过的）
            result = await db.prepare(`
              UPDATE base_products 
              SET price_usd = ROUND(current_price * ? / (1 - ?), 2), updated_at = ?
              WHERE current_price IS NOT NULL AND current_price > 0 AND price_usd IS NULL
            `).bind(rate, margin, now).run();
          }
          
          return json({ code: 200, msg: '价格计算完成', data: { updated: result.meta?.changes || 0, forceAll } });
        } catch (e) {
          return json({ code: 500, msg: '计算失败: ' + e.message }, 500);
        }
      }

      // GET /api/v2/product-detail/:id - 获取产品详情（含翻译，用于展示页面）
      if (method === 'GET' && path.match(/^\/api\/v2\/product-detail\/\d+$/)) {
        const sdsId = path.split('/').pop();
        const product = await db.prepare('SELECT * FROM base_products WHERE sds_id = ?').bind(sdsId).first();
        
        if (!product) {
          return json({ code: 404, msg: 'Product not found' }, 404);
        }
        
        // 解析所有数据
        let sdsData = {};
        if (product.raw_list_data) {
          try { Object.assign(sdsData, JSON.parse(product.raw_list_data)); } catch {}
        }
        if (product.raw_detail_data) {
          try { Object.assign(sdsData, JSON.parse(product.raw_detail_data)); } catch {}
        }
        
        // 解析翻译数据
        let translatedData = {};
        if (product.translated_data) {
          try { translatedData = JSON.parse(product.translated_data); } catch {}
        }
        
        // 获取子产品的第一个 item 的详细信息
        let firstItem = null;
        if (sdsData.subproducts) {
          const subs = typeof sdsData.subproducts === 'string' ? JSON.parse(sdsData.subproducts) : sdsData.subproducts;
          const items = subs.items || subs || [];
          if (items.length > 0) firstItem = items[0];
        }
        
        // 构建完整的产品详情
        const detail = {
          id: product.sds_id,
          // 中文
          name: sdsData.name || product.name,
          description: sdsData.description || product.description,
          // 英文
          name_en: product.name_en || translatedData.name_en || sdsData.english_name || '',
          description_en: product.description_en || translatedData.description_en || '',
          // 基本信息
          sku: sdsData.sku || product.sku,
          // 价格
          currentPrice: sdsData.currentPrice || firstItem?.currentPrice,
          originalPrice: sdsData.originalPrice || firstItem?.originalPrice,
          onePieceCurrentPrice: sdsData.onePieceCurrentPrice || firstItem?.onePieceCurrentPrice,
          platform_price: sdsData.platform_price || firstItem?.platform_price,
          supply: firstItem?.supply || sdsData.supply,
          // 图片
          img_url: sdsData.img_url || product.img_url,
          thumb_img_url: sdsData.thumb_img_url || product.thumb_img_url,
          blankDesignUrl: sdsData.blankDesignUrl || firstItem?.blankDesignUrl,
          images: sdsData.images || [],
          // 规格
          subproducts: sdsData.subproducts || [],
          // 分类
          categories: sdsData.categories || [],
          // 材质
          texture: sdsData.texture,
          // 重量
          weight: sdsData.weight || firstItem?.weight,
          weightMin: sdsData.weightMin,
          weightMax: sdsData.weightMax,
          // 包装尺寸
          box_length: firstItem?.box_length,
          box_width: firstItem?.box_width,
          box_height: firstItem?.box_height,
          // 生产周期
          productionCycle: sdsData.productionCycle || firstItem?.productionCycle,
          production_cycle_min: firstItem?.production_cycle_min,
          production_cycle_max: firstItem?.production_cycle_max,
          // 发货区域
          issuingBayArea: firstItem?.issuingBayArea,
          // 产品详情 (product_details)
          product_details: sdsData.product_details || firstItem?.product_details,
          // 设计模板
          designPrototype: firstItem?.designPrototype,
          // 尺寸列表
          sizeStrList: sdsData.sizeStrList,
          // 翻译状态
          translation_status: product.translation_status,
          translated_at: product.translated_at,
          // 翻译数据
          translated: translatedData
        };
        
        return json({ code: 200, data: detail });
      }

      // ==================== 系统设置 - API Keys ====================
      
      // GET /api/v2/settings/api-keys - 获取 API Keys 配置
      if (method === 'GET' && path === '/api/v2/settings/api-keys') {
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
              ['shoplazza_access_token', 'Shoplazza', 'Token', '', 1, 'Access Token', null],
              ['shoplazza_app_uid', 'Shoplazza', 'App UID', '', 1, 'Application UID', null],
              ['shoplazza_app_secret', 'Shoplazza', 'App Secret', '', 1, 'Application Secret', null],
              ['shoplazza_webhook_secret', 'Shoplazza', 'WebHook', '', 0, 'Webhook Secret Key', null],
              ['shoplazza_api_version', 'Shoplazza', 'API version', '2022-01', 0, 'API Version (default: 2022-01)', null],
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
                key_value: key.key_value || '',
                description: key.description || '',
                link: key.link || ''
              });
            } else {
              data[key.key_id] = key.key_value || '';
            }
          }

          if (customKeys.length > 0) {
            data.custom_keys = customKeys;
          }

          return json({ code: 200, data });
        } catch (error) {
          console.error('[Settings] Get API keys error:', error);
          return json({ code: 500, msg: 'Failed to load API keys: ' + error.message }, 500);
        }
      }

      // POST /api/v2/settings/api-keys - 保存 API Keys 配置
      if (method === 'POST' && path === '/api/v2/settings/api-keys') {
        try {
          const body = await request.json().catch(() => ({}));
          const now = new Date().toISOString();
          const customKeys = body.custom_keys || [];
          
          // 删除 custom_keys 字段，剩下的都是预定义的 keys
          delete body.custom_keys;

          // 更新预定义的 keys
          for (const [keyId, keyValue] of Object.entries(body)) {
            await db.prepare(`
              UPDATE api_keys 
              SET key_value = ?, updated_at = ?
              WHERE key_id = ? AND is_custom = 0
            `).bind(keyValue || '', now, keyId).run();
          }

          // 删除所有旧的自定义 keys
          await db.prepare('DELETE FROM api_keys WHERE is_custom = 1').run();

          // 插入新的自定义 keys
          for (const customKey of customKeys) {
            await db.prepare(`
              INSERT INTO api_keys (key_id, service, key_name, key_value, required, description, link, is_custom, created_at, updated_at)
              VALUES (?, ?, ?, ?, 0, ?, ?, 1, ?, ?)
            `).bind(
              customKey.id,
              customKey.service,
              customKey.key_name,
              customKey.key_value || '',
              customKey.description || '',
              customKey.link || '',
              now,
              now
            ).run();
          }

          return json({ code: 200, msg: 'API keys saved successfully' });
        } catch (error) {
          console.error('[Settings] Save API keys error:', error);
          return json({ code: 500, msg: 'Failed to save API keys: ' + error.message }, 500);
        }
      }

      // GET /api/v2/settings/api-keys/:key_id - 获取单个 API Key 的值
      if (method === 'GET' && path.match(/^\/api\/v2\/settings\/api-keys\/[^/]+$/)) {
        try {
          const keyId = path.split('/').pop();
          const result = await db.prepare('SELECT key_value FROM api_keys WHERE key_id = ?').bind(keyId).first();
          if (!result) {
            return json({ code: 404, msg: 'API key not found' }, 404);
          }
          return json({ code: 200, data: { value: result.key_value || '' } });
        } catch (error) {
          console.error('[Settings] Get API key value error:', error);
          return json({ code: 500, msg: 'Failed to get API key: ' + error.message }, 500);
        }
      }

      return json({ code: 404, msg: 'Not Found' }, 404);
    } catch (e) {
      console.error('Worker error:', e);
      return json({ code: 500, msg: e.message }, 500);
    }
  }
};

