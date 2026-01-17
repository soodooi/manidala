/**
 * ManiDala 推荐系统 - 高性能推荐引擎 V2
 * 
 * 优化点:
 * 1. 并行查询 - Promise.all 并发执行
 * 2. 预计算缓存 - 热门内容缓存 5 分钟
 * 3. 标签索引 - 使用 entity_tags 关联表替代 LIKE
 * 4. 批量查询 - 减少 DB 往返
 * 5. 向量预过滤 - Vectorize 原生过滤
 */

import { getUserPreferences, flattenTags } from './preference-engine.js';

// 缓存配置
const CACHE_TTL = 5 * 60 * 1000; // 5 分钟
const cache = new Map();

// 推荐策略权重
const STRATEGY_WEIGHTS = {
  personalized: 0.40,
  trending: 0.25,
  vector_similar: 0.20,
  explore: 0.15
};

const POPULAR_TAGS = ['mandala', 'geometric', 'nature', 'floral', 'abstract', 'watercolor'];

/**
 * 高性能混合推荐
 * 目标: < 100ms 响应，支持 100+ QPS
 */
export async function getRecommendationsV2(params) {
  const { db, vectorize, sessionId, type = 'image', limit = 20, strategy = 'mixed', context = {} } = params;
  const excludeSet = new Set(context.excludeIds || []);
  
  // 1. 并行获取用户偏好和热门缓存
  const [userPrefs, trendingCache] = await Promise.all([
    getUserPreferences(db, sessionId),
    getCachedTrending(db, type)
  ]);
  
  const isColdStart = !userPrefs || Object.keys(userPrefs.taxonomy || {}).length === 0;
  
  if (strategy !== 'mixed') {
    return await getSingleStrategyResults(db, vectorize, strategy, userPrefs, type, limit, excludeSet, context);
  }
  
  // 2. 并行执行所有推荐策略
  const targetCounts = {
    personalized: Math.ceil(limit * STRATEGY_WEIGHTS.personalized),
    trending: Math.ceil(limit * STRATEGY_WEIGHTS.trending),
    vector_similar: Math.ceil(limit * STRATEGY_WEIGHTS.vector_similar),
    explore: Math.ceil(limit * STRATEGY_WEIGHTS.explore)
  };
  
  const [personalized, trending, vectorSimilar, explore] = await Promise.all([
    // 个性化推荐
    isColdStart ? [] : getPersonalizedFast(db, userPrefs, targetCounts.personalized + 5),
    // 热门推荐（从缓存）
    Promise.resolve(trendingCache.slice(0, targetCounts.trending + 5)),
    // 向量相似（如果有上下文）
    context.currentImageId 
      ? getVectorSimilarFast(db, vectorize, context.currentImageId, targetCounts.vector_similar + 5)
      : Promise.resolve([]),
    // 随机探索
    getExploreFast(db, targetCounts.explore + 5)
  ]);
  
  // 3. 合并去重
  const results = [];
  const seen = new Set(excludeSet);
  
  const addResults = (items, reason, maxCount) => {
    let added = 0;
    for (const item of items) {
      if (!seen.has(item.id) && added < maxCount) {
        item._rec_reason = reason;
        results.push(item);
        seen.add(item.id);
        added++;
      }
    }
  };
  
  addResults(personalized, 'personalized', targetCounts.personalized);
  addResults(trending, 'trending', targetCounts.trending);
  addResults(vectorSimilar, 'vector_similar', targetCounts.vector_similar);
  addResults(explore, 'explore', targetCounts.explore);
  
  // 4. 冷启动补充
  if (isColdStart && results.length < limit) {
    const coldStart = await getColdStartFast(db, limit - results.length);
    addResults(coldStart, 'cold_start', limit - results.length);
  }
  
  // 5. 打乱并返回
  return shuffleArray(results).slice(0, limit);
}

/**
 * 快速个性化推荐 - 使用预计算标签索引
 */
async function getPersonalizedFast(db, userPrefs, limit) {
  const topTags = getTopPreferences(userPrefs, 5); // 只取 Top 5
  if (topTags.length === 0) return [];
  
  // 使用 entity_tags 表进行精确匹配（如果存在）
  // 否则回退到优化的 LIKE 查询
  const tagCodes = topTags.map(t => t.code);
  
  try {
    // 尝试使用标签关联表
    const result = await db.query(
      `SELECT DISTINCT i.*, et.tag_code, et.score as tag_score
       FROM images i
       INNER JOIN entity_tags et ON et.entity_type = 'image' AND et.entity_id = i.id
       WHERE i.ai_status = 'completed'
         AND et.tag_code IN (${tagCodes.map(() => '?').join(',')})
       ORDER BY et.score DESC, i.created_at DESC
       LIMIT ?`,
      [...tagCodes, limit]
    );
    
    if (result.ok && result.data?.length > 0) {
      return result.data;
    }
  } catch (e) {
    // entity_tags 表不存在，回退
  }
  
  // 回退：优化的 LIKE 查询（只匹配第一个标签）
  const primaryTag = tagCodes[0];
  const result = await db.query(
    `SELECT * FROM images
     WHERE ai_status = 'completed'
       AND ai_tags LIKE ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [`%"${primaryTag}"%`, limit]
  );
  
  return result.data || [];
}

/**
 * 缓存热门内容
 */
async function getCachedTrending(db, type) {
  const cacheKey = `trending_${type}`;
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  // 查询热门内容
  const result = await db.query(
    `SELECT i.*, COALESCE(s.trending_score, 0) as trending_score
     FROM images i
     LEFT JOIN image_stats s ON i.id = s.image_id
     WHERE i.ai_status = 'completed'
     ORDER BY trending_score DESC, i.created_at DESC
     LIMIT 100`,
    []
  );
  
  const data = result.data || [];
  cache.set(cacheKey, { data, timestamp: Date.now() });
  
  return data;
}

/**
 * 快速向量相似搜索
 */
async function getVectorSimilarFast(db, vectorize, imageId, limit) {
  if (!vectorize) return [];
  
  try {
    // 直接使用 Vectorize 的 ID 查询（如果支持）
    const searchResult = await vectorize.query({
      vector: null,
      id: String(imageId),
      topK: limit,
      returnMetadata: true
    });
    
    if (!searchResult?.matches?.length) {
      // 回退到传统方式
      return await getVectorSimilarFallback(db, vectorize, imageId, limit);
    }
    
    // 批量获取图片详情
    const ids = searchResult.matches.map(m => parseInt(m.id)).filter(id => id !== imageId);
    if (ids.length === 0) return [];
    
    const result = await db.query(
      `SELECT * FROM images WHERE id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    
    // 按相似度排序
    const detailsMap = new Map((result.data || []).map(img => [img.id, img]));
    return searchResult.matches
      .filter(m => parseInt(m.id) !== imageId && detailsMap.has(parseInt(m.id)))
      .map(m => ({
        ...detailsMap.get(parseInt(m.id)),
        similarity: m.score
      }));
      
  } catch (e) {
    console.error('Vector search error:', e);
    return [];
  }
}

/**
 * 向量搜索回退方案
 */
async function getVectorSimilarFallback(db, vectorize, imageId, limit) {
  // 获取图片向量
  const imgResult = await db.query(
    'SELECT vector_embedding FROM images WHERE id = ?',
    [imageId]
  );
  
  if (!imgResult.data?.[0]?.vector_embedding) return [];
  
  let embedding = imgResult.data[0].vector_embedding;
  if (typeof embedding === 'string') {
    embedding = JSON.parse(embedding);
  }
  
  // Vectorize 搜索
  const searchResult = await vectorize.query({
    vector: embedding,
    topK: limit + 1
  });
  
  if (!searchResult?.matches?.length) return [];
  
  const ids = searchResult.matches
    .map(m => parseInt(m.id))
    .filter(id => id !== imageId)
    .slice(0, limit);
  
  if (ids.length === 0) return [];
  
  const result = await db.query(
    `SELECT * FROM images WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids
  );
  
  return result.data || [];
}

/**
 * 快速随机探索
 */
async function getExploreFast(db, limit) {
  // 使用 RANDOM() 但限制扫描范围
  const result = await db.query(
    `SELECT * FROM images
     WHERE ai_status = 'completed'
       AND id >= (ABS(RANDOM()) % (SELECT MAX(id) FROM images))
     LIMIT ?`,
    [limit]
  );
  
  return result.data || [];
}

/**
 * 快速冷启动
 */
async function getColdStartFast(db, limit) {
  // 直接返回最新内容
  const result = await db.query(
    `SELECT * FROM images
     WHERE ai_status = 'completed'
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
  
  return result.data || [];
}

/**
 * 单策略推荐
 */
async function getSingleStrategyResults(db, vectorize, strategy, userPrefs, type, limit, excludeSet, context) {
  switch (strategy) {
    case 'personalized':
      return await getPersonalizedFast(db, userPrefs, limit);
    case 'trending':
      return await getCachedTrending(db, type);
    case 'similar':
      return context.currentImageId 
        ? await getVectorSimilarFast(db, vectorize, context.currentImageId, limit)
        : [];
    case 'random':
      return await getExploreFast(db, limit);
    default:
      return [];
  }
}

/**
 * 获取 Top N 偏好标签
 */
function getTopPreferences(userPrefs, topN = 5) {
  const allTags = [];
  for (const [category, tags] of Object.entries(userPrefs)) {
    if (typeof tags !== 'object') continue;
    for (const [code, weight] of Object.entries(tags)) {
      allTags.push({ code, weight, category });
    }
  }
  return allTags.sort((a, b) => b.weight - a.weight).slice(0, topN);
}

/**
 * Fisher-Yates 洗牌
 */
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 清除缓存（用于数据更新后）
 */
export function clearCache() {
  cache.clear();
}

export { STRATEGY_WEIGHTS, POPULAR_TAGS };
