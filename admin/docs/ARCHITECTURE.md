# ManiDala Admin 前端架构文档

> **版本**: 1.0 | **状态**: 规划中 | **日期**: 2026-01-11
> **项目经理**: Roo

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术栈](#2-技术栈)
3. [系统架构](#3-系统架构)
4. [目录结构](#4-目录结构)
5. [组件设计](#5-组件设计)
6. [状态管理](#6-状态管理)
7. [路由设计](#7-路由设计)
8. [API 层设计](#8-api-层设计)
9. [部署架构](#9-部署架构)

---

## 1. 项目概述

### 1.1 项目定位

ManiDala Admin 是 POD（Print on Demand）设计平台的后台管理系统，提供完整的产品管理、订单管理、客户管理等功能。

### 1.2 核心目标

| 目标 | 描述 | 指标 |
|------|------|------|
| 性能优化 | 页面加载快，交互流畅 | 首屏 < 2秒 |
| 用户体验 | 响应式设计，操作便捷 | 任务完成率 > 95% |
| 可维护性 | 模块化架构，易于扩展 | 代码耦合度低 |
| 可测试性 | 单元测试覆盖 | 覆盖率 > 80% |

---

## 2. 技术栈

### 2.1 核心依赖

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
    
    subgraph 工具库
        I[@vueuse/core 10.9]
        J[dayjs 1.11]
    end
    
    A --> D
    A --> F
    A --> G
    A --> I
```

### 2.2 技术选型理由

| 技术 | 选型理由 |
|------|----------|
| Vue 3 | 组合式 API，更好的 TypeScript 支持 |
| TypeScript | 类型安全，代码可维护性 |
| Vite | 开发体验快，热更新优秀 |
| Pinia | 官方推荐，简洁直观 |
| TailwindCSS | 原子化 CSS，开发效率高 |
| VueUse | 丰富的组合式函数 |

---

## 3. 系统架构

### 3.1 分层架构

```
┌─────────────────────────────────────────────────────────────┐
│                      Presentation Layer                      │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │   Views      │ │  Components │ │   Layouts   │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
├─────────────────────────────────────────────────────────────┤
│                      Business Layer                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │   Stores    │ │  Composables │ │  Services   │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
├─────────────────────────────────────────────────────────────┤
│                      Data Layer                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │    API      │ │  Utils      │ │ Constants   │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
├─────────────────────────────────────────────────────────────┤
│                     Infrastructure                           │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │    Router   │ │   Pinia     │ │   Axios     │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 数据流设计

```mermaid
sequenceDiagram
    participant U as 用户
    participant V as View
    participant S as Store
    participant A as API
    participant W as Worker
    
    U->>V: 操作
    V->>S: 调用 Action
    S->>A: 发起请求
    A->>W: HTTP 请求
    W-->>A: 返回数据
    A-->>S: 响应数据
    S-->>V: 更新 State
    V-->>U: 渲染界面
```

---

## 4. 目录结构

### 4.1 完整目录结构

```
admin/
├── public/                     # 静态资源
│   ├── favicon.ico
│   └── images/
│       └── logo.svg
│
├── src/
│   ├── assets/                 # 资源文件
│   │   └── styles/
│   │       └── main.css        # 全局样式
│   │
│   ├── components/             # 公共组件
│   │   ├── common/             # 通用组件
│   │   │   ├── BaseModal.vue
│   │   │   ├── BaseTable.vue
│   │   │   ├── BasePagination.vue
│   │   │   ├── BaseSelect.vue
│   │   │   ├── BaseInput.vue
│   │   │   └── BaseButton.vue
│   │   │
│   │   ├── layout/             # 布局组件
│   │   │   ├── Sidebar.vue
│   │   │   ├── Header.vue
│   │   │   ├── MainLayout.vue
│   │   │   └── Breadcrumb.vue
│   │   │
│   │   └── business/           # 业务组件
│   │       ├── ProductCard.vue
│   │       ├── OrderStatus.vue
│   │       └── StatsCard.vue
│   │
│   ├── composables/            # 组合式函数
│   │   ├── useTable.ts
│   │   ├── useModal.ts
│   │   ├── useForm.ts
│   │   ├── useFetch.ts
│   │   └── usePermission.ts
│   │
│   ├── views/                  # 页面视图
│   │   ├── dashboard/          # 仪表盘
│   │   │   ├── index.vue
│   │   │   └── components/
│   │   │       ├── StatsOverview.vue
│   │   │       ├── RecentOrders.vue
│   │   │       └── SalesChart.vue
│   │   │
│   │   ├── products/           # 产品管理
│   │   │   ├── index.vue       # 产品列表
│   │   │   ├── detail.vue      # 产品详情
│   │   │   └── components/
│   │   │       ├── ProductFilter.vue
│   │   │       ├── ProductTable.vue
│   │   │       ├── ProductModal.vue
│   │   │       └── SyncDialog.vue
│   │   │
│   │   ├── orders/             # 订单管理
│   │   │   ├── index.vue
│   │   │   ├── detail.vue
│   │   │   └── components/
│   │   │       ├── OrderTable.vue
│   │   │       ├── OrderFilter.vue
│   │   │       └── OrderModal.vue
│   │   │
│   │   ├── customers/          # 客户管理
│   │   │   ├── index.vue
│   │   │   └── components/
│   │   │       ├── CustomerTable.vue
│   │   │       └── CustomerModal.vue
│   │   │
│   │   ├── collections/        # 集合管理
│   │   │   ├── index.vue
│   │   │   └── components/
│   │   │
│   │   ├── images/             # 图片管理
│   │   │   ├── index.vue
│   │   │   └── components/
│   │   │
│   │   ├── recommendations/    # 推荐系统
│   │   │   └── index.vue
│   │   │
│   │   └── settings/           # 系统设置
│   │       ├── index.vue
│   │       └── components/
│   │           ├── SdsConfig.vue
│   │           ├── ShoplazzaConfig.vue
│   │           └── ExchangeRateConfig.vue
│   │
│   ├── stores/                 # Pinia 状态管理
│   │   ├── index.ts
│   │   ├── user.ts
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   ├── customers.ts
│   │   └── settings.ts
│   │
│   ├── services/               # API 服务层
│   │   ├── api.ts              # Axios 封装
│   │   ├── auth.ts
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   ├── customers.ts
│   │   └── sync.ts
│   │
│   ├── router/                 # 路由配置
│   │   ├── index.ts
│   │   └── routes.ts
│   │
│   ├── utils/                  # 工具函数
│   │   ├── index.ts
│   │   ├── date.ts
│   │   ├── validate.ts
│   │   └── format.ts
│   │
│   ├── constants/              # 常量定义
│   │   ├── index.ts
│   │   ├── api.ts
│   │   └── regExp.ts
│   │
│   ├── types/                  # TypeScript 类型
│   │   ├── global.d.ts
│   │   ├── api.d.ts
│   │   ├── user.d.ts
│   │   ├── product.d.ts
│   │   └── order.d.ts
│   │
│   ├── App.vue                 # 根组件
│   └── main.ts                 # 入口文件
│
├── .env                        # 环境变量
├── .env.development            # 开发环境
├── .env.production             # 生产环境
├── .env.staging                # 预发布环境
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

### 4.2 文件命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件 | PascalCase | `BaseModal.vue` |
| 视图 | kebab-case | `product-list.vue` |
| 组合式函数 | camelCase | `useTable.ts` |
| 工具函数 | camelCase | `formatDate.ts` |
| 类型定义 | PascalCase | `UserType.ts` |

---

## 5. 组件设计

### 5.1 组件分类

```
components/
├── common/          # 通用组件（原子组件）
│   ├── BaseButton   # 按钮
│   ├── BaseInput    # 输入框
│   ├── BaseSelect   # 选择器
│   ├── BaseTable    # 表格
│   ├── BaseModal    # 弹窗
│   └── BasePagination # 分页
│
├── layout/          # 布局组件
│   ├── Sidebar      # 侧边栏
│   ├── Header       # 顶部栏
│   ├── MainLayout   # 主布局
│   └── Breadcrumb   # 面包屑
│
└── business/        # 业务组件
    ├── ProductCard  # 产品卡片
    ├── OrderStatus  # 订单状态
    └── StatsCard    # 统计卡片
```

### 5.2 组件接口设计

```typescript
// BaseModal.vue 接口
interface BaseModalProps {
  visible: boolean;
  title: string;
  width?: string | number;
  destroyOnClose?: boolean;
  maskClosable?: boolean;
}

interface BaseModalEmits {
  (e: 'update:visible', value: boolean): void;
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}
```

---

## 6. 状态管理

### 6.1 Store 结构

```mermaid
graph TB
    root[Pinia Root Store]
    
    user[User Store]
    products[Products Store]
    orders[Orders Store]
    customers[Customers Store]
    settings[Settings Store]
    
    root --> user
    root --> products
    root --> orders
    root --> customers
    root --> settings
```

### 6.2 Store 设计示例

```typescript
// stores/products.ts
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Product, ProductQuery } from '@/types/product';
import { fetchProducts, syncProducts } from '@/services/products';

export const useProductsStore = defineStore('products', () => {
  // State
  const list = ref<Product[]>([]);
  const loading = ref(false);
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });
  const filters = ref<ProductQuery>({});

  // Getters
  const totalPages = computed(() =>
    Math.ceil(pagination.value.total / pagination.value.limit)
  );

  // Actions
  async function loadProducts() {
    loading.value = true;
    try {
      const res = await fetchProducts({
        ...pagination.value,
        ...filters.value,
      });
      list.value = res.data;
      pagination.value.total = res.total;
    } finally {
      loading.value = false;
    }
  }

  async function syncProduct(id: number) {
    return syncProducts([id]);
  }

  function setFilter(filter: ProductQuery) {
    filters.value = filter;
    pagination.value.page = 1;
    loadProducts();
  }

  return {
    list,
    loading,
    pagination,
    filters,
    totalPages,
    loadProducts,
    syncProduct,
    setFilter,
  };
});
```

---

## 7. 路由设计

### 7.1 路由结构

```typescript
// router/routes.ts
import type { RouteRecordRaw } from 'vue-router';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/components/layout/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'home' },
      },
      {
        path: 'products',
        name: 'Products',
        component: () => import('@/views/products/index.vue'),
        meta: { title: '产品管理', icon: 'cube' },
        children: [
          {
            path: ':id',
            name: 'ProductDetail',
            component: () => import('@/views/products/detail.vue'),
            meta: { title: '产品详情', hidden: true },
          },
        ],
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/orders/index.vue'),
        meta: { title: '订单管理', icon: 'shopping-cart' },
      },
      {
        path: 'customers',
        name: 'Customers',
        component: () => import('@/views/customers/index.vue'),
        meta: { title: '客户管理', icon: 'users' },
      },
      {
        path: 'collections',
        name: 'Collections',
        component: () => import('@/views/collections/index.vue'),
        meta: { title: '集合管理', icon: 'collection' },
      },
      {
        path: 'images',
        name: 'Images',
        component: () => import('@/views/images/index.vue'),
        meta: { title: '图片管理', icon: 'photograph' },
      },
      {
        path: 'recommendations',
        name: 'Recommendations',
        component: () => import('@/views/recommendations/index.vue'),
        meta: { title: '推荐系统', icon: 'sparkles' },
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/settings/index.vue'),
        meta: { title: '系统设置', icon: 'cog' },
      },
    ],
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/not-found/index.vue'),
  },
];
```

### 7.2 路由权限

```typescript
// router/index.ts
router.beforeEach((to, from, next) => {
  const userStore = useUserStore();
  
  if (to.meta.public) {
    next();
    return;
  }
  
  if (!userStore.isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } });
    return;
  }
  
  next();
});
```

---

## 8. API 层设计

### 8.1 Axios 封装

```typescript
// services/api.ts
import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { useUserStore } from '@/stores/user';

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
});

// 请求拦截器
api.interceptors.request.use((config) => {
  const userStore = useUserStore();
  if (userStore.token) {
    config.headers.Authorization = `Bearer ${userStore.token}`;
  }
  return config;
});

// 响应拦截器
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // 统一错误处理
    return Promise.reject(error);
  }
);

export default api;
```

### 8.2 API 服务封装

```typescript
// services/products.ts
import api from './api';
import type { Product, ProductQuery, PaginatedResponse } from '@/types';

export function fetchProducts(params: ProductQuery): Promise<PaginatedResponse<Product>> {
  return api.get('/products', { params });
}

export function fetchProductDetail(id: number): Promise<Product> {
  return api.get(`/products/${id}`);
}

export function updateProduct(id: number, data: Partial<Product>): Promise<Product> {
  return api.put(`/products/${id}`, data);
}

export function syncProducts(ids: number[]): Promise<{ synced: number }> {
  return api.post('/sync/products', { ids });
}

export function batchPublish(ids: number[]): Promise<{ published: number }> {
  return api.post('/products/batch/publish', { ids });
}
```

---

## 9. 部署架构

### 9.1 部署架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare CDN                           │
│                                                             │
│   admin.manidala.com ─────────────────────────────────┐    │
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
│                        ┌─────────────────┐                 │
│                        │   D1 Database   │                 │
│                        │  (manidala-db)  │                 │
│                        └─────────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### 9.2 环境配置

| 环境 | 域名 | API 地址 | 说明 |
|------|------|----------|------|
| 开发 | dev-admin.manidala.com | https://manidala-admin.soodooi2018.workers.dev | 开发测试 |
| 测试 | staging-admin.manidala.com | https://manidala-admin.soodooi2018.workers.dev | 预发布测试 |
| 生产 | admin.manidala.com | https://manidala-admin.soodooi2018.workers.dev | 正式环境 |

> **注意**: 当前开发/测试/生产环境共用同一 Worker URL，仅前端域名分离。如需完全独立，可配置多个 Worker 部署。

---

## 附录

### 相关文档

- [开发文档](./DEVELOPMENT.md)
- [API 接口规范](./API-SPEC.md)
- [文件结构规范](./FILE-STRUCTURE.md)
- [数据库 schema](../database/schema.sql)

---

*文档创建时间: 2026-01-11*
*最后更新: 2026-01-11*
