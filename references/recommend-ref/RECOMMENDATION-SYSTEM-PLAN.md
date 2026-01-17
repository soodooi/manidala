# Manidala 推荐系统开发方案

## 目标

实现智能推荐系统，为首页和 Designer 提供千人千面的个性化内容推荐。

## 系统架构

### 数据流

```
R2 Storage (manidala-images)
    ↓
AI 自动标签 (Cloudflare AI)
    ↓
数据库 (images表 + tags表)
    ↓
推荐引擎 (manidala-recommendation Worker)
    ↓
前端展示 (首页 + Designer)
```

## 当前状态

### ✅ 已有基础
1. **R2 存储** - 图片已上传（A2.png, AD2.png等）
2. **Images Worker** - 已部署（images.manidala.com）
3. **数据库表** - images, tags, image_tags, user_preferences
4. **推荐 Worker** - 已部署（rec.manidala.com）

### ❌ 缺失环节
1. R2 图片未同步到数据库
2. 图片缺少 title, artist, tags
3. 推荐系统返回空数据

## 开发步骤

### Step 1: R2 同步到数据库 ⭐

**目的**: 让数据库能查询到图片

**接口**: `POST /api/admin/sync-r2-to-d1`

**实现**: 已在 `manidala-images.js` (行380-467)

**执行**:
```bash
curl -X POST https://images.manidala.com/api/admin/sync-r2-to-d1
```

**预期结果**:
```json
{
  "success": true,
  "scanned": 100,
  "images": 50,
  "inserted": 50,
  "existing": 0
}
```

**数据库表**:
```sql
-- images 表会被填充
INSERT INTO images (filename, url, title, description, mime_type, size, created_at)
VALUES (
  'A2.png',
  'https://images.manidala.com/A2.png',
  'A2',
  '疗愈曼陀罗艺术作品 - A2',
  'image/jpeg',
  123456,
  CURRENT_TIMESTAMP
);
```

### Step 2: AI 自动标签生成 ⭐⭐

**目的**: 为每张图片生成标签、标题、artist

**技术**: Cloudflare AI (免费)

**实现**:

#### 2.1 为图片生成标签

```javascript
// 批量处理所有图片
async function batchGenerateTagsForImages(env) {
  // 查询所有没有标签的图片
  const images = await env.DB.prepare(`
    SELECT i.id, i.url, i.filename
    FROM images i
    LEFT JOIN image_tags it ON i.id = it.image_id
    WHERE it.id IS NULL
    LIMIT 100
  `).all();
  
  for (const image of images.results) {
    try {
      // 下载图片
      const response = await fetch(image.url);
      const blob = await response.blob();
      
      // 调用 AI 生成标签
      const arrayBuffer = await blob.arrayBuffer();
      const imageArray = Array.from(new Uint8Array(arrayBuffer));
      
      const aiResult = await env.AI.run('@cf/microsoft/resnet-50', {
        image: imageArray
      });
      
      // 处理 AI 结果
      const tags = aiResult
        .filter(item => item.score > 0.5)
        .map(item => item.label.toLowerCase())
        .slice(0, 10);
      
      // 保存标签到数据库
      for (const tagName of tags) {
        // 获取或创建 tag
        let tag = await env.DB.prepare('SELECT id FROM tags WHERE name = ?').bind(tagName).first();
        
        if (!tag) {
          const result = await env.DB.prepare(
            'INSERT INTO tags (name, category) VALUES (?, ?)'
          ).bind(tagName, 'ai-generated').run();
          tag = { id: result.lastRowId };
        }
        
        // 关联图片和标签
        await env.DB.prepare(
          'INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)'
        ).bind(image.id, tag.id).run();
      }
      
      // 更新图片信息
      await env.DB.prepare(`
        UPDATE images 
        SET artist = ?, 
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind('manidala', image.id).run();
      
      console.log(`✅ 处理完成: ${image.filename} - ${tags.length} 个标签`);
    } catch (error) {
      console.error(`处理失败: ${image.filename}`, error);
    }
  }
}
```

**新增接口**:
```javascript
// POST /api/admin/batch-generate-tags
async function batchGenerateTags(request, env) {
  await batchGenerateTagsForImages(env);
  return jsonResponse({ success: true, message: '标签生成完成' });
}
```

#### 2.2 设置默认 artist

```sql
UPDATE images 
SET artist = 'manidala'
WHERE artist IS NULL OR artist = '';
```

### Step 3: 推荐系统优化 ⭐⭐⭐

**位置**: `manidala-recommendation.js`

**核心逻辑**:

#### 3.1 图片推荐（首页）

```javascript
async function getImageRecommendations(sessionId, limit, env) {
  // 获取用户偏好
  const preferences = await env.DB.prepare(`
    SELECT tag_id, score 
    FROM user_preferences 
    WHERE session_id = ?
    ORDER BY score DESC
    LIMIT 10
  `).bind(sessionId).all();
  
  if (preferences.results.length === 0) {
    // 新用户：返回热门图片
    return await env.DB.prepare(`
      SELECT i.*, COUNT(v.id) as view_count
      FROM images i
      LEFT JOIN image_views v ON i.id = v.image_id
      GROUP BY i.id
      ORDER BY view_count DESC, i.created_at DESC
      LIMIT ?
    `).bind(limit).all();
  }
  
  // 老用户：基于偏好推荐
  const tagIds = preferences.results.map(p => p.tag_id);
  
  return await env.DB.prepare(`
    SELECT i.*, 
      COUNT(DISTINCT it.tag_id) as tag_match_count,
      SUM(up.score) as relevance_score
    FROM images i
    JOIN image_tags it ON i.id = it.image_id
    JOIN user_preferences up ON it.tag_id = up.tag_id
    WHERE up.session_id = ?
      AND it.tag_id IN (${tagIds.map(() => '?').join(',')})
    GROUP BY i.id
    ORDER BY relevance_score DESC, tag_match_count DESC
    LIMIT ?
  `).bind(sessionId, ...tagIds, limit).all();
}
```

#### 3.2 Designer 素材推荐

```javascript
async function getDesignerMaterialsRecommendations(sessionId, limit, env) {
  // 混合策略：个性化 + 热门 + 随机
  const personalized = await getImageRecommendations(sessionId, limit * 0.5, env);
  const trending = await getTrendingImages(limit * 0.3, env);
  const random = await getRandomImages(limit * 0.2, env);
  
  return shuffle([...personalized, ...trending, ...random]).slice(0, limit);
}
```

### Step 4: 用户行为追踪

**目的**: 记录用户行为，优化推荐

**接口**: `POST /api/track-behavior`

```javascript
async function trackBehavior(request, env) {
  const { session_id, action, target_type, target_id } = await request.json();
  
  // 记录行为
  await env.DB.prepare(`
    INSERT INTO user_behaviors (session_id, action, target_type, target_id, created_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).bind(session_id, action, target_type, target_id).run();
  
  // 更新用户偏好
  if (target_type === 'image') {
    // 获取图片的标签
    const tags = await env.DB.prepare(`
      SELECT tag_id FROM image_tags WHERE image_id = ?
    `).bind(target_id).all();
    
    // 更新偏好分数
    for (const tag of tags.results) {
      await env.DB.prepare(`
        INSERT INTO user_preferences (session_id, tag_id, score, interaction_count)
        VALUES (?, ?, 0.5, 1)
        ON CONFLICT(session_id, tag_id) DO UPDATE SET
          score = MIN(10, score + 0.5),
          interaction_count = interaction_count + 1
      `).bind(session_id, tag.tag_id).run();
    }
  }
}
```

## 数据库Schema

### images 表
```sql
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT,
  description TEXT,
  artist TEXT DEFAULT 'manidala',
  mime_type TEXT,
  size INTEGER,
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  published INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### tags 表
```sql
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT, -- 'emotion', 'style', 'color', 'healing', etc.
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### image_tags 关联表
```sql
CREATE TABLE image_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  image_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  FOREIGN KEY (image_id) REFERENCES images(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id),
  UNIQUE(image_id, tag_id)
);
```

### user_preferences 用户偏好
```sql
CREATE TABLE user_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  tag_id INTEGER NOT NULL,
  score REAL DEFAULT 0,
  interaction_count INTEGER DEFAULT 0,
  last_interaction_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tag_id) REFERENCES tags(id),
  UNIQUE(session_id, tag_id)
);
```

## API 端点设计

### 图片系统 (images.manidala.com)

```
GET  /api/images?limit=20&offset=0              # 获取图片列表
POST /api/images                                # 上传图片
GET  /api/images/{id}                          # 获取图片详情
POST /api/admin/sync-r2-to-d1                  # 同步 R2 到数据库
POST /api/admin/batch-generate-tags            # 批量生成标签
```

### 推荐系统 (rec.manidala.com)

```
GET  /api/recommendations?session_id=xxx&scene=home&limit=20        # 首页推荐
GET  /api/recommendations?session_id=xxx&scene=designer&limit=20    # Designer推荐
POST /api/track-behavior                                            # 追踪用户行为
GET  /api/user-profile?session_id=xxx                              # 用户画像
```

## 实施计划

### Phase 1: 数据准备（1天）

1. ✅ 执行 R2 同步：`POST /api/admin/sync-r2-to-d1`
2. ✅ 批量生成标签：`POST /api/admin/batch-generate-tags`
3. ✅ 设置默认 artist：`UPDATE images SET artist = 'manidala'`
4. ✅ 验证数据：`GET /api/images?limit=10`

### Phase 2: 推荐引擎（2天）

1. ✅ 实现基础推荐算法
2. ✅ 个性化推荐（基于用户偏好）
3. ✅ 热门推荐（基于浏览量）
4. ✅ 混合策略（个性化 + 热门 + 随机）

### Phase 3: 行为追踪（1天）

1. ✅ 前端埋点（view, click, like）
2. ✅ 后端记录（user_behaviors表）
3. ✅ 实时更新偏好（user_preferences表）

### Phase 4: 前端集成（1天）

1. ✅ 首页瀑布流调用推荐API
2. ✅ Designer 素材库调用推荐API
3. ✅ 用户行为追踪
4. ✅ Loading 和 Error 处理

## 代码示例

### 前端调用（首页）

```javascript
const CONFIG = {
  RECOMMENDATION_API: 'https://rec.manidala.com'
};

async function loadImages() {
  const sessionId = getSessionId();
  
  try {
    const response = await fetch(
      `${CONFIG.RECOMMENDATION_API}/api/recommendations?session_id=${sessionId}&scene=home&limit=20`
    );
    
    const data = await response.json();
    
    if (data.success && data.data) {
      displayImages(data.data);
    }
  } catch (error) {
    console.error('加载图片失败:', error);
    // 显示 fallback 图片
  }
}

function displayImages(images) {
  const container = document.getElementById('imageGrid');
  
  container.innerHTML = images.map(img => `
    <div class="image-card" onclick="trackView(${img.id})">
      <img src="${img.url}" alt="${img.title}">
      <h3>${img.title}</h3>
      <p class="artist">by ${img.artist || 'manidala'}</p>
      <div class="tags">
        ${(img.tags || []).map(tag => `<span class="tag">${tag}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

async function trackView(imageId) {
  await fetch(`${CONFIG.RECOMMENDATION_API}/api/track-behavior`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: getSessionId(),
      action: 'view',
      target_type: 'image',
      target_id: imageId
    })
  });
}
```

### 前端调用（Designer）

```javascript
async function loadMaterials() {
  const sessionId = getSessionId();
  
  const response = await fetch(
    `${CONFIG.RECOMMENDATION_API}/api/recommendations?session_id=${sessionId}&scene=designer&limit=24`
  );
  
  const data = await response.json();
  
  if (data.success && data.data) {
    renderMaterials(data.data);
  }
}
```

## 推荐算法详解

### 混合推荐策略

```javascript
async function getMixedRecommendations(sessionId, limit, env) {
  const results = [];
  
  // 50% 个性化（基于用户偏好）
  const personalized = await getPersonalizedImages(sessionId, limit * 0.5, env);
  results.push(...personalized.map(img => ({ ...img, _reason: 'personalized' })));
  
  // 30% 热门（基于浏览量）
  const trending = await getTrendingImages(limit * 0.3, env);
  results.push(...trending.map(img => ({ ...img, _reason: 'trending' })));
  
  // 20% 探索（随机）
  const explore = await getRandomImages(limit * 0.2, env);
  results.push(...explore.map(img => ({ ...img, _reason: 'explore' })));
  
  // 打乱顺序
  return shuffle(results).slice(0, limit);
}
```

### 个性化推荐

```javascript
async function getPersonalizedImages(sessionId, limit, env) {
  // 获取用户top 10偏好标签
  const preferences = await env.DB.prepare(`
    SELECT tag_id, score 
    FROM user_preferences 
    WHERE session_id = ?
    ORDER BY score DESC
    LIMIT 10
  `).bind(sessionId).all();
  
  if (preferences.results.length === 0) {
    return await getTrendingImages(limit, env);
  }
  
  const tagIds = preferences.results.map(p => p.tag_id);
  
  // 推荐包含这些标签的图片
  return await env.DB.prepare(`
    SELECT i.*, 
      COUNT(DISTINCT it.tag_id) as tag_match_count,
      i.view_count * 1 + i.like_count * 3 as popularity_score
    FROM images i
    JOIN image_tags it ON i.id = it.image_id
    WHERE it.tag_id IN (${tagIds.map(() => '?').join(',')})
      AND i.published = 1
    GROUP BY i.id
    ORDER BY tag_match_count DESC, popularity_score DESC
    LIMIT ?
  `).bind(...tagIds, limit).all();
}
```

## 测试计划

### 1. 数据准备测试
```bash
# 同步 R2
curl -X POST https://images.manidala.com/api/admin/sync-r2-to-d1

# 验证数据
curl https://images.manidala.com/api/images?limit=5

# 生成标签
curl -X POST https://images.manidala.com/api/admin/batch-generate-tags
```

### 2. 推荐测试
```bash
# 测试首页推荐
curl "https://rec.manidala.com/api/recommendations?session_id=test123&scene=home&limit=10"

# 测试 Designer 推荐
curl "https://rec.manidala.com/api/recommendations?session_id=test123&scene=designer&limit=20"
```

### 3. 行为追踪测试
```bash
curl -X POST https://rec.manidala.com/api/track-behavior \
  -H "Content-Type: application/json" \
  -d '{"session_id":"test123","action":"view","target_type":"image","target_id":1}'
```

## 部署清单

1. ✅ 执行数据库 schema（如果还没有）
2. ✅ 部署 manidala-images Worker
3. ✅ 部署 manidala-recommendation Worker
4. ✅ 配置 R2 bucket 绑定
5. ✅ 配置 D1 database 绑定
6. ✅ 配置 Cloudflare AI 绑定
7. ✅ 执行 R2 同步
8. ✅ 批量生成标签
9. ✅ 测试 API 端点
10. ✅ 更新前端配置

## 成功指标

- ✅ images API 返回数据（不是空数组）
- ✅ 每张图片有 title, artist, tags
- ✅ 推荐API返回个性化内容
- ✅ 用户行为被正确记录
- ✅ 首页显示图片瀑布流
- ✅ Designer 显示素材库

## 故障排查

### 问题1: API 返回空数组

**检查**:
```sql
SELECT COUNT(*) FROM images;
```

如果为0，执行同步：
```bash
curl -X POST https://images.manidala.com/api/admin/sync-r2-to-d1
```

### 问题2: 图片没有标签

**检查**:
```sql
SELECT COUNT(*) FROM image_tags;
```

如果为0，生成标签：
```bash
curl -X POST https://images.manidala.com/api/admin/batch-generate-tags
```

### 问题3: 推荐不个性化

**检查**:
```sql
SELECT * FROM user_preferences WHERE session_id = 'xxx';
```

如果为空，说明没有追踪到行为，检查前端埋点。

---

## 新任务描述建议

**任务标题**: "完善推荐系统和图片库数据管理"

**任务描述**:

"基于 RECOMMENDATION-SYSTEM-PLAN.md，完成以下工作：

1. **R2 图片同步**
   - 调用 /api/admin/sync-r2-to-d1 同步 R2 到数据库
   - 确保所有图片有 URL、标题、描述

2. **AI 自动标签**
   - 为所有图片生成标签（Cloudflare AI）
   - 设置默认 artist = 'manidala'

3. **推荐引擎优化**
   - 首页图片推荐（千人千面）
   - Designer 素材推荐
   - 混合策略（个性化+热门+随机）

4. **前端集成**
   - 首页调用推荐API
   - Designer 调用推荐API
   - 用户行为追踪

所有技术细节、数据库结构、API设计已在 RECOMMENDATION-SYSTEM-PLAN.md 中详细说明。

当前状态：R2 有图片，Worker 已部署，缺少数据同步和标签生成。"

---

**预计时间**: 2-3天
**优先级**: 高（影响首页和Designer体验）
**依赖**: R2 bucket, D1 database, Cloudflare AI
