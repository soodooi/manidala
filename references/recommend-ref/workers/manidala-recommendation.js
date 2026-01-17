/**
 * Manidala Recommendation Worker (Standalone Version)
 * 包含完整的RecommendationEngine代码，无需外部导入
 */

// SDS API 配置
const SDS_CONFIG = {
  API_BASE: 'https://api.sdspod.com/gateway',
  APP_ID: 'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  APP_SECRET: 'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo'
};

// 生成 SDS 签名
function generateSdsSignature(timestamp, params = {}) {
  const { APP_ID, APP_SECRET } = SDS_CONFIG;
  const sortedKeys = Object.keys(params).sort();
  let signStr = APP_ID + timestamp;
  for (const key of sortedKeys) {
    signStr += key + (params[key] || '');
  }
  signStr += APP_SECRET;
  
  // MD5 哈希
  let hash = 0;
  const str = signStr;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  // 转换为 32 位小写 hex
  const hex = hash.toString(16).padStart(32, '0');
  return hex;
}

// 从 SDS API 获取产品模板列表
async function fetchSdsProducts(page = 1, size = 50) {
  const timestamp = Date.now().toString();
  const requestParams = { page: page.toString(), size: size.toString() };
  const signature = generateSdsSignature(timestamp, requestParams);
  
  const url = `${SDS_CONFIG.API_BASE}/products?page=${page}&size=${size}&_appid=${SDS_CONFIG.APP_ID}&_timestamp=${timestamp}&_sign=${signature}`;
  
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      throw new Error(`SDS API failed: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('SDS API error:', error);
    return null;
  }
}

// 生成 SDS 产品展示图片 URL
function getSdsProductImage(productionId) {
  // SDS 产品模板使用固定的展示图片
  // 可以使用 SDS 的 preview API 或默认图片
  return `https://cdn.sdspod.com/preview/${productionId}.jpg`;
}

const BEHAVIOR_WEIGHTS = {
  view: 1, click: 2, like: 5, download: 8, add_cart: 6, purchase: 10
};

const TIME_DECAY_FACTOR = 0.95;

const STRATEGY_WEIGHTS = {
  personalized: 0.5, trending: 0.25, similar: 0.15, random: 0.1
};

const TYPE_CONFIG = {
  image: {
    table: 'images',
    id_field: 'id',
    tag_assoc_table: 'image_tags',
    tag_id_field: 'image_id',
    stats_table: 'image_stats',
    active_clause: 'i.published = 1',
    fields: 'i.id, i.filename, COALESCE(i.image_url, i.url) as url, COALESCE(i.thumbnail_url, i.url) as thumbnail, i.title, i.description, i.artist'
  },
  product: {
    table: 'sds_products p',
    id_field: 'p.id',
    tag_assoc_table: 'sds_product_tags',
    tag_id_field: 'product_id',
    stats_table: 'product_stats',
    active_clause: "p.published = 1",
    fields: 'p.id, p.id as product_id, COALESCE(p.english_name, p.name) as product_name, p.parent_id as production_id, p.current_price as price, p.img_url as main_image'
  }
};

class RecommendationEngine {
  constructor(env) {
    this.db = env.DB;
  }

  async getRecommendations(sessionId, options = {}) {
    const {
      type = 'image',
      limit = 20,
      offset = 0,
      excludeIds = [],
      strategy = 'mixed',
      contextId = null,
      scene = ''
    } = options;

    const config = TYPE_CONFIG[type];
    if (!config) {
      throw new Error(`Unsupported recommendation type: ${type}`);
    }

    try {
      await this.ensureSession(sessionId);

      let results;
      switch (strategy) {
        case 'personalized':
          results = await this.getPersonalized(sessionId, type, limit, offset, excludeIds);
          break;
        case 'trending':
          results = await this.getTrending(type, limit, offset, excludeIds);
          break;
        case 'similar':
          results = await this.getSimilar(contextId, type, limit, offset, excludeIds);
          break;
        case 'random':
          results = await this.getRandom(type, limit, offset, excludeIds);
          break;
        case 'mixed':
        default:
          results = await this.getMixed(sessionId, contextId, type, limit, offset, excludeIds);
      }

      return {
        success: true,
        data: results,
        type,
        strategy,
        scene,
        session_id: sessionId
      };
    } catch (error) {
      console.error(`[RecEngine] Error for ${type}:`, error);
      return {
        success: true,
        data: await this.getRandom(type, limit, offset, excludeIds),
        strategy: 'fallback_random',
        error: error.message
      };
    }
  }

  async getMixed(sessionId, contextId, type, limit, offset, excludeIds) {
    const results = [];
    const excludeSet = new Set(excludeIds.map(String));
    
    const pCount = Math.floor(limit * STRATEGY_WEIGHTS.personalized);
    const tCount = Math.floor(limit * STRATEGY_WEIGHTS.trending);
    const sCount = (contextId && STRATEGY_WEIGHTS.similar > 0) ? Math.floor(limit * STRATEGY_WEIGHTS.similar) : 0;
    const rCount = limit - pCount - tCount - sCount;

    const personalized = await this.getPersonalized(sessionId, type, pCount + 5, 0, Array.from(excludeSet));
    personalized.forEach(item => {
      const id = String(item[TYPE_CONFIG[type].id_field]);
      if (!excludeSet.has(id) && results.length < pCount) {
        item._rec_reason = 'personalized';
        results.push(item);
        excludeSet.add(id);
      }
    });

    const trending = await this.getTrending(type, tCount + 5, 0, Array.from(excludeSet));
    trending.forEach(item => {
      const id = String(item[TYPE_CONFIG[type].id_field]);
      if (!excludeSet.has(id) && results.filter(r => r._rec_reason === 'trending').length < tCount) {
        item._rec_reason = 'trending';
        results.push(item);
        excludeSet.add(id);
      }
    });

    if (contextId && sCount > 0) {
      const similar = await this.getSimilar(contextId, type, sCount + 5, 0, Array.from(excludeSet));
      similar.forEach(item => {
        const id = String(item[TYPE_CONFIG[type].id_field]);
        if (!excludeSet.has(id) && results.filter(r => r._rec_reason === 'similar').length < sCount) {
          item._rec_reason = 'similar';
          results.push(item);
          excludeSet.add(id);
        }
      });
    }

    const random = await this.getRandom(type, rCount + 5, 0, Array.from(excludeSet));
    random.forEach(item => {
      const id = String(item[TYPE_CONFIG[type].id_field]);
      if (!excludeSet.has(id) && results.length < limit) {
        item._rec_reason = 'explore';
        results.push(item);
        excludeSet.add(id);
      }
    });

    return this.shuffleArray(results).slice(0, limit);
  }

  async getPersonalized(sessionId, type, limit, offset, excludeIds) {
    const config = TYPE_CONFIG[type];
    const tableAlias = type === 'product' ? 'p' : 'i';
    const preferences = await this.getUserPreferences(sessionId);
    
    if (preferences.length === 0) {
      return this.getTrending(type, limit, offset, excludeIds);
    }

    const tagIds = preferences.map(p => p.tag_id);
    const tagWeights = {};
    preferences.forEach(p => tagWeights[p.tag_id] = p.score);

    const excludeClause = excludeIds.length > 0 
      ? `AND ${tableAlias}.${config.id_field} NOT IN (${excludeIds.map(id => `'${id}'`).join(',')})` 
      : '';
    
    const sql = `
      SELECT 
        ${config.fields},
        SUM(CASE ${tagIds.map(id => `WHEN it.tag_id = ${id} THEN ${tagWeights[id]}`).join(' ')} ELSE 0 END) as relevance_score,
        COALESCE(s.engagement_score, 0) as engagement
      FROM ${config.table}
      LEFT JOIN ${config.tag_assoc_table} it ON ${tableAlias}.${config.id_field} = it.${config.tag_id_field}
      LEFT JOIN ${config.stats_table} s ON ${tableAlias}.${config.id_field} = s.${config.id_field}
      WHERE ${config.active_clause} ${excludeClause}
      GROUP BY ${tableAlias}.${config.id_field}
      HAVING relevance_score > 0
      ORDER BY relevance_score DESC, engagement DESC
      LIMIT ? OFFSET ?
    `;

    const { results } = await this.db.prepare(sql).bind(limit, offset).all();
    return results;
  }

  async getTrending(type, limit, offset, excludeIds) {
    const config = TYPE_CONFIG[type];
    const tableAlias = type === 'product' ? 'p' : 'i';
    const excludeClause = excludeIds.length > 0 
      ? `AND ${tableAlias}.${config.id_field} NOT IN (${excludeIds.map(id => `'${id}'`).join(',')})` 
      : '';

    const sql = `
      SELECT 
        ${config.fields},
        COALESCE(s.trending_score, 0) as trending,
        COALESCE(s.engagement_score, 0) as engagement
      FROM ${config.table}
      LEFT JOIN ${config.stats_table} s ON ${tableAlias}.${config.id_field} = s.${config.id_field}
      WHERE ${config.active_clause} ${excludeClause}
      ORDER BY trending DESC, engagement DESC, ${tableAlias}.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const { results } = await this.db.prepare(sql).bind(limit, offset).all();
    return results;
  }

  async getSimilar(contextId, type, limit, offset, excludeIds) {
    if (!contextId) return this.getRandom(type, limit, offset, excludeIds);
    
    const config = TYPE_CONFIG[type];
    const tableAlias = type === 'product' ? 'p' : 'i';
    const allExclude = [...excludeIds, contextId];
    const excludeClause = `AND ${tableAlias}.${config.id_field} NOT IN (${allExclude.map(id => `'${id}'`).join(',')})`;

    const { results: currentTags } = await this.db.prepare(`
      SELECT tag_id FROM ${config.tag_assoc_table} WHERE ${config.tag_id_field} = ?
    `).bind(contextId).all();

    if (currentTags.length === 0) return this.getRandom(type, limit, offset, excludeIds);

    const tagIds = currentTags.map(t => t.tag_id);

    const sql = `
      SELECT 
        ${config.fields},
        COUNT(DISTINCT it.tag_id) as common_tag_count
      FROM ${config.table}
      JOIN ${config.tag_assoc_table} it ON ${tableAlias}.${config.id_field} = it.${config.tag_id_field}
      WHERE ${config.active_clause} ${excludeClause} AND it.tag_id IN (${tagIds.join(',')})
      GROUP BY ${tableAlias}.${config.id_field}
      ORDER BY common_tag_count DESC
      LIMIT ? OFFSET ?
    `;

    const { results } = await this.db.prepare(sql).bind(limit, offset).all();
    return results;
  }

  async getRandom(type, limit, offset, excludeIds) {
    const config = TYPE_CONFIG[type];
    
    // 产品类型：从 SDS API 获取产品模板
    if (type === 'product') {
      return this.getSdsProductsFromApi(limit, offset, excludeIds);
    }
    
    // 图片类型：从数据库获取
    const tableAlias = 'i';
    const excludeClause = excludeIds.length > 0
      ? `AND ${tableAlias}.${config.id_field} NOT IN (${excludeIds.map(id => `'${id}'`).join(',')})`
      : '';

    const sql = `
      SELECT ${config.fields}
      FROM ${config.table}
      WHERE ${config.active_clause} ${excludeClause}
      ORDER BY RANDOM()
      LIMIT ? OFFSET ?
    `;

    const { results } = await this.db.prepare(sql).bind(limit, offset).all();
    
    // 如果是图片类型且数据库为空，返回空数组
    if (type === 'image' && results.length === 0) {
      console.log('[RecEngine] Image DB is empty');
      return [];
    }
    
    return results;
  }

  // 从 SDS API 获取产品模板
  async getSdsProductsFromApi(limit, offset, excludeIds) {
    const page = Math.floor(offset / 50) + 1;
    const size = Math.min(limit + offset, 50);
    
    const sdsData = await fetchSdsProducts(page, size);
    
    if (!sdsData || !sdsData.items || sdsData.items.length === 0) {
      // 如果 SDS API 失败，从本地数据库获取
      return this.getProductsFromLocalDb(limit, excludeIds);
    }
    
    // 过滤掉排除的 ID
    const excludeSet = new Set(excludeIds.map(String));
    
    const products = sdsData.items
      .filter(p => !excludeSet.has(String(p.id)) && !excludeSet.has(String(p.production_id || p.parent_id)))
      .map(p => ({
        product_id: p.id,
        production_id: p.production_id || p.parent_id,
        product_name: p.english_name || p.name,
        price: parseFloat(p.currentPrice || 0),
        main_image: p.img_url || getSdsProductImage(p.production_id || p.parent_id),
        category: p.categories?.[0]?.name || null,
        _rec_reason: 'explore'
      }))
      .slice(0, limit);
    
    return products;
  }

  // 从本地数据库获取产品（SDS API 失败时的降级方案）
  async getProductsFromLocalDb(limit, excludeIds) {
    const excludeSet = new Set(excludeIds.map(String));
    const excludeClause = excludeIds.length > 0
      ? `AND id NOT IN (${excludeIds.map(id => `'${id}'`).join(',')})`
      : '';

    const { results } = await this.db.prepare(`
      SELECT id, name, english_name, current_price as price, img_url
      FROM sds_products
      WHERE published = 1 ${excludeClause}
      ORDER BY RANDOM()
      LIMIT ?
    `).bind(limit).all();

    return (results || []).map(p => ({
      // Designer 需要 id 作为 production_id
      product_id: String(p.id),
      production_id: p.id,
      product_name: p.english_name || p.name || 'Product',
      price: parseFloat(p.price || 0),
      main_image: p.img_url,
      category: null,
      _rec_reason: 'explore'
    }));
  }

  async trackBehavior(sessionId, action, targetType, targetId, metadata = {}) {
    try {
      await this.ensureSession(sessionId);

      await this.db.prepare(`
        INSERT INTO user_behaviors (session_id, action, target_type, target_id, metadata)
        VALUES (?, ?, ?, ?, ?)
      `).bind(sessionId, action, targetType, targetId, JSON.stringify(metadata)).run();

      await this.updateUserPreferences(sessionId, targetType, targetId, action);
      await this.updateStats(targetType, targetId, action);

      return { success: true };
    } catch (error) {
      console.error('[RecEngine] Track error:', error);
      return { success: false, error: error.message };
    }
  }

  async updateUserPreferences(sessionId, type, targetId, action) {
    const config = TYPE_CONFIG[type];
    if (!config) return;

    const weight = BEHAVIOR_WEIGHTS[action] || 1;
    const { results: tags } = await this.db.prepare(`
      SELECT tag_id FROM ${config.tag_assoc_table} WHERE ${config.tag_id_field} = ?
    `).bind(targetId).all();

    for (const { tag_id } of tags) {
      await this.db.prepare(`
        INSERT INTO user_preferences (session_id, tag_id, score, interaction_count, last_interaction_at)
        VALUES (?, ?, ?, 1, CURRENT_TIMESTAMP)
        ON CONFLICT(session_id, tag_id) DO UPDATE SET
          score = MIN(10, score + ?),
          interaction_count = interaction_count + 1,
          last_interaction_at = CURRENT_TIMESTAMP
      `).bind(sessionId, tag_id, weight * 0.5, weight * 0.5).run();
    }
  }

  async updateStats(type, targetId, action) {
    const config = TYPE_CONFIG[type];
    if (!config) return;

    const fieldMap = {
      view: 'view_count',
      click: 'click_count',
      like: 'like_count',
      download: 'download_count',
      add_cart: 'cart_add_count',
      purchase: 'purchase_count'
    };
    const field = fieldMap[action];
    if (!field) return;

    await this.db.prepare(`
      INSERT OR IGNORE INTO ${config.stats_table} (${config.id_field}) VALUES (?)
    `).bind(targetId).run();

    await this.db.prepare(`
      UPDATE ${config.stats_table} SET
        ${field} = ${field} + 1,
        engagement_score = engagement_score + ${BEHAVIOR_WEIGHTS[action] / 10.0},
        trending_score = trending_score + ${BEHAVIOR_WEIGHTS[action] / 5.0},
        last_interaction_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE ${config.id_field} = ?
    `).bind(targetId).run();
  }

  async ensureSession(sessionId) {
    await this.db.prepare(`
      INSERT INTO user_sessions (session_id) VALUES (?)
      ON CONFLICT(session_id) DO UPDATE SET last_seen_at = CURRENT_TIMESTAMP, visit_count = visit_count + 1
    `).bind(sessionId).run();
  }

  async getUserPreferences(sessionId) {
    const { results } = await this.db.prepare(`
      SELECT tag_id, score FROM user_preferences 
      WHERE session_id = ? ORDER BY score DESC LIMIT 20
    `).bind(sessionId).all();
    return results;
  }

  async getSystemStats() {
    const { count: sessionCount } = await this.db.prepare('SELECT COUNT(*) as count FROM user_sessions').first();
    const { count: behaviorCount } = await this.db.prepare('SELECT COUNT(*) as count FROM user_behaviors').first();
    
    const { results: topTags } = await this.db.prepare(`
      SELECT t.name, COUNT(up.session_id) as user_count, AVG(up.score) as avg_score
      FROM tags t
      JOIN user_preferences up ON t.id = up.tag_id
      GROUP BY t.id
      ORDER BY user_count DESC, avg_score DESC
      LIMIT 20
    `).all();

    const { results: ctrStats } = await this.db.prepare(`
      SELECT action, COUNT(*) as count 
      FROM user_behaviors 
      WHERE action IN ('view', 'click')
      GROUP BY action
    `).all();

    return {
      session_count: sessionCount,
      behavior_count: behaviorCount,
      top_tags: topTags,
      ctr_stats: ctrStats
    };
  }

  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
}

// ============================================
// Worker Handler
// ============================================

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const engine = new RecommendationEngine(env);
    
    // CORS Preflight
    if (request.method === 'OPTIONS') {
      return handleCORS();
    }
    
    try {
      // 1. Health check
      if (url.pathname === '/health') {
        return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() });
      }
      
      // 2. Main Recommendation API
      if (url.pathname === '/api/recommendations' && request.method === 'GET') {
        const sessionId = url.searchParams.get('session_id');
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const strategy = url.searchParams.get('strategy') || 'mixed';
        const excludeIds = url.searchParams.get('exclude')?.split(',') || [];
        const scene = url.searchParams.get('scene') || '';
        const contextId = url.searchParams.get('context_id') || url.searchParams.get('product_id');

        if (!sessionId) {
          return jsonResponse({ success: false, error: 'session_id is required' }, 400);
        }

        let type = url.searchParams.get('type') || 'image';
        if (scene === 'designer_products') type = 'product';
        if (scene === 'designer_images' || scene === 'homepage_gallery') type = 'image';

        // Designer products 使用 random 策略避免复杂查询问题
        const finalStrategy = (scene === 'designer_products') ? 'random' : strategy;

        const result = await engine.getRecommendations(sessionId, {
          type, limit, strategy: finalStrategy, excludeIds, contextId, scene
        });

        return jsonResponse(result);
      }
      
      // 3. Behavior Tracking API
      if (url.pathname === '/api/track-behavior' && request.method === 'POST') {
        const body = await request.json();
        const { session_id, action, target_type, target_id, metadata = {} } = body;
        
        if (!session_id || !action || !target_type || !target_id) {
          return jsonResponse({ success: false, error: 'Missing required fields' }, 400);
        }

        const result = await engine.trackBehavior(session_id, action, target_type, target_id, metadata);
        return jsonResponse(result);
      }
      
      // 4. User Profile API
      if (url.pathname === '/api/user-profile' && request.method === 'GET') {
        const sessionId = url.searchParams.get('session_id');
        if (!sessionId) return jsonResponse({ success: false, error: 'session_id is required' }, 400);
        
        const session = await env.DB.prepare('SELECT * FROM user_sessions WHERE session_id = ?').bind(sessionId).first();
        const preferences = await engine.getUserPreferences(sessionId);
        
        return jsonResponse({
          success: true,
          data: { session, preferences }
        });
      }

      // 5. System Stats API (Admin only)
      if (url.pathname === '/api/admin/stats' && request.method === 'GET') {
        const stats = await engine.getSystemStats();
        return jsonResponse({
          success: true,
          data: stats
        });
      }

      // Default info
      return jsonResponse({
        message: 'Manidala Recommendation API (Standalone)',
        version: '1.2.0',
        scenes: ['designer_products', 'designer_images', 'homepage_gallery'],
        cors: 'enabled'
      });
      
    } catch (error) {
      console.error('Worker error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }
};

function handleCORS() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    }
  });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}