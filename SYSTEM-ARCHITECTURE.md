# ManiDala 系统架构

> **版本**: 3.0 | **状态**: 规划中 | **日期**: 2026-01-13
> **架构师**: Roo

> **更新说明**: 整合首页、设计器、数据来源的完整系统架构

---

## 目录

1. [系统概述](#1-系统概述)
2. [数据来源](#2-数据来源)
3. [页面架构](#3-页面架构)
4. [前端展示架构](#4-前端展示架构)
5. [后端API架构](#5-后端api架构)
6. [推荐系统](#6-推荐系统)
7. [数据库设计](#7-数据库设计)
8. [部署架构](#8-部署架构)
9. [实施计划](#9-实施计划)

---

## 1. 系统概述

### 1.1 系统定位

ManiDala 是一个 POD（Print on Demand）定制平台，提供产品展示、设计器工具和图片资源服务。

### 1.2 核心页面

| 页面 | 路径 | 功能描述 | 数据来源 |
|------|------|----------|----------|
| **首页** | `/` | 产品展示、成品展示、图片瀑布流 | products, designs, images |
| **设计器** | `/designer` | 产品展示、图片展示、设计工具 | products, images |
| **产品详情** | `/products/:id` | 产品详细信息 | products |
| **成品详情** | `/designs/:id` | 设计成品详情 | designs |
| **图片浏览** | `/images` | 图片瀑布流展示 | images |

### 1.3 系统架构图

```mermaid
graph TB
    subgraph 用户层
        User[用户浏览器]
    end

    subgraph CDN层
        Cloudflare[Cloudflare CDN]
    end

    subgraph 前端层
        Frontend[前端应用 manidala-front]
    end

    subgraph API层
        ImagesWorker[Images Worker<br/>images.manidala.com]
        RecWorker[Recommendation Worker<br/>rec.manidala.com]
        AdminAPI[Admin API<br/>admin.manidala.com]
        DesignerAPI[Designer Worker]
    end

    subgraph 数据层
        D1[D1 Database]
        R2[R2 Storage]
        Vectorize[Vectorize]
        AI[Cloudflare AI]
    end

    subgraph 数据来源
        SDS[SDS API<br/>产品数据]
        Shoplazza[Shoplazza<br/>成品数据]
        Crawler[爬虫系统<br/>图片数据]
        UserUpload[用户上传]
    end

    User --> Cloudflare
    Cloudflare --> Frontend
    Frontend --> ImagesWorker
    Frontend --> RecWorker
    Frontend --> AdminAPI
    Frontend --> DesignerAPI

    ImagesWorker --> D1
    ImagesWorker --> R2
    ImagesWorker --> AI
    ImagesWorker --> Vectorize

    RecWorker --> D1
    RecWorker --> Vectorize

    AdminAPI --> D1
    AdminAPI --> R2

    DesignerAPI --> D1
    DesignerAPI --> R2
    DesignerAPI --> SDS

    SDS --> AdminAPI
    Shoplazza --> AdminAPI
    Crawler --> ImagesWorker
    UserUpload --> ImagesWorker
```

---

## 2. 数据来源

### 2.1 数据源架构

```
┌─────────────────────────────────────────────────────────────────┐
│                      数据来源架构                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Products (产品数据)                   │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │   │
│  │  │   SDS API   │  │  D1存储     │  │  缓存层     │     │   │
│  │  │             │  │  products表 │  │             │     │   │
│  │  │  • 成本价   │  │             │  │  • 产品列表 │     │   │
│  │  │  • 分类     │  │             │  │  • 热门产品 │     │   │
│  │  │  • 规格     │  │             │  │  • 推荐产品 │     │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Designs (成品数据)                    │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │   │
│  │  │  Designer   │  │  D1存储     │  │ Shoplazza   │     │   │
│  │  │             │  │  designs表  │  │             │     │   │
│  │  │  • 设计数据 │  │             │  │  • 销售数据 │     │   │
│  │  │  • 预览图   │  │             │  │  • 上架状态 │     │   │
│  │  │  • 价格     │  │             │  │             │     │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Images (图片数据)                     │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │   │
│  │  │   爬虫采集  │  │  用户上传   │  │  外部API    │     │   │
│  │  │             │  │             │  │             │     │   │
│  │  │  • 50,000+  │  │  • 持续增长 │  │  • Unsplash │     │   │
│  │  │  • Pinterest│  │  • R2存储   │  │  • ArtStation│    │   │
│  │  │  • ArtStation│  │             │  │             │     │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘     │   │
│  │                          │                              │   │
│  │                          ▼                              │   │
│  │              ┌─────────────────────┐                   │   │
│  │              │  Vectorize 向量索引  │                   │   │
│  │              │  (语义搜索支持)       │                   │   │
│  │              └─────────────────────┘                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 数据表关系

```
┌─────────────────────────────────────────────────────────────────┐
│                      数据表关系图                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐      │
│  │  products   │     │   designs   │     │   images    │      │
│  │  (产品模板)  │     │  (设计成品)  │     │  (图片资源)  │      │
│  └──────┬──────┘     └──────┬──────┘     └──────┬──────┘      │
│         │                   │                   │               │
│         │    ┌──────────────┼──────────────┐    │               │
│         │    │              │              │    │               │
│         ▼    ▼              ▼              ▼    ▼               │
│  ┌──────────────────────────────────────────────────────┐      │
│  │                   entity_tags                         │      │
│  │              (实体标签关联表)                          │      │
│  └──────────────────────────────────────────────────────┘      │
│                              │                                 │
│                              ▼                                 │
│  ┌──────────────────────────────────────────────────────┐      │
│  │                     tags                              │      │
│  │                   (标签系统)                          │      │
│  └──────────────────────────────────────────────────────┘      │
│                                                                 │
│  ┌──────────────────────────────────────────────────────┐      │
│  │                 user_behaviors                        │      │
│  │                (用户行为追踪 - 推荐系统)               │      │
│  └──────────────────────────────────────────────────────┘      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. 页面架构

### 3.1 首页架构

```
┌─────────────────────────────────────────────────────────────────┐
│                         首页布局                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   Header (导航栏)                        │   │
│  │   Logo | 产品 | 成品 | 图片 | 搜索框 | 登录/注册        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                 Hero Banner (横幅广告)                   │   │
│  │         [精美设计展示 + 行动号召按钮]                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 1: 产品展示 (Product Showcase)         │   │
│  │   ┌─────────────────────────────────────────────────┐   │   │
│  │   │  标题: "精选产品模板" | 查看更多链接              │   │   │
│  │   │  智能推荐: 基于用户浏览历史推荐产品               │   │   │
│  │   │  数据来源: products 表 + SDS API                 │   │   │
│  │   └─────────────────────────────────────────────────┘   │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐               │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                       │   │
│  │   │片│ │片│ │片│ │片│ │片│ │片│                       │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 2: 成品展示 (Design Showcase)          │   │
│  │   ┌─────────────────────────────────────────────────┐   │   │
│  │   │  标题: "设计师作品" | 查看更多链接               │   │   │
│  │   │  排序: 最新 / 热门 / 推荐                        │   │   │
│  │   │  数据来源: designs 表 + Shoplazza               │   │   │
│  │   └─────────────────────────────────────────────────┘   │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐               │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                       │   │
│  │   │片│ │片│ │片│ │片│ │片│ │片│                       │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 3: 图片瀑布流 (Image Masonry)          │   │
│  │   ┌─────────────────────────────────────────────────┐   │   │
│  │   │  标题: "灵感图库"                                │   │   │
│  │   │  智能推荐: 基于用户偏好推荐图片                   │   │   │
│  │   │  搜索框: 支持文字/图片搜索                       │   │   │
│  │   │  标签过滤: 风格/主题/色彩                        │   │   │
│  │   │  数据来源: images 表 + Vectorize                │   │   │
│  │   └─────────────────────────────────────────────────┘   │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐               │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                       │   │
│  │   │高│ │低│ │高│ │低│ │高│ │低│                       │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                     Footer (页脚)                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 设计器页面架构

```
┌─────────────────────────────────────────────────────────────────┐
│                      设计器页面布局                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   Header (导航栏)                        │   │
│  │   Logo | 回到首页 | 保存设计 | 发布按钮                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌───────────────┬─────────────────────────────────────────┐   │
│  │               │                                         │   │
│  │  产品列表     │              设计画布                    │   │
│  │  (左侧面板)   │           (Center Canvas)               │   │
│  │               │                                         │   │
│  │  ┌─────────┐ │   ┌─────────────────────────────┐       │   │
│  │  │产品卡片 │ │   │                             │       │   │
│  │  │智能推荐 │ │   │      [设计预览区域]          │       │   │
│  │  └─────────┘ │   │                             │       │   │
│  │  ┌─────────┐ │   └─────────────────────────────┘       │   │
│  │  │分类筛选 │ │                                         │   │
│  │  └─────────┘ │           工具栏                        │   │
│  │  ┌─────────┐ │   [文字] [图片] [颜色] [滤镜]           │   │
│  │  │产品卡片 │ │                                         │   │
│  │  └─────────┘ │                                         │   │
│  │  ┌─────────┐ │                                         │   │
│  │  │产品卡片 │ │                                         │   │
│  │  └─────────┘ │                                         │   │
│  │               │                                         │   │
│  ├───────────────┴─────────────────────────────────────────┤   │
│  │              图片资源面板 (底部)                          │   │
│  │   ┌─────────────────────────────────────────────────┐   │   │
│  │   │  [搜索框: 文字/图片搜索]  [智能推荐] [我的上传]  │   │   │
│  │   ├─────────────────────────────────────────────────┤   │   │
│  │   │  [推荐] [我的上传] [收藏]                        │   │   │
│  │   ├─────────────────────────────────────────────────┤   │   │
│  │   │  图片网格（瀑布流）                               │   │   │
│  │   │  • 调用 Images Worker API                        │   │   │
│  │   │  • 显示相似度分数                                │   │   │
│  │   │  • 显示 AI 生成标签                              │   │   │
│  │   └─────────────────────────────────────────────────┘   │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐               │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                       │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. 前端展示架构

### 4.1 前端技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端框架** | Vue 3.4 | 组合式 API |
| **类型系统** | TypeScript 5.3 | 类型安全 |
| **构建工具** | Vite 5.1 | 快速构建 |
| **状态管理** | Pinia 2.1 | 官方推荐 |
| **样式方案** | TailwindCSS 3.4 | 原子化 CSS |
| **路由** | Vue Router 4.3 | SPA 路由 |
| **HTTP 客户端** | Axios 1.6 | API 请求 |

### 4.2 前端目录结构

```
manidala-front/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── ImageMasonry.vue        # 图片瀑布流组件
│   │   │   ├── ImageSearch.vue         # 智能搜索组件
│   │   │   ├── ProductCard.vue         # 产品卡片
│   │   │   └── DesignCard.vue          # 成品卡片
│   │   │
│   │   ├── layout/
│   │   │   ├── AppHeader.vue           # 导航栏
│   │   │   ├── AppFooter.vue           # 页脚
│   │   │   └── MainLayout.vue          # 主布局
│   │   │
│   │   ├── home/
│   │   │   ├── HeroBanner.vue          # 首页横幅
│   │   │   ├── ProductShowcase.vue     # 产品展示区域
│   │   │   ├── DesignShowcase.vue      # 成品展示区域
│   │   │   └── ImageGallerySection.vue # 图片瀑布流区域
│   │   │
│   │   └── designer/
│   │       ├── ProductSelector.vue     # 产品选择面板
│   │       ├── ImagePicker.vue         # 图片选择面板
│   │       ├── DesignerCanvas.vue      # 设计画布
│   │       └── ToolBar.vue             # 工具栏
│   │
│   ├── views/
│   │   ├── home/
│   │   │   └── index.vue               # 首页
│   │   ├── designer/
│   │   │   └── index.vue               # 设计器页面
│   │   ├── products/
│   │   │   ├── index.vue               # 产品列表
│   │   │   └── [id].vue                # 产品详情
│   │   ├── designs/
│   │   │   ├── index.vue               # 成品列表
│   │   │   └── [id].vue                # 成品详情
│   │   └── images/
│   │       └── index.vue               # 图片库页面
│   │
│   ├── stores/
│   │   ├── products.ts                 # 产品状态管理
│   │   ├── designs.ts                  # 成品状态管理
│   │   ├── images.ts                   # 图片状态管理
│   │   └── designer.ts                 # 设计器状态管理
│   │
│   ├── services/
│   │   ├── api.ts                      # Axios 封装
│   │   ├── products.ts                 # 产品 API
│   │   ├── designs.ts                  # 成品 API
│   │   ├── images.ts                   # 图片 API
│   │   └── recommendation.ts           # 推荐 API
│   │
│   └── composables/
│       ├── useProducts.ts              # 产品组合式函数
│       ├── useDesigns.ts               # 成品组合式函数
│       ├── useImages.ts                # 图片组合式函数
│       └── useSearch.ts                # 搜索组合式函数
```

### 4.3 组件数据流

```mermaid
sequenceDiagram
    participant U as 用户
    participant P as Page组件
    participant S as Store
    participant API as API层
    participant W as Worker
    participant DB as D1数据库
    participant V as Vectorize

    U->>P: 访问页面
    P->>S: 调用 fetchData()
    S->>API: HTTP请求
    API->>W: HTTP请求
    W->>DB: SQL查询
    DB-->>W: 数据
    W-->>API: JSON响应
    API-->>S: 数据
    S-->>P: 更新State
    P-->>U: 渲染页面
```

---

## 5. 后端API架构

### 5.1 API 端点设计

| 服务 | 域名 | 端点 | 功能 |
|------|------|------|------|
| **Images Worker** | images.manidala.com | `/api/images` | 图片列表、搜索、上传 |
| **Recommendation Worker** | rec.manidala.com | `/api/recommendations` | 推荐引擎、行为追踪 |
| **Admin API** | admin.manidala.com | `/api/products` | 产品管理 |
| **Admin API** | admin.manidala.com | `/api/designs` | 成品管理 |
| **Designer Worker** | designer.manidala.com | `/api/design` | 设计器功能 |

### 5.2 API 接口详情

#### 5.2.1 图片接口

```typescript
// GET /api/images
interface ImagesParams {
  page?: number;
  limit?: number;
  search?: string;           // 搜索关键词
  tags?: string[];           // 标签筛选
  sortBy?: 'createdAt' | 'popularity' | 'relevance';
  enableVectorSearch?: boolean; // 启用向量搜索
}

// GET /api/images/:id
interface Image {
  id: number;
  spu_code: string;
  urls: {
    original: string;
    print: string;
    thumb: string;
    small: string;
    medium: string;
  };
  tags: {
    taxonomy: { label: string; label_zh: string; score: number }[];
    style: { label: string; score: number }[];
    color: { label: string; score: number }[];
    mood: { label: string; score: number }[];
  };
  ai_description: {
    zh: string;
    en: string;
    seo_keywords: string[];
  };
  vector_indexed: boolean;
}

// POST /api/search/text
interface TextSearchParams {
  query: string;
  limit?: number;
  filters?: TagFilters;
}

// POST /api/search/image
interface ImageSearchParams {
  image_url: string;
  limit?: number;
  filters?: TagFilters;
}
```

#### 5.2.2 产品接口

```typescript
// GET /api/products
interface ProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tags?: string[];
  enableRecommendation?: boolean;
}

interface Product {
  id: number;
  product_id: string;
  title: string;
  thumbnail: string;
  price: number;
  currency: string;
  category: string;
  tags: string[];
  sales_count: number;
}
```

#### 5.2.3 成品接口

```typescript
// GET /api/designs
interface DesignsParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: 'createdAt' | 'salesCount' | 'viewsCount';
  enableRecommendation?: boolean;
}

interface Design {
  id: number;
  artist_id: number;
  name: string;
  preview_image: string;
  thumbnail: string;
  price: number;
  sales_count: number;
  views_count: number;
}
```

#### 5.2.4 推荐接口

```typescript
// GET /api/recommendations
interface RecommendationParams {
  session_id: string;
  type: 'image' | 'product' | 'design';
  scene: 'homepage_gallery' | 'designer_images' | 'designer_products' | 'store_products';
  limit?: number;
  strategy?: 'mixed' | 'personalized' | 'trending' | 'random';
  context?: {
    currentProductId?: number;
    currentImageId?: number;
    tags?: string[];
  };
}

// POST /api/track-behavior
interface TrackBehaviorParams {
  session_id: string;
  action: 'view' | 'click' | 'like' | 'download' | 'use_in_design' | 'add_to_cart' | 'purchase';
  target_type: 'image' | 'product' | 'design';
  target_id: number;
  metadata?: Record<string, any>;
}
```

---

## 6. 推荐系统

### 6.1 推荐场景分类

| 场景 | 类型 | 数据来源 | 推荐目标 |
|------|------|----------|----------|
| **首页产品展示** | 产品推荐 | products + SDS API | 发现热门/新品产品 |
| **首页成品展示** | 成品推荐 | designs + Shoplazza | 发现优质设计成品 |
| **首页图片瀑布流** | 图片推荐 | images + Vectorize | 发现相似/灵感图片 |
| **设计器产品展示** | 产品推荐 | products + SDS API | 选择定制产品 |
| **设计器图片展示** | 图片推荐 | images + Vectorize | 发现设计素材 |

### 6.2 推荐策略

```typescript
const recommendationConfig = {
  // 混合推荐权重
  weights: {
    personalized: 0.4,      // 基于用户偏好的推荐
    trending: 0.3,          // 热门推荐
    similar: 0.2,           // 相似推荐
    explore: 0.1            // 探索发现
  },

  // 行为权重
  behaviorWeights: {
    view: 1,
    click: 2,
    like: 5,
    download: 8,
    use_in_design: 10,
    add_to_cart: 6,
    purchase: 10
  },

  // 时间衰减配置
  timeDecay: {
    factor: 0.95,
    maxDays: 30
  },

  // 产品标签映射（SDS分类 → 推荐标签）
  productTagMapping: {
    'T-Shirt': ['clothing', 'tshirt', 'casual'],
    'Mug': ['mug', 'drinkware', 'home'],
    'Poster': ['poster', 'wall-art', 'decor'],
    'Phone Case': ['phone-case', 'tech', 'accessories'],
    'Tote Bag': ['tote-bag', 'bag', 'eco-friendly']
  }
};
```

### 6.3 推荐流程图

```mermaid
graph TB
    subgraph 推荐流程
        Input[用户请求] --> Check{检查用户}
        Check -->|新用户| ColdStart[冷启动推荐]
        Check -->|老用户| Behavior[获取行为数据]
        Behavior --> Vector[向量搜索]
        Vector --> Tag[标签匹配]
        Tag --> Merge[混合推荐]
        Merge --> Rank[排序]
        Rank --> Output[返回结果]
    end

    subgraph 数据来源
        Vector --> D1[D1数据库]
        Vector --> Vectorize[Vectorize向量库]
        Tag --> D1
        Merge --> D1
    end
```

---

## 7. 数据库设计

### 7.1 核心表结构

#### 7.1.1 products 表

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_code TEXT DEFAULT 'sds',
  product_id TEXT,              -- SDS 产品ID
  handle TEXT,
  title TEXT NOT NULL,          -- 产品名称
  title_en TEXT,
  description TEXT,
  price REAL DEFAULT 0,
  compare_at_price REAL,
  currency TEXT DEFAULT 'USD',
  category TEXT,
  category_id INTEGER,
  thumbnail TEXT,
  main_image TEXT,
  images TEXT,                  -- JSON 数组
  tags TEXT,
  features TEXT,
  status TEXT DEFAULT 'active',
  sales_count INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);
```

#### 7.1.2 designs 表

```sql
CREATE TABLE designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER,
  factory_code TEXT DEFAULT 'sds',
  product_id INTEGER,
  external_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  design_data TEXT,
  preview_image TEXT,
  thumbnail TEXT,
  price REAL,
  currency TEXT DEFAULT 'USD',
  status INTEGER DEFAULT 0,
  sales_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  published_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

#### 7.1.3 images 表

```sql
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT DEFAULT 'design',
  entity_id INTEGER,
  url TEXT,
  thumbnail TEXT,
  alt_text TEXT,
  metadata TEXT,
  vector_embedding TEXT,
  created_at TEXT
);
```

### 7.2 索引设计

```sql
-- 产品索引
CREATE INDEX idx_products_product_id ON products(product_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_status ON products(status);

-- 成品索引
CREATE INDEX idx_designs_artist ON designs(artist_id);
CREATE INDEX idx_designs_status ON designs(status);

-- 图片索引
CREATE INDEX idx_images_type ON images(type);
CREATE INDEX idx_images_entity ON images(entity_id);

-- 标签索引
CREATE INDEX idx_tags_name ON tags(name);
CREATE INDEX idx_tags_type ON tags(type);
```

---

## 8. 部署架构

### 8.1 部署架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                      Cloudflare CDN                             │
│                                                                 │
│   www.manidala.com ──────────────────────────────────────┐     │
│                     ↓                                        │
│   ┌────────────────────────┐  ┌────────────────────────┐     │
│   │   Cloudflare Pages     │  │   Cloudflare Workers   │     │
│   │   (前端静态资源)        │  │   (后端 API)           │     │
│   │                        │  │                        │     │
│   │   manidala-front       │  │   • images-worker      │     │
│   │   • 首页               │  │   • rec-worker         │     │
│   │   • 设计器页面         │  │   • admin-api          │     │
│   │   • 产品页             │  │   • designer-worker    │     │
│   └───────────┬────────────┘  └───────────┬────────────┘     │
│               │                           │                   │
│               ▼                           ▼                   │
│   ┌─────────────────────────────────────────────────────┐     │
│   │              Cloudflare Services                     │     │
│   │                                                       │     │
│   │  ┌──────────────┐  ┌──────────────┐                 │     │
│   │  │  D1 Database │  │ Vectorize    │                 │     │
│   │  │  (manidala)  │  │ (向量搜索)    │                 │     │
│   │  └──────────────┘  └──────────────┘                 │     │
│   │                                                       │     │
│   │  ┌──────────────┐  ┌──────────────┐                 │     │
│   │  │  R2 Storage  │  │ Cloudflare   │                 │     │
│   │  │  (图片存储)   │  │ AI (CLIP)    │                 │     │
│   │  └──────────────┘  └──────────────┘                 │     │
│   │                                                       │     │
│   └─────────────────────────────────────────────────────┘     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 8.2 Worker 绑定配置

| Worker | 域名 | 绑定 | 功能 |
|--------|------|------|------|
| manidala-images | images.manidala.com | R2, D1, AI, Vectorize | 图片管理、标签生成、向量搜索 |
| manidala-recommendation | rec.manidala.com | D1, Vectorize | 推荐引擎、行为追踪 |
| manidala-admin | admin.manidala.com | D1, R2 | 管理后台 API |
| manidala-designer | designer.manidala.com | D1, R2, SDS | 设计器功能 |

### 8.3 环境配置

| 环境 | 域名 | API 地址 |
|------|------|----------|
| 开发 | dev.manidala.com | https://dev-api.manidala.workers.dev |
| 测试 | staging.manidala.com | https://staging-api.manidala.workers.dev |
| 生产 | www.manidala.com | https://api.manidala.com |

---

## 9. 实施计划

### Phase 1: 基础架构（1周）

- [ ] 初始化前端项目结构
- [ ] 配置路由和状态管理
- [ ] 实现 API 服务层
- [ ] 创建公共组件库
- [ ] 配置 Cloudflare 部署

### Phase 2: 首页开发（1周）

- [ ] 实现 Header 和 Footer
- [ ] 开发 Hero Banner
- [ ] 实现产品展示区域（支持智能推荐）
- [ ] 实现成品展示区域
- [ ] 实现图片瀑布流（支持智能搜索）

### Phase 3: 设计器开发（1周）

- [ ] 实现产品选择面板（支持推荐）
- [ ] 开发设计画布
- [ ] 实现图片资源面板（支持智能推荐）
- [ ] 添加工具栏功能

### Phase 4: 搜索推荐优化（1周）

- [ ] 集成 Vectorize 向量搜索
- [ ] 实现图片语义搜索
- [ ] 优化产品推荐算法
- [ ] 增强用户行为追踪

### Phase 5: 详情页开发（3天）

- [ ] 产品详情页
- [ ] 成品详情页
- [ ] 图片预览功能

---

## 附录：数据流总结

### 9.1 首页数据流

```
用户访问首页
    ↓
获取推荐产品列表 → products表 + SDS API
获取推荐成品列表 → designs表 + Shoplazza
获取推荐图片列表 → images表 + Vectorize
    ↓
渲染页面组件
```

### 9.2 设计器数据流

```
用户打开设计器
    ↓
获取产品列表 → products表 + SDS API
获取图片资源 → images表 + Vectorize（支持搜索）
    ↓
用户选择产品 → 开始设计
用户选择图片 → 拖拽到画布
    ↓
保存设计 → designs表
发布成品 → Shoplazza
```

---

*文档创建时间: 2026-01-13*
*最后更新: 2026-01-13*
*版本: 3.0 - 完整系统架构*
