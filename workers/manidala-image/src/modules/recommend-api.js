/**
 * 推荐系统专用 API
 * 为 recommendation-worker 提供数据支持
 */

import { wrapResponse } from '../shared/cors.js';

/**
 * 按用户 ID 获取图片
 * GET /api/images/by-user/:userId
 */
export async function handleImagesByUser(request, db, logger, userId) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    const offset = parseInt(url.searchParams.get('offset') || '0');
    
    // 查询用户的图片
    const result = await db.prepare(
      `SELECT * FROM images 
       WHERE artist_id = ? AND status = 'active'
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    ).bind(userId, limit, offset).all();
    
    // 获取总数
    const countResult = await db.prepare(
      `SELECT COUNT(*) as total FROM images WHERE artist_id = ? AND status = 'active'`
    ).bind(userId).first();
    
    logger.info(`Images by user ${userId}: ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.results || [],
        total: countResult?.total || 0,
        pagination: { limit, offset }
      }
    });
  } catch (err) {
    logger.error(`Get images by user failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}

/**
 * 按 SPU 获取图片
 * GET /api/images/by-spu/:spuCode
 */
export async function handleImagesBySpu(request, db, logger, spuCode) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    
    // 提取 SPU 前缀 (MND-2601)
    const spuPrefix = spuCode.split('-').slice(0, 2).join('-');
    
    // 查询同系列图片
    const result = await db.prepare(
      `SELECT * FROM images 
       WHERE spu_code LIKE ? AND status = 'active'
       ORDER BY created_at DESC
       LIMIT ?`
    ).bind(`${spuPrefix}%`, limit).all();
    
    // 获取主图片信息
    const mainImage = await db.prepare(
      `SELECT * FROM images WHERE spu_code = ?`
    ).bind(spuCode).first();
    
    logger.info(`Images by SPU ${spuCode}: ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.results || [],
        main_image: mainImage,
        spu_prefix: spuPrefix,
        total: result.results?.length || 0
      }
    });
  } catch (err) {
    logger.error(`Get images by SPU failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}

/**
 * 批量获取图片详情
 * POST /api/images/batch
 */
export async function handleBatchImages(request, db, logger) {
  try {
    const body = await request.json();
    const { ids, spu_codes } = body;
    
    if (!ids?.length && !spu_codes?.length) {
      return wrapResponse({ code: 400, msg: 'Missing ids or spu_codes' }, 400);
    }
    
    let result;
    
    if (ids?.length) {
      // 按 ID 查询
      const placeholders = ids.map(() => '?').join(',');
      result = await db.prepare(
        `SELECT * FROM images WHERE id IN (${placeholders})`
      ).bind(...ids).all();
      
      // 保持原始排序
      const map = new Map((result.results || []).map(img => [img.id, img]));
      result.results = ids.map(id => map.get(id)).filter(Boolean);
    } else {
      // 按 SPU 查询
      const placeholders = spu_codes.map(() => '?').join(',');
      result = await db.prepare(
        `SELECT * FROM images WHERE spu_code IN (${placeholders})`
      ).bind(...spu_codes).all();
      
      // 保持原始排序
      const map = new Map((result.results || []).map(img => [img.spu_code, img]));
      result.results = spu_codes.map(code => map.get(code)).filter(Boolean);
    }
    
    logger.info(`Batch images: ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: { images: result.results || [] }
    });
  } catch (err) {
    logger.error(`Batch images failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}

/**
 * 增强向量搜索 (支持 metadata 过滤)
 * POST /api/search/vector
 */
export async function handleVectorSearch(request, env, db, vectorize, ai, logger) {
  try {
    const body = await request.json();
    const { 
      image_id,      // 以图搜图
      text,          // 文字搜图
      vector,        // 直接传向量
      top_k = 20,
      filter = {}
    } = body;
    
    let embedding;
    
    // 1. 获取查询向量
    if (vector?.length) {
      embedding = vector;
    } else if (image_id) {
      // 从图片 ID 获取向量
      const img = await db.prepare(
        'SELECT spu_code FROM images WHERE id = ?'
      ).bind(image_id).first();
      
      if (!img?.spu_code) {
        return wrapResponse({ code: 404, msg: 'Image not found' }, 404);
      }
      
      // 使用 Vectorize 的 getByIds 获取向量
      const vecResult = await vectorize.getByIds([img.spu_code]);
      if (vecResult?.length) {
        embedding = vecResult[0].values;
      }
    } else if (text) {
      // 文本转向量
      const result = await ai.run('@cf/baai/bge-base-en-v1.5', {
        text: [text]
      });
      embedding = result?.data?.[0];
    }
    
    if (!embedding) {
      return wrapResponse({ code: 400, msg: 'Cannot generate embedding' }, 400);
    }
    
    // 2. 构建过滤条件
    const vectorFilter = {};
    if (filter.artist_id) {
      vectorFilter.artist_id = { $eq: filter.artist_id };
    }
    if (filter.style) {
      vectorFilter.style = { $eq: filter.style };
    }
    
    // 3. 向量搜索
    const searchResult = await vectorize.query(embedding, {
      topK: Math.min(top_k + (filter.exclude_ids?.length || 0), 100),
      returnMetadata: true,
      filter: Object.keys(vectorFilter).length > 0 ? vectorFilter : undefined
    });
    
    if (!searchResult?.matches?.length) {
      return wrapResponse({ code: 200, data: { results: [], total: 0 } });
    }
    
    // 4. 过滤排除的 ID
    let matches = searchResult.matches;
    if (filter.exclude_ids?.length) {
      const excludeSet = new Set(filter.exclude_ids.map(String));
      matches = matches.filter(m => !excludeSet.has(m.id));
    }
    
    // 5. 获取图片详情
    const spuCodes = matches.slice(0, top_k).map(m => m.id);
    const placeholders = spuCodes.map(() => '?').join(',');
    const dbResult = await db.prepare(
      `SELECT * FROM images WHERE spu_code IN (${placeholders}) AND status = 'active'`
    ).bind(...spuCodes).all();
    
    // 6. 组合结果
    const imageMap = new Map((dbResult.results || []).map(img => [img.spu_code, img]));
    const scoreMap = new Map(matches.map(m => [m.id, m.score]));
    
    const results = spuCodes
      .map(code => {
        const image = imageMap.get(code);
        return image ? {
          ...image,
          similarity: scoreMap.get(code) || 0
        } : null;
      })
      .filter(Boolean);
    
    logger.info(`Vector search: ${results.length} results`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        results,
        total: results.length,
        query_type: image_id ? 'image' : text ? 'text' : 'vector'
      }
    });
  } catch (err) {
    logger.error(`Vector search failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Search failed', error: err.message }, 500);
  }
}

/**
 * 更新图片统计
 * POST /api/images/:id/stats
 */
export async function handleUpdateStats(request, db, logger, imageId) {
  try {
    const body = await request.json();
    const { action } = body; // view, download, like
    
    if (!['view', 'download', 'like'].includes(action)) {
      return wrapResponse({ code: 400, msg: 'Invalid action' }, 400);
    }
    
    const now = new Date().toISOString();
    const column = action === 'view' ? 'view_count' : 
                   action === 'download' ? 'download_count' : 'like_count';
    
    // 更新 images 表
    await db.prepare(
      `UPDATE images SET ${column} = ${column} + 1, updated_at = ? WHERE id = ?`
    ).bind(now, imageId).run();
    
    // 更新 image_stats 表 (如果存在)
    await db.prepare(
      `INSERT INTO image_stats (image_id, ${column}, updated_at)
       VALUES (?, 1, ?)
       ON CONFLICT(image_id) DO UPDATE SET 
         ${column} = ${column} + 1,
         updated_at = ?`
    ).bind(imageId, now, now).run();
    
    logger.info(`Stats updated: image ${imageId}, action ${action}`);
    
    return wrapResponse({ code: 200, msg: 'success' });
  } catch (err) {
    logger.error(`Update stats failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Update failed', error: err.message }, 500);
  }
}

/**
 * 获取热门图片 (供推荐系统使用)
 * GET /api/images/trending
 */
export async function handleTrendingImages(request, db, logger) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    const period = url.searchParams.get('period') || 'week'; // day, week, month, all
    
    let dateFilter = '';
    const now = new Date();
    
    switch (period) {
      case 'day':
        dateFilter = `AND created_at > '${new Date(now - 24*60*60*1000).toISOString()}'`;
        break;
      case 'week':
        dateFilter = `AND created_at > '${new Date(now - 7*24*60*60*1000).toISOString()}'`;
        break;
      case 'month':
        dateFilter = `AND created_at > '${new Date(now - 30*24*60*60*1000).toISOString()}'`;
        break;
    }
    
    const result = await db.prepare(
      `SELECT * FROM images 
       WHERE ai_status = 'completed' AND status = 'active' ${dateFilter}
       ORDER BY view_count DESC, download_count DESC, created_at DESC
       LIMIT ?`
    ).bind(limit).all();
    
    logger.info(`Trending images (${period}): ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.results || [],
        period,
        total: result.results?.length || 0
      }
    });
  } catch (err) {
    logger.error(`Get trending images failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}

/**
 * 获取最新图片
 * GET /api/images/latest
 */
export async function handleLatestImages(request, db, logger) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    
    const result = await db.prepare(
      `SELECT * FROM images 
       WHERE ai_status = 'completed' AND status = 'active'
       ORDER BY created_at DESC
       LIMIT ?`
    ).bind(limit).all();
    
    logger.info(`Latest images: ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.results || [],
        total: result.results?.length || 0
      }
    });
  } catch (err) {
    logger.error(`Get latest images failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}

/**
 * 获取随机图片 (探索功能)
 * GET /api/images/random
 */
export async function handleRandomImages(request, db, logger) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 50);
    const style = url.searchParams.get('style'); // 可选风格过滤
    
    let sql = `SELECT * FROM images 
               WHERE ai_status = 'completed' AND status = 'active'`;
    const params = [];
    
    if (style) {
      sql += ` AND ai_tags LIKE ?`;
      params.push(`%${style}%`);
    }
    
    sql += ` ORDER BY RANDOM() LIMIT ?`;
    params.push(limit);
    
    const result = await db.prepare(sql).bind(...params).all();
    
    logger.info(`Random images: ${result.results?.length || 0} items`);
    
    return wrapResponse({
      code: 200,
      msg: 'success',
      data: {
        images: result.results || [],
        total: result.results?.length || 0
      }
    });
  } catch (err) {
    logger.error(`Get random images failed: ${err.message}`);
    return wrapResponse({ code: 500, msg: 'Query failed', error: err.message }, 500);
  }
}
