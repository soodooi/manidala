# ManiDala 推荐系统 Worker

## 📦 已实现功能

| 功能 | 状态 | 说明 |
|------|------|------|
| 行为追踪 API | ✅ | POST /api/track-behavior |
| 用户偏好学习 | ✅ | 自动解析 ai_tags JSON |
| 混合推荐 | ✅ | 个性化 40% + 热门 25% + 向量 20% + 探索 15% |
| 向量相似搜索 | ✅ | 集成 Vectorize |
| 冷启动优化 | ✅ | 基于热门标签推荐 |
| SDS 产品推荐 | ✅ | 从 SDS API 获取产品 |

## 🚀 部署

```bash
cd manidala-v1/workers/manidala-recommendation
npx wrangler deploy
```

## 📡 API 接口

### 1. 健康检查
```http
GET /api/health
```

### 2. 行为追踪
```http
POST /api/track-behavior
Content-Type: application/json

{
  "session_id": "user_123",
  "action": "click",
  "target_type": "image",
  "target_id": 78,
  "metadata": { "scene": "homepage" },
  "image_tags": {
    "taxonomy": [{ "code": "mandala", "score": 0.92 }],
    "style": [{ "code": "line-art", "score": 0.88 }],
    "color": [{ "code": "black-white", "score": 0.95 }],
    "mood": [{ "code": "peaceful", "score": 0.82 }]
  }
}
```

### 3. 获取图片推荐
```http
GET /api/images?session_id=xxx&limit=20&strategy=mixed
```

| 参数 | 必填 | 说明 |
|------|------|------|
| session_id | 否 | 自动生成 |
| limit | 否 | 返回数量 (默认 30) |
| strategy | 否 | mixed / trending / random |

### 4. 获取产品推荐
```http
GET /api/products?scene=designer_products&limit=20
```

### 5. 获取混合推荐
```http
GET /api/recommendations?type=image&limit=20&strategy=mixed
```

| 参数 | 必填 | 说明 |
|------|------|------|
| type | 否 | image / product (默认 image) |
| limit | 否 | 返回数量 (默认 20) |
| strategy | 否 | mixed / personalized / trending / similar / random |

### 6. 获取热门内容
```http
GET /api/trending?type=image&limit=20
```

### 7. 获取用户偏好
```http
GET /api/preferences?session_id=xxx
```

### 8. 初始化数据库
```http
POST /api/admin/init-db
```

## 🔧 推荐策略

| 策略 | 权重 | 说明 |
|------|------|------|
| personalized | 40% | 基于用户偏好标签 |
| trending | 25% | 基于互动分数 |
| vector_similar | 20% | 基于向量相似度 |
| explore | 15% | 随机推荐防止茧房 |

## 📊 行为权重

| 行为 | 权重 |
|------|------|
| view | 1 |
| click | 2 |
| like | 5 |
| download | 8 |
| add_to_cart | 6 |
| purchase | 10 |
| use_in_design | 4 |

## 🗄️ 数据库表

- `user_sessions` - 用户会话
- `user_behaviors` - 用户行为
- `user_preferences` - 用户偏好 (JSON 字段)
- `image_stats` - 图片统计

## 📁 文件结构

```
manidala-recommendation/
├── src/
│   ├── index.js              # 主入口，API 路由
│   ├── preference-engine.js  # 偏好学习模块
│   └── recommendation-engine.js  # 推荐引擎
├── schema.sql                # 数据库 Schema
├── wrangler.toml             # Cloudflare 配置
└── README.md                 # 本文档
```

## 🔗 相关文档

- [推荐系统设计文档](../../RECOMMENDATION-SYSTEM.md)
- [前端推荐服务](../../front/src/services/recommendation.ts)
