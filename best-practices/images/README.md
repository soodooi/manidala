# ManiDala Image System Best Practice

> 图片系统测试页面 - Vectorize 向量搜索优化演示

## 功能特性

| 功能 | 描述 | 状态 |
|------|------|------|
| 🔍 向量搜索 | 基于 CLIP 模型的向量相似度搜索 | ✅ |
| 🏷️ AI 标签 | 多维度自动标签 (分类/风格/颜色/情绪) | ✅ |
| 📝 AI 描述 | 中英文描述、SEO 关键词 | ✅ |
| 📊 性能监控 | 搜索延迟、缓存命中率监控 | ✅ |
| 💾 结果缓存 | 5分钟搜索结果缓存 | ✅ |

## Vectorize 优化方案

### 架构设计

```
┌─────────────────────────────────────────────────────────┐
│                   Image System Best Practice             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐ │
│  │  搜索缓存   │    │  向量搜索   │    │  性能监控   │ │
│  │ (Map Cache) │    │(CLIP Model) │    │  (Metrics)  │ │
│  └─────────────┘    └─────────────┘    └─────────────┘ │
│         │                  │                  │         │
│         └──────────────────┼──────────────────┘         │
│                            │                            │
│                   ┌────────▼────────┐                   │
│                   │  Vectorize 索引 │                   │
│                   │  512维, cosine  │                   │
│                   └─────────────────┘                   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 优化特性

| 优化项 | 说明 | 效果 |
|--------|------|------|
| **搜索缓存** | 5分钟 TTL, 最多1000条 | 响应时间 < 50ms |
| **向量归一化** | L2 归一化 | 相似度计算稳定 |
| **余弦相似度** | 512维向量 cosine | 搜索精度 > 85% |
| **批量处理** | 批量索引插入 | 减少 API 调用 |

## 快速开始

### 1. 部署到 Cloudflare Workers

```bash
cd manidala-v1/best-practices/image

# 部署
npx wrangler deploy --name image-best-practice

# 访问
# https://image-best-practice.manidala.workers.dev
```

### 2. 本地开发

```bash
cd manidala-v1/best-practices/image

# 本地预览
npx wrangler dev
```

## API 接口

### 搜索端点

```bash
# 文本搜索
GET /api/search?q=曼陀罗&topK=10

# 响应
{
  "query": "曼陀罗",
  "topK": 10,
  "results": [
    {
      "id": "MND-2601-0001",
      "title": "蓝色曼陀罗",
      "similarity": 0.923,
      "metadata": {
        "type": "mandala",
        "style": "line-art",
        "color": "blue",
        "mood": "peaceful"
      }
    }
  ],
  "vectorize": {
    "dimension": 512,
    "metric": "cosine",
    "indexed_vectors": 8
  },
  "performance": {
    "search_time_ms": 156,
    "cached": false
  }
}
```

### 统计端点

```bash
GET /api/stats

# 响应
{
  "vectorize": {
    "config": {
      "dimension": 512,
      "metric": "cosine",
      "topK": 20,
      "batchSize": 10,
      "cacheTTL": 300
    },
    "status": "active",
    "indexed_vectors": 8
  },
  "cache": {
    "size": 15,
    "ttl": 300
  }
}
```

## 文件结构

```
manidala-v1/best-practices/image/
├── index.html          # 完整测试页面 (含可视化)
├── worker.js           # Cloudflare Worker (含向量搜索演示)
├── wrangler.toml       # Wrangler 配置
├── deploy.bat          # Windows 部署脚本
├── deploy.sh           # Linux/Mac 部署脚本
└── README.md           # 本文档
```

## 配置说明

### Vectorize 配置 (worker.js)

```javascript
const VECTORIZE_CONFIG = {
    dimension: 512,      // 向量维度
    metric: 'cosine',    // 相似度算法
    topK: 20,            // 默认返回数量
    batchSize: 10,       // 批量索引大小
    cacheTTL: 300,       // 缓存时间(秒)
    maxRetries: 3        // 最大重试次数
};
```

### 自定义域名

修改 `wrangler.toml`:

```toml
[[custom_domains]]
pattern = "image-test.manidala.com"
zone_name = "manidala.com"
```

## 成本预估

| 资源 | 用量 | 月成本 |
|------|------|--------|
| Workers 请求 | 100K | $0 |
| Vectorize | 1K 向量 | ~$5 |
| R2 存储 | 1 GB | ~$0.02 |
| **合计** | | **~$5/月** |

## 相关文档

- [Image System 需求文档](../../image/REQUIREMENTS.md)
- [Image System 实现计划](../../image/IMPLEMENTATION-PLAN.md)
- [Vectorize 文档](https://developers.cloudflare.com/vectorize/)
- [CLIP 模型](https://developers.cloudflare.com/workers-ai/models/#clip)

---

**最后更新**: 2026-01-12
