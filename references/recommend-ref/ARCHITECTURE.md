# Manidala推荐系统架构文档

## 系统架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                           用户前端                                    │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │ 首页瀑布流    │  │   Designer   │  │  Design as   │             │
│  │  Gallery     │  │  素材推荐     │  │    Wish      │             │
│  │              │  │              │  │              │             │
│  │ • 推荐图片   │  │ • 推荐素材   │  │ • 图片注入   │             │
│  │ • 无限滚动   │  │ • 缩略图显示 │  │ • 自动打开   │             │
│  │ • 收藏功能   │  │ • 原图注入   │  │ • 弹窗设计   │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         Workers层                                    │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐  ┌─────────────────┐  │
│  │ manidala-images  │  │ manidala-        │  │ user-data-api   │  │
│  │                  │  │ recommendation   │  │                 │  │
│  │ • 图片代理       │  │                  │  │ • 用户上传记录  │  │
│  │ • R2同步         │  │ • 推荐算法       │  │ • 收藏管理      │  │
│  │ • AI标签生成     │  │ • 行为跟踪       │  │ • 偏好设置      │  │
│  │ • 图片上传       │  │ • 偏好学习       │  │                 │  │
│  │ • 尺寸变体       │  │ • 统计分析       │  │                 │  │
│  └──────────────────┘  └──────────────────┘  └─────────────────┘  │
│   images.manidala.com   rec.manidala.com     user-data-api...    │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         数据存储层                                   │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │  R2 Bucket   │  │  D1 Database │  │  Cloudflare  │            │
│  │              │  │              │  │     AI       │            │
│  │ • 原图存储   │  │ • images表   │  │              │            │
│  │ • 多版本     │  │ • tags表     │  │ • 图片识别   │            │
│  │              │  │ • user_*表   │  │ • 标签生成   │            │
│  │              │  │ • image_stats│  │              │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
│  manidala-images   manidala-db       Workers AI                   │
└─────────────────────────────────────────────────────────────────────┘
```

## 核心功能流程

### 1. 首页图片推荐流程

```
用户访问首页
    ↓
loadImages() 
    ↓
尝试推荐API: rec.manidala.com/api/recommendations
  ├─ 成功 → 显示个性化推荐（千人千面）
  └─ 失败 → 回退到 images.manidala.com/api/images
      ├─ D1有数据 → 从数据库获取
      └─ D1为空 → 从R2直接获取
    ↓
瀑布流渲染（9列响应式）
    ↓
无限滚动加载更多
```

### 2. Designer素材推荐流程

```
Designer打开
    ↓
loadMaterials()
    ↓
尝试推荐API: rec.manidala.com/api/recommendations?scene=designer_images
  ├─ 成功 → 显示推荐素材
  └─ 失败 → 回退到 images.manidala.com/api/images
    ↓
缩略图显示（100px）
    ↓
用户点击 → 原图注入到设计器画布
    ↓
行为跟踪: rec.manidala.com/api/track-behavior
```

### 3. 图片上传流程

```
用户选择图片
    ↓
Upload to images.manidala.com/api/images
    ↓
Worker处理:
  1. 上传到R2 bucket
  2. 生成3种尺寸URL（small/medium/original）
  3. 生成英文标题（从标签）
  4. 生成SPU代码
  5. 保存到D1 images表
  6. 添加默认标签（mandala/healing/art）
  7. 初始化统计表
    ↓
返回图片信息 + SPU + 标签
    ↓
前端保存ID到localStorage (my_uploads)
```

### 4. My Uploads流程

```
用户点击 My Uploads按钮
    ↓
从localStorage读取上传ID列表: ["14","13"]
    ↓
调用 images.manidala.com/api/images?ids=14,13&source=db
    ↓
从D1数据库查询这些ID的图片
    ↓
显示在页面（禁用auto-flip）
```

### 5. 推荐算法流程

```
用户请求推荐
    ↓
RecommendationEngine.getRecommendations()
    ↓
混合推荐策略:
  ├─ 50% 个性化推荐
  │   └─ 基于用户偏好标签（user_preferences表）
  ├─ 25% 热门推荐
  │   └─ 基于互动数和趋势分数（image_stats表）
  ├─ 15% 相似推荐
  │   └─ 基于当前图片的标签相似度
  └─ 10% 随机探索
      └─ 防止信息茧房
    ↓
返回推荐结果 + 推荐理由标签
    ↓
前端显示（Pick/Hot/Rec/New）
```

## 数据表结构

### 核心表

**images** - 图片主表
```sql
- id (主键)
- filename
- url, image_url, thumbnail_url
- title, description, artist
- spu_code
- published, created_at
```

**tags** - 标签表
```sql
- id (主键)
- name (标签名)
- category (分类)
```

**image_tags** - 图片标签关联
```sql
- image_id → images.id
- tag_id → tags.id
```

**image_stats** - 图片统计
```sql
- image_id (主键)
- view_count, click_count
- like_count, download_count
- engagement_score, trending_score
```

### 推荐表

**user_sessions** - 用户会话
```sql
- session_id (主键)
- visit_count
- last_seen_at
```

**user_behaviors** - 用户行为
```sql
- session_id
- action (view/click/like)
- target_type (image/product)
- target_id
```

**user_preferences** - 用户偏好
```sql
- session_id
- tag_id
- score (偏好分数)
- interaction_count
```

## API端点

### Images API (`images.manidala.com`)

```
GET  /api/images?limit=20&offset=0&source=auto|db|r2
     获取图片列表（支持R2回退）

GET  /api/images?ids=14,13&source=db
     按IDs批量查询（用于My Uploads/Favorites）

POST /api/images (multipart/form-data)
     上传图片（自动生成标签+SPU）

POST /api/admin/sync-r2-to-d1
     同步R2图片到D1数据库

POST /api/admin/batch-generate-tags
     AI批量生成标签和文案

GET  /api/admin/diagnose-r2
     R2存储诊断

GET  /{filename}.jpg?w=100&h=100&fit=cover
     图片代理服务（支持尺寸参数）
```

### Recommendation API (`rec.manidala.com`)

```
GET  /api/recommendations
     ?session_id=xxx
     &scene=homepage_gallery|designer_images|designer_products
     &type=image|product
     &limit=20
     &strategy=mixed|personalized|trending|random
     
POST /api/track-behavior
     记录用户行为（view/click/like/download）

GET  /api/user-profile?session_id=xxx
     获取用户画像

GET  /api/admin/stats
     系统统计（管理员）
```

## 推荐算法

### 混合推荐策略（Mixed Strategy）

```javascript
混合推荐 = 
  50% 个性化推荐（基于用户偏好标签）+
  25% 热门推荐（基于互动数和趋势）+
  15% 相似推荐（基于当前上下文）+
  10% 随机探索（防止信息茧房）
```

### 行为权重

```javascript
{
  view: 1,        // 浏览
  click: 2,       // 点击
  like: 5,        // 点赞
  download: 8,    // 下载
  add_cart: 6,    // 加购
  purchase: 10    // 购买
}
```

### 时间衰减

```
衰减因子: 0.95/天
最大衰减: 30天
```

## 图片尺寸变体

### 三种尺寸

1. **Small (100x100)** - 首页列表缩略图
   - URL: `https://images.manidala.com/file.jpg?w=100&h=100&fit=cover`
   - 用途: 首页卡片、Designer素材库

2. **Medium (400x400)** - 弹窗预览
   - URL: `https://images.manidala.com/file.jpg?w=400&h=400&fit=contain`
   - 用途: 详情弹窗

3. **Original** - 原图
   - URL: `https://images.manidala.com/file.jpg`
   - 用途: 下载、注入到Designer

## 部署配置

### Worker绑定要求

**manidala-images**:
- R2 Bucket: `BUCKET` → `manidala-images`
- D1 Database: `DB` → `manidala-db`
- Workers AI: `AI` → 启用

**manidala-recommendation**:
- D1 Database: `DB` → `manidala-db`

### 域名配置

- `images.manidala.com` → manidala-images worker
- `rec.manidala.com` → manidala-recommendation worker

## 管理工具

### PowerShell脚本

- `check-db.ps1` - 检查数据库状态
- `diagnose-r2.ps1` - R2诊断
- `sync-r2-to-d1.ps1` - 同步R2到D1
- `generate-tags.ps1` - AI批量生成标签
- `test-recommendation.ps1` - 测试推荐系统
- `RUN-ALL.ps1` - 一键配置所有功能

### HTML工具

- `recommendation-admin.html` - 推荐系统管理后台
- `diagnose-r2.html` - R2可视化诊断
- `test-recommendation-visual.html` - 推荐可视化测试
- `images-admin.html` - 图片管理（新增）

## 数据流向

```
R2 Bucket (原图存储)
    ↓ 
    ├─ 直接访问（如D1为空）
    │   └─→ 前端显示
    │
    └─ 同步到D1
        ↓
    D1 Database (图片元数据)
        ├─ images表
        ├─ tags表
        ├─ image_tags表
        └─ image_stats表
            ↓
        推荐引擎分析
            ├─ user_behaviors（行为记录）
            ├─ user_preferences（偏好学习）
            └─ user_sessions（会话管理）
                ↓
            生成推荐结果
                ↓
            返回前端显示
```

## 用户追踪

### 匿名用户（localStorage）

```javascript
session_id: 存储在localStorage
my_uploads: ["14", "13"] 上传记录
favorites: ["1", "3", "5"] 收藏记录
```

### 已登录用户（Shoplazza）

```javascript
// 如果有token，调用User Data API
GET /api/user/uploads (带X-Shoplazza-Token)
GET /api/user/favorites (带X-Shoplazza-Token)
```

## 性能优化

### 缓存策略

- 图片: `Cache-Control: public, max-age=31536000, immutable`
- 推荐结果: 可添加5分钟缓存
- R2对象列表: 缓存1小时

### 回退机制

1. 推荐API → Images API → R2直接读取
2. User Data API → localStorage
3. AI标签生成 → 默认标签

### 图片加载优化

- 首页列表: 使用100px缩略图
- 懒加载: `loading="lazy"`
- 占位符: 渐进式加载

## 推荐系统指标

### 核心指标

- **CTR（点击率）**: 推荐展示 → 点击数
- **转化率**: 推荐点击 → Design as Wish
- **用户留存**: 回访率
- **个性化效果**: 推荐准确度

### 监控端点

```
GET /api/admin/stats - 系统统计
{
  session_count: 用户会话数,
  behavior_count: 用户行为数,
  top_tags: 热门标签,
  ctr_stats: 点击率统计
}
```

## 扩展方向

### Phase 2
- Artist推荐（艺术家发现）
- Design推荐（设计模板）
- 协同过滤（相似用户推荐）

### Phase 3
- A/B测试框架
- 实时推荐效果监控
- 推荐策略配置界面
- 用户画像可视化

---

**文档版本**: v1.0  
**创建日期**: 2026-01-03  
**维护者**: Manidala Team
