# ManiDala Admin 文件结构规范

> **版本**: 1.0 | **状态**: 规范定义 | **日期**: 2026-01-11
> **项目经理**: Roo

---

## 1. 概述

本文档定义了 ManiDala Admin 前端项目的文件结构规范和命名约定，确保团队协作时代码风格一致。

---

## 2. 目录结构规范

### 2.1 目录创建脚本

项目初始化时运行以下命令创建目录结构：

```bash
# 创建目录结构
mkdir -p public/images \
  src/assets/styles \
  src/components/common \
  src/components/layout \
  src/components/business \
  src/composables \
  src/views/dashboard/components \
  src/views/products/components \
  src/views/orders/components \
  src/views/customers/components \
  src/views/collections/components \
  src/views/images/components \
  src/views/recommendations/components \
  src/views/settings/components \
  src/stores \
  src/services \
  src/router \
  src/utils \
  src/constants \
  src/types \
  src/views/login \
  src/views/not-found
```

### 2.2 目录职责说明

| 目录 | 职责 | 包含内容 |
|------|------|----------|
| `public/` | 静态资源 | favicon, 图片等无需构建的静态文件 |
| `src/assets/` | 构建资源 | 需要构建处理的资源文件，如全局样式 |
| `src/components/` | 组件 | 可复用的 Vue 组件 |
| `src/composables/` | 组合式函数 | 业务逻辑复用 |
| `src/views/` | 页面视图 | 路由对应的页面组件 |
| `src/stores/` | 状态管理 | Pinia Store 定义 |
| `src/services/` | API 服务 | 网络请求封装 |
| `src/router/` | 路由配置 | 路由定义和守卫 |
| `src/utils/` | 工具函数 | 纯函数工具 |
| `src/constants/` | 常量定义 | 配置常量、枚举 |
| `src/types/` | 类型定义 | TypeScript 类型声明 |

---

## 3. 文件命名规范

### 3.1 文件命名规则

| 文件类型 | 命名规则 | 示例 |
|----------|----------|------|
| Vue 组件 | PascalCase | `BaseModal.vue` |
| 视图页面 | kebab-case | `product-list.vue` |
| 组合式函数 | camelCase | `useTable.ts` |
| Store 文件 | camelCase | `products.ts` |
| 服务文件 | camelCase | `products.ts` |
| 工具文件 | camelCase | `formatDate.ts` |
| 路由文件 | camelCase | `index.ts` |
| 配置文件 | kebab-case | `vite.config.ts` |
| 类型文件 | PascalCase | `ProductType.ts` |

### 3.2 组件命名规范

```typescript
// 组件前缀规范
const componentPrefix = {
  base: 'Base',        // 通用组件: BaseButton, BaseModal
  layout: 'Layout',    // 布局组件: MainLayout, Sidebar
  business: '',        // 业务组件: ProductCard, OrderStatus (无前缀)
};
```

---

## 4. 文件模板

### 4.1 Vue 组件模板

```vue
<!-- 组件文件模板: src/components/common/BaseButton.vue -->
<template>
  <button :class="computedClasses" @click="handleClick">
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { BaseButtonProps, BaseButtonEmits } from './types';

// Props 定义
withDefaults(defineProps<BaseButtonProps>(), {
  variant: 'primary',
  size: 'medium',
  disabled: false,
});

// Emits 定义
const emit = defineEmits<BaseButtonEmits>();

// 逻辑实现
const computedClasses = computed(() => {
  return {
    'base-button': true,
    [`base-button--${props.variant}`]: true,
    [`base-button--${props.size}`]: true,
  };
});

function handleClick() {
  if (!props.disabled) {
    emit('click');
  }
}
</script>

<style scoped>
.base-button {
  /* 样式定义 */
}
</style>
```

### 4.2 组件类型定义模板

```typescript
// 类型定义文件: src/components/common/types.d.ts
import type { ButtonHTMLAttributes } from 'vue';

export interface BaseButtonProps {
  /** 按钮变体 */
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  /** 按钮尺寸 */
  size?: 'small' | 'medium' | 'large';
  /** 是否禁用 */
  disabled?: boolean;
  /** 加载状态 */
  loading?: boolean;
  /** 原生属性 */
  nativeType?: ButtonHTMLAttributes['type'];
}

export type BaseButtonEmits = {
  (e: 'click', event: MouseEvent): void;
};
```

### 4.3 Store 模板

```typescript
// Store 模板: src/stores/products.ts
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Product, ProductQuery } from '@/types/product';
import { fetchProducts } from '@/services/products';

export const useProductsStore = defineStore('products', () => {
  // ========== State ==========
  const list = ref<Product[]>([]);
  const loading = ref(false);
  const pagination = ref({
    page: 1,
    limit: 20,
    total: 0,
  });

  // ========== Getters ==========
  const totalPages = computed(() =>
    Math.ceil(pagination.value.total / pagination.value.limit)
  );

  // ========== Actions ==========
  async function loadProducts() {
    loading.value = true;
    try {
      const res = await fetchProducts({
        page: pagination.value.page,
        limit: pagination.value.limit,
      });
      list.value = res.data;
      pagination.value.total = res.total;
    } finally {
      loading.value = false;
    }
  }

  return {
    // State
    list,
    loading,
    pagination,
    // Getters
    totalPages,
    // Actions
    loadProducts,
  };
});
```

### 4.4 API 服务模板

```typescript
// 服务模板: src/services/products.ts
import api from './api';
import type { Product, ProductQuery, PaginatedResponse } from '@/types';

// 请求函数命名规范: fetch-获取 / create-创建 / update-更新 / delete-删除 / sync-同步

/**
 * 获取产品列表
 */
export function fetchProducts(params: ProductQuery): Promise<PaginatedResponse<Product>> {
  return api.get('/products', { params });
}

/**
 * 获取产品详情
 */
export function fetchProductDetail(id: number): Promise<Product> {
  return api.get(`/products/${id}`);
}

/**
 * 创建产品
 */
export function createProduct(data: CreateProductDTO): Promise<Product> {
  return api.post('/products', data);
}

/**
 * 更新产品
 */
export function updateProduct(id: number, data: UpdateProductDTO): Promise<Product> {
  return api.put(`/products/${id}`, data);
}

/**
 * 删除产品
 */
export function deleteProduct(id: number): Promise<void> {
  return api.delete(`/products/${id}`);
}

/**
 * 同步产品
 */
export function syncProduct(id: number): Promise<{ success: boolean }> {
  return api.post(`/sync/products/${id}`);
}
```

### 4.5 工具函数模板

```typescript
// 工具函数模板: src/utils/format.ts
import dayjs from 'dayjs';

/**
 * 格式化日期
 */
export function formatDate(date: string | number | Date, format: string = 'YYYY-MM-DD'): string {
  return dayjs(date).format(format);
}

/**
 * 格式化金额
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}
```

---

## 5. 组件文件结构

### 5.1 组件文件放置规则

```
src/components/
├── common/                  # 通用组件（原子级，可跨模块复用）
│   ├── BaseButton.vue       # 基础按钮
│   ├── BaseInput.vue        # 基础输入框
│   ├── BaseSelect.vue       # 基础选择器
│   ├── BaseTable.vue        # 基础表格
│   ├── BaseModal.vue        # 基础弹窗
│   ├── BasePagination.vue   # 基础分页
│   ├── BaseTag.vue          # 基础标签
│   └── BaseCard.vue         # 基础卡片
│
├── layout/                  # 布局组件（仅布局相关）
│   ├── MainLayout.vue       # 主布局
│   ├── Sidebar.vue          # 侧边栏
│   ├── Header.vue           # 顶部栏
│   └── Breadcrumb.vue       # 面包屑导航
│
└── business/                # 业务组件（特定业务场景）
    ├── ProductCard.vue      # 产品卡片
    ├── ProductTable.vue     # 产品表格
    ├── OrderStatus.vue      # 订单状态
    ├── OrderTable.vue       # 订单表格
    ├── StatsCard.vue        # 统计卡片
    └── SyncProgress.vue     # 同步进度
```

### 5.2 视图文件结构

```
src/views/
├── dashboard/
│   ├── index.vue            # 仪表盘主页面
│   └── components/          # 仪表盘专属组件
│       ├── StatsOverview.vue
│       ├── RecentOrders.vue
│       └── SalesChart.vue
│
├── products/
│   ├── index.vue            # 产品列表页
│   ├── detail.vue           # 产品详情页
│   └── components/          # 产品模块专属组件
│       ├── ProductFilter.vue
│       ├── ProductTable.vue
│       ├── ProductModal.vue
│       └── SyncDialog.vue
│
└── orders/
    ├── index.vue            # 订单列表页
    ├── detail.vue           # 订单详情页
    └── components/          # 订单模块专属组件
        ├── OrderFilter.vue
        ├── OrderTable.vue
        └── OrderModal.vue
```

---

## 6. 导入路径规范

### 6.1 别名配置

```typescript
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@components/*": ["src/components/*"],
      "@views/*": ["src/views/*"],
      "@utils/*": ["src/utils/*"],
      "@services/*": ["src/services/*"],
      "@stores/*": ["src/stores/*"],
      "@types/*": ["src/types/*"]
    }
  }
}
```

### 6.2 导入顺序规范

```typescript
// Vue 生态
import { ref, computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '@/stores/user';

// 工具函数
import { formatDate, formatCurrency } from '@/utils/format';
import { validateEmail } from '@/utils/validate';

// 服务层
import { fetchUsers } from '@/services/users';

// 组件
import BaseModal from '@/components/common/BaseModal.vue';
```

---

## 7. Git 提交规范

### 7.1 提交类型

| 类型 | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat: 添加产品批量上架功能` |
| `fix` | Bug 修复 | `fix: 修复分页组件重复请求问题` |
| `docs` | 文档更新 | `docs: 更新 API 接口文档` |
| `style` | 代码格式 | `style: 格式化代码风格` |
| `refactor` | 重构 | `refactor: 重构产品列表组件` |
| `perf` | 性能优化 | `perf: 优化图片懒加载` |
| `test` | 测试 | `test: 添加单元测试` |
| `chore` | 构建/工具 | `chore: 更新依赖版本` |

### 7.2 提交示例

```bash
# 新功能
git commit -m "feat(products): 添加产品批量同步功能"

# Bug 修复
git commit -m "fix(orders): 修复订单状态显示错误"

# 文档更新
git commit -m "docs: 更新 README 安装说明"

# 重构
git commit -m "refactor: 重构 API 请求封装"
```

---

## 8. 检查清单

### 8.1 新增文件检查

- [ ] 文件命名符合规范
- [ ] 组件有完整的 TypeScript 类型定义
- [ ] 组件有适当的注释说明
- [ ] 样式使用 TailwindCSS 原子类
- [ ] 导出接口清晰明确
- [ ] 单元测试覆盖核心逻辑

### 8.2 代码审查要点

- [ ] 无硬编码数值，使用常量或配置
- [ ] 无魔法数字，添加适当注释
- [ ] 函数职责单一
- [ ] 避免深层嵌套
- [ ] 错误处理完善
- [ ] 复用现有组件和函数

---

## 附录

### 相关文档

- [架构文档](./ARCHITECTURE.md)
- [开发文档](./DEVELOPMENT.md)
- [API 接口规范](./API-SPEC.md)

---

*文档创建时间: 2026-01-11*
*最后更新: 2026-01-11*
