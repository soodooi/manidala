/**
 * ManiDala 推荐系统 - 向量引擎
 * 
 * 图片推荐全部使用 Vectorize 向量搜索
 * - 相似图片: 以图搜图
 * - 文字搜图: 文本向量
 * - 个性化推荐: 用户偏好向量
 * - 热门推荐: 随机采样 + 热度加权
 */

// ============================================
// 1. 向量搜索核心
// ============================================

/**
 * 以图搜图 - 根据图片 ID 查找相似图片
 */
export async function searchSimilarImages(env, imageId, limit = 20, filter = {}) {
  const { DB: db, VECTORIZE: vectorize } = env;
  
  // 1. 获取参考图片的向量 ID (spu_code)
  const imgResult = await db.prepare(
    'SELECT spu_code FROM images WHERE id = ?'
  ).bind(imageId).first();
  
  if (!imgResult?.spu_code) {
    return { ok: false, error: 'Image not found or no vector' };
  }
  
  // 2. 先获取参考图片的向量
  const vectorData = await vectorize.getByIds([imgResult.spu_code]);
  if (!vectorData?.length || !vectorData[0]?.values) {
    return { ok: false, error: 'Vector not found for this image' };
  }
  
  // 3. 使用向量搜索相似图片
  const queryResult = await vectorize.query(vectorData[0].values, {
    topK: limit + 10, // 多取一些用于过滤
    returnMetadata: true
  });
  
  if (!queryResult?.matches?.length) {
    return { ok: true, data: [] };
  }
  
  // 4. 过滤掉自己，获取图片详情
  const spuCodes = queryResult.matches
    .filter(m => m.id !== imgResult.spu_code)
    .slice(0, limit)
    .map(m => m.id);
  
  const images = await getImagesBySpuCodes(db, spuCodes);
  
  // 5. 附加相似度分数
  const scoreMap = new Map(queryResult.matches.map(m => [m.id, m.score]));
  const results = images.map(img => ({
    ...img,
    similarity: scoreMap.get(img.spu_code) || 0,
    _rec_reason: 'vector_similar'
  }));
  
  return { ok: true, data: results };
}

/**
 * 文字搜图 - 根据文本查找图片
 */
export async function searchImagesByText(env, query, limit = 20, filter = {}) {
  const { AI: ai, VECTORIZE: vectorize, DB: db } = env;
  
  // 1. 文本转向量
  const embedding = await textToVector(ai, query);
  if (!embedding) {
    return { ok: false, error: 'Failed to generate text embedding' };
  }
  
  // 2. 向量搜索
  const queryResult = await vectorize.query(embedding, {
    topK: limit + 5,
    returnMetadata: true,
    filter: buildVectorFilter(filter)
  });
  
  if (!queryResult?.matches?.length) {
    return { ok: true, data: [], query };
  }
  
  // 3. 获取图片详情
  const spuCodes = queryResult.matches.slice(0, limit).map(m => m.id);
  const images = await getImagesBySpuCodes(db, spuCodes);
  
  // 4. 附加相似度分数
  const scoreMap = new Map(queryResult.matches.map(m => [m.id, m.score]));
  const results = images.map(img => ({
    ...img,
    similarity: scoreMap.get(img.spu_code) || 0,
    _rec_reason: 'text_search'
  }));
  
  return { ok: true, data: results, query };
}

/**
 * 以图搜图 - 根据图片 URL 查找相似图片
 */
export async function searchImagesByImage(env, imageUrl, limit = 20, filter = {}) {
  const { AI: ai, VECTORIZE: vectorize, DB: db } = env;
  
  // 1. 图片转向量
  const embedding = await imageToVector(ai, imageUrl);
  if (!embedding) {
    return { ok: false, error: 'Failed to generate image embedding' };
  }
  
  // 2. 向量搜索
  const queryResult = await vectorize.query(embedding, {
    topK: limit + 5,
    returnMetadata: true,
    filter: buildVectorFilter(filter)
  });
  
  if (!queryResult?.matches?.length) {
    return { ok: true, data: [] };
  }
  
  // 3. 获取图片详情
  const spuCodes = queryResult.matches.slice(0, limit).map(m => m.id);
  const images = await getImagesBySpuCodes(db, spuCodes);
  
  // 4. 附加相似度分数
  const scoreMap = new Map(queryResult.matches.map(m => [m.id, m.score]));
  const results = images.map(img => ({
    ...img,
    similarity: scoreMap.get(img.spu_code) || 0,
    _rec_reason: 'image_search'
  }));
  
  return { ok: true, data: results };
}

// ============================================
// 2. 个性化推荐
// ============================================

/**
 * 个性化图片推荐 - 基于用户偏好向量
 */
export async function getPersonalizedImages(env, sessionId, limit = 20) {
  const { DB: db, VECTORIZE: vectorize, AI: ai } = env;
  
  // 1. 获取用户偏好
  let prefs = null;
  try {
    const result = await db.prepare(
      'SELECT tag_taxonomy, tag_style FROM user_preferences WHERE session_id = ?'
    ).bind(sessionId).first();
    prefs = result;
  } catch (e) {
    // 表可能不存在，忽略
  }
  
  if (!prefs) {
    // 冷启动：返回热门
    return await getTrendingImages(env, limit);
  }
  
  // 2. 构建偏好文本
  const prefText = buildPreferenceText(prefs);
  if (!prefText) {
    return await getTrendingImages(env, limit);
  }
  
  // 3. 偏好文本转向量
  const embedding = await textToVector(ai, prefText);
  if (!embedding) {
    return await getTrendingImages(env, limit);
  }
  
  // 4. 向量搜索
  const queryResult = await vectorize.query(embedding, {
    topK: limit + 10,
    returnMetadata: true
  });
  
  if (!queryResult?.matches?.length) {
    return await getTrendingImages(env, limit);
  }
  
  // 5. 获取图片详情
  const spuCodes = queryResult.matches.slice(0, limit).map(m => m.id);
  const images = await getImagesBySpuCodes(db, spuCodes);
  
  return {
    ok: true,
    data: images.map(img => ({ ...img, _rec_reason: 'personalized' }))
  };
}

/**
 * 构建偏好文本（用于向量化）
 */
function buildPreferenceText(prefs) {
  const tags = [];
  
  try {
    const taxonomy = JSON.parse(prefs.tag_taxonomy || '{}');
    const style = JSON.parse(prefs.tag_style || '{}');
    
    // 取 Top 5 标签
    const allTags = [
      ...Object.entries(taxonomy).map(([k, v]) => ({ tag: k, weight: v })),
      ...Object.entries(style).map(([k, v]) => ({ tag: k, weight: v }))
    ];
    
    allTags.sort((a, b) => b.weight - a.weight);
    
    for (const { tag } of allTags.slice(0, 5)) {
      tags.push(tag.replace(/-/g, ' '));
    }
  } catch (e) {}
  
  return tags.length > 0 ? tags.join(', ') : null;
}

// ============================================
// 3. 热门/随机推荐
// ============================================

/**
 * 热门图片推荐 - 从榜单获取
 */
export async function getTrendingImages(env, limit = 20, listType = 'images_weekly') {
  const { DB: db } = env;
  
  // 从预计算榜单获取
  const list = await db.prepare(
    'SELECT item_ids FROM trending_lists WHERE list_type = ?'
  ).bind(listType).first();
  
  if (list?.item_ids) {
    try {
      const ids = JSON.parse(list.item_ids).slice(0, limit);
      const images = await getImagesByIds(db, ids);
      return {
        ok: true,
        data: images.map(img => ({ ...img, _rec_reason: 'trending' }))
      };
    } catch (e) {}
  }
  
  // 回退：直接查询
  const result = await db.prepare(
    `SELECT i.* FROM images i
     LEFT JOIN image_stats s ON i.id = s.image_id
     WHERE i.ai_status = 'completed' AND i.status = 'active'
     ORDER BY COALESCE(s.trending_score, 0) DESC, i.created_at DESC
     LIMIT ?`
  ).bind(limit).all();
  
  return {
    ok: true,
    data: (result.results || []).map(img => ({ ...img, _rec_reason: 'trending' }))
  };
}

/**
 * 最新图片
 */
export async function getNewImages(env, limit = 20) {
  const { DB: db } = env;
  
  const result = await db.prepare(
    `SELECT * FROM images 
     WHERE ai_status = 'completed' AND status = 'active'
     ORDER BY created_at DESC
     LIMIT ?`
  ).bind(limit).all();
  
  return {
    ok: true,
    data: (result.results || []).map(img => ({ ...img, _rec_reason: 'new' }))
  };
}

/**
 * 随机探索
 */
export async function getRandomImages(env, limit = 20) {
  const { DB: db } = env;
  
  const result = await db.prepare(
    `SELECT * FROM images 
     WHERE ai_status = 'completed' AND status = 'active'
     ORDER BY RANDOM()
     LIMIT ?`
  ).bind(limit).all();
  
  return {
    ok: true,
    data: (result.results || []).map(img => ({ ...img, _rec_reason: 'explore' }))
  };
}

// ============================================
// 4. 混合推荐
// ============================================

/**
 * 混合图片推荐
 * 策略: 个性化 40% + 热门 30% + 最新 20% + 随机 10%
 */
export async function getMixedImageRecommendations(env, sessionId, limit = 20, context = {}) {
  const counts = {
    personalized: Math.ceil(limit * 0.4),
    trending: Math.ceil(limit * 0.3),
    new: Math.ceil(limit * 0.2),
    random: Math.ceil(limit * 0.1)
  };
  
  // 并行获取各类推荐
  const [personalized, trending, newImages, random] = await Promise.all([
    context.currentImageId
      ? searchSimilarImages(env, context.currentImageId, counts.personalized)
      : getPersonalizedImages(env, sessionId, counts.personalized),
    getTrendingImages(env, counts.trending),
    getNewImages(env, counts.new),
    getRandomImages(env, counts.random)
  ]);
  
  // 合并去重
  const seen = new Set(context.excludeIds || []);
  const results = [];
  
  const addResults = (items) => {
    for (const item of (items.data || [])) {
      if (!seen.has(item.id) && results.length < limit) {
        seen.add(item.id);
        results.push(item);
      }
    }
  };
  
  addResults(personalized);
  addResults(trending);
  addResults(newImages);
  addResults(random);
  
  // 打乱顺序
  return {
    ok: true,
    data: shuffleArray(results).slice(0, limit)
  };
}

// ============================================
// 5. 工具函数
// ============================================

/**
 * 文本转向量
 */
async function textToVector(ai, text) {
  try {
    const result = await ai.run('@cf/baai/bge-base-en-v1.5', {
      text: [text]
    });
    return result?.data?.[0];
  } catch (e) {
    console.error('Text to vector error:', e);
    return null;
  }
}

/**
 * 图片转向量 - 使用 LLaVA 生成描述 + BGE 编码
 * 注意：CLIP 模型已从 Cloudflare Workers AI 移除
 */
async function imageToVector(ai, imageUrl) {
  try {
    // 1. 使用 LLaVA 生成图片描述
    let description = 'mandala art pattern';
    try {
      const vlmResult = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: imageUrl,
        prompt: 'Describe this image briefly for search. Include: subject, style, colors, mood.',
        max_tokens: 100
      });
      const vlmDesc = vlmResult?.description || vlmResult?.response || '';
      if (vlmDesc && vlmDesc.length > 10) {
        description = vlmDesc;
      }
    } catch (e) {
      console.warn('LLaVA failed, using default description');
    }
    
    // 2. 使用 BGE 编码描述文本
    const result = await ai.run('@cf/baai/bge-base-en-v1.5', {
      text: [description]
    });
    
    return result?.data?.[0];
  } catch (e) {
    console.error('Image to vector error:', e);
    return null;
  }
}

/**
 * 构建向量过滤条件
 */
function buildVectorFilter(filter) {
  const conditions = {};
  
  if (filter.artist_id) {
    conditions.artist_id = { $eq: filter.artist_id };
  }
  if (filter.style) {
    conditions.style = { $eq: filter.style };
  }
  if (filter.status) {
    conditions.status = { $eq: filter.status };
  }
  
  return Object.keys(conditions).length > 0 ? conditions : undefined;
}

/**
 * 根据 SPU 编码批量获取图片
 */
async function getImagesBySpuCodes(db, spuCodes) {
  if (spuCodes.length === 0) return [];
  
  const placeholders = spuCodes.map(() => '?').join(',');
  const result = await db.prepare(
    `SELECT * FROM images WHERE spu_code IN (${placeholders}) AND status = 'active'`
  ).bind(...spuCodes).all();
  
  // 保持原始排序
  const map = new Map((result.results || []).map(img => [img.spu_code, img]));
  return spuCodes.map(code => map.get(code)).filter(Boolean);
}

/**
 * 根据 ID 批量获取图片
 */
async function getImagesByIds(db, ids) {
  if (ids.length === 0) return [];
  
  const placeholders = ids.map(() => '?').join(',');
  const result = await db.prepare(
    `SELECT * FROM images WHERE id IN (${placeholders})`
  ).bind(...ids).all();
  
  const map = new Map((result.results || []).map(img => [img.id, img]));
  return ids.map(id => map.get(id)).filter(Boolean);
}

/**
 * 打乱数组
 */
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default {
  searchSimilarImages,
  searchImagesByText,
  searchImagesByImage,
  getPersonalizedImages,
  getTrendingImages,
  getNewImages,
  getRandomImages,
  getMixedImageRecommendations
};
