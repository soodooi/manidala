# ManiDala Admin API 接口规范

> **版本**: 1.0 | **状态**: 规范定义 | **日期**: 2026-01-11
> **项目经理**: Roo | **对接后端**: Cloudflare Workers

---

## 目录

1. [概述](#1-概述)
2. [接口规范](#2-接口规范)
3. [认证授权](#3-认证授权)
4. [API 接口列表](#4-api-接口列表)
5. [错误处理](#5-错误处理)
6. [分页与过滤](#6-分页与过滤)
7. [前端调用示例](#7-前端调用示例)

---

## 1. 概述

### 1.1 Base URL

| 环境 | Base URL | 说明 |
|------|----------|------|
| 开发 | `https://manidala-admin.soodooi2018.workers.dev` | 开发测试环境 |
| 生产 | `https://manidala-admin.soodooi2018.workers.dev` | 生产环境（当前未分离） |

> **注意**: 开发环境和生产环境目前共用同一 URL，后续可根据需要配置独立域名。

### 1.2 环境变量

```bash
# .env.development
VITE_API_BASE_URL=https://manidala-admin.soodooi2018.workers.dev

# .env.production
VITE_API_BASE_URL=https://manidala-admin.soodooi2018.workers.dev
```

### 1.2 接口版本

当前版本: `v1`

所有接口路径以 `/api/v1` 开头，如：`GET /api/v1/products`

---

## 2. 接口规范

### 2.1 HTTP 方法

| 方法 | 用途 | 幂等性 | 安全性 |
|------|------|--------|--------|
| GET | 获取资源 | 是 | 是 |
| POST | 创建资源 | 否 | 否 |
| PUT | 全量更新资源 | 是 | 否 |
| PATCH | 部分更新资源 | 否 | 否 |
| DELETE | 删除资源 | 是 | 否 |

### 2.2 请求格式

**Headers**

```http
Content-Type: application/json
Authorization: Bearer {token}
X-Requested-With: XMLHttpRequest
```

### 2.3 响应格式

**成功响应**

```json
{
  "success": true,
  "code": 200,
  "message": "操作成功",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

**错误响应**

```json
{
  "success": false,
  "code": 400,
  "message": "错误信息",
  "errors": {}
}
```

### 2.4 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
| 503 | 服务不可用 |

---

## 3. 认证授权

### 3.1 Token 机制

```typescript
// 登录获取 Token
POST /api/v1/auth/login
Request: { email: string, password: string }
Response: { token: string, user: User }
```

### 3.2 Token 刷新

```typescript
POST /api/v1/auth/refresh
Request: { refreshToken: string }
Response: { token: string }
```

### 3.3 前端存储

```typescript
// 存储
localStorage.setItem('token', token);

// 请求头携带
Authorization: Bearer ${localStorage.getItem('token')}
```

---

## 4. API 接口列表

### 4.1 仪表盘

#### 4.1.1 统计概览

```http
GET /api/v1/dashboard/stats
```

**响应**

```json
{
  "success": true,
  "data": {
    "totalProducts": 1000,
    "publishedProducts": 800,
    "totalOrders": 500,
    "pendingOrders": 20,
    "totalCustomers": 10000,
    "newCustomersToday": 50,
    "revenueToday": 5000,
    "revenueThisMonth": 50000
  }
}
```

#### 4.1.2 销售趋势

```http
GET /api/v1/dashboard/sales-trend
Query Parameters:
- startDate: string (YYYY-MM-DD)
- endDate: string (YYYY-MM-DD)
- period: 'day' | 'week' | 'month'
```

**响应**

```json
{
  "success": true,
  "data": [
    { "date": "2026-01-11", "orders": 50, "revenue": 5000 },
    { "date": "2026-01-10", "orders": 45, "revenue": 4500 }
  ]
}
```

#### 4.1.3 热销产品

```http
GET /api/v1/dashboard/top-products
Query Parameters:
- limit: number (默认 10)
```

---

### 4.2 产品管理

#### 4.2.1 获取产品列表

```http
GET /api/v1/products
```

**Query Parameters**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| limit | number | 否 | 每页数量，默认 20 |
| search | string | 否 | 搜索关键词 |
| category | string | 否 | 分类 ID |
| status | number | 否 | 状态: 0-草稿, 1-上架, 2-下架 |
| factory | string | 否 | 工厂: sds, printful |
| sortBy | string | 否 | 排序字段 |
| sortOrder | string | 否 | 排序方向: asc, desc |

**响应**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "曼陀罗精神T恤",
      "category": "T恤",
      "price": 29.99,
      "status": 1,
      "salesCount": 100,
      "viewsCount": 1000,
      "thumbnail": "https://...",
      "createdAt": "2026-01-11T00:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

#### 4.2.2 获取产品详情

```http
GET /api/v1/products/:id
```

**响应**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "曼陀罗精神T恤",
    "description": "高品质纯棉T恤",
    "category": "T恤",
    "basePrice": 25.00,
    "sellingPrice": 29.99,
    "images": ["https://..."],
    "variants": [
      { "id": 1, "name": "S码/白色", "price": 29.99 }
    ],
    "attributes": {
      "material": "100% 棉",
      "weight": "200g"
    },
    "tags": ["曼陀罗", "精神", "印花"],
    "status": 1,
    "salesCount": 100,
    "viewsCount": 1000,
    "createdAt": "2026-01-11T00:00:00Z",
    "updatedAt": "2026-01-11T00:00:00Z"
  }
}
```

#### 4.2.3 创建产品

```http
POST /api/v1/products
```

**Request Body**

```json
{
  "name": "新产品名称",
  "description": "产品描述",
  "categoryId": 1,
  "basePrice": 25.00,
  "sellingPrice": 29.99,
  "images": ["https://..."],
  "tags": [1, 2, 3]
}
```

**响应**

```json
{
  "success": true,
  "message": "产品创建成功",
  "data": {
    "id": 100
  }
}
```

#### 4.2.4 更新产品

```http
PUT /api/v1/products/:id
```

**Request Body** (部分更新)

```json
{
  "name": "更新后的名称",
  "sellingPrice": 35.99
}
```

#### 4.2.5 删除产品

```http
DELETE /api/v1/products/:id
```

**响应**

```json
{
  "success": true,
  "message": "产品删除成功"
}
```

#### 4.2.6 批量操作

```http
POST /api/v1/products/batch/publish
```

**Request Body**

```json
{
  "productIds": [1, 2, 3]
}
```

**响应**

```json
{
  "success": true,
  "data": {
    "published": 3,
    "failed": 0
  }
}
```

批量下架:

```http
POST /api/v1/products/batch/unpublish
```

批量删除:

```http
POST /api/v1/products/batch/delete
```

#### 4.2.7 产品同步

```http
POST /api/v1/products/:id/sync
```

**响应**

```json
{
  "success": true,
  "message": "产品同步成功"
}
```

---

### 4.3 产品库（SDS）

#### 4.3.1 获取产品库列表

```http
GET /api/v1/sds-products
```

**Query Parameters**

| 参数 | 类型 | 说明 |
|------|------|------|
| page | number | 页码 |
| limit | number | 每页数量 |
| categoryId | number | 分类 ID |
| search | string | 搜索关键词 |

**响应**

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1000
  }
}
```

#### 4.3.2 同步产品库

```http
POST /api/v1/sds-products/sync
```

**Request Body**

```json
{
  "page": 1,
  "limit": 50
}
```

**响应**

```json
{
  "success": true,
  "data": {
    "synced": 50,
    "skipped": 0,
    "failed": 0
  }
}
```

---

### 4.4 订单管理

#### 4.4.1 获取订单列表

```http
GET /api/v1/orders
```

**Query Parameters**

| 参数 | 类型 | 说明 |
|------|------|------|
| page | number | 页码 |
| limit | number | 每页数量 |
| status | string | 状态: pending, paid, shipped, delivered, cancelled |
| customerId | number | 客户 ID |
| startDate | string | 开始日期 |
| endDate | string | 结束日期 |

**响应**

```json
{
  "success": true,
  "data": [
    {
      "id": 1001,
      "orderNumber": "MND-20260111-001",
      "customer": {
        "id": 1,
        "name": "张三",
        "email": "zhang@example.com"
      },
      "total": 59.98,
      "status": "paid",
      "itemsCount": 2,
      "createdAt": "2026-01-11T10:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 500
  }
}
```

#### 4.4.2 获取订单详情

```http
GET /api/v1/orders/:id
```

**响应**

```json
{
  "success": true,
  "data": {
    "id": 1001,
    "orderNumber": "MND-20260111-001",
    "customer": {
      "id": 1,
      "name": "张三",
      "email": "zhang@example.com",
      "phone": "+8613800000000"
    },
    "items": [
      {
        "id": 1,
        "productName": "曼陀罗精神T恤",
        "variant": "S码/白色",
        "quantity": 2,
        "price": 29.99
      }
    ],
    "shippingAddress": {
      "name": "张三",
      "address": "北京市朝阳区xxx",
      "city": "北京",
      "country": "CN",
      "zip": "100000"
    },
    "total": 59.98,
    "status": "paid",
    "paymentMethod": "credit_card",
    "createdAt": "2026-01-11T10:00:00Z"
  }
}
```

#### 4.4.3 更新订单状态

```http
PUT /api/v1/orders/:id/status
```

**Request Body**

```json
{
  "status": "shipped",
  "trackingNumber": "SF1234567890"
}
```

---

### 4.5 客户管理

#### 4.5.1 获取客户列表

```http
GET /api/v1/customers
```

**Query Parameters**

| 参数 | 类型 | 说明 |
|------|------|------|
| page | number | 页码 |
| limit | number | 每页数量 |
| search | string | 搜索关键词 |
| sortBy | string | 排序字段 |

**响应**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "email": "user@example.com",
      "name": "张三",
      "ordersCount": 5,
      "totalSpent": 299.95,
      "createdAt": "2025-12-01T00:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 10000
  }
}
```

#### 4.5.2 同步客户

```http
POST /api/v1/customers/sync
```

**响应**

```json
{
  "success": true,
  "data": {
    "synced": 100,
    "added": 10,
    "updated": 90
  }
}
```

---

### 4.6 系统设置

#### 4.6.1 获取配置

```http
GET /api/v1/settings
```

**响应**

```json
{
  "success": true,
  "data": {
    "sds": {
      "appId": "xxx",
      "merchantNo": "Pandagooo",
      "status": "active"
    },
    "shoplazza": {
      "shopName": "mnd-app",
      "status": "active"
    },
    "exchangeRate": {
      "CNY_USD": 0.1386
    }
  }
}
```

#### 4.6.2 更新 SDS 配置

```http
PUT /api/v1/settings/sds
```

**Request Body**

```json
{
  "appId": "new_app_id",
  "appSecret": "new_app_secret",
  "merchantNo": "Pandagooo"
}
```

#### 4.6.3 更新汇率

```http
PUT /api/v1/settings/exchange-rate
```

**Request Body**

```json
{
  "CNY_USD": 0.14
}
```

---

## 5. 错误处理

### 5.1 错误码列表

| 错误码 | 说明 | 处理建议 |
|--------|------|----------|
| 400 | 请求参数错误 | 检查请求参数 |
| 401 | 未授权 | 重新登录 |
| 403 | 无权限 | 联系管理员 |
| 404 | 资源不存在 | 检查 ID 是否正确 |
| 422 | 验证失败 | 检查业务规则 |
| 500 | 服务器错误 | 联系技术支持 |
| 503 | 服务不可用 | 稍后重试 |

### 5.2 错误响应示例

```json
{
  "success": false,
  "code": 400,
  "message": "参数验证失败",
  "errors": {
    "email": ["邮箱格式不正确"],
    "password": ["密码不能少于6位"]
  }
}
```

### 5.3 前端错误处理

```typescript
// services/api.ts
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const { code, message, errors } = error.response?.data || {};
    
    // 控制台输出错误
    console.error('API Error:', message, errors);
    
    switch (code) {
      case 401:
        // 未授权，跳转登录
        localStorage.removeItem('token');
        window.location.href = '/login';
        break;
      case 403:
        // 无权限
        alert('您没有权限执行此操作');
        break;
      case 422:
        // 验证失败
        alert(message || '验证失败');
        break;
      default:
        alert(message || '系统错误');
    }
    
    return Promise.reject(error);
  }
);
```

---

## 6. 分页与过滤

### 6.1 分页参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | number | 1 | 当前页码 |
| limit | number | 20 | 每页数量 |
| offset | number | - | 偏移量（可选） |

### 6.2 响应分页信息

```json
{
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### 6.3 过滤参数

| 参数 | 类型 | 说明 |
|------|------|------|
| search | string | 全文搜索 |
| status | number | 状态过滤 |
| category | string | 分类过滤 |
| startDate | string | 开始日期 |
| endDate | string | 结束日期 |
| sortBy | string | 排序字段 |
| sortOrder | string | 排序方向 |

---

## 7. 前端调用示例

### 7.1 Axios 封装

```typescript
// services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
});

// 请求拦截器
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### 7.2 产品服务

```typescript
// services/products.ts
import api from './api';
import type { Product, ProductQuery, PaginatedResponse } from '@/types';

export function fetchProducts(params: ProductQuery) {
  return api.get<PaginatedResponse<Product>>('/products', { params });
}

export function fetchProductDetail(id: number) {
  return api.get<Product>(`/products/${id}`);
}

export function createProduct(data: Partial<Product>) {
  return api.post<Product>('/products', data);
}

export function updateProduct(id: number, data: Partial<Product>) {
  return api.put<Product>(`/products/${id}`, data);
}

export function deleteProduct(id: number) {
  return api.delete(`/products/${id}`);
}

export function batchPublish(ids: number[]) {
  return api.post('/products/batch/publish', { ids });
}

export function syncProduct(id: number) {
  return api.post(`/products/${id}/sync`);
}
```

### 7.3 组件中使用

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useProductsStore } from '@/stores/products';
import { fetchProducts } from '@/services/products';

const store = useProductsStore();
const loading = ref(false);
const products = ref([]);

async function loadData() {
  loading.value = true;
  try {
    const res = await fetchProducts({
      page: store.pagination.page,
      limit: store.pagination.limit,
      ...store.filters,
    });
    products.value = res.data;
    store.pagination.total = res.meta.total;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadData();
});
</script>
```

---

## 附录

### 相关文档

- [架构文档](./ARCHITECTURE.md)
- [文件结构规范](./FILE-STRUCTURE.md)
- [开发文档](./DEVELOPMENT.md)
- [后端 API](../workers/manidala-admin/src/index.js)

---

*文档创建时间: 2026-01-11*
*最后更新: 2026-01-11*
*项目经理: Roo*
