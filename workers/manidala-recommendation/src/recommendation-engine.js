/**
 * ManiDala 推荐系统 - 推荐引擎
 * 实现混合推荐策略：个性化 40% + 热门 25% + 向量相似 20% + 探索 15%
 */

import { parseImageTags, getUserPreferences, flattenTags, calculateTagSimilarity } from './preference-engine.js';

// 推荐策略权重
const STRATEGY_WEIGHTS = {
  personalized: 0.40,
  trending: 0.25,
  vector_similar: 0.20,
  explore: 0.15
};

// 热门标签（用于冷启动）
const POPULAR_TAGS = ['mandala', 'geometric', 'nature', 'floral', 'abstract', 'watercolor'];

/**
 * 获取混合推荐结果
 * @param {object} params - 推荐参数
 * @returns {object} 推荐结果
 */
export async function getRecommendations(params) {
  const { db, vectorize, sessionId, type, limit = 20, strategy = 'mixed', context = {} } = params;
  const results = [];
  const excludeSet = new Set(context.excludeIds || []);
  
  // 检查是否为新用户（冷启动）
  const userPrefs = await getUserPreferences(db, sessionId);
  const isColdStart = !userPrefs || (
    Object.keys(userPrefs.taxonomy || {}).length === 0 &&
    Object.keys(userPrefs.style || {}).length === 0
  );
  
  if (strategy === 'mixed') {
    // 混合推荐策略
    const targetLimit = Math.ceil(limit / 3); // 分配给每种策略的目标数量
    
    // 1. 个性化推荐（40%）
    const personalized = await getPersonalizedRecommendations(db, userPrefs, type, targetLimit, excludeSet);
    for (const item of personalized) {
      if (!excludeSet.has(item.id) && results.length < Math.ceil(limit * STRATEGY_WEIGHTS.personalized)) {
        item._rec_reason = 'personalized';
        results.push(item);
        excludeSet.add(item.id);
      }
    }
    
    // 2. 热门推荐（25%）
    const trending = await getTrendingRecommendations(db, type, targetLimit, excludeSet);
    for (const item of trending) {
      if (!excludeSet.has(item.id) && results.length < Math.ceil(limit * (STRATEGY_WEIGHTS.personalized + STRATEGY_WEIGHTS.trending))) {
        item._rec_reason = 'trending';
        results.push(item);
        excludeSet.add(item.id);
      }
    }
    
    // 3. 向量相似推荐（20%）
    if (context.currentImageId) {
      const vectorSimilar = await getVectorSimilarRecommendations(db, vectorize, context.currentImageId, targetLimit, excludeSet);
      for (const item of vectorSimilar) {
        if (!excludeSet.has(item.id) && results.length < Math.ceil(limit * (STRATEGY_WEIGHTS.personalized + STRATEGY_WEIGHTS.trending + STRATEGY_WEIGHTS.vector_similar))) {
          item._rec_reason = 'vector_similar';
          results.push(item);
          excludeSet.add(item.id);
        }
      }
    }
    
    // 4. 探索推荐（15%）
    const explore = await getExploreRecommendations(db, type, targetLimit, excludeSet);
    for (const item of explore) {
      if (!excludeSet.has(item.id) && results.length < limit) {
        item._rec_reason = 'explore';
        results.push(item);
        excludeSet.add(item.id);
      }
    }
    
    // 5. 冷启动处理
    if (isColdStart && results.length < limit) {
      const coldStart = await getColdStartRecommendations(db, type, limit - results.length, excludeSet);
      for (const item of coldStart) {
        if (!excludeSet.has(item.id)) {
          item._rec_reason = 'cold_start';
          results.push(item);
          excludeSet.add(item.id);
        }
      }
    }
    
    // 打乱结果顺序
    return shuffleArray(results).slice(0, limit);
  }
  
  // 单策略推荐
  switch (strategy) {
    case 'personalized':
      return await getPersonalizedRecommendations(db, userPrefs, type, limit, excludeSet);
    case 'trending':
      return await getTrendingRecommendations(db, type, limit, excludeSet);
    case 'similar':
      if (context.currentImageId) {
        return await getVectorSimilarRecommendations(db, vectorize, context.currentImageId, limit, excludeSet);
      }
      return [];
    case 'random':
      return await getExploreRecommendations(db, type, limit, excludeSet);
    default:
      return [];
  }
}

/**
 * 个性化推荐：基于用户偏好标签
 */
async function getPersonalizedRecommendations(db, userPrefs, type, limit, excludeSet) {
  if (!userPrefs) return [];
  
  // 获取用户偏好的 Top 标签
  const topTags = getTopPreferences(userPrefs, 10);
  if (topTags.length === 0) return [];
  
  // 构建查询条件
  const tagConditions = topTags.map(tag => `(i.ai_tags LIKE '%${tag.code}%')`).join(' OR ');
  
  const result = await db.query(
    `SELECT i.*, i.ai_tags as tags
     FROM images i
     WHERE i.ai_status = 'completed'
       AND i.id NOT IN (${excludeSet.size > 0 ? Array.from(excludeSet).join(',') : '0'})
       AND (${tagConditions})
     ORDER BY i.created_at DESC
     LIMIT ?`,
    [limit]
  );
  
  if (!result.ok || !result.data) return [];
  
  // 按与用户偏好的相似度排序
  const scored = result.data.map(img => {
    const imgTags = parseImageTags(img.tags);
    const imgFlattened = flattenTags(imgTags);
    const score = calculatePreferenceScore(topTags, imgFlattened);
    return { ...img, score };
  });
  
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(img => ({ ...img, _rec_reason: 'personalized' }));
}

/**
 * 热门推荐：基于互动分数
 */
async function getTrendingRecommendations(db, type, limit, excludeSet) {
  const result = await db.query(
    `SELECT i.*, i.ai_tags as tags, s.trending_score
     FROM images i
     LEFT JOIN image_stats s ON i.id = s.image_id
     WHERE i.ai_status = 'completed'
       AND i.id NOT IN (${excludeSet.size > 0 ? Array.from(excludeSet).join(',') : '0'})
     ORDER BY s.trending_score DESC, i.created_at DESC
     LIMIT ?`,
    [limit]
  );
  
  if (!result.ok || !result.data) return [];
  return result.data.map(img => ({ ...img, _rec_reason: 'trending' }));
}

/**
 * 向量相似推荐：使用 Vectorize（批量查询优化）
 */
async function getVectorSimilarRecommendations(db, vectorize, imageId, limit, excludeSet) {
  if (!vectorize || !vectorize.index) return [];
  
  try {
    // 1. 获取参考图片的向量
    const imgResult = await db.get('SELECT vector_embedding FROM images WHERE id = ?', [imageId]);
    if (!imgResult.ok || !imgResult.data) return [];
    
    let embedding = imgResult.data.vector_embedding;
    if (typeof embedding === 'string') {
      embedding = JSON.parse(embedding);
    }
    if (!embedding || !embedding.length) return [];
    
    // 2. Vectorize 搜索（多获取一些用于过滤）
    const searchResult = await vectorize.search(embedding, limit + excludeSet.size + 10);
    if (!searchResult.ok || !searchResult.data) return [];
    
    // 3. 批量获取图片详情（优化：单次查询获取所有）
    const excludeIds = new Set([...excludeSet, imageId]);
    const candidateIds = searchResult.data
      .filter(m => !excludeIds.has(m.id))
      .slice(0, limit + 5)
      .map(m => m.id);
    
    if (candidateIds.length === 0) return [];
    
    // 批量查询（IN 子句）
    const placeholders = candidateIds.map(() => '?').join(',');
    const detailsResult = await db.query(
      `SELECT * FROM images WHERE id IN (${placeholders})`,
      candidateIds
    );
    
    // 4. 构建结果映射
    const detailsMap = new Map();
    for (const img of (detailsResult.data || [])) {
      detailsMap.set(img.id, img);
    }
    
    // 5. 按相似度排序返回
    const results = [];
    for (const match of searchResult.data) {
      if (excludeIds.has(match.id)) continue;
      const img = detailsMap.get(match.id);
      if (img) {
        results.push({
          ...img,
          similarity: match.score,
          _rec_reason: 'vector_similar'
        });
      }
      if (results.length >= limit) break;
    }
    
    return results;
  } catch (error) {
    console.error('Vector similar search error:', error);
    return [];
  }
}

/**
 * 探索推荐：随机推荐未看过的内容
 */
async function getExploreRecommendations(db, type, limit, excludeSet) {
  const result = await db.query(
    `SELECT * FROM images
     WHERE ai_status = 'completed'
       AND id NOT IN (${excludeSet.size > 0 ? Array.from(excludeSet).join(',') : '0'})
     ORDER BY RANDOM()
     LIMIT ?`,
    [limit]
  );
  
  if (!result.ok || !result.data) return [];
  return result.data.map(img => ({ ...img, _rec_reason: 'explore' }));
}

/**
 * 冷启动推荐：基于热门标签
 */
async function getColdStartRecommendations(db, type, limit, excludeSet) {
  const tagConditions = POPULAR_TAGS.map(tag => `ai_tags LIKE '%${tag}%'`).join(' OR ');
  
  const result = await db.query(
    `SELECT * FROM images
     WHERE ai_status = 'completed'
       AND id NOT IN (${excludeSet.size > 0 ? Array.from(excludeSet).join(',') : '0'})
       AND (${tagConditions})
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
  
  if (!result.ok || !result.data) return [];
  return result.data.map(img => ({ ...img, _rec_reason: 'cold_start' }));
}

/**
 * 获取用户偏好的 Top N 标签
 */
function getTopPreferences(userPrefs, topN = 10) {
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
 * 计算图片与用户偏好的匹配分数
 */
function calculatePreferenceScore(topTags, imgTags) {
  let score = 0;
  let matchCount = 0;
  
  for (const tag of topTags) {
    const imgWeight = imgTags[tag.code] || 0;
    if (imgWeight > 0) {
      score += tag.weight * imgWeight;
      matchCount++;
    }
  }
  
  return matchCount > 0 ? score / matchCount : 0;
}

/**
 * 打乱数组顺序（Fisher-Yates 算法）
 */
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export { STRATEGY_WEIGHTS, POPULAR_TAGS };
