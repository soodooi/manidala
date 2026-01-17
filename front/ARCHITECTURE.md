# ManiDala 前端展示系统架构

> **版本**: 2.0 | **状态**: 规划中 | **日期**: 2026-01-13
> **架构师**: Roo

> **更新说明**: 基于推荐系统参考文档，优化图片搜索和产品推荐功能

---

## 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [页面设计](#3-页面设计)
4. [数据流设计](#4-数据流设计)
5. [推荐系统优化](#5-推荐系统优化)
6. [目录结构](#6-目录结构)
7. [组件设计](#7-组件设计)
8. [API 接口规范](#8-api-接口规范)
9. [部署架构](#9-部署架构)

---

## 1. 项目概述

### 1.1 项目定位

ManiDala 前端展示系统是面向用户的公开网站，提供产品浏览、设计器工具、图片资源等功能。

### 1.2 核心页面

| 页面 | 路径 | 功能描述 |
|------|------|----------|
| 首页 | `/` | 产品展示、成品展示、图片瀑布流 |
| 设计器 | `/designer` | 产品展示、图片展示、设计工具 |
| 产品详情 | `/products/:id` | 产品详细信息 |
| 成品详情 | `/designs/:id` | 设计成品详情 |
| 图片浏览 | `/images` | 图片瀑布流展示 |

### 1.3 数据来源

```
┌─────────────────────────────────────────────────────────┐
│                    数据源架构                           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────┐ │
│  │   Products   │   │   Designs    │   │   Images   │ │
│  │  (产品模板)   │   │   (设计成品)  │   │  (图片资源) │ │
│  │  SDS同步     │   │   Designer   │   │   R2存储   │ │
│  └──────┬───────┘   └──────┬───────┘   └─────┬──────┘ │
│         │                  │                  │         │
│         └──────────────────┼──────────────────┘         │
│                            │                            │
│                            ▼                            │
│                   ┌─────────────────┐                  │
│                   │   D1 Database   │                  │
│                   │   (manidala-db) │                  │
│                   └─────────────────┘                  │
│                            │                            │
│                            ▼                            │
│              ┌─────────────────────────┐              │
│              │   Vectorize (向量搜索)  │              │
│              │   (图片语义搜索支持)     │              │
│              └─────────────────────────┘              │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 2. 系统架构

### 2.1 整体架构图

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
        AdminAPI[Admin API]
    end

    subgraph 数据层
        D1[D1 Database]
        R2[R2 Storage - 图片存储]
        Vectorize[Vectorize - 向量搜索]
        AI[Cloudflare AI]
    end

    User --> Cloudflare
    Cloudflare --> Frontend
    Frontend --> ImagesWorker
    Frontend --> RecWorker
    ImagesWorker --> D1
    ImagesWorker --> R2
    ImagesWorker --> AI
    RecWorker --> D1
    RecWorker --> Vectorize
```

### 2.2 技术栈

```mermaid
graph TB
    subgraph 核心框架
        A[Vue 3.4] --> B[TypeScript 5.3]
        A --> C[Vite 5.1]
    end
    
    subgraph 状态与路由
        D[Pinia 2.1] --> E[Vue Router 4.3]
    end
    
    subgraph 网络层
        F[Axios 1.6]
    end
    
    subgraph UI 样式
        G[TailwindCSS 3.4]
        H[Heroicons]
    end
    
    subgraph 动画库
        I[@vueuse/motion 2.1]
        J[GSAP]
    end
    
    subgraph 图片处理
        K[@vueuse/core 10.9]
        L[pinia-plugin-persistedstate]
    end
    
    subgraph 搜索推荐
        M[Vectorize Client]
        N[Cloudflare AI]
    end
    
    A --> D
    A --> F
    A --> G
    A --> I
    A --> K
```

---

## 3. 页面设计

### 3.1 首页架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        首页布局                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Header (导航栏)                       │   │
│  │   Logo | 产品 | 成品 | 图片 | 搜索框 | 登录/注册        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Hero Banner (横幅广告)                      │   │
│  │   [精美设计展示 + 行动号召按钮]                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 1: 产品展示 (Products)                │   │
│  │   标题: "精选产品模板" | 查看更多链接                    │   │
│  │   智能推荐: 基于用户浏览历史推荐产品                     │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐                │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                        │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 2: 成品展示 (End Products)            │   │
│  │   标题: "设计师作品" | 查看更多链接                      │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐                │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                        │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Section 3: 图片瀑布流 (Masonry Grid)          │   │
│  │   标题: "灵感图库"                                       │   │
│  │   智能推荐: 基于用户偏好推荐图片                         │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐                │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                        │   │
│  │   │高│ │低│ │高│ │低│ │高│ │低│                        │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Footer (页脚)                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────┘
```

### 3.2 首页组件说明

| 组件 | 路径 | 功能 |
|------|------|------|
| `AppHeader` | `@/components/layout/AppHeader.vue` | 导航栏，包含Logo、菜单、搜索 |
| `HeroBanner` | `@/components/home/HeroBanner.vue` | 首页横幅广告 |
| `ProductShowcase` | `@/components/home/ProductShowcase.vue` | 产品展示区域（支持智能推荐） |
| `DesignShowcase` | `@/components/home/DesignShowcase.vue` | 成品展示区域 |
| `ImageMasonry` | `@/components/common/ImageMasonry.vue` | 图片瀑布流组件 |
| `AppFooter` | `@/components/layout/AppFooter.vue` | 页脚 |

### 3.3 设计器页面架构

```
┌─────────────────────────────────────────────────────────────────┐
│                      设计器页面布局                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Header (导航栏)                       │   │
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
│  │  │产品卡片 │ │                                         │   │
│  │  └─────────┘ │           工具栏                        │   │
│  │  ┌─────────┐ │   [文字] [图片] [颜色] [滤镜]           │   │
│  │  │产品卡片 │ │                                         │   │
│  │  └─────────┘ │                                         │   │
│  │               │                                         │   │
│  ├───────────────┴─────────────────────────────────────────┤   │
│  │              图片资源面板 (底部)                          │   │
│  │   [搜索框] [智能推荐] [我的上传] [收藏]                  │   │
│  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐                │   │
│  │   │图│ │图│ │图│ │图│ │图│ │图│                        │   │
│  │   └──┘ └──┘ └──┘ └──┘ └──┘ └──┘                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────┘
```

---

## 4. 数据流设计

### 4.1 数据获取流程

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
    P->>S: 调用 fetchProducts()
    S->>API: GET /api/products
    API->>W: HTTP请求
    W->>DB: SQL查询
    DB-->>W: 产品数据
    W-->>API: JSON响应
    API-->>S: 产品列表
    S-->>P: 更新State
    P-->>U: 渲染页面
```

### 4.2 Store 设计

```typescript
// stores/products.ts
export const useProductsStore = defineStore('products', () => {
  // State
  const list = ref<Product[]>([]);
  const loading = ref(false);
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });

  // Actions
  async function fetchProducts() {
    loading.value = true;
    try {
      const res = await fetchProductsAPI(pagination.value);
      list.value = res.data;
      pagination.value.total = res.meta.total;
    } finally {
      loading.value = false;
    }
  }

  return { list, loading, pagination, fetchProducts };
});

// stores/designs.ts
export const useDesignsStore = defineStore('designs', () => {
  const list = ref<Design[]>([]);
  const loading = ref(false);
  
  async function fetchDesigns() {
    loading.value = true;
    try {
      const res = await fetchDesignsAPI();
      list.value = res.data;
    } finally {
      loading.value = false;
    }
  }

  return { list, loading, fetchDesigns };
});

// stores/images.ts
export const useImagesStore = defineStore('images', () => {
  const list = ref<Image[]>([]);
  const loading = ref(false);
  
  // 智能搜索（支持语义搜索）
  async function searchImages(query: string) {
    loading.value = true;
    try {
      // 先尝试向量搜索
      const vectorResults = await searchByVector(query);
      if (vectorResults.length > 0) {
        list.value = vectorResults;
        return;
      }
      // 回退到关键词搜索
      const res = await fetchImagesAPI({ search: query });
      list.value = res.data;
    } finally {
      loading.value = false;
    }
  }
  
  async function fetchImages(params: ImageQuery) {
    loading.value = true;
    try {
      const res = await fetchImagesAPI(params);
      list.value = res.data;
    } finally {
      loading.value = false;
    }
  }

  return { list, loading, searchImages, fetchImages };
});
```

---

## 5. 推荐系统优化

### 5.1 当前问题分析

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 图片搜索不准确 | 标签系统不完善，只支持关键词匹配 | 引入向量搜索，支持语义搜索 |
| 产品推荐不准确 | 产品缺少标签数据 | 为产品添加标签映射 |
| 个性化效果差 | 用户行为数据不足 | 增强行为追踪和学习机制 |

### 5.2 向量搜索架构

```
┌─────────────────────────────────────────────────────────────┐
│                    向量搜索架构                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  图片上传                                                    │
│      ↓                                                      │
│  Cloudflare AI 生成 Embedding                               │
│      ↓                                                      │
│  存储到 Vectorize                                           │
│      ↓                                                      │
│  用户搜索 → 生成 Query Embedding → 向量相似度搜索           │
│      ↓                                                      │
│  返回最相似的图片结果                                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 图片搜索优化

```typescript
// 图片搜索策略（优先级从高到低）
const searchStrategies = [
  // 1. 向量语义搜索（Cloudflare Vectorize）
  {
    name: 'vector_search',
    enabled: true,
    fallback: 'keyword_search'
  },
  // 2. 关键词搜索（传统方式）
  {
    name: 'keyword_search',
    enabled: true,
    fallback: 'popular_images'
  },
  // 3. 热门图片兜底
  {
    name: 'popular_images',
    fallback: null
  }
];
```

### 5.4 产品推荐优化

```typescript
// 产品推荐策略
const productRecommendationConfig = {
  // 混合推荐比例
  mixStrategy: {
    personalized: 0.4,      // 基于用户偏好的推荐
    trending: 0.3,          // 热门产品
    similar: 0.2,           // 相似产品
    explore: 0.1            // 探索发现
  },
  // 产品标签映射（SDS分类 → 推荐标签）
  tagMapping: {
    'T-Shirt': ['clothing', 'tshirt', 'casual'],
    'Mug': ['mug', 'drinkware', 'home'],
    'Poster': ['poster', 'wall-art', 'decor'],
    'Phone Case': ['phone-case', 'tech', 'accessories'],
    'Tote Bag': ['tote-bag', 'bag', 'eco-friendly']
  },
  // 冷启动策略
  coldStart: {
    defaultTags: ['popular', 'trending', 'new-arrival'],
    fallbackCount: 20
  }
};
```

### 5.5 推荐引擎优化

```javascript
// 推荐引擎核心逻辑
class RecommendationEngine {
  // 混合推荐策略
  async getMixedRecommendations(params) {
    const { sessionId, type, limit, context } = params;
    
    // 获取各策略的推荐结果
    const personalized = await this.getPersonalized(sessionId, type, limit * 0.4);
    const trending = await this.getTrending(type, limit * 0.3);
    const similar = await this.getSimilar(sessionId, type, context, limit * 0.2);
    const explore = await this.getExplore(type, limit * 0.1);
    
    // 合并并打乱顺序
    const results = this.shuffle([...personalized, ...trending, ...similar, ...explore]);
    
    // 添加推荐理由标签
    return results.map(item => ({
      ...item,
      reason: this.getRecommendationReason(item)
    }));
  }
  
  // 获取推荐理由
  getRecommendationReason(item) {
    if (item._source === 'personalized') return '为你推荐';
    if (item._source === 'trending') return '热门推荐';
    if (item._source === 'similar') return '相似推荐';
    if (item._source === 'explore') return '发现新灵感';
    return '推荐';
  }
}
```

### 5.6 用户行为追踪

```typescript
// 行为类型定义
const behaviorTypes = {
  // 图片行为
  image: {
    view: { weight: 1, label: '浏览' },
    click: { weight: 2, label: '点击' },
    like: { weight: 5, label: '收藏' },
    download: { weight: 8, label: '下载' },
    use_in_design: { weight: 10, label: '使用' }
  },
  // 产品行为
  product: {
    view: { weight: 1, label: '浏览' },
    click: { weight: 2, label: '点击' },
    add_to_cart: { weight: 6, label: '加购' },
    purchase: { weight: 10, label: '购买' }
  }
};

// 行为追踪函数
async function trackBehavior(params) {
  const { sessionId, action, targetType, targetId, metadata } = params;
  
  // 记录行为
  await fetch('https://rec.manidala.com/api/track-behavior', {
    method: 'POST',
    body: JSON.stringify({ sessionId, action, targetType, targetId, metadata })
  });
  
  // 实时更新用户偏好
  if (targetType === 'image') {
    await updateUserPreferences(sessionId, targetId);
  }
}
```

---

## 6. 目录结构

```
manidala-front/
├── public/                     # 静态资源
│   ├── favicon.ico
│   ├── images/
│   │   └── logo.svg
│   └── robots.txt
│
├── src/
│   ├── assets/                 # 资源文件
│   │   └── styles/
│   │       └── main.css        # 全局样式
│   │
│   ├── components/             # 公共组件
│   │   ├── common/             # 通用组件
│   │   │   ├── BaseButton.vue
│   │   │   ├── BaseModal.vue
│   │   │   ├── BaseCard.vue
│   │   │   ├── ImageMasonry.vue    # 图片瀑布流
│   │   │   ├── LoadingSpinner.vue
│   │   │   └── ImageSearch.vue     # 智能搜索组件
│   │   │
│   │   ├── layout/             # 布局组件
│   │   │   ├── AppHeader.vue
│   │   │   ├── AppFooter.vue
│   │   │   └── MainLayout.vue
│   │   │
│   │   ├── home/               # 首页组件
│   │   │   ├── HeroBanner.vue
│   │   │   ├── ProductShowcase.vue   # 产品展示（带推荐）
│   │   │   ├── DesignShowcase.vue
│   │   │   └── FeatureSection.vue
│   │   │
│   │   ├── designer/           # 设计器组件
│   │   │   ├── DesignerCanvas.vue
│   │   │   ├── ProductSelector.vue   # 产品选择（带推荐）
│   │   │   ├── ImagePicker.vue       # 图片选择（带推荐）
│   │   │   ├── ToolBar.vue
│   │   │   └── LayerPanel.vue
│   │   │
│   │   └── product/            # 产品相关组件
│   │       ├── ProductCard.vue
│   │       ├── ProductGrid.vue
│   │       └── ProductDetail.vue
│   │
│   ├── composables/            # 组合式函数
│   │   ├── useProducts.ts
│   │   ├── useDesigns.ts
│   │   ├── useImages.ts        # 图片搜索和推荐
│   │   ├── useDesigner.ts
│   │   ├── useSearch.ts        # 智能搜索
│   │   └── useRecommendation.ts # 推荐功能
│   │
│   ├── views/                  # 页面视图
│   │   ├── home/               # 首页
│   │   │   └── index.vue
│   │   │
│   │   ├── designer/           # 设计器
│   │   │   └── index.vue
│   │   │
│   │   ├── products/           # 产品页面
│   │   │   ├── index.vue       # 产品列表
│   │   │   └── [id].vue        # 产品详情
│   │   │
│   │   ├── designs/            # 成品页面
│   │   │   ├── index.vue       # 成品列表
│   │   │   └── [id].vue        # 成品详情
│   │   │
│   │   └── images/             # 图片页面
│   │       └── index.vue       # 图片瀑布流
│   │
│   ├── stores/                 # Pinia 状态管理
│   │   ├── index.ts
│   │   ├── products.ts
│   │   ├── designs.ts
│   │   ├── images.ts
│   │   └── designer.ts
│   │
│   ├── services/               # API 服务层
│   │   ├── api.ts              # Axios 封装
│   │   ├── products.ts
│   │   ├── designs.ts
│   │   ├── images.ts           # 图片 API
│   │   └── recommendation.ts   # 推荐 API
│   │
│   ├── router/                 # 路由配置
│   │   ├── index.ts
│   │   └── routes.ts
│   │
│   ├── utils/                  # 工具函数
│   │   ├── index.ts
│   │   ├── date.ts
│   │   ├── format.ts
│   │   └── search.ts           # 搜索工具
│   │
│   ├── types/                  # TypeScript 类型
│   │   ├── global.d.ts
│   │   ├── product.d.ts
│   │   ├── design.d.ts
│   │   ├── image.d.ts
│   │   └── recommendation.d.ts # 推荐类型
│   │
│   ├── App.vue                 # 根组件
│   └── main.ts                 # 入口文件
│
├── .env                        # 环境变量
├── .env.development            # 开发环境
├── .env.production             # 生产环境
│
├── index.html                  # HTML 模板
├── vite.config.ts              # Vite 配置
├── tsconfig.json               # TypeScript 配置
├── tailwind.config.js          # TailwindCSS 配置
├── postcss.config.js           # PostCSS 配置
├── package.json                # 依赖配置
├── eslint.config.js            # ESLint 配置
└── prettier.config.js          # Prettier 配置
```

---

## 7. 组件设计

### 7.1 智能图片搜索组件

```typescript
// components/common/ImageSearch.vue
interface Props {
  placeholder?: string;
  searchDelay?: number;
}

interface ImageItem {
  id: number;
  url: string;
  thumbnail?: string;
  title?: string;
  tags?: string[];
  score?: number; // 搜索相关性分数
}
```

### 7.2 产品展示组件（带推荐）

```typescript
// components/home/ProductShowcase.vue
interface ProductCardProps {
  product: Product;
  showRecommendation?: boolean;
  recommendationReason?: string;
}

interface Product {
  id: number;
  title: string;
  thumbnail: string;
  price: number;
  currency: string;
  category: string;
  tags?: string[];
}
```

### 7.3 图片瀑布流组件（支持智能推荐）

```typescript
// components/common/ImageMasonry.vue
interface Props {
  images: ImageItem[];
  columns?: number;
  gap?: number;
  enableRecommendation?: boolean; // 是否启用智能推荐
  searchQuery?: string; // 搜索关键词
}
```

---

## 8. API 接口规范

### 8.1 图片接口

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

interface Image {
  id: number;
  url: string;
  thumbnail: string;
  title: string;
  tags: string[];
  artist: string;
  score?: number; // 搜索相关性分数
}
```

### 8.2 推荐接口

```typescript
// GET /api/recommendations
interface RecommendationParams {
  session_id: string;
  type: 'image' | 'product';
  scene: 'homepage_gallery' | 'designer_images' | 'designer_products' | 'store_products';
  limit?: number;
  strategy?: 'mixed' | 'personalized' | 'trending' | 'random';
  context?: { // 当前上下文
    currentProductId?: number;
    currentImageId?: number;
    tags?: string[];
  };
}

// POST /api/track-behavior
interface TrackBehaviorParams {
  session_id: string;
  action: 'view' | 'click' | 'like' | 'download' | 'use_in_design' | 'add_to_cart' | 'purchase';
  target_type: 'image' | 'product';
  target_id: number;
  metadata?: Record<string, any>;
}
```

### 8.3 产品接口

```typescript
// GET /api/products
interface ProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tags?: string[]; // 产品标签筛选
  enableRecommendation?: boolean; // 启用智能推荐
}
```

---

## 9. 部署架构

### 9.1 部署架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare CDN                           │
│                                                             │
│   www.manidala.com ───────────────────────────────────┐    │
│              ↓                                            │
│   ┌─────────────────┐    ┌─────────────────┐              │
│   │  Cloudflare     │    │  Cloudflare     │              │
│   │  Pages          │    │  Workers        │              │
│   │  (Frontend)     │    │  (Backend API)  │              │
│   │                 │    │                 │              │
│   │  Static Assets  │───►│  /api/*         │              │
│   └─────────────────┘    └────────┬────────┘              │
│                                   │                        │
│                                   ▼                        │
│              ┌────────────────────────────┐               │
│              │      Cloudflare Vectorize  │               │
│              │      (图片语义搜索)         │               │
│              └────────────────────────────┘               │
│                                   │                        │
│                                   ▼                        │
│                        ┌─────────────────┐                 │
│                        │   D1 Database   │                 │
│                        │  (manidala-db)  │                 │
│                        └─────────────────┘                 │
│                                                             │
│   images.manidala.com ─────────────────────────────────┐   │
│              ↓                                            │
│   ┌─────────────────┐    ┌─────────────────┐              │
│   │  Cloudflare     │    │  Cloudflare     │              │
│   │  R2 Storage     │    │     AI          │              │
│   │  (图片存储)      │    │  (标签生成)      │              │
│   └─────────────────┘    └─────────────────┘              │
│                                                             │
│   rec.manidala.com ────────────────────────────────────┐   │
│              ↓                                            │
│   ┌─────────────────┐                                    │
│   │  Cloudflare     │                                    │
│   │  Workers        │                                    │
│   │  (推荐引擎)      │                                    │
│   └─────────────────┘                                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 9.2 环境配置

| 环境 | 域名 | API 地址 | 说明 |
|------|------|----------|------|
| 开发 | dev.manidala.com | https://manidala-api.soodooi2018.workers.dev | 开发测试 |
| 测试 | staging.manidala.com | https://manidala-api.soodooi2018.workers.dev | 预发布测试 |
| 生产 | www.manidala.com | https://manidala-api.manidala.com | 正式环境 |

### 9.3 Worker 绑定配置

| Worker | 绑定 | 说明 |
|--------|------|------|
| manidala-images | R2, D1, AI | 图片管理、标签生成 |
| manidala-recommendation | D1, Vectorize | 推荐引擎 |
| manidala-api | D1 | 通用 API |

---

## 10. 开发计划

### Phase 1: 基础架构（1周）
- [ ] 初始化前端项目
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

## 附录：推荐系统配置

### 推荐策略配置

```javascript
// recommendation-config.js
export const recommendationConfig = {
  // 混合推荐权重
  weights: {
    personalized: 0.4,
    trending: 0.3,
    similar: 0.2,
    explore: 0.1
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
    factor: 0.95, // 每天衰减
    maxDays: 30   // 最大衰减天数
  },
  
  // 产品标签映射
  productTagMapping: {
    'tshirt': ['clothing', 'casual', 'summer'],
    'mug': ['home', 'kitchen', 'gift'],
    'poster': ['wall-art', 'decor', 'home'],
    'phone-case': ['tech', 'accessories', 'gift'],
    'tote-bag': ['fashion', 'eco-friendly', 'bag']
  }
};
```

---

*文档创建时间: 2026-01-13*
*最后更新: 2026-01-13*
*版本: 2.0 - 增加推荐系统优化*
