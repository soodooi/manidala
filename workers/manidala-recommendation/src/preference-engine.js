/**
 * ManiDala 推荐系统 - 用户偏好学习引擎
 * 负责解析 ai_tags JSON 字段并计算用户偏好权重
 */

// 行为权重配置
const BEHAVIOR_WEIGHTS = {
  view: 1,
  click: 2,
  like: 5,
  download: 8,
  add_to_cart: 6,
  purchase: 10,
  use_in_design: 4
};

// 标签分类映射（对应 Image 系统的 ai_tags 结构）
const TAG_CATEGORIES = ['taxonomy', 'style', 'color', 'mood'];

// 允许的标签白名单（防止 SQL 注入）
const VALID_TAG_CODES = new Set([
  'mandala', 'geometric', 'nature', 'floral', 'abstract', 'watercolor',
  'line-art', ' Zentangle', 'coloring-book', 'black-white', 'peaceful',
  'energetic', 'calm', 'modern', 'vintage', 'minimalist', 'decorative',
  'symmetrical', 'asymmetrical', 'bold', 'delicate', 'bright', 'dark',
  'warm', 'cool', 'pastel', 'vibrant', 'monochrome', 'polychrome'
]);

/**
 * 验证标签代码是否安全
 */
function isValidTagCode(code) {
  if (!code || typeof code !== 'string') return false;
  // 只允许字母、数字、下划线、连字符
  return /^[a-zA-Z0-9_-]+$/.test(code) && VALID_TAG_CODES.has(code);
}

/**
 * 解析 Image 系统的 ai_tags JSON 字段
 * @param {string|object} tagsField - ai_tags 字段（可能是 JSON 字符串或对象）
 * @returns {object} 解析后的标签结构
 */
export function parseImageTags(tagsField) {
  if (!tagsField) return null;
  if (typeof tagsField === 'object') return tagsField;
  try {
    return JSON.parse(tagsField);
  } catch {
    return null;
  }
}

/**
 * 从标签对象中提取所有标签及分数
 * @param {object} tags - 解析后的 ai_tags
 * @returns {object} 展平的标签映射 { "mandala": 0.92, "line-art": 0.88 }
 */
export function flattenTags(tags) {
  if (!tags) return {};
  const flattened = {};
  for (const category of TAG_CATEGORIES) {
    const items = tags[category] || [];
    for (const item of items) {
      flattened[item.code || item.label] = item.score || 0.5;
    }
  }
  return flattened;
}

/**
 * 获取或创建用户会话
 * @param {object} db - D1 数据库实例
 * @param {string} sessionId - 会话 ID
 */
export async function getOrCreateSession(db, sessionId) {
  const now = new Date().toISOString();
  
  // 尝试获取现有会话
  const existing = await db.get(
    'SELECT * FROM user_sessions WHERE session_id = ?',
    [sessionId]
  );
  
  if (existing.ok && existing.data) {
    // 更新访问次数和最后活跃时间
    await db.query(
      'UPDATE user_sessions SET visit_count = visit_count + 1, last_seen_at = ? WHERE session_id = ?',
      [now, sessionId]
    );
    return { ...existing.data, isNew: false };
  }
  
  // 创建新会话
  await db.query(
    'INSERT INTO user_sessions (session_id, visit_count, first_seen_at, last_seen_at) VALUES (?, 1, ?, ?)',
    [sessionId, now, now]
  );
  
  return { session_id: sessionId, visit_count: 1, isNew: true };
}

/**
 * 记录用户行为并更新偏好
 * @param {object} db - D1 数据库实例
 * @param {object} params - 行为参数
 */
export async function trackBehavior(db, params) {
  const { sessionId, action, targetType, targetId, metadata, imageTags } = params;
  const now = new Date().toISOString();
  const weight = BEHAVIOR_WEIGHTS[action] || 1;
  
  // 1. 记录行为
  await db.query(
    `INSERT INTO user_behaviors (session_id, action, target_type, target_id, weight, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [sessionId, action, targetType, targetId, weight, metadata ? JSON.stringify(metadata) : null, now]
  );
  
  // 2. 如果有图片标签，更新用户偏好
  if (imageTags) {
    await updatePreferences(db, sessionId, imageTags, weight);
  }
  
  // 3. 更新图片统计（如果是图片相关行为）
  if (targetType === 'image' && targetId) {
    await updateImageStats(db, targetId, action);
  }
  
  return { ok: true };
}

/**
 * 更新用户偏好权重
 * @param {object} db - D1 数据库实例
 * @param {string} sessionId - 会话 ID
 * @param {object} imageTags - 图片的 ai_tags
 * @param {number} behaviorWeight - 行为权重
 */
async function updatePreferences(db, sessionId, imageTags, behaviorWeight) {
  const parsedTags = parseImageTags(imageTags);
  if (!parsedTags) return;
  
  // 获取现有偏好
  const existing = await db.get(
    'SELECT * FROM user_preferences WHERE session_id = ?',
    [sessionId]
  );
  
  const now = new Date().toISOString();
  const newPrefs = {};
  
  // 初始化各分类偏好
  for (const category of TAG_CATEGORIES) {
    let existingPrefs = {};
    
    if (existing.ok && existing.data) {
      const field = `tag_${category}`;
      const fieldValue = existing.data[field];
      if (fieldValue) {
        try { existingPrefs = JSON.parse(fieldValue); } catch {}
      }
    }
    
    // 更新偏好 - 添加安全验证
    const items = parsedTags[category] || [];
    for (const item of items) {
      const tagCode = item.code || item.label;
      // 安全验证：只处理白名单内的标签
      if (!isValidTagCode(tagCode)) continue;
      const tagScore = item.score || 0.5;
      // 累加权重：标签分数 * 行为权重 * 时间衰减
      const currentWeight = existingPrefs[tagCode] || 0;
      const daysSinceUpdate = existing.data?.last_updated 
        ? (Date.now() - new Date(existing.data.last_updated).getTime()) / (1000 * 60 * 60 * 24) 
        : 0;
      const decayFactor = Math.max(0.5, 1 - daysSinceUpdate * 0.01); // 每天衰减 1%
      existingPrefs[tagCode] = Math.min(currentWeight + tagScore * behaviorWeight * 0.1 * decayFactor, 1.0);
    }
    
    newPrefs[category] = existingPrefs;
  }
  
  // 保存或更新偏好
  if (existing.ok && existing.data) {
    await db.query(
      `UPDATE user_preferences SET tag_taxonomy = ?, tag_style = ?, tag_color = ?, tag_mood = ?, last_updated = ? WHERE session_id = ?`,
      [JSON.stringify(newPrefs.taxonomy), JSON.stringify(newPrefs.style), JSON.stringify(newPrefs.color), JSON.stringify(newPrefs.mood), now, sessionId]
    );
  } else {
    await db.query(
      `INSERT INTO user_preferences (session_id, tag_taxonomy, tag_style, tag_color, tag_mood, last_updated) VALUES (?, ?, ?, ?, ?, ?)`,
      [sessionId, JSON.stringify(newPrefs.taxonomy), JSON.stringify(newPrefs.style), JSON.stringify(newPrefs.color), JSON.stringify(newPrefs.mood), now]
    );
  }
}

/**
 * 更新图片统计
 * @param {object} db - D1 数据库实例
 * @param {number} imageId - 图片 ID
 * @param {string} action - 行为类型
 */
async function updateImageStats(db, imageId, action) {
  const now = new Date().toISOString();
  
  const columnMap = {
    view: 'view_count',
    click: 'click_count',
    like: 'like_count',
    download: 'download_count'
  };
  
  const column = columnMap[action];
  if (!column) return;
  
  // 检查是否存在记录
  const existing = await db.get('SELECT * FROM image_stats WHERE image_id = ?', [imageId]);
  
  if (existing.ok && existing.data) {
    // 更新统计
    await db.query(
      `UPDATE image_stats SET ${column} = ${column} + 1, last_interaction_at = ?, updated_at = ? WHERE image_id = ?`,
      [now, now, imageId]
    );
  } else {
    // 创建新记录
    await db.query(
      `INSERT INTO image_stats (image_id, ${column}, last_interaction_at, updated_at) VALUES (?, 1, ?, ?)`,
      [imageId, now, now]
    );
  }
  
  // 更新互动分数（可定时任务处理）
  await updateEngagementScores(db, imageId);
}

/**
 * 更新图片的互动分数和趋势分数
 * @param {object} db - D1 数据库实例
 * @param {number} imageId - 图片 ID
 */
async function updateEngagementScores(db, imageId) {
  const stats = await db.get(
    'SELECT * FROM image_stats WHERE image_id = ?',
    [imageId]
  );
  
  if (!stats.ok || !stats.data) return;
  
  const s = stats.data;
  // 互动分数 = 点击 * 2 + 点赞 * 5 + 下载 * 8
  const engagement = s.click_count * 2 + s.like_count * 5 + s.download_count * 8;
  
  await db.query(
    'UPDATE image_stats SET engagement_score = ?, updated_at = ? WHERE image_id = ?',
    [engagement, new Date().toISOString(), imageId]
  );
}

/**
 * 获取用户偏好
 * @param {object} db - D1 数据库实例
 * @param {string} sessionId - 会话 ID
 * @returns {object} 用户偏好
 */
export async function getUserPreferences(db, sessionId) {
  const result = await db.get(
    'SELECT * FROM user_preferences WHERE session_id = ?',
    [sessionId]
  );
  
  if (!result.ok || !result.data) {
    return null;
  }
  
  const prefs = result.data;
  return {
    taxonomy: prefs.tag_taxonomy ? JSON.parse(prefs.tag_taxonomy) : {},
    style: prefs.tag_style ? JSON.parse(prefs.tag_style) : {},
    color: prefs.tag_color ? JSON.parse(prefs.tag_color) : {},
    mood: prefs.tag_mood ? JSON.parse(prefs.tag_mood) : {},
    last_updated: prefs.last_updated
  };
}

/**
 * 计算两个标签集合的相似度
 * @param {object} tags1 - 标签集合1
 * @param {object} tags2 - 标签集合2
 * @returns {number} 相似度分数
 */
export function calculateTagSimilarity(tags1, tags2) {
  const allTags = new Set([...Object.keys(tags1), ...Object.keys(tags2)]);
  if (allTags.size === 0) return 0;
  
  let sum = 0;
  for (const tag of allTags) {
    const v1 = tags1[tag] || 0;
    const v2 = tags2[tag] || 0;
    sum += Math.abs(v1 - v2);
  }
  
  // 返回 1 - 平均差异（越相似分数越高）
  return Math.max(0, 1 - sum / allTags.size);
}

export { BEHAVIOR_WEIGHTS, TAG_CATEGORIES };
