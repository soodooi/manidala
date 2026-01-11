# MND Admin V2 开发文档

> **版本**: 2.0 | **状态**: 规划中 | **日期**: 2026-01-11
> **项目经理**: Roo | **技术负责人**: 待定

---

## 📋 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [功能规划](#3-功能规划)
4. [数据库设计](#4-数据库设计)
5. [API接口规范](#5-api接口规范)
6. [前端架构](#6-前端架构)
7. **[项目经理开发计划](#7-项目经理开发计划)**
8. [部署方案](#8-部署方案)
9. [测试策略](#9-测试策略)

---

## 1. 项目概述

### 1.1 项目背景

MND Admin V2 是 Manidala POD（Print on Demand）平台的全新后台管理系统，基于 Cloudflare Workers + D1 Database 技术栈构建，提供完整的产品管理、订单管理、客户管理等功能。

### 1.2 核心目标

| 目标 | 描述 |
|------|------|
| **性能优化** | 页面加载 < 2秒，API响应 < 500ms |
| **用户体验** | 响应式设计，支持移动端 |
| **功能完善** | 完整的产品生命周期管理 |
| **可维护性** | 模块化架构，易于扩展 |

### 1.3 技术栈

```mermaid
graph TB
    subgraph 前端
        A[Vue 3.4] --> B[TypeScript 5.3]
        A --> C[TailwindCSS 3.4]
        A --> D[Pinia 2.1]
        A --> E[Vue Router 4.3]
    end
    
    subgraph 后端
        F[Cloudflare Workers] --> G[D1 Database]
        F --> H[R2 Storage]
        F --> I[Vectorize]
    end
    
    subgraph 外部服务
        J[SDS API]
        K[Shoplazza API]
        L[Workers AI]
    end
    
    F --> J
    F --> K
    F --> L
```

---

## 2. 系统架构

### 2.1 部署架构

```
                                    ┌─────────────────────────────────────┐
                                    │         Cloudflare CDN              │
                                    │                                     │
                                    │   admin.manidala.com ──────────────┼─── 域名解析
                                    │          ↓                          │
                        ┌───────────┼──────────┼───────────────┐          │
                        │           │          │               │          │
                        ▼           ▼          │               ▼          │
                ┌───────────────┐ ┌──────────────┐ │   ┌─────────────────┐   │
                │   Worker      │ │  Pages       │ │   │   Pages         │   │
                │   (API)       │ │  (静态资源)   │ │   │   (自定义域名)  │   │
                │               │ │              │ │   │                 │   │
                │ 路由: /api/*  │ │  *           │ │   │  admin.manidala.com│
                └───────┬───────┘ └──────────────┘ │   └────────┬────────┘   │
                        │                          │            │             │
                        ▼                          │            │             │
                ┌───────────────┐                 │            │             │
                │   D1 数据库    │ ◄──────────────┘            │             │
                │  (manidala-db) │                          │             │
                └───────────────┘                          │             │
                        ▲                                  │             │
                        │                                  │             │
                        └──────────────────────────────────┴─────────────┘
```

### 2.2 目录结构

```
admin/
├── public/                     # 静态资源
├── src/
│   ├── assets/                 # 资源文件
│   ├── components/             # 公共组件
│   │   ├── common/             # 通用组件
│   │   ├── layout/             # 布局组件
│   │   └── business/           # 业务组件
│   ├── composables/            # 组合式函数
│   ├── views/                  # 页面视图
│   │   ├── dashboard/          # 仪表盘
│   │   ├── products/           # 产品管理
│   │   ├── orders/             # 订单管理
│   │   ├── customers/          # 客户管理
│   │   ├── collections/        # 集合管理
│   │   ├── images/             # 图片管理
│   │   ├── recommendations/    # 推荐系统
│   │   └── settings/           # 系统设置
│   ├── stores/                 # Pinia 状态管理
│   ├── services/               # API 服务层
│   ├── router/                 # 路由配置
│   ├── utils/                  # 工具函数
│   ├── constants/              # 常量定义
│   ├── types/                  # TypeScript 类型
│   ├── App.vue
│   └── main.ts
├── .env                        # 环境变量
├── vite.config.ts              # Vite 配置
├── tsconfig.json               # TypeScript 配置
├── tailwind.config.js          # TailwindCSS 配置
├── package.json                # 依赖配置
└── ARCHITECTURE.md             # 架构文档 ⭐新增
└── FILE-STRUCTURE.md           # 文件结构规范 ⭐新增
```

---

## 3. 功能规划

### 3.1 功能模块

```mermaid
graph TD
    A[MND Admin V2] --> B[仪表盘]
    A --> C[产品管理]
    A --> D[订单管理]
    A --> E[客户管理]
    A --> F[集合管理]
    A --> G[图片管理]
    A --> H[推荐系统]
    A --> I[系统设置]
    
    C --> C1[成品管理]
    C --> C2[产品库]
    C --> C3[批量操作]
    C --> C4[导入导出]
    
    D --> D1[订单列表]
    D --> D2[订单详情]
    D --> D3[履行状态]
    
    I --> I1[SDS配置]
    I --> I2[Shoplazza配置]
    I --> I3[汇率配置]
```

### 3.2 功能优先级

| 优先级 | 模块 | 功能 | 状态 |
|--------|------|------|------|
| P0 | 仪表盘 | 统计概览、数据可视化 | 待开发 |
| P0 | 产品管理 | 成品列表、详情、同步 | 待开发 |
| P0 | 产品管理 | 产品库管理、筛选 | 待开发 |
| P1 | 订单管理 | 订单列表、状态跟踪 | 待开发 |
| P1 | 客户管理 | 客户列表、同步 | 待开发 |
| P2 | 集合管理 | 分类管理、产品关联 | 待开发 |
| P2 | 图片管理 | 图片库、搜索 | 待开发 |
| P3 | 推荐系统 | 用户画像、推荐配置 | 待开发 |

---

## 4. 数据库设计

> 详见: [database/schema.sql](../database/schema.sql)

### 4.1 核心表

- `accounts` - 用户账户
- `products` - POD 产品模板
- `designs` - 设计成品
- `images` - 图片资源
- `tags` / `entity_tags` - 标签系统
- `user_favorites` - 用户收藏
- `product_shoplazza_mapping` - Shoplazza 映射

---

## 5. API接口规范

> 详见: [API-SPEC.md](./API-SPEC.md)

### 5.1 响应格式

```json
// 成功响应
{
  "success": true,
  "data": {},
  "message": "操作成功",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}

// 错误响应
{
  "success": false,
  "error": "错误信息",
  "code": "ERROR_CODE"
}
```

---

## 6. 前端架构

> 详见: [ARCHITECTURE.md](./ARCHITECTURE.md)

### 6.1 技术选型

| 层级 | 技术 | 版本 |
|------|------|------|
| 框架 | Vue 3 | 3.4.x |
| 语言 | TypeScript | 5.3.x |
| 构建 | Vite | 5.1.x |
| 状态 | Pinia | 2.1.x |
| 路由 | Vue Router | 4.3.x |
| HTTP | Axios | 1.6.x |
| UI | TailwindCSS | 3.4.x |

### 6.2 页面结构

```html
<body class="bg-gray-100">
    <div class="flex h-screen">
        <aside class="w-64 bg-white shadow-lg">
            <!-- Logo -->
            <!-- 导航菜单 -->
            <!-- 底部信息 -->
        </aside>
        
        <main class="flex-1 flex flex-col">
            <header class="bg-white shadow-sm">
                <!-- 页面标题 -->
            </header>
            
            <div class="flex-1 overflow-y-auto p-6">
                <!-- 视图内容 -->
            </div>
        </main>
    </div>
    
    <div id="modal-container"></div>
    <script src="main.ts"></script>
</body>
```

---

## 7. 项目经理开发计划

> **项目经理**: Roo | **制定日期**: 2026-01-11

### 7.1 阶段划分

根据项目规模和资源投入，建议采用 **4 阶段迭代** 方式：

```mermaid
gantt
    title ManiDala Admin 开发计划
    dateFormat  YYYY-MM-DD
    section 阶段一：基础架构
    项目初始化           :a1, 2026-01-11, 3d
    环境配置             :a2, after a1, 2d
    基础框架搭建         :a3, after a2, 5d
    
    section 阶段二：核心功能
    仪表盘开发           :b1, after a3, 5d
    产品管理模块         :b2, after a1, 7d
    产品同步功能         :b3, after b2, 3d
    
    section 阶段三：业务功能
    订单管理模块         :c1, after b1, 5d
    客户管理模块         :c2, after b1, 4d
    集合管理模块         :c3, after b1, 3d
    
    section 阶段四：系统功能
    系统设置页面         :d1, after c1, 4d
    测试与修复           :d2, after d1, 5d
    部署上线             :d3, after d2, 2d
```

### 7.2 详细开发计划

#### 📦 阶段一：基础架构（第 1-2 周）

| 序号 | 任务 | 负责人 | 验收标准 | 状态 |
|------|------|--------|----------|------|
| 1.1 | 项目初始化（Vite + Vue 3 + TS） | | `npm run dev` 正常运行 | 待开发 |
| 1.2 | TypeScript 配置 | | 无类型错误 | 待开发 |
| 1.3 | TailwindCSS 配置 | | 原子类生效 | 待开发 |
| 1.4 | Pinia 状态管理配置 | | Store 正常工作 | 待开发 |
| 1.5 | Vue Router 配置 | | 路由跳转正常 | 待开发 |
| 1.6 | Axios 请求封装 | | API 调用正常 | 待开发 |
| 1.7 | 目录结构创建 | | 符合规范 | 待开发 |
| 1.8 | ESLint + Prettier 配置 | | 代码规范检查 | 待开发 |

#### 📦 阶段二：核心功能（第 2-4 周）

| 序号 | 任务 | 负责人 | 验收标准 | 状态 |
|------|------|--------|----------|------|
| 2.1 | 主布局组件（Sidebar + Header） | | 布局正常显示 | 待开发 |
| 2.2 | 通用组件（Modal, Table, Pagination） | | 组件可复用 | 待开发 |
| 2.3 | 仪表盘页面 | | 统计数据展示 | 待开发 |
| 2.4 | 产品列表页面 | | 列表展示、分页 | 待开发 |
| 2.5 | 产品筛选功能 | | 筛选正常工作 | 待开发 |
| 2.6 | 产品详情页面 | | 详情展示 | 待开发 |
| 2.7 | 产品同步功能 | | SDS 数据同步 | 待开发 |
| 2.8 | 批量操作功能 | | 批量上架/下架 | 待开发 |

#### 📦 阶段三：业务功能（第 4-6 周）

| 序号 | 任务 | 负责人 | 验收标准 | 状态 |
|------|------|--------|----------|------|
| 3.1 | 订单列表页面 | | 列表展示 | 待开发 |
| 3.2 | 订单详情页面 | | 详情展示 | 待开发 |
| 3.3 | 订单状态跟踪 | | 状态更新 | 待开发 |
| 3.4 | 客户列表页面 | | 列表展示 | 待开发 |
| 3.5 | 客户同步功能 | | Shoplazza 同步 | 待开发 |
| 3.6 | 集合管理页面 | | CRUD 正常 | 待开发 |
| 3.7 | 图片管理页面 | | 图片展示 | 待开发 |

#### 📦 阶段四：系统功能（第 6-8 周）

| 序号 | 任务 | 负责人 | 验收标准 | 状态 |
|------|------|--------|----------|------|
| 4.1 | SDS 配置页面 | | 配置保存 | 待开发 |
| 4.2 | Shoplazza 配置页面 | | 配置保存 | 待开发 |
| 4.3 | 汇率配置页面 | | 配置保存 | 待开发 |
| 4.4 | 单元测试编写 | | 覆盖率 > 80% | 待开发 |
| 4.5 | Bug 修复 | | 无阻塞 Bug | 待开发 |
| 4.6 | 性能优化 | | 加载 < 2秒 | 待开发 |
| 4.7 | 部署上线 | | 正式环境可用 | 待开发 |

### 7.3 里程碑

| 里程碑 | 时间 | 交付物 |
|--------|------|--------|
| M1 - 架构完成 | 第 2 周末 | 可运行的基础框架 |
| M2 - 核心功能 | 第 4 周末 | 仪表盘 + 产品管理 |
| M3 - 业务功能 | 第 6 周末 | 订单 + 客户 + 集合管理 |
| M4 - 上线 | 第 8 周末 | 完整系统上线 |

### 7.4 风险与对策

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| 后端 API 未就绪 | 前端无法联调 | 先用 Mock 数据 |
| SDS API 变更 | 同步功能受影响 | 版本控制，容错处理 |
| 需求变更 | 进度延期 | 敏捷迭代，快速响应 |

### 7.5 沟通机制

| 频率 | 形式 | 内容 |
|------|------|------|
| 每日 | 站会 | 进度同步、阻塞汇报 |
| 每周 | 周报 | 进度总结、风险预警 |
| 每个里程碑 | 评审 | 功能验收、代码审查 |

---

## 8. 部署方案

### 8.1 环境配置

| 环境 | 域名 | 用途 |
|------|------|------|
| 开发 | dev-admin.manidala.com | 开发测试 |
| 测试 | staging-admin.manidala.com | 预发布测试 |
| 生产 | admin.manidala.com | 正式环境 |

### 8.2 部署命令

```bash
# 安装依赖
npm install

# 开发环境
npm run dev

# 构建生产
npm run build

# 预览构建
npm run preview
```

---

## 9. 测试策略

### 9.1 测试类型

| 类型 | 覆盖范围 | 工具 |
|------|----------|------|
| 单元测试 | 工具函数、Composables | Vitest |
| 组件测试 | Vue 组件 | Vue Test Utils |
| E2E 测试 | 关键流程 | Playwright |

### 9.2 质量标准

- **代码覆盖率**: > 80%
- **API可用性**: > 99.9%
- **页面加载时间**: < 2秒
- **API响应时间**: < 500ms

---

## 附录

### 相关文档

- [架构文档](./ARCHITECTURE.md) ⭐
- [文件结构规范](./FILE-STRUCTURE.md) ⭐
- [API 接口规范](./API-SPEC.md) ⭐
- [数据库 schema](../database/schema.sql)
- [Workers 后端](../workers/manidala-admin/src/index.js)

### 第三方服务

| 服务 | 用途 | 文档 |
|------|------|------|
| Cloudflare Workers | 后端API | https://developers.cloudflare.com/workers |
| Cloudflare D1 | 数据库 | https://developers.cloudflare.com/d1 |
| SDS API | 产品数据 | merchantapi.sdspod.com |
| Shoplazza API | 电商数据 | https://api.shoplazza.com |

---

*文档创建时间: 2026-01-11*
*最后更新: 2026-01-11*
*项目经理: Roo*
