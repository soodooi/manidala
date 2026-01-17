# ManiDala 系统初始化指南

> 面向: ManiDala 开发团队
> 更新日期: 2026-01-15

---

## 数据存储架构

```
┌─────────────────────────────────────────────────────────────┐
│                    ManiDala 图片系统                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐        │
│  │   Cloudflare │   │  D1 Database │   │  Vectorize  │        │
│  │   Workers   │   │  (SQLite)    │   │   (向量)     │        │
│  └─────────────┘   └─────────────┘   └─────────────┘        │
│        │                 │                  │                │
│        └────────────────┼──────────────────┘                │
│                         │                                 │
│                  ┌──────┴──────┐                          │
│                  │  R2 Storage │ (图片文件)               │
│                  └─────────────┘                          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. 数据存储位置

### 1.1 元数据 (D1 Database)

| 数据表 | 说明 | 存储内容 |
|--------|------|----------|
| `images` | 图片信息 | SPU编码、标题、URL、标签、描述 |
| `tags` | 标签信息 | 标签名、热度、使用次数 |
| `users` | 用户信息 | 用户ID、昵称、统计数据 |

**访问方式:**
```bash
# 通过 wrangler CLI
cd manidala-v1/workers/manidala-image
npx wrangler d1 execute manidala-db --command="SELECT * FROM images LIMIT 10" --remote
```

**数据库信息:**
- **名称:** `manidala-db`
- **ID:** `9aa23fdd-5100-413d-94d7-448c709e5abc`

---

### 1.2 图片文件 (R2 Storage)

| 存储内容 | 路径格式 | 访问方式 |
|----------|----------|----------|
| 原图 | `originals/YYYY/MM/SPU_CODE.ext` | 自动生成 URL |
| 处理后图片 | `processed/YYYY/MM/SPU_CODE.ext` | 需配置公开访问 |

**访问方式:**
- 图片 URL 自动通过 Worker 返回
- 需在 Cloudflare Dashboard 配置 R2 公开访问域名

---

### 1.3 向量数据 (Vectorize)

| 索引名称 | 维度 | 用途 | 数量 |
|----------|------|------|------|
| `manidala-image-index` | 512 | 图片向量搜索 | 0/77 |
| `image-embeddings` | 512 | 备用索引 | - |

**访问方式:**
```bash
# 查询向量状态
npx wrangler vectorize info manidala-image-index

# 查询向量数量
npx wrangler vectorize list
```

---

### 1.4 AI 服务 (Cloudflare Workers AI)

| 功能 | 模型 | 用途 |
|------|------|------|
| 图像标签 | `@cf/llava-hf/llava-1.5-7b-hf` | 自动生成标签 |
| 文本生成 | `@cf/meta/llama-3-8b-instruct` | 描述生成 |
| 向量提取 | 内置 CLIP | 图像向量化 |

---

## 2. 标签初始化

### 2.1 预置艺术标签

系统预置了 200+ 艺术领域标签，包括:
- 主题分类 (mandala, abstract, geometric 等)
- 风格标签 (watercolor, oil-painting, line-art 等)
- 颜色标签 (colorful, monochrome, earth-tones 等)
- 情绪标签 (peaceful, energetic, mysterious 等)

### 2.2 初始化命令

```bash
# 进入 worker 目录
cd manidala-v1/workers/manidala-image

# 初始化所有标签 (默认 100 条)
curl -X POST "https://manidala-image.soodooi2018.workers.dev/api/tags/seed" \
  -H "Content-Type: application/json" \
  -d '{"limit":100}'

# 初始化特定分类的标签
curl -X POST "https://manidala-image.soodooi2018.workers.dev/api/tags/seed" \
  -H "Content-Type: application/json" \
  -d '{"limit":50, "category":"subject"}'
```

### 2.3 标签分类

| category | 说明 | 示例 |
|----------|------|------|
| subject | 主题 | mandala, abstract, nature |
| style | 风格 | geometric, watercolor, minimal |
| color | 颜色 | colorful, monochrome, gradient |
| mood | 情绪 | peaceful, energetic, mysterious |

---

## 3. 向量初始化 (以图搜图)

### 3.1 背景说明

- 向量存储在 Vectorize 服务中
- 使用 CLIP 模型提取 512 维嵌入向量
- 支持以图搜图、相似推荐等功能

### 3.2 批量向量化命令

```bash
# 批量处理所有未向量化的图片
curl -X POST "https://manidala-image.soodooi2018.workers.dev/api/images/batch-vectorize" \
  -H "Content-Type: application/json" \
  -d '{"limit":100}'

# 浏览器访问方式
# https://manidala-image.soodooi2018.workers.dev/api/images/batch-vectorize?limit=100
```

### 3.3 处理状态查询

```bash
# 查询向量索引状态
curl "https://manidala-image.soodooi2018.workers.dev/api/vectorize/status"

# 返回示例:
# {
#   "code": 200,
#   "data": {
#     "total_images": 77,
#     "vectorized_count": 45,
#     "pending_count": 32
#   }
# }
```

---

## 4. 常用调试命令

### 4.1 健康检查

```bash
# Worker 健康检查
curl "https://manidala-image.soodooi2018.workers.dev/api/health"

# 统计信息
curl "https://manidala-image.soodooi2018.workers.dev/api/stats"
```

### 4.2 数据库查询

```bash
# 查询标签数量
cd manidala-v1/workers/manidala-image
npx wrangler d1 execute manidala-db --command="SELECT COUNT(*) as count FROM tags" --remote

# 查询图片数量
npx wrangler d1 execute manidala-db --command="SELECT COUNT(*) as count FROM images" --remote
```

### 4.3 Vectorize 状态

```bash
# 查询向量索引信息
npx wrangler vectorize info manidala-image-index

# 列出所有向量索引
npx wrangler vectorize list
```

---

## 5. Worker 部署

### 5.1 部署命令

```bash
cd manidala-v1/workers/manidala-image
npx wrangler deploy
```

### 5.2 查看部署状态

```bash
# 查看当前版本
npx wrangler deployments status --name manidala-image

# 查看历史版本
npx wrangler deployments list --name manidala-image
```

---

## 6. 常见问题

### Q: 向量初始化失败怎么办?

**A:** 检查以下几点:
1. Worker 是否正常部署
2. Cloudflare AI 绑定是否启用
3. 查看 Worker 日志: `wrangler tail`

### Q: 标签重复怎么办?

**A:** 标签初始化会跳过已存在的标签，这是正常行为

### Q: 向量数量为 0?

**A:** 
1. 确保图片已上传到数据库
2. 执行批量向量化命令
3. 等待处理完成 (77 张图片约需 2-3 分钟)

---

## 7. API 端点速查

| 功能 | 方法 | 端点 |
|------|------|------|
| 健康检查 | GET | `/api/health` |
| 图片上传 | POST | `/api/images` |
| 图片列表 | GET | `/api/images` |
| AI 标签 | POST | `/api/images/generate-tags` |
| AI 描述 | POST | `/api/images/generate-description` |
| 以图搜图 | POST | `/api/search/image` |
| 文本搜索 | POST | `/api/search/text` |
| 混合搜索 | GET | `/api/search` |
| **去背景** | POST | `/api/process/remove-bg` |
| 批量向量化 | POST | `/api/images/batch-vectorize` |
| 标签初始化 | POST | `/api/tags/seed` |
| 热门标签 | GET | `/api/tags/hot` |

---

## 8. Cloudflare 资源总览

| 资源类型 | 名称 | ID/标识符 |
|----------|------|-----------|
| Worker | manidala-image | soodooi2018.manidala-image |
| D1 Database | manidala-db | 9aa23fdd-5100-413d-94d7-448c709e5abc |
| R2 Bucket | manidala-images | - |
| Vectorize | manidala-image-index | - |
| Vectorize | image-embeddings | - |

---

> 📝 **提示**: 去背景功能使用 Imagga API，如需使用 Cloudflare AI 版本，请参考 `manidala-v1/workers/manidala-image/src/index.js` 中的注释说明。
