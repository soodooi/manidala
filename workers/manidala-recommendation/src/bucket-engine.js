/**
 * ManiDala 推荐系统 - 预计算桶引擎
 * 
 * 核心思路: 预先分桶 + 预排序，查询时 O(1) 获取
 */

// ============================================
// 1. 桶更新（写入时触发）
// ============================================

/**
 * 图片创建/更新时，更新相关桶
 */
export async function onImageUpsert(db, image) {
  const tags = parseImageTags(image.ai_tags);
  
  // 1. 更新标签桶
  if (tags) {
    await updateTagBuckets(db, image.id, tags);
  }
  
  // 2. 更新用户桶 (artist_id 实际上是 accounts.id)
  if (image.artist_id && image.artist_id !== 'anonymous') {
    const userId = parseInt(image.artist_id) || null;
    if (userId) {
      await updateUserBucket(db, userId, image);
    }
  }
  
  // 3. 更新 SPU 桶
  if (image.spu_code) {
    await updateSpuBucket(db, image);
  }
  
  // 4. 更新实体标签关联表
  if (tags) {
    await updateEntityTags(db, 'image', image.id, tags);
  }
}

/**
 * 更新 SPU 桶
 */
async function updateSpuBucket(db, image) {
  const now = new Date().toISOString();
  const spuCode = image.spu_code;
  
  // 提取 SPU 前缀 (MND-2601)
  const spuPrefix = spuCode.split('-').slice(0, 2).join('-');
  
  // 获取现有桶
  const bucket = await db.get(
    'SELECT * FROM spu_buckets WHERE spu_code = ?',
    [spuCode]
  );
  
  let data = {
    image_ids: [],
    style_tags: {}
  };
  
  if (bucket.ok && bucket.data) {
    try {
      data.image_ids = JSON.parse(bucket.data.image_ids || '[]');
      data.style_tags = JSON.parse(bucket.data.style_tags || '{}');
    } catch (e) {}
  }
  
  // 添加图片
  if (!data.image_ids.includes(image.id)) {
    data.image_ids.unshift(image.id);
  }
  
  // 更新风格标签
  const tags = parseImageTags(image.ai_tags);
  if (tags) {
    for (const category of ['taxonomy', 'style']) {
      for (const tag of (tags[category] || [])) {
        const code = tag.code || tag.label;
        data.style_tags[code] = (data.style_tags[code] || 0) + 1;
      }
    }
  }
  
  // 写入
  await db.query(
    `INSERT OR REPLACE INTO spu_buckets 
     (spu_code, spu_prefix, image_ids, image_count, primary_image_id, 
      artist_id, style_tags, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      spuCode,
      spuPrefix,
      JSON.stringify(data.image_ids),
      data.image_ids.length,
      data.image_ids[0] || null,
      image.artist_id,
      JSON.stringify(data.style_tags),
      bucket.data?.created_at || now,
      now
    ]
  );
}

/**
 * 更新标签桶
 */
async function updateTagBuckets(db, imageId, tags) {
  for (const category of ['taxonomy', 'style', 'color', 'mood']) {
    for (const tag of (tags[category] || [])) {
      await updateSingleTagBucket(db, tag.code || tag.label, category, imageId, tag.score || 0.5);
    }
  }
}

/**
 * 更新单个标签桶
 */
async function updateSingleTagBucket(db, tagCode, category, imageId, score) {
  const now = new Date().toISOString();
  
  // 获取现有桶
  const bucket = await db.get(
    'SELECT image_ids, scores FROM tag_buckets WHERE tag_code = ?',
    [tagCode]
  );
  
  let imageIds = [];
  let scores = {};
  
  if (bucket.ok && bucket.data) {
    try {
      imageIds = JSON.parse(bucket.data.image_ids || '[]');
      scores = JSON.parse(bucket.data.scores || '{}');
    } catch (e) {}
  }
  
  // 添加/更新
  if (!imageIds.includes(imageId)) {
    imageIds.push(imageId);
  }
  scores[imageId] = score;
  
  // 按分数排序
  imageIds.sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
  
  // 限制桶大小
  const MAX_BUCKET_SIZE = 1000;
  if (imageIds.length > MAX_BUCKET_SIZE) {
    const removed = imageIds.slice(MAX_BUCKET_SIZE);
    imageIds = imageIds.slice(0, MAX_BUCKET_SIZE);
    for (const id of removed) {
      delete scores[id];
    }
  }
  
  // 写入
  await db.query(
    `INSERT OR REPLACE INTO tag_buckets 
     (tag_code, tag_category, image_ids, scores, image_count, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [tagCode, category, JSON.stringify(imageIds), JSON.stringify(scores), imageIds.length, now]
  );
}

/**
 * 更新用户桶 (统一模型：艺术家、设计师都是用户)
 */
async function updateUserBucket(db, userId, image) {
  const now = new Date().toISOString();
  
  // 获取现有桶
  const bucket = await db.get(
    'SELECT * FROM user_buckets WHERE user_id = ?',
    [userId]
  );
  
  let data = {
    image_ids: [],
    spu_codes: [],
    style_tags: {},
    featured_image_ids: [],
    total_score: 0
  };
  
  if (bucket.ok && bucket.data) {
    try {
      data.image_ids = JSON.parse(bucket.data.image_ids || '[]');
      data.spu_codes = JSON.parse(bucket.data.spu_codes || '[]');
      data.style_tags = JSON.parse(bucket.data.style_tags || '{}');
      data.featured_image_ids = JSON.parse(bucket.data.featured_image_ids || '[]');
      data.total_score = bucket.data.total_score || 0;
    } catch (e) {}
  }
  
  // 添加图片
  if (!data.image_ids.includes(image.id)) {
    data.image_ids.unshift(image.id);
  }
  
  // 添加 SPU
  if (image.spu_code && !data.spu_codes.includes(image.spu_code)) {
    data.spu_codes.unshift(image.spu_code);
  }
  
  // 更新风格标签统计
  const tags = parseImageTags(image.ai_tags);
  if (tags) {
    for (const category of ['taxonomy', 'style']) {
      for (const tag of (tags[category] || [])) {
        const code = tag.code || tag.label;
        data.style_tags[code] = (data.style_tags[code] || 0) + 1;
      }
    }
  }
  
  // 更新代表作（取前 6 张）
  data.featured_image_ids = data.image_ids.slice(0, 6);
  
  // 计算主要风格
  const primaryStyle = Object.entries(data.style_tags)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  
  // 限制桶大小
  if (data.image_ids.length > 500) {
    data.image_ids = data.image_ids.slice(0, 500);
  }
  if (data.spu_codes.length > 200) {
    data.spu_codes = data.spu_codes.slice(0, 200);
  }
  
  // 获取用户基础信息（如果是新桶）
  let userInfo = {};
  if (!bucket.data) {
    const account = await db.get(
      'SELECT username, email, avatar, bio, role FROM accounts WHERE id = ?',
      [userId]
    );
    if (account.ok && account.data) {
      userInfo = account.data;
    }
  }
  
  // 写入
  await db.query(
    `INSERT OR REPLACE INTO user_buckets 
     (user_id, username, email, avatar, bio, role,
      image_ids, image_count, spu_codes, spu_count,
      style_tags, primary_style, featured_image_ids,
      total_score, last_upload_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      userInfo.username || bucket.data?.username,
      userInfo.email || bucket.data?.email,
      userInfo.avatar || bucket.data?.avatar,
      userInfo.bio || bucket.data?.bio,
      userInfo.role || bucket.data?.role || 'artist',
      JSON.stringify(data.image_ids),
      data.image_ids.length,
      JSON.stringify(data.spu_codes),
      data.spu_codes.length,
      JSON.stringify(data.style_tags),
      primaryStyle,
      JSON.stringify(data.featured_image_ids),
      data.total_score,
      now,
      now
    ]
  );
}

/**
 * 更新实体标签关联表
 */
async function updateEntityTags(db, entityType, entityId, tags) {
  const now = new Date().toISOString();
  
  // 删除旧标签
  await db.query(
    'DELETE FROM entity_tags WHERE entity_type = ? AND entity_id = ?',
    [entityType, entityId]
  );
  
  // 插入新标签
  for (const category of ['taxonomy', 'style', 'color', 'mood']) {
    for (const tag of (tags[category] || [])) {
      const code = tag.code || tag.label;
      const score = tag.score || 0.5;
      
      await db.query(
        `INSERT INTO entity_tags (entity_type, entity_id, tag_code, tag_category, score, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [entityType, entityId, code, category, score, now]
      );
    }
  }
}

// ============================================
// 2. 桶查询（O(1) 获取）
// ============================================

/**
 * 从标签桶获取图片
 */
export async function getImagesByTag(db, tagCode, limit = 20, offset = 0) {
  // 1. 查桶 O(1)
  const bucket = await db.get(
    'SELECT image_ids FROM tag_buckets WHERE tag_code = ?',
    [tagCode]
  );
  
  if (!bucket.ok || !bucket.data) return [];
  
  // 2. 切片
  let ids;
  try {
    ids = JSON.parse(bucket.data.image_ids || '[]');
  } catch (e) {
    return [];
  }
  
  const targetIds = ids.slice(offset, offset + limit);
  if (targetIds.length === 0) return [];
  
  // 3. 批量获取详情
  return await batchGetImages(db, targetIds);
}

/**
 * 从用户桶获取图片
 */
export async function getImagesByUser(db, userId, limit = 20, offset = 0) {
  const bucket = await db.get(
    'SELECT image_ids FROM user_buckets WHERE user_id = ?',
    [userId]
  );
  
  if (!bucket.ok || !bucket.data) return [];
  
  let ids;
  try {
    ids = JSON.parse(bucket.data.image_ids || '[]');
  } catch (e) {
    return [];
  }
  
  const targetIds = ids.slice(offset, offset + limit);
  if (targetIds.length === 0) return [];
  
  return await batchGetImages(db, targetIds);
}

/**
 * 获取热门用户（艺术家/设计师）
 */
export async function getHotUsers(db, role = null, limit = 20) {
  // 从榜单获取
  const listType = role === 'artist' ? 'artists_hot' : 'users_hot';
  const list = await db.get(
    'SELECT item_ids FROM trending_lists WHERE list_type = ?',
    [listType]
  );
  
  if (list.ok && list.data) {
    try {
      const ids = JSON.parse(list.data.item_ids || '[]').slice(0, limit);
      return await batchGetUsers(db, ids);
    } catch (e) {}
  }
  
  // 回退：直接查询
  let sql = `SELECT * FROM user_buckets WHERE image_count > 0`;
  const params = [];
  
  if (role) {
    sql += ` AND role = ?`;
    params.push(role);
  }
  
  sql += ` ORDER BY total_score DESC LIMIT ?`;
  params.push(limit);
  
  const result = await db.query(sql, params);
  return result.data || [];
}

// 兼容旧 API
export const getHotArtists = (db, limit) => getHotUsers(db, 'artist', limit);

/**
 * 获取热门图片
 */
export async function getTrendingImages(db, listType = 'images_weekly', limit = 20) {
  const list = await db.get(
    'SELECT item_ids FROM trending_lists WHERE list_type = ?',
    [listType]
  );
  
  if (!list.ok || !list.data) {
    // 回退
    return await getFallbackTrending(db, limit);
  }
  
  let ids;
  try {
    ids = JSON.parse(list.data.item_ids || '[]').slice(0, limit);
  } catch (e) {
    return await getFallbackTrending(db, limit);
  }
  
  if (ids.length === 0) {
    return await getFallbackTrending(db, limit);
  }
  
  return await batchGetImages(db, ids);
}

/**
 * 回退热门查询
 */
async function getFallbackTrending(db, limit) {
  const result = await db.query(
    `SELECT i.* FROM images i
     LEFT JOIN image_stats s ON i.id = s.image_id
     WHERE i.ai_status = 'completed'
     ORDER BY COALESCE(s.trending_score, 0) DESC, i.created_at DESC
     LIMIT ?`,
    [limit]
  );
  return result.data || [];
}

/**
 * 批量获取图片详情
 */
async function batchGetImages(db, ids) {
  if (ids.length === 0) return [];
  
  const placeholders = ids.map(() => '?').join(',');
  const result = await db.query(
    `SELECT * FROM images WHERE id IN (${placeholders})`,
    ids
  );
  
  // 保持原始排序
  const map = new Map((result.data || []).map(img => [img.id, img]));
  return ids.map(id => map.get(id)).filter(Boolean);
}

/**
 * 批量获取用户详情
 */
async function batchGetUsers(db, ids) {
  if (ids.length === 0) return [];
  
  const placeholders = ids.map(() => '?').join(',');
  const result = await db.query(
    `SELECT * FROM user_buckets WHERE user_id IN (${placeholders})`,
    ids
  );
  
  const map = new Map((result.data || []).map(u => [u.user_id, u]));
  return ids.map(id => map.get(id)).filter(Boolean);
}

/**
 * 从 SPU 桶获取图片
 */
export async function getImagesBySpu(db, spuCode, limit = 20) {
  const bucket = await db.get(
    'SELECT image_ids FROM spu_buckets WHERE spu_code = ?',
    [spuCode]
  );
  
  if (!bucket.ok || !bucket.data) return [];
  
  let ids;
  try {
    ids = JSON.parse(bucket.data.image_ids || '[]');
  } catch (e) {
    return [];
  }
  
  const targetIds = ids.slice(0, limit);
  if (targetIds.length === 0) return [];
  
  return await batchGetImages(db, targetIds);
}

// ============================================
// 3. 混合推荐（并行 O(1)）
// ============================================

/**
 * 高性能混合推荐
 */
export async function getMixedRecommendations(db, userPrefs, limit = 20) {
  // 获取用户偏好标签
  const topTags = getTopPreferences(userPrefs, 3);
  const isColdStart = topTags.length === 0;
  
  // 并行查询
  const queries = [
    // 热门
    getTrendingImages(db, 'images_weekly', Math.ceil(limit * 0.3)),
    // 最新
    getTrendingImages(db, 'images_new', Math.ceil(limit * 0.2))
  ];
  
  // 个性化（如果有偏好）
  if (!isColdStart) {
    for (const tag of topTags) {
      queries.push(getImagesByTag(db, tag.code, Math.ceil(limit * 0.2)));
    }
  }
  
  const results = await Promise.all(queries);
  
  // 合并去重
  const seen = new Set();
  const merged = [];
  
  // 交替添加
  const maxLen = Math.max(...results.map(r => r.length));
  for (let i = 0; i < maxLen && merged.length < limit; i++) {
    for (const arr of results) {
      if (arr[i] && !seen.has(arr[i].id) && merged.length < limit) {
        seen.add(arr[i].id);
        merged.push(arr[i]);
      }
    }
  }
  
  return shuffleArray(merged);
}

// ============================================
// 4. 定时更新任务
// ============================================

/**
 * 更新热门排行榜（每小时执行）
 */
export async function updateTrendingLists(db) {
  const now = new Date();
  const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  
  // 1. 小时热门
  await updateList(db, 'images_hourly', `
    SELECT i.id, COALESCE(s.trending_score, 0) as score
    FROM images i
    LEFT JOIN image_stats s ON i.id = s.image_id
    WHERE i.ai_status = 'completed' AND i.created_at > '${hourAgo}'
    ORDER BY score DESC LIMIT 100
  `);
  
  // 2. 今日热门
  await updateList(db, 'images_daily', `
    SELECT i.id, COALESCE(s.trending_score, 0) as score
    FROM images i
    LEFT JOIN image_stats s ON i.id = s.image_id
    WHERE i.ai_status = 'completed' AND i.created_at > '${dayAgo}'
    ORDER BY score DESC LIMIT 200
  `);
  
  // 3. 本周热门
  await updateList(db, 'images_weekly', `
    SELECT i.id, COALESCE(s.trending_score, 0) as score
    FROM images i
    LEFT JOIN image_stats s ON i.id = s.image_id
    WHERE i.ai_status = 'completed' AND i.created_at > '${weekAgo}'
    ORDER BY score DESC LIMIT 500
  `);
  
  // 4. 最新图片
  await updateList(db, 'images_new', `
    SELECT id, created_at as score
    FROM images
    WHERE ai_status = 'completed'
    ORDER BY created_at DESC LIMIT 200
  `);
  
  // 5. 热门用户（艺术家）
  await updateList(db, 'artists_hot', `
    SELECT user_id as id, total_score as score
    FROM user_buckets
    WHERE image_count > 0 AND (role = 'artist' OR role IS NULL)
    ORDER BY total_score DESC LIMIT 100
  `);
  
  // 6. 活跃用户（最近上传）
  await updateList(db, 'users_active', `
    SELECT user_id as id, last_upload_at as score
    FROM user_buckets
    WHERE image_count > 0
    ORDER BY last_upload_at DESC LIMIT 100
  `);
  
  // 7. 热门 SPU
  await updateList(db, 'spus_hot', `
    SELECT spu_code as id, total_views as score
    FROM spu_buckets
    WHERE image_count > 0
    ORDER BY total_views DESC LIMIT 100
  `);
  
  console.log('[Bucket] Trending lists updated');
}

async function updateList(db, listType, sql) {
  const result = await db.query(sql, []);
  const items = result.data || [];
  
  await db.query(
    `INSERT OR REPLACE INTO trending_lists (list_type, item_ids, scores, item_count, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      listType,
      JSON.stringify(items.map(i => i.id)),
      JSON.stringify(items.map(i => i.score)),
      items.length,
      new Date().toISOString()
    ]
  );
}

// ============================================
// 5. 初始化（一次性）
// ============================================

/**
 * 初始化所有桶（首次部署时执行）
 */
export async function initializeBuckets(db) {
  console.log('[Bucket] Starting initialization...');
  
  // 1. 获取所有已完成的图片
  const images = await db.query(
    'SELECT * FROM images WHERE ai_status = ?',
    ['completed']
  );
  
  if (!images.data) {
    console.log('[Bucket] No images found');
    return;
  }
  
  console.log(`[Bucket] Processing ${images.data.length} images...`);
  
  // 2. 逐个处理
  let count = 0;
  for (const image of images.data) {
    await onImageUpsert(db, image);
    count++;
    if (count % 100 === 0) {
      console.log(`[Bucket] Processed ${count}/${images.data.length}`);
    }
  }
  
  // 3. 更新排行榜
  await updateTrendingLists(db);
  
  console.log('[Bucket] Initialization complete');
}

// ============================================
// 工具函数
// ============================================

function parseImageTags(tagsField) {
  if (!tagsField) return null;
  if (typeof tagsField === 'object') return tagsField;
  try {
    return JSON.parse(tagsField);
  } catch {
    return null;
  }
}

function getTopPreferences(userPrefs, topN = 3) {
  if (!userPrefs) return [];
  
  const allTags = [];
  for (const [category, tags] of Object.entries(userPrefs)) {
    if (typeof tags !== 'object') continue;
    for (const [code, weight] of Object.entries(tags)) {
      allTags.push({ code, weight, category });
    }
  }
  
  return allTags.sort((a, b) => b.weight - a.weight).slice(0, topN);
}

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
