# ManiDala Image Worker

> 图片管理系统 + CLIP 向量搜索 + 标签推荐系统

---

## 功能特性

| 功能 | 说明 |
|------|------|
| 图片上传 | 支持 JPG/PNG/WebP，自动提取 CLIP 向量 |
| 文本搜图 | CLIP 向量搜索，支持语义匹配 |
| 以图搜图 | 上传图片找相似 |
| AI 标签 | 基于 CLIP 自动生成标签 |
| 标签推荐 | 基于图片内容推荐相关标签 |
| 批量处理 | 为现有图片添加向量 |

---

## 目录结构

```
manidala-v1/image/
├── README.md                    # This file
├── wrangler.toml                # Worker config
├── wrangler.jsonc
│
└── 📁 src/
    ├── index.js                 # Worker entry
    ├── batch-vectorize.js       # Batch processing
    ├── prompts.js               # CLIP prompts
    ├── smart-naming.js          # Smart naming
    ├── utils.js                 # Utilities
    │
    ├── 📁 data/
    │   └── tags.js              # 5000+ art tags
    │
    ├── 📁 modules/
    │   ├── tag-search.js        # Tag search
    │   ├── tag-service.js       # Tag service API
    │   ├── vectorize.js         # Tag vectorize
    │   └── hot.js               # Hot score
    │
    └── 📁 shared/
        ├── auth.js
        ├── cloudflare.js
        ├── cors.js
        └── logger.js
```

---

## API 接口

### 图片

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/images` | 上传图片 |
| GET | `/api/images` | 列表图片 |
| GET | `/api/images/:id` | 图片详情 |
| POST | `/api/search/image` | 以图搜图 |
| POST | `/api/search/text` | 文本搜图 |
| POST | `/api/images/batch-vectorize` | 批量处理 |

### 标签

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/tags/create` | 创建标签 |
| POST | `/api/tags/search` | 搜索标签 |
| GET | `/api/tags/hot` | 热门标签 |
| GET | `/api/tags/trending` | 趋势标签 |
| POST | `/api/tags/recommend/image` | 图片推荐标签 |
| POST | `/api/tags/seed` | 导入 5000+ 标签 |

---

## 使用步骤

### 1. 部署

```bash
cd manidala-v1/image
npx wrangler deploy
```

### 2. 数据库迁移

```bash
npx wrangler d1 execute manidala-db --file=../database/migrations/003_enhanced_tags_system.sql --remote
```

### 3. 导入标签

```bash
curl -X POST https://your-worker.pages.dev/api/tags/seed \
  -H "Content-Type: application/json" \
  -d '{"limit": 500}'
```

### 4. 批量处理现有图片

```bash
curl -X POST "https://your-worker.pages.dev/api/images/batch-vectorize?limit=50"
```

### 5. 测试搜索

```bash
curl -X POST https://your-worker.pages.dev/api/search/text \
  -H "Content-Type: application/json" \
  -d '{"query": "mandala pattern", "top_k": 10}'
```

---

## 技术栈

| 组件 | 技术 | 用途 |
|------|------|------|
| 运行时 | Cloudflare Workers | 无服务器计算 |
| 存储 | Cloudflare R2 | 图片存储 |
| 数据库 | Cloudflare D1 | 元数据 |
| 向量 | Cloudflare Vectorize | CLIP 索引 |
| AI | @cf/openai/clip-vit-base-patch32 | 特征提取 |

---

## 配置 (wrangler.toml)

```toml
name = "manidala-image"
main = "src/index.js"
compatibility_date = "2024-01-01"

[ai]
binding = "AI"

[[d1_databases]]
binding = "DB"
database_name = "manidala-db"
database_id = "your-db-id"

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "manidala-images"

[[vectorize]]
binding = "VECTORIZE"
index_name = "manidala-images"
```

---

## 标签系统设计

### 标签来源

1. **Preset Tags** - `tags.js` contains 5000+ art-related tags
2. **用户创建** - 搜索时自动创建新标签
3. **向量匹配** - CLIP 向量相似度推荐

### 标签分类

| 类型 | 示例 |
|------|------|
| style | watercolor, oil painting, minimalist |
| category | mandala, geometric, floral |
| color | blue, pastel, gradient |
| mood | peaceful, dreamy, zen |

### 向量工作流

```
图片 → CLIP 编码 → Vectorize 搜索 → 匹配标签 → 推荐
```

---

## 相关文档

- [数据库 schema](../../database/schema.sql)
- [数据库迁移](../../database/migrations/)
