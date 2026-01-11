# Image System 开发功能需求整理

> **版本**: v2.0  
> **更新日期**: 2026-01-11  
> **状态**: 重新开发

---

## 目录

1. [系统概述](#1-系统概述)
2. [核心功能模块](#2-核心功能模块)
3. [技术架构](#3-技术架构)
4. [数据库设计](#4-数据库设计)
5. [API 接口规范](#5-api-接口规范)
6. [开发任务清单](#6-开发任务清单)
7. [优先级与里程碑](#7-优先级与里程碑)

---

## 1. 系统概述

### 1.1 产品定位

Manidala 图片系统是一个面向艺术创作者的图片管理、搜索和处理平台，支持：

- 创作者上传、管理和展示作品
- 基于 AI 的智能图片分类和标签
- CLIP 向量搜索（以图搜图、文本搜图）
- 图片去背景等 AI 处理功能
- 与 Creator Hub 创作者中心集成

### 1.2 核心业务场景

| 场景 | 用户 | 描述 |
|------|------|------|
| 作品上传 | 创作者 | 上传曼陀罗/艺术作品，自动生成 SPU 编码 |
| 作品管理 | 创作者/管理员 | 查看、编辑、删除作品，管理标签 |
| 智能分类 | 系统 | AI 自动识别图片类型（MND/GEO/NAT/ABS/ART） |
| 以图搜图 | 创作者/用户 | 上传图片找相似作品 |
| 文本搜图 | 创作者/用户 | 输入关键词找匹配图片 |
| 局部搜索 | 创作者 | 框选图片区域搜索相似风格 |
| 图片处理 | 创作者 | 一键抠图、去背景 |

---

## 2. 核心功能模块

### 2.1 图片上传模块

**功能描述**: 支持创作者上传图片作品，自动处理并生成多版本

**核心能力**:
- [ ] 多格式支持: JPG, PNG, WebP, 最大 50MB
- [ ] 自动生成多版本:
  - `original` - 原图保存 (用户下载)
  - `print` - 生产图 (PNG, 300DPI, sRGB, 带Alpha)
  - `thumb` - 缩略图 (100px, WebP)
  - `small` - 小图 (400px, WebP)
  - `medium` - 中图 (800px, WebP)
- [ ] SPU 编码自动生成（格式: `MND-{年月}-{序号}`）
- [ ] 创作者关联（artist_id）
- [ ] 自动提取图片元数据 (尺寸/DPI/色彩空间)
- [ ] **上传后自动触发 AI 处理流水线**

**API 端点**:
```
POST /api/images
Content-Type: multipart/form-data

参数:
- image: 图片文件 (必填)
- artist: 创作者 ID (必填)
- title: 作品标题 (选填)
- description: 作品描述 (选填)
```

### 2.2 AI 自动标签模块 🏷️

**功能描述**: 基于 CLIP 模型的多维度自动标签系统 (参考 Pinterest Pin2Interest)

**标签维度**:

| 维度 | 说明 | 示例 |
|------|------|------|
| **Taxonomy** | 层级分类 (10级深度) | mandala → floral_mandala |
| **Style** | 风格标签 | watercolor, line-art, flat, hand-drawn |
| **Color** | 颜色标签 | colorful, pastel, black-white, neon |
| **Mood** | 情绪/氛围 | peaceful, energetic, dreamy, elegant |

**顶级分类 (24个)**:
- Art & Illustration, Mandala, Geometric, Nature, Animals, Abstract
- Patterns, Typography, Spiritual, Vintage, Minimalist, Boho
- Tribal, Psychedelic, Watercolor, Line Art, Cartoon, Pop Art
- Celestial, Seasonal, Quotes, Cultural, Fantasy, Modern

**实现方式**:
1. CLIP 特征提取 (`@cf/openai/clip-vit-base-patch32`)
2. 与预设分类提示词计算相似度
3. 多标签输出 (每个维度 top-k)
4. 置信度评分 (0-1)

**输出示例**:
```json
{
  "taxonomy": [
    { "level": 1, "label": "mandala", "label_zh": "曼陀罗", "score": 0.92 },
    { "level": 2, "label": "floral_mandala", "label_zh": "花卉曼陀罗", "score": 0.85 }
  ],
  "style": [{ "label": "line-art", "score": 0.88 }],
  "color": [{ "label": "black-white", "score": 0.95 }],
  "mood": [{ "label": "peaceful", "score": 0.82 }]
}
```

### 2.3 AI 自动描述模块 📝

**功能描述**: 使用视觉语言模型为图片自动生成描述文本

**生成内容**:
- [ ] 中文描述 (50-100字)
- [ ] 英文描述 (50-100 words)
- [ ] SEO 关键词 (5-10个)
- [ ] 商品标题建议

**实现方式**:
1. 使用 Cloudflare AI 视觉模型 (`@cf/llava-hf/llava-1.5-7b-hf` 或类似)
2. 结合已识别的标签生成更准确的描述
3. 针对 POD 产品场景优化提示词

**提示词模板**:
```
You are an art description expert for a Print-on-Demand platform.
Describe this artwork in a way that appeals to buyers.
Include: visual elements, style, mood, suitable products.
Tags detected: {tags}
```

**输出示例**:
```json
{
  "description_zh": "一幅精美的花卉曼陀罗线条艺术作品，以黑白配色呈现优雅的对称图案。细腻的花瓣和几何元素交织，营造出宁静祥和的氛围，非常适合用于T恤、帆布包等产品印刷。",
  "description_en": "An elegant floral mandala line art featuring intricate symmetrical patterns in black and white. Delicate petals intertwine with geometric elements, creating a peaceful and harmonious atmosphere. Perfect for t-shirts, tote bags, and home decor prints.",
  "seo_keywords": ["mandala", "floral", "line art", "black white", "meditation", "zen"],
  "title_suggestion": "Peaceful Floral Mandala | 宁静花卉曼陀罗"
}
```

### 2.4 向量搜索模块 🔍

**功能描述**: 基于 CLIP 特征的向量相似度搜索

**搜索类型**:

| 搜索类型 | 描述 | 技术实现 |
|----------|------|----------|
| 以图搜图 | 上传图片找相似 | CLIP 图片编码 → Vectorize |
| 文本搜图 | 输入关键词找图片 | CLIP 文本编码 → Vectorize |
| 标签搜索 | 按标签筛选 | 数据库查询 + 向量排序 |
| 局部搜索 | 框选区域搜索 | Canvas 裁剪 → CLIP → Vectorize |
| 相似推荐 | 基于图片推荐 | 向量最近邻检索 |

**向量配置**:
- 维度: 512 维
- 相似度算法: 余弦相似度 (cosine)
- 模型: `clip-vit-base-patch32`
- 索引: Cloudflare Vectorize `image-embeddings`

**混合搜索**:
支持标签筛选 + 向量排序的混合搜索：
```
GET /api/search?tags=mandala,floral&style=watercolor&q=healing&top_k=20
```

### 2.5 图片处理模块 🖼️

**功能描述**: 图片格式转换与 AI 处理

**处理功能**:
- [x] 抠图/去背景（阿里云 API）
- [ ] Print 版本生成 (PNG, 300DPI, sRGB, Alpha)
- [ ] 多尺寸缩略图生成
- [ ] 格式转换 (WebP 优化)

### 2.6 SPU 编码系统

**编码规则**: `MND-{年月}-{序号}` (简化版)

**示例**: `MND-2601-0078`

**说明**: 类型信息由 AI 标签系统提供，SPU 仅作唯一标识。

### 2.7 创作者管理模块

**功能描述**: 管理艺术家/创作者信息

**创作者信息**:
- 基本信息（姓名、邮箱、头像、简介）
- 作品统计（作品数、销售数、收入）
- 认证状态
- 分成比例（默认 70%）

---

## 3. 技术架构

### 3.1 系统架构图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Manidala 图片系统                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  前端层                                                                   │
│  ├── Creator Hub 创作者后台                                              │
│  ├── mnd-admin 管理后台                                                 │
│  └── 独立搜索页面 (test.html)                                           │
│                                                                         │
│  ▼                                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    Cloudflare Workers                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │   │
│  │  │ 图片上传处理 │──▶│ CLIP 特征   │──▶│ Vectorize 向量索引      │  │   │
│  │  │             │  │ 提取         │  │ + D1 元数据存储         │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────────────┘  │   │
│  │         │                  │                    │                 │   │
│  │         ▼                  ▼                    ▼                 │   │
│  │  ┌───────────────────────────────────────────────────────────┐  │   │
│  │  │                    Cloudflare R2                          │  │   │
│  │  │  /originals/    /thumbnails/    /processed/    /cropped/  │  │   │
│  │  └───────────────────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.2 技术栈

| 组件 | 技术 | 用途 |
|------|------|------|
| **运行时** | Cloudflare Workers | 无服务器边缘计算 |
| **存储** | Cloudflare R2 | 原图、缩略图、处理后图片存储 |
| **数据库** | Cloudflare D1 | 图片元数据、标签、用户数据 |
| **向量检索** | Cloudflare Vectorize | CLIP 向量索引 |
| **AI 模型** | @cf/openai/clip-vit-base-patch32 | 图片/文本特征提取 |
| **抠图 API** | 阿里云市场 API | 图片去背景 |

### 3.3 资源清单

| 资源类型 | 名称 | ID/配置 | 状态 |
|----------|------|---------|------|
| R2 | `manidala-images` | - | ✅ 已有 |
| D1 | `manidala-db` | `9aa23fdd-5100-413d-94d7-448c709e5abc` | ✅ 已有 |
| Vectorize | `image-embeddings` | 512维, cosine | ✅ 已创建 |
| Worker | `manidala-images` | images.manidala.com | ✅ 已部署 |
| Worker | `manidala-image-processing` | image-processor | ✅ 已部署 |
| Worker | `manidala-image-search` | manidala-image-search.soodooi2018.workers.dev | ✅ 已部署 |

---

## 4. 数据库设计

### 4.1 核心表结构

#### images 表（图片主表）

```sql
CREATE TABLE images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    
    -- 文件信息
    filename TEXT NOT NULL,           -- R2 存储路径
    url TEXT NOT NULL,                -- 访问 URL
    thumbnail_url TEXT,               -- 缩略图 URL
    mime_type TEXT DEFAULT 'image/jpeg',
    size INTEGER,                     -- 文件大小 (bytes)
    width INTEGER,                    -- 图片宽度
    height INTEGER,                   -- 图片高度
    
    -- 图片信息
    title TEXT,                       -- 作品标题
    description TEXT,                 -- 作品描述
    artist TEXT,                      -- 创作者 ID (关联 creator-hub)
    
    -- SPU 信息
    spu_code TEXT UNIQUE,             -- SPU 编码 (唯一标识)
    image_type TEXT,                  -- 图片类型 (MND/GEO/NAT/ABS/ART)
    
    -- AI 增强
    ai_tags TEXT,                     -- AI 生成的标签
    ai_description TEXT,              -- AI 生成描述
    
    -- 向量索引状态
    vector_indexed INTEGER DEFAULT 0, -- 是否已索引
    
    -- 状态
    published INTEGER DEFAULT 1,      -- 是否发布
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_images_artist ON images(artist);
CREATE INDEX idx_images_spu ON images(spu_code);
CREATE INDEX idx_images_type ON images(image_type);
CREATE INDEX idx_images_vectorized ON images(vector_indexed);
```

#### image_vectors 表（向量索引记录）

```sql
CREATE TABLE image_vectors (
    image_id INTEGER PRIMARY KEY,
    vector_id TEXT NOT NULL,          -- Vectorize vector ID
    dimensions INTEGER DEFAULT 512,
    model TEXT DEFAULT 'clip-vit-base-patch32',
    indexed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id)
);
```

#### search_history 表（搜索历史）

```sql
CREATE TABLE search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    query_type TEXT,                  -- 'image', 'crop', 'text'
    query_image_id INTEGER,           -- 如果是图片搜索
    query_text TEXT,                  -- 如果是文本搜索
    crop_coordinates TEXT,            -- 如果是局部搜索: JSON {x,y,w,h}
    results_count INTEGER,
    took_ms INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_search_history_user ON search_history(user_id);
CREATE INDEX idx_search_history_created ON search_history(created_at DESC);
```

#### artists 表（创作者信息）

```sql
CREATE TABLE artists (
    id TEXT PRIMARY KEY,              -- 创作者 ID (与 creator-hub 用户 ID 关联)
    name TEXT NOT NULL,               -- 创作者姓名/昵称
    email TEXT,                       -- 邮箱
    avatar_url TEXT,                  -- 头像 URL
    bio TEXT,                         -- 个人简介
    status TEXT DEFAULT 'active',     -- 状态: active, pending, suspended
    verified INTEGER DEFAULT 0,       -- 是否认证创作者
    total_artworks INTEGER DEFAULT 0, -- 作品总数
    total_sales INTEGER DEFAULT 0,    -- 销售总数
    total_revenue REAL DEFAULT 0,     -- 总收入
    commission_rate REAL DEFAULT 0.7, -- 分成比例 (默认 70%)
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### ai_tag_predictions 表（AI 标签预测）

```sql
CREATE TABLE ai_tag_predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    predicted_type TEXT NOT NULL,      -- 'MND', 'GEO', 'NAT', 'ABS', 'ART'
    clip_scores TEXT,                  -- JSON: {"MND": 0.85, "GEO": 0.12, ...}
    confidence REAL,                   -- 最高分数
    model_version TEXT DEFAULT 'clip-v1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id)
);
```

#### tag_feedback 表（用户反馈）

```sql
CREATE TABLE tag_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    ai_predicted_type TEXT,            -- AI 预测的类型
    user_action TEXT NOT NULL,         -- 'confirm', 'reject', 'correct'
    correct_type TEXT,                 -- 用户修正的类型
    user_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id)
);
```

---

## 5. API 接口规范

### 5.1 图片上传 API

**端点**: `POST https://images.manidala.com/api/images`

**请求参数**:
```
Content-Type: multipart/form-data

| 字段      | 类型   | 必填 | 说明                    |
|-----------|--------|------|-------------------------|
| image     | File   | ✅   | 图片文件 (支持 jpg/png/webp) |
| artist    | String | ✅   | 创作者 ID               |
| title     | String | ❌   | 作品标题                |
| description | String | ❌ | 作品描述                |
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 78,
    "spu_code": "MND-2601-0078",
    "urls": {
      "original": "https://images.manidala.com/originals/...",
      "print": "https://images.manidala.com/print/...",
      "thumb": "https://images.manidala.com/thumb/...",
      "small": "https://images.manidala.com/small/...",
      "medium": "https://images.manidala.com/medium/..."
    },
    "specs": {
      "width": 3000,
      "height": 3000,
      "dpi": 300,
      "format": "png",
      "color_space": "sRGB",
      "has_alpha": true
    },
    "ai_processing": {
      "status": "queued",
      "tasks": ["tags", "description", "vector"]
    }
  },
  "message": "图片上传成功，AI 处理已排队"
}
```

### 5.2 获取图片详情 (含 AI 结果)

**端点**: `GET https://images.manidala.com/api/images/{id}`

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 78,
    "spu_code": "MND-2601-0078",
    "urls": { ... },
    "specs": { ... },
    "tags": {
      "taxonomy": [
        { "level": 1, "label": "mandala", "label_zh": "曼陀罗", "score": 0.92 },
        { "level": 2, "label": "floral_mandala", "label_zh": "花卉曼陀罗", "score": 0.85 }
      ],
      "style": [{ "label": "line-art", "label_zh": "线条艺术", "score": 0.88 }],
      "color": [{ "label": "black-white", "label_zh": "黑白", "score": 0.95 }],
      "mood": [{ "label": "peaceful", "label_zh": "平静", "score": 0.82 }]
    },
    "ai_description": {
      "zh": "一幅精美的花卉曼陀罗线条艺术作品...",
      "en": "An elegant floral mandala line art...",
      "seo_keywords": ["mandala", "floral", "line art"],
      "title_suggestion": "Peaceful Floral Mandala"
    },
    "vector_indexed": true,
    "artist": "artist_12345",
    "created_at": "2026-01-11T10:30:00Z"
  }
}
```

### 5.3 图片列表 API

**端点**: `GET https://images.manidala.com/api/images`

**查询参数**:
```
| 参数    | 类型    | 说明                    |
|---------|---------|-------------------------|
| limit   | Integer | 返回数量 (默认 50)      |
| offset  | Integer | 偏移量 (默认 0)         |
| artist  | String  | 按创作者筛选            |
| tags    | String  | 按标签筛选 (逗号分隔)   |
| style   | String  | 按风格筛选              |
| color   | String  | 按颜色筛选              |
```

### 5.4 以图搜图 API

**端点**: `POST https://images.manidala.com/api/search/image`

**请求参数**:
```
Content-Type: multipart/form-data

| 字段   | 类型   | 必填 | 说明                    |
|--------|--------|------|-------------------------|
| image  | File   | ✅   | 图片文件                |
| top_k  | Integer| ❌   | 返回数量 (默认 20)      |
| threshold | Float | ❌ | 相似度阈值 (默认 0.5)   |
| tags   | String | ❌   | 标签筛选 (可选)         |
```

**响应示例**:
```json
{
  "success": true,
  "query_type": "image",
  "results": [
    {
      "image_id": 123,
      "similarity": 0.92,
      "url": "https://images.manidala.com/...",
      "thumbnail_url": "https://images.manidala.com/thumb/...",
      "title": "蓝色曼陀罗",
      "tags": ["mandala", "floral", "blue"],
      "artist": "user_456"
    }
  ],
  "total": 15,
  "took_ms": 245
}
```

### 5.5 文本搜图 API

**端点**: `POST https://images.manidala.com/api/search/text`

**请求参数**:
```json
{
  "query": "治愈系蓝色曼陀罗",
  "top_k": 20,
  "tags": ["mandala"],
  "style": ["watercolor"]
}
```

### 5.6 混合搜索 API

**端点**: `GET https://images.manidala.com/api/search`

**查询参数**:
```
| 参数    | 类型    | 说明                    |
|---------|---------|-------------------------|
| q       | String  | 文本查询 (向量搜索)     |
| tags    | String  | 标签筛选 (逗号分隔)     |
| style   | String  | 风格筛选                |
| color   | String  | 颜色筛选                |
| mood    | String  | 情绪筛选                |
| top_k   | Integer | 返回数量                |
```

**示例**:
```
GET /api/search?q=healing&tags=mandala,floral&style=watercolor&top_k=20
```

### 5.7 获取标签分类树

**端点**: `GET https://images.manidala.com/api/taxonomy`

**查询参数**:
```
| 参数    | 类型    | 说明                    |
|---------|---------|-------------------------|
| type    | String  | 类型: category/style/color/mood |
| level   | Integer | 层级深度 (默认 2)       |
| parent  | String  | 父级标签代码            |
```

### 5.8 抠图 API

**端点**: `POST https://images.manidala.com/api/process/remove-bg`

**请求参数**:
```
Content-Type: multipart/form-data

| 字段   | 类型   | 必填 | 说明                    |
|--------|--------|------|-------------------------|
| image  | File   | ✅   | 图片文件                |
```

**响应示例**:
```json
{
  "success": true,
  "url": "https://images.manidala.com/processed/nobg-xxx.png",
  "message": "Background removed successfully"
}
```

### 5.9 标签反馈 API

**端点**: `POST https://images.manidala.com/api/images/{id}/tags/feedback`

**请求参数**:
```json
{
  "tag_id": 21,
  "action": "confirm"  // confirm, reject, add, remove
}
```

---

## 6. 开发任务清单

### 6.1 基础设施层

#### Phase 1: 数据库与存储 (Day 1-2)

- [ ] 验证并更新 images 表结构 (新增字段)
- [ ] 创建 tag_taxonomy 表 (标签分类体系)
- [ ] 创建 image_tags 表 (图片标签关联)
- [ ] 创建 tag_feedback 表 (用户反馈)
- [ ] 初始化标签分类数据 (24个顶级 + 子分类)
- [ ] 创建 image_vectors 表
- [ ] 创建 artists 表

### 6.2 核心功能层

#### Phase 2: 图片上传与处理 (Day 3-6)

- [ ] 图片上传 Worker
  - [ ] 文件上传到 R2
  - [ ] 入口校验 (格式/尺寸/大小)
  - [ ] 元数据提取 (尺寸/DPI/色彩空间)
  - [ ] Print 版本生成 (PNG, 300DPI, sRGB, Alpha)
  - [ ] 多尺寸缩略图生成 (thumb/small/medium)
  - [ ] SPU 编码生成
  - [ ] 数据库写入
- [ ] 抠图功能（阿里云 API）

#### Phase 3: AI 标签系统 (Day 7-12)

- [ ] CLIP 模型集成
- [ ] 标签提示词设计与调优
  - [ ] Taxonomy 分类提示词
  - [ ] Style 风格提示词
  - [ ] Color 颜色提示词
  - [ ] Mood 情绪提示词
- [ ] 多标签预测算法
- [ ] 置信度计算
- [ ] 标签写入数据库
- [ ] 用户反馈收集接口

#### Phase 4: AI 描述生成 (Day 13-15)

- [ ] 视觉语言模型集成 (LLaVA 或类似)
- [ ] 提示词模板设计
- [ ] 中英文描述生成
- [ ] SEO 关键词提取
- [ ] 标题建议生成
- [ ] 描述写入数据库

#### Phase 5: 向量搜索系统 (Day 16-22)

- [ ] Vectorize 索引配置
- [ ] 图片向量提取与入库
- [ ] 以图搜图 API
- [ ] 文本搜图 API
- [ ] 混合搜索 API (标签 + 向量)
- [ ] 局部截图搜索 API
- [ ] 批量索引功能
- [ ] 相似推荐功能

### 6.3 应用层

#### Phase 6: 前端集成 (Day 23-30)

- [ ] 创作者上传界面
- [ ] 作品管理列表 (含标签展示)
- [ ] 搜索 UI 组件
  - [ ] 文本搜索输入
  - [ ] 标签筛选器
  - [ ] 以图搜图上传
  - [ ] 局部搜索 Canvas
- [ ] 搜索结果展示
- [ ] 作品详情页面 (含 AI 描述)
- [ ] 标签管理后台

---

## 7. 优先级与里程碑

### 7.1 优先级排序

| 优先级 | 功能 | 原因 |
|--------|------|------|
| P0 | 图片上传与多版本生成 | 核心业务基础 |
| P0 | AI 自动标签 | 核心差异化功能 |
| P0 | 向量搜索 (以图搜图/文本搜图) | 核心用户体验 |
| P1 | AI 自动描述 | 提升内容质量 |
| P1 | 混合搜索 (标签+向量) | 提升搜索精度 |
| P2 | 局部截图搜索 | 高级功能 |
| P2 | 抠图功能 | 增值服务 |
| P3 | 用户反馈系统 | 持续优化 |

### 7.2 里程碑计划

#### M1: 基础上传能力 (Week 1)

- [ ] 图片上传功能上线
- [ ] 多版本自动生成 (original/print/thumb/small/medium)
- [ ] SPU 编码系统运行
- [ ] 图片列表 API 可用

#### M2: AI 标签能力 (Week 2-3)

- [ ] CLIP 多标签预测上线
- [ ] 4 维度标签: Taxonomy/Style/Color/Mood
- [ ] 标签准确率达到 85%
- [ ] 标签筛选搜索可用

#### M3: AI 描述能力 (Week 3)

- [ ] 中英文描述自动生成
- [ ] SEO 关键词提取
- [ ] 标题建议生成

#### M4: 向量搜索能力 (Week 4-5)

- [ ] Vectorize 索引构建完成
- [ ] 以图搜图 API 上线
- [ ] 文本搜图 API 上线
- [ ] 混合搜索 API 上线
- [ ] 搜索响应时间 < 500ms

#### M5: 完整功能发布 (Week 6)

- [ ] 局部截图搜索上线
- [ ] 抠图功能优化
- [ ] 前端界面完善
- [ ] 性能优化
- [ ] 文档完善

### 7.3 性能指标

| 指标 | 目标值 | 说明 |
|------|--------|------|
| 图片上传响应时间 | < 2s | 不含 AI 分类 |
| AI 分类响应时间 | < 5s | 单张图片 |
| 搜索响应时间 | < 500ms | P95 |
| 搜索准确率 | > 85% | 相关性评分 |
| 系统可用性 | > 99.9% | SLA |

### 7.4 成本预估

| 资源 | 月预估用量 | 月成本 |
|------|------------|--------|
| Workers 请求 | 100K 次 | $0 |
| R2 存储 | 10 GB | ~$0.15 |
| R2 带宽 | 5 GB | ~$0.10 |
| D1 读写 | 1M 次 | ~$0.10 |
| Vectorize | 100K 向量 | ~$5.00 |
| AI 推理 | 10K 次 | ~$0.50 |
| **合计** | | **~$6/月** |

---

## 附录

### A. 相关文档

- [IMAGE-UPLOAD-API.md](./image-system/IMAGE-UPLOAD-API.md) - 上传 API 文档
- [img-readme.md](./image-system/img-readme.md) - 开发总结
- [image-search/README.md](./image-system/image-search/README.md) - 搜索系统规划
- [schema-artists.sql](./image-system/schema-artists.sql) - 创作者表 Schema
- [schema-tags.sql](./image-system/schema-tags.sql) - 标签系统 Schema

### B. 部署命令

```bash
# 部署 manidala-images Worker
cd mnd-platform-v1/recommend-system/workers
npx wrangler deploy --config wrangler-images.toml

# 部署 image-processor Worker
cd mnd-platform-v1/image-system
npx wrangler deploy

# 部署 image-search Worker
cd mnd-platform-v1/image-system/image-search
npx wrangler deploy

# 执行数据库迁移
npx wrangler d1 execute manidala-db --file=./schema-tags.sql --remote
npx wrangler d1 execute manidala-db --file=./schema-artists.sql --remote
```

### C. 配置变量

```toml
# wrangler.toml 需要配置的变量

[[d1_databases]]
binding = "DB"
database_name = "manidala-db"
database_id = "9aa23fdd-5100-413d-94d7-448c709e5abc"

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "manidala-images"

[[vectorize]]
binding = "VECTOR_INDEX"
index_name = "image-embeddings"

[ai]
binding = "AI"
```

---

**文档维护**: 本文档随项目迭代持续更新  
**最后更新**: 2026-01-11
