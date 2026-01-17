# ManiDala 推荐系统

AI 驱动的智能推荐引擎，采用双引擎架构：向量引擎 + 桶引擎。

## 📚 文档导航

| 文档 | 说明 |
|------|------|
| [README.md](README.md) | 系统概览和快速开始 |
| [SYSTEM-ARCHITECTURE.md](SYSTEM-ARCHITECTURE.md) | **系统架构：推荐系统 + 监控系统** |
| [ARCHITECTURE-ANALYSIS.md](ARCHITECTURE-ANALYSIS.md) | 架构分析和开源方案对比 |
| [RECOMBEE-VS-TFRS.md](RECOMBEE-VS-TFRS.md) | **Recombee vs TensorFlow Recommenders 深度对比** |
| [FRONTEND-INTEGRATION-GUIDE.md](FRONTEND-INTEGRATION-GUIDE.md) | 前端集成完整指南 |

## 🏗️ 系统划分

### 系统 1: 推荐系统 (Recommendation System)
**职责**: 为用户提供个性化的产品和图片推荐

**核心组件**:
- [`Recommendation Worker`](../workers/manidala-recommendation/) - 推荐引擎
- [`Image Worker`](../workers/manidala-image/) - 图片向量搜索

### 系统 2: 监控系统 (Analytics & Monitoring System)
**职责**: 收集用户行为数据、分析推荐效果、系统性能监控

**核心组件** (待实现):
- `Analytics Worker` - 行为数据收集和分析
- `Monitoring Worker` - 系统性能监控和告警

详见 [SYSTEM-ARCHITECTURE.md](SYSTEM-ARCHITECTURE.md)

## 🎯 核心特性

- ✅ **双引擎架构**: 向量引擎（语义搜索）+ 桶引擎（快速查询）
- ✅ **个性化推荐**: 基于用户行为的智能推荐
- ✅ **实时更新**: 热门榜单每小时更新
- ✅ **边缘计算**: Cloudflare Workers 全球低延迟
- ✅ **易于集成**: RESTful API + React Hooks
- ⏳ **数据监控**: 行为追踪和效果分析（开发中）

## 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    推荐系统架构                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────┐                │
│  │   Image Worker  │    │  Recommendation │                │
│  │                 │◄──►│  Worker         │                │
│  │ • 向量搜索      │    │ • 桶引擎        │                │
│  │ • 标签系统      │    │ • 个性化推荐    │                │
│  │ • 批量向量化    │    │ • 热门榜单      │                │
│  └─────────────────┘    └─────────────────┘                │
│           │                       │                        │
│           ▼                       ▼                        │
│  ┌─────────────────────────────────────────────────────────┤
│  │              共享资源                                   │
│  │ • D1 Database (manidala-db)                            │
│  │ • Vectorize Index (manidala-image-index)               │
│  │ • Cloudflare AI                                        │
│  └─────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────┘
```

## 双引擎设计

| 引擎 | 用途 | 查询复杂度 |
|------|------|------------|
| 向量引擎 | 以图搜图、文字搜图、个性化推荐 | O(log n) |
| 桶引擎 | 按标签/用户/SPU 获取图片、热门榜单 | O(1) |

## API 端点

### Recommendation Worker
`https://manidala-recommendation.soodooi2018.workers.dev`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/recommend/home` | GET | 首页推荐 (热门艺术家 + 混合图片) |
| `/api/recommend/gallery` | GET | 瀑布流推荐 (个性化混合) |
| `/api/recommend/similar` | GET | 相似图片推荐 |
| `/api/recommend/users` | GET | 艺术家推荐 |
| `/api/recommend/by-tag` | GET | 按标签推荐 |

### Image Worker 扩展 API
`https://manidala-image.soodooi2018.workers.dev`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/images/by-user/:userId` | GET | 按用户获取图片 |
| `/api/images/by-spu/:spuCode` | GET | 按 SPU 获取图片 |
| `/api/images/batch` | POST | 批量获取图片详情 |
| `/api/search/vector` | POST | 增强向量搜索 |
| `/api/images/trending` | GET | 热门图片 |
| `/api/images/latest` | GET | 最新图片 |

### 管理 API

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/admin/init-db` | POST | 初始化数据库表 |
| `/api/admin/init-buckets` | POST | 初始化推荐桶 |
| `/api/admin/update-trending` | POST | 更新热门榜单 |

## 推荐策略

### 混合推荐权重
- 50% 个性化推荐 (基于用户偏好向量)
- 25% 热门推荐 (基于浏览/点赞统计)
- 15% 相似推荐 (基于当前浏览图片)
- 10% 探索推荐 (随机新内容)

### 用户行为权重
| 行为 | 权重 |
|------|------|
| view | 1 |
| click | 2 |
| like | 5 |
| download | 8 |

## 桶类型

| 桶类型 | 用途 |
|--------|------|
| `tag_buckets` | 按标签获取图片 |
| `user_buckets` | 按用户获取作品 |
| `spu_buckets` | 按 SPU 获取系列 |
| `trending_lists` | 热门排行榜 |

## 部署

### 快速部署
```bash
./deploy-recommendation.bat
```

### 手动部署
```bash
# 1. 数据库迁移
cd database
wrangler d1 execute manidala-db --file=migrations/005_recommendation_buckets.sql --remote

# 2. 部署 Workers
cd workers/manidala-image && wrangler deploy
cd workers/manidala-recommendation && wrangler deploy
```

### 初始化数据
访问 `scripts/init-recommendation.html` 或调用 API：
```bash
curl -X POST .../api/admin/init-db
curl -X POST .../api/admin/init-buckets
curl -X POST .../api/admin/update-trending
```

## 性能指标

| 场景 | 响应时间 |
|------|----------|
| 首页推荐 | < 200ms |
| 瀑布流 | < 300ms |
| 相似图片 | < 500ms |

## 定时任务

- 每小时: 更新热门榜单
- 每日: 清理过期缓存
- 每周: 重新计算用户偏好

## 相关文件

| 文件 | 说明 |
|------|------|
| `workers/manidala-recommendation/` | Recommendation Worker |
| `workers/manidala-image/src/modules/recommend-api.js` | Image Worker 推荐 API |
| `database/migrations/005_recommendation_buckets.sql` | 数据库迁移 |
| `scripts/init-recommendation.html` | 初始化工具 |
