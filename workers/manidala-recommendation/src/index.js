/**
 * ManiDala 推荐系统 Worker
 * 提供 Designer 产品和图片推荐
 * 
 * 架构:
 * - 图片推荐: 使用 Vectorize 向量搜索 (vector-engine.js)
 * - 用户/SPU/标签推荐: 使用预计算桶 (bucket-engine.js)
 */

import { handleOptions, wrapResponse } from '../../shared/cors.js';
import { Logger } from '../../shared/logger.js';
import { D1DB, VectorizeIndex } from '../../shared/cloudflare.js';
import { getOrCreateSession, trackBehavior, getUserPreferences } from './preference-engine.js';
import * as VectorEngine from './vector-engine.js';
import * as BucketEngine from './bucket-engine.js';

const workerName = 'manidala-recommendation';
const SDS_API_URL = 'https://manidala-sds.soodooi2018.workers.dev';
const IMAGES_API_URL = 'https://manidala-image.soodooi2018.workers.dev';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    console.log(`[${workerName}] ${request.method} ${url.pathname}`);
    
    const optionsRes = handleOptions(request);
    if (optionsRes) return optionsRes;

    try {
      const logger = new Logger(workerName);
      const db = new D1DB(env.DB);
      const vectorize = new VectorizeIndex(env.VECTORIZE);

      const path = url.pathname;
      const method = request.method;

      // 健康检查
      if (method === 'GET' && path === '/api/health') {
        return wrapResponse({ code: 200, msg: 'success', data: 'ManiDala Recommendation Worker 运行正常' });
      }

      const sessionId = getSessionId(request);
      const params = url.searchParams;

      // ========== Designer 产品推荐 ==========
      if (method === 'GET' && path === '/api/products') {
        const scene = params.get('scene') || 'designer_products';
        const limit = parseInt(params.get('limit')) || 20;
        console.log(`[产品推荐] scene=${scene} limit=${limit}`);
        return handleGetProducts(db, logger, scene, limit);
      }

      // ========== Designer 图片推荐 ==========
      if (method === 'GET' && path === '/api/images') {
        const scene = params.get('scene') || 'designer_images';
        const limit = parseInt(params.get('limit')) || 30;
        const strategy = params.get('strategy') || 'mixed';
        console.log(`[图片推荐] scene=${scene} strategy=${strategy} limit=${limit}`);
        return handleGetImages(request, db, vectorize, sessionId, scene, limit, strategy, logger);
      }

      // ========== 混合推荐（支持所有场景） ==========
      if (method === 'GET' && path === '/api/recommendations') {
        const type = params.get('type') || 'image';
        const scene = params.get('scene') || '';
        const limit = parseInt(params.get('limit')) || 20;
        const strategy = params.get('strategy') || 'mixed';
        console.log(`[推荐] type=${type} scene=${scene} strategy=${strategy}`);
        
        if (type === 'product') {
          return handleGetProducts(db, logger, scene, limit);
        } else {
          return handleGetImages(request, db, vectorize, sessionId, scene, limit, strategy, logger);
        }
      }

      // ========== 行为追踪 ==========
      if (method === 'POST' && path === '/api/track-behavior') {
        return handleTrackBehavior(request, db, logger);
      }

      // ========== 用户偏好 ==========
      if (method === 'GET' && path === '/api/preferences') {
        return handleGetPreferences(request, db, logger);
      }

      // ========== 热门内容 ==========
      if (method === 'GET' && path === '/api/trending') {
        return handleGetTrending(request, db, logger);
      }

      // ========== 初始化数据库 ==========
      if (method === 'POST' && path === '/api/admin/init-db') {
        return handleInitDb(request, db, logger);
      }

      // ========== 首页推荐 (新增) ==========
      if (method === 'GET' && path === '/api/recommend/home') {
        return handleHomeRecommendations(request, env, db, sessionId, logger);
      }

      // ========== 艺术家/用户推荐 (新增) ==========
      if (method === 'GET' && path === '/api/recommend/users') {
        return handleUserRecommendations(request, db, logger);
      }

      // ========== 相似图片推荐 (新增) ==========
      if (method === 'GET' && path === '/api/recommend/similar') {
        return handleSimilarImages(request, env, db, logger);
      }

      // ========== 瀑布流推荐 (新增) ==========
      if (method === 'GET' && path === '/api/recommend/gallery') {
        return handleGalleryRecommendations(request, env, db, sessionId, logger);
      }

      // ========== 按标签推荐 (新增) ==========
      if (method === 'GET' && path === '/api/recommend/by-tag') {
        return handleTagRecommendations(request, db, logger);
      }

      // ========== 初始化桶数据 (管理接口) ==========
      if (method === 'POST' && path === '/api/admin/init-buckets') {
        return handleInitBuckets(request, db, logger);
      }

      // ========== 更新热门榜单 (管理接口) ==========
      if (method === 'POST' && path === '/api/admin/update-trending') {
        return handleUpdateTrending(request, db, logger);
      }

      console.log(`[404] 未找到接口: ${path}`);
      return wrapResponse({ code: 404, msg: '接口不存在', path: path }, 404);
    } catch (err) {
      console.error('[Worker Error]', err);
      return wrapResponse({ code: 500, msg: '服务器内部错误', error: err.message }, 500);
    }
  }
};

function getSessionId(request) {
  const headerSessionId = request.headers.get('X-Session-ID');
  if (headerSessionId) return headerSessionId;
  const url = new URL(request.url);
  return url.searchParams.get('session_id') || `anon_${generateId()}`;
}

function generateId() {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

/**
 * 获取产品推荐（从 base_products 表）
 * 对接 Designer 要求：
 * - root.success: true
 * - root.data: Array<Product>
 * - Product: { product_id, product_name, price, main_image, ... }
 * 
 * 价格使用 base_products 的 price_usd（用户设置的售价）
 */
async function handleGetProducts(db, logger, scene, limit) {
  try {
    // 从 base_products 表获取产品（包含用户设置的 price_usd）
    // 只选择 status='active' 的产品用于 Designer
    const result = await db.query(
      `SELECT sds_id, name, english_name, sku, img_url, thumb_img_url, 
              category_id, price_usd, cost_price, current_price, status
       FROM base_products 
       WHERE status = 'active' AND img_url IS NOT NULL
       ORDER BY updated_at DESC
       LIMIT ?`,
      [limit]
    );
    
    const products = result.data || [];
    console.log(`[产品] 从 base_products 返回 ${products.length} 个产品`);
    
    // 转换为设计器要求的格式
    // 价格优先使用 price_usd（用户设置），否则使用 current_price
    const formattedProducts = products.map(p => ({
      product_id: p.sds_id,
      production_id: p.sds_id,
      product_name: p.english_name || p.name || 'Unnamed Product',
      price: p.price_usd ? p.price_usd.toFixed(2) : (p.current_price ? (p.current_price * 0.14).toFixed(2) : '0.00'),
      cost_price: p.cost_price,
      main_image: p.img_url,
      thumbnail: p.thumb_img_url || p.img_url,
      sku: p.sku,
      category_id: p.category_id,
      _rec_reason: 'base_products'
    }));

    return wrapResponse({
      success: true,
      code: 200,
      msg: 'success',
      data: formattedProducts,
      count: formattedProducts.length,
      scene: scene,
      source: 'base_products'
    });
  } catch (err) {
    console.error('[产品推荐失败]', err);
    return wrapResponse({ success: false, code: 500, msg: '获取产品失败', error: err.message }, 500);
  }
}

/**
 * 获取图片推荐
 * 对接 Designer 要求：
 * - root.success: true
 * - root.data: Array<Image>
 * 
 * 返回 spu_code 和 artist_id 用于成品保存
 */
async function handleGetImages(request, db, vectorize, sessionId, scene, limit, strategy, logger) {
  try {
    // 1. 从本地数据库查询，包含 spu_code 和 artist_id
    const dbResult = await db.query(
      `SELECT id, url, thumbnail, alt_text, spu_code, artist_id, ai_tags, ai_description, 
              view_count, download_count, created_at
       FROM images 
       WHERE status = 'active'
       ORDER BY created_at DESC 
       LIMIT ?`,
      [limit]
    );
    
    let images = dbResult.data || [];
    
    // 2. 如果本地没有数据，回退到 images API
    if (images.length === 0) {
      console.log(`[图片] 本地数据库为空，从 API 回退获取`);
      const imagesUrl = `${IMAGES_API_URL}/api/images?limit=${limit}`;
      const imagesResponse = await fetch(imagesUrl);
      if (imagesResponse.ok) {
        const imagesData = await imagesResponse.json();
        // image worker 返回 { code: 200, data: { images: [...], pagination: {...} } }
        images = imagesData.data?.images || imagesData.data || [];
      }
    }
    
    console.log(`[图片] 获取 ${images.length} 张图片`);
    
    // 3. 添加推荐原因标签
    const isDesigner = scene.includes('designer');
    
    // 4. 如果需要个性化推荐，获取用户偏好
    let userPrefs = null;
    if (isDesigner && strategy !== 'random' && strategy !== 'trending') {
      try {
        const { getUserPreferences } = await import('./preference-engine.js');
        userPrefs = await getUserPreferences(db, sessionId);
      } catch (e) {
        console.warn('Preference engine not available');
      }
    }
    
    // 5. 根据策略处理结果
    let resultImages = images;
    if (userPrefs && images.length > 0) {
      resultImages = images.map(img => {
        let tags = {};
        try {
          tags = typeof img.ai_tags === 'string' ? JSON.parse(img.ai_tags) : (img.ai_tags || {});
        } catch(e) {}
        
        let score = 0;
        const taxonomy = tags.taxonomy || [];
        const style = tags.style || [];
        for (const t of [...taxonomy, ...style]) {
          const code = t.code || t.label;
          const tagScore = t.score || 0.5;
          const prefTaxonomy = userPrefs.taxonomy || {};
          const prefStyle = userPrefs.style || {};
          if (prefTaxonomy[code] || prefStyle[code]) {
            score += tagScore * (prefTaxonomy[code] || prefStyle[code] || 0);
          }
        }
        return { ...img, _rec_score: score };
      });
      resultImages.sort((a, b) => (b._rec_score || 0) - (a._rec_score || 0));
    }
    
    // 6. 转换为设计器要求的格式，包含 spu_code 和 artist_id
    const formattedImages = resultImages.map(img => ({
      id: img.id,
      url: img.url || img.image_url,
      thumbnail_url: img.thumbnail_url || img.thumbnail || img.url || img.image_url,
      spu_code: img.spu_code || null,
      artist_id: img.artist_id || 'anonymous',
      ai_tags: img.ai_tags,
      ai_description: img.ai_description,
      _rec_reason: isDesigner ? 'designer_recommendation' : 'image_gallery'
    }));
    
    return wrapResponse({
      success: true,
      code: 200,
      msg: 'success',
      data: formattedImages,
      count: formattedImages.length,
      scene: scene,
      strategy: strategy,
      source: images.length > 0 ? 'local_db' : 'images_api'
    });
  } catch (err) {
    console.error('[图片推荐失败]', err);
    return wrapResponse({ success: false, code: 500, msg: '获取图片失败', error: err.message }, 500);
  }
}

// 行为追踪
async function handleTrackBehavior(request, db, logger) {
  try {
    const body = await request.json();
    const { session_id, action, target_type, target_id, metadata } = body;

    if (!session_id || !action || !target_type) {
      return wrapResponse({ code: 400, msg: '缺少必要参数' }, 400);
    }

    await getOrCreateSession(db, session_id);

    await trackBehavior(db, {
      sessionId: session_id,
      action,
      targetType: target_type,
      targetId: target_id,
      metadata
    });

    logger.info(`行为追踪: ${session_id} ${action} ${target_type}/${target_id}`);
    return wrapResponse({ code: 200, msg: 'success' });
  } catch (err) {
    logger.error('行为追踪失败:', err);
    return wrapResponse({ code: 500, msg: '追踪失败', error: err.message }, 500);
  }
}

// 获取用户偏好
async function handleGetPreferences(request, db, logger) {
  const sessionId = getSessionId(request);

  try {
    const prefs = await getUserPreferences(db, sessionId);
    
    if (!prefs) {
      return wrapResponse({ code: 200, msg: 'success', data: { is_cold_start: true, preferences: null } });
    }

    return wrapResponse({ code: 200, msg: 'success', data: { is_cold_start: false, preferences: prefs } });
  } catch (err) {
    logger.error('获取偏好失败:', err);
    return wrapResponse({ code: 500, msg: '获取偏好失败', error: err.message }, 500);
  }
}

// 获取热门内容
async function handleGetTrending(request, db, logger) {
  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get('limit')) || 20;

  try {
    const result = await db.query(
      `SELECT i.*, i.ai_tags as tags, s.trending_score, s.engagement_score
       FROM images i
       LEFT JOIN image_stats s ON i.id = s.image_id
       WHERE i.ai_status = 'completed'
       ORDER BY s.trending_score DESC, s.engagement_score DESC, i.created_at DESC
       LIMIT ?`,
      [limit]
    );

    const items = (result.data || []).map(img => ({ ...img, _rec_reason: 'trending' }));
    return wrapResponse({ code: 200, msg: 'success', data: { items, count: items.length } });
  } catch (err) {
    logger.error('获取热门内容失败:', err);
    return wrapResponse({ code: 500, msg: '获取热门内容失败', error: err.message }, 500);
  }
}

// 初始化数据库
async function handleInitDb(request, db, logger) {
  try {
    const statements = [
      'CREATE TABLE IF NOT EXISTS user_sessions (session_id TEXT PRIMARY KEY, visit_count INTEGER DEFAULT 1, first_seen_at TEXT, last_seen_at TEXT)',
      'CREATE TABLE IF NOT EXISTS user_behaviors (id INTEGER PRIMARY KEY, session_id TEXT, action TEXT NOT NULL, target_type TEXT NOT NULL, target_id INTEGER, weight REAL DEFAULT 1.0, metadata TEXT, created_at TEXT)',
      'CREATE TABLE IF NOT EXISTS user_preferences (session_id TEXT PRIMARY KEY, tag_taxonomy TEXT, tag_style TEXT, tag_color TEXT, tag_mood TEXT, last_updated TEXT)',
      'CREATE TABLE IF NOT EXISTS image_stats (image_id INTEGER PRIMARY KEY, view_count INTEGER DEFAULT 0, click_count INTEGER DEFAULT 0, like_count INTEGER DEFAULT 0, download_count INTEGER DEFAULT 0, engagement_score REAL DEFAULT 0, trending_score REAL DEFAULT 0, last_interaction_at TEXT, updated_at TEXT)',
      'CREATE INDEX IF NOT EXISTS idx_behaviors_session ON user_behaviors(session_id)',
      'CREATE INDEX IF NOT EXISTS idx_behaviors_target ON user_behaviors(target_type, target_id)',
      'CREATE INDEX IF NOT EXISTS idx_stats_trending ON image_stats(trending_score)'
    ];
    
    for (const stmt of statements) {
      try { await db.query(stmt); } catch (e) { console.log('[DB] 跳过已存在的表/索引'); }
    }

    logger.info('数据库初始化成功');
    return wrapResponse({ code: 200, msg: '数据库初始化成功' });
  } catch (err) {
    logger.error('数据库初始化失败:', err);
    return wrapResponse({ code: 500, msg: '数据库初始化失败', error: err.message }, 500);
  }
}

// ========== 新增推荐 API 处理函数 ==========

/**
 * 首页推荐 - 混合内容
 * GET /api/recommend/home
 */
async function handleHomeRecommendations(request, env, db, sessionId, logger) {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit')) || 20;
    
    logger.info(`首页推荐: session=${sessionId}, limit=${limit}`);
    
    // 并行获取各类推荐
    const [hotArtists, trendingImages, newImages] = await Promise.all([
      BucketEngine.getHotUsers(db, 'artist', 6),
      BucketEngine.getTrendingImages(db, 'images_weekly', Math.ceil(limit * 0.6)),
      BucketEngine.getTrendingImages(db, 'images_new', Math.ceil(limit * 0.4))
    ]);
    
    // 合并图片推荐
    const seen = new Set();
    const mixedImages = [];
    
    // 交替添加热门和最新
    const maxLen = Math.max(trendingImages.length, newImages.length);
    for (let i = 0; i < maxLen && mixedImages.length < limit; i++) {
      if (trendingImages[i] && !seen.has(trendingImages[i].id)) {
        seen.add(trendingImages[i].id);
        mixedImages.push({ ...trendingImages[i], _rec_reason: 'trending' });
      }
      if (newImages[i] && !seen.has(newImages[i].id) && mixedImages.length < limit) {
        seen.add(newImages[i].id);
        mixedImages.push({ ...newImages[i], _rec_reason: 'new' });
      }
    }
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        artists: hotArtists.map(a => ({ ...a, _rec_reason: 'hot_artist' })),
        images: mixedImages,
        total: {
          artists: hotArtists.length,
          images: mixedImages.length
        }
      }
    });
  } catch (err) {
    logger.error(`首页推荐失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取推荐失败', error: err.message }, 500);
  }
}

/**
 * 用户/艺术家推荐
 * GET /api/recommend/users
 */
async function handleUserRecommendations(request, db, logger) {
  try {
    const url = new URL(request.url);
    const role = url.searchParams.get('role') || 'artist'; // artist, designer, all
    const limit = parseInt(url.searchParams.get('limit')) || 20;
    
    logger.info(`用户推荐: role=${role}, limit=${limit}`);
    
    const users = await BucketEngine.getHotUsers(db, role === 'all' ? null : role, limit);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        users: users.map(u => ({ ...u, _rec_reason: 'hot_user' })),
        total: users.length,
        role
      }
    });
  } catch (err) {
    logger.error(`用户推荐失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取用户推荐失败', error: err.message }, 500);
  }
}

/**
 * 相似图片推荐
 * GET /api/recommend/similar?image_id=123
 */
async function handleSimilarImages(request, env, db, logger) {
  try {
    const url = new URL(request.url);
    const imageId = parseInt(url.searchParams.get('image_id'));
    const limit = parseInt(url.searchParams.get('limit')) || 20;
    const excludeIds = url.searchParams.get('exclude_ids')?.split(',').map(Number) || [];
    
    if (!imageId) {
      return wrapResponse({ code: 400, msg: '缺少 image_id 参数' }, 400);
    }
    
    logger.info(`相似图片推荐: image_id=${imageId}, limit=${limit}`);
    
    // 使用向量引擎搜索相似图片
    const result = await VectorEngine.searchSimilarImages(env, imageId, limit, {
      exclude_ids: excludeIds
    });
    
    if (!result.ok) {
      return wrapResponse({ code: 404, msg: result.error || '图片未找到' }, 404);
    }
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.data,
        total: result.data.length,
        source_image_id: imageId
      }
    });
  } catch (err) {
    logger.error(`相似图片推荐失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取相似图片失败', error: err.message }, 500);
  }
}

/**
 * 瀑布流推荐 (个性化混合)
 * GET /api/recommend/gallery
 */
async function handleGalleryRecommendations(request, env, db, sessionId, logger) {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit')) || 30;
    const excludeIds = url.searchParams.get('exclude_ids')?.split(',').map(Number) || [];
    
    logger.info(`瀑布流推荐: session=${sessionId}, limit=${limit}`);
    
    // 使用向量引擎的混合推荐
    const result = await VectorEngine.getMixedImageRecommendations(env, sessionId, limit, {
      excludeIds
    });
    
    if (!result.ok) {
      // 回退到桶引擎
      const userPrefs = await getUserPreferences(db, sessionId).catch(() => null);
      const images = await BucketEngine.getMixedRecommendations(db, userPrefs, limit);
      
      return wrapResponse({
        code: 200,
        msg: 'success',
        data: {
          images: images.map(img => ({ ...img, _rec_reason: 'mixed_fallback' })),
          total: images.length,
          source: 'bucket_fallback'
        }
      });
    }
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.data,
        total: result.data.length,
        source: 'vector_mixed'
      }
    });
  } catch (err) {
    logger.error(`瀑布流推荐失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取瀑布流推荐失败', error: err.message }, 500);
  }
}

/**
 * 按标签推荐
 * GET /api/recommend/by-tag?tag=mandala
 */
async function handleTagRecommendations(request, db, logger) {
  try {
    const url = new URL(request.url);
    const tag = url.searchParams.get('tag');
    const limit = parseInt(url.searchParams.get('limit')) || 20;
    const offset = parseInt(url.searchParams.get('offset')) || 0;
    
    if (!tag) {
      return wrapResponse({ code: 400, msg: '缺少 tag 参数' }, 400);
    }
    
    logger.info(`标签推荐: tag=${tag}, limit=${limit}, offset=${offset}`);
    
    // 从标签桶获取图片
    const images = await BucketEngine.getImagesByTag(db, tag, limit, offset);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: images.map(img => ({ ...img, _rec_reason: 'tag_match', _tag: tag })),
        total: images.length,
        tag,
        pagination: { limit, offset }
      }
    });
  } catch (err) {
    logger.error(`标签推荐失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '获取标签推荐失败', error: err.message }, 500);
  }
}

/**
 * 初始化推荐桶 (管理接口)
 * POST /api/admin/init-buckets
 */
async function handleInitBuckets(request, db, logger) {
  try {
    logger.info('开始初始化推荐桶...');
    
    // 执行数据库迁移 SQL
    const migrationSql = `
      -- 创建推荐系统表
      CREATE TABLE IF NOT EXISTS tag_buckets (
        tag_code TEXT PRIMARY KEY,
        tag_category TEXT,
        image_ids TEXT,
        scores TEXT,
        image_count INTEGER DEFAULT 0,
        updated_at TEXT
      );
      
      CREATE TABLE IF NOT EXISTS user_buckets (
        user_id INTEGER PRIMARY KEY,
        username TEXT,
        email TEXT,
        avatar TEXT,
        bio TEXT,
        role TEXT,
        image_ids TEXT,
        image_count INTEGER DEFAULT 0,
        spu_codes TEXT,
        spu_count INTEGER DEFAULT 0,
        design_ids TEXT,
        design_count INTEGER DEFAULT 0,
        total_score REAL DEFAULT 0,
        style_tags TEXT,
        primary_style TEXT,
        featured_image_ids TEXT,
        last_upload_at TEXT,
        updated_at TEXT
      );
      
      CREATE TABLE IF NOT EXISTS spu_buckets (
        spu_code TEXT PRIMARY KEY,
        spu_prefix TEXT,
        image_ids TEXT,
        image_count INTEGER DEFAULT 0,
        primary_image_id INTEGER,
        artist_id TEXT,
        style_tags TEXT,
        total_views INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
      );
      
      CREATE TABLE IF NOT EXISTS trending_lists (
        list_type TEXT PRIMARY KEY,
        item_ids TEXT,
        scores TEXT,
        item_count INTEGER DEFAULT 0,
        updated_at TEXT
      );
      
      CREATE TABLE IF NOT EXISTS entity_tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_type TEXT NOT NULL,
        entity_id INTEGER NOT NULL,
        tag_code TEXT NOT NULL,
        tag_category TEXT,
        score REAL DEFAULT 0.5,
        created_at TEXT
      );
    `;
    
    // 分割并执行 SQL 语句
    const statements = migrationSql.split(';').filter(s => s.trim());
    for (const stmt of statements) {
      if (stmt.trim()) {
        try {
          await db.query(stmt.trim());
        } catch (e) {
          // 忽略已存在的表错误
          if (!e.message.includes('already exists')) {
            logger.warn(`SQL 执行警告: ${e.message}`);
          }
        }
      }
    }
    
    // 调用桶引擎初始化
    await BucketEngine.initializeBuckets(db);
    
    logger.info('推荐桶初始化完成');
    return wrapResponse({ code: 200, msg: '推荐桶初始化成功' });
  } catch (err) {
    logger.error(`初始化桶失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '初始化桶失败', error: err.message }, 500);
  }
}

/**
 * 更新热门榜单 (管理接口)
 * POST /api/admin/update-trending
 */
async function handleUpdateTrending(request, db, logger) {
  try {
    logger.info('开始更新热门榜单...');
    
    // 调用桶引擎更新榜单
    await BucketEngine.updateTrendingLists(db);
    
    logger.info('热门榜单更新完成');
    return wrapResponse({ code: 200, msg: '热门榜单更新成功' });
  } catch (err) {
    logger.error(`更新榜单失败: ${err.message}`);
    return wrapResponse({ code: 500, msg: '更新榜单失败', error: err.message }, 500);
  }
}