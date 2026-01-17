# ManiDala Admin 技术文档

> **版本**: 2.1 | **更新**: 2026-01-14 | **技术栈**: Vue 3 + TypeScript + Vite + Pinia + TailwindCSS

---

## 目录

1. [快速开始](#1-快速开始)
2. [项目架构](#2-项目架构)
3. [目录结构](#3-目录结构)
4. [API 接口规范](#4-api-接口规范)
5. [开发进度](#5-开发进度)
6. [已知问题](#6-已知问题)

---

## 1. 快速开始

```bash
cd admin
npm install
npm run dev      # 开发模式
npm run build    # 构建生产
npm run test     # 运行测试
```

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_API_BASE_URL` | API 地址 | `/api` |
| `VITE_SKIP_AUTH` | 跳过认证 | `false` |
| `VITE_ENABLE_MOCK` | 启用 Mock | `false` |
| `VITE_API_TIMEOUT` | 请求超时(ms) | `30000` |

---

## 2. 项目架构

### 2.1 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 框架 | Vue | 3.4 |
| 语言 | TypeScript | 5.3 |
| 构建 | Vite | 5.1 |
| 状态 | Pinia | 2.1 |
| 路由 | Vue Router | 4.3 |
| HTTP | Axios | 1.6 |
| UI | TailwindCSS | 3.4 |
| 测试 | Vitest | 1.3 |

### 2.2 分层架构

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
└─────────────────────────────────────────────────────────────┘
```

### 2.3 后端对接

| 属性 | 值 |
|------|-----|
| Worker | `manidala-admin` |
| API 地址 | https://manidala-admin.soodooi2018.workers.dev |
| 接口前缀 | `/api/v1` |
| 数据库 | manidala-db (D1) |

---

## 3. 目录结构

```
admin/
├── public/                     # 静态资源
├── src/
│   ├── assets/styles/          # 全局样式
│   ├── components/
│   │   ├── common/             # 通用组件 (BaseModal, StateContainer 等)
│   │   ├── layout/             # 布局组件 (MainLayout)
│   │   └── business/           # 业务组件
│   ├── views/                  # 页面视图
│   │   ├── dashboard/          # 仪表盘
│   │   ├── products/           # 产品管理
│   │   ├── end-products/       # 成品管理
│   │   ├── orders/             # 订单管理
│   │   └── ...
│   ├── stores/                 # Pinia 状态管理
│   ├── services/               # API 服务层
│   ├── router/                 # 路由配置
│   ├── types/                  # TypeScript 类型
│   ├── App.vue
│   └── main.ts
├── tests/                      # 单元测试
├── .env                        # 环境变量
├── vite.config.ts              # Vite 配置
├── vitest.config.ts            # 测试配置
└── package.json
```

### 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件 | PascalCase | `BaseModal.vue` |
| Store | camelCase | `useProductsStore` |
| API 函数 | camelCase | `fetchProducts` |
| 类型 | PascalCase | `ProductQuery` |

---

## 4. API 接口规范

### 4.1 响应格式

```json
{
  "success": true,
  "code": 200,
  "message": "操作成功",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100 }
}
```

### 4.2 主要接口

#### 产品管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/products` | 获取产品列表 |
| GET | `/api/v1/products/:id` | 获取产品详情 |
| POST | `/api/v1/products/batch/publish` | 批量上架 |
| POST | `/api/v1/products/batch/unpublish` | 批量下架 |

#### 成品管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/end-products` | 获取成品列表 |
| POST | `/api/v1/end-products/:id/publish` | 上架成品 |
| POST | `/api/v1/end-products/sync/shoplazza` | 从 Shoplazza 同步 |

#### SDS 同步

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/sds/sync` | 获取 SDS 产品列表 |
| GET | `/api/v1/sds/product/:id` | 获取 SDS 产品详情 |
| POST | `/api/sds/sync/new-method-all` | 新方法同步全部 |
| GET | `/api/sds/sync/status` | 获取同步状态 |

### 4.3 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

---

## 5. 开发进度

```
前端架构        [████████████████████] 100%
页面视图        [████████████████░░░░] 80%
后端 API       [████████░░░░░░░░░░░░] 40%
单元测试        [████░░░░░░░░░░░░░░░░] 20%
```

### 功能模块状态

| 模块 | 状态 | 说明 |
|------|------|------|
| 仪表盘 | ✅ 完成 | 统计概览 |
| 产品管理 | ✅ 完成 | 列表、详情、同步 |
| 成品管理 | ✅ 完成 | 列表、上下架、同步 |
| 订单管理 | 🔄 进行中 | 列表完成，详情待开发 |
| 客户管理 | 🔄 进行中 | 基础框架完成 |
| 集合管理 | ⏳ 待开发 | - |
| 图片管理 | ⏳ 待开发 | - |
| 推荐系统 | ⏳ 待开发 | - |
| 系统设置 | ⏳ 待开发 | - |

---

## 6. 已知问题

### SDS 同步问题

| 问题 | 状态 | 解决方案 |
|------|------|----------|
| 价格没有更新 | 待修复 | 修改同步逻辑，对已有产品也更新价格 |
| 详情数据不完整 | 待修复 | 使用 `fetch-missing-details` 补全 |
| 状态值不统一 | 待修复 | 统一使用数字类型 |

### 前端问题

| 问题 | 状态 | 解决方案 |
|------|------|----------|
| 部分页面使用 Mock 数据 | 待修复 | 连接后端 API |
| 图表库未集成 | 待开发 | 集成 ECharts |

---

## 相关链接

- [数据库 Schema](../../database/schema.sql)
- [后端 Worker](../../workers/manidala-admin/src/index.js)
- [系统架构](../../SYSTEM-ARCHITECTURE.md)

---

*最后更新: 2026-01-14*
