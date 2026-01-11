# ManiDala Admin 后台管理前端

> **版本**: 2.0 | **状态**: 规划中 | **日期**: 2026-01-11
> **技术栈**: Vue 3 + TypeScript + Vite + Pinia + TailwindCSS

---

## 快速开始

```bash
# 进入项目目录
cd admin

# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产
npm run build

# 预览构建
npm run preview
```

---

## 项目结构

```
admin/
├── public/                     # 静态资源
├── src/
│   ├── assets/                 # 资源文件
│   │   └── styles/             # 全局样式
│   ├── components/             # 公共组件
│   │   ├── common/             # 通用组件（BaseModal, BaseTable等）
│   │   ├── layout/             # 布局组件（Sidebar, Header等）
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
├── package.json
└── README.md
```

---

## 对接后端

| 属性 | 值 |
|------|-----|
| Worker | `manidala-admin` |
| API 地址 | https://manidala-admin.soodooi2018.workers.dev |
| 接口前缀 | `/api/v1` |
| 数据库 | manidala-db (D1) |

**完整 API 地址示例**: `https://manidala-admin.soodooi2018.workers.dev/api/v1/products`

详见: [API-SPEC.md](./API-SPEC.md)

---

## 功能模块

| 模块 | 功能 | 状态 |
|------|------|------|
| 仪表盘 | 统计概览、数据可视化 | 待开发 |
| 产品管理 | 成品管理、产品库、批量操作、同步 | 待开发 |
| 订单管理 | 订单列表、详情、状态跟踪 | 待开发 |
| 客户管理 | 客户列表、同步 | 待开发 |
| 集合管理 | 分类管理、产品关联 | 待开发 |
| 图片管理 | 图片库、搜索 | 待开发 |
| 推荐系统 | 用户画像、推荐配置 | 待开发 |
| 系统设置 | SDS/Shoplazza/汇率配置 | 待开发 |

---

## 文档链接

| 文档 | 说明 |
|------|------|
| [DEVELOPMENT.md](./DEVELOPMENT.md) | 开发文档（含开发计划） |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 架构文档 |
| [FILE-STRUCTURE.md](./FILE-STRUCTURE.md) | 文件结构规范 |
| [API-SPEC.md](./API-SPEC.md) | API 接口规范 |
| [数据库 schema](../database/schema.sql) | 数据库设计 |
| [后端 Worker](../workers/manidala-admin/src/index.js) | 后端 API 实现 |

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Vue 3.4 |
| 语言 | TypeScript 5.3 |
| 构建 | Vite 5.1 |
| 状态 | Pinia 2.1 |
| 路由 | Vue Router 4.3 |
| HTTP | Axios 1.6 |
| UI | TailwindCSS 3.4 |

---

*最后更新: 2026-01-11*
