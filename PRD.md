# ManiDala 项目

> 2026-01-11 更新

## 项目介绍

ManiDala 是一个 POD（Print on Demand）设计平台，支持：

- 设计师上传和出售设计作品
- SDS Design 工厂产品集成
- Shoplazza 电商平台同步
- AI 图片标签和推荐系统

## 项目结构

```
manidala-v1/
├── admin/              # 后台管理前端（Vue/React）
├── creator-hub/        # 创作者中心前端（Vue/React）
├── image/              # 图片处理前端（Vue/React）
├── recommendation/     # 推荐系统前端（Vue/React）
├── shop-cards/         # Shoplazza HTML 卡片（嵌入式）
├── workers/            # Cloudflare Workers 后端
│   ├── shared/         # 共享模块（auth, cloudflare, cors, logger）
│   ├── manidala-admin/ # 管理后台 API
│   ├── manidala-creator-hub/ # 创作者中心 API
│   ├── manidala-image/ # 图片处理 API
│   └── manidala-recommendation/ # 推荐系统 API
├── database/           # 数据库相关
│   ├── README.md       # 数据库使用说明
│   ├── ARCHITECTURE.md # 架构设计
│   └── schema.sql      # 表结构定义
├── docs/               # 文档
│   ├── CLOUDFLARE-WORKERS.md
│   ├── SDS.md
│   └── SHOPLAZZA.md
└── .env                # 环境变量
```

## 技术栈

| 层级     | 技术                  |
| -------- | --------------------- |
| 前端     | Vue 3 / React         |
| 后端     | Cloudflare Workers    |
| 数据库   | Cloudflare D1         |
| 对象存储 | Cloudflare R2         |
| 向量搜索 | Cloudflare Vectorize  |
| AI       | Cloudflare Workers AI |
| 电商集成 | Shoplazza API         |
| POD 工厂 | SDS Design API        |

## 前后端对应

| 前端工程       | 后端 Worker             | 状态      |
| -------------- | ----------------------- | --------- |
| admin          | manidala-admin          | ✅ 已部署 |
| creator-hub    | manidala-creator-hub    | ✅ 已部署 |
| image          | manidala-image          | ✅ 已部署 |
| recommendation | manidala-recommendation | ✅ 已部署 |
| shop-cards     | manidala-admin          | ⏳ 待开发 |

## API 地址

| Worker                  | URL                                                     |
| ----------------------- | ------------------------------------------------------- |
| manidala-admin          | https://manidala-admin.soodooi2018.workers.dev          |
| manidala-creator-hub    | https://manidala-creator-hub.soodooi2018.workers.dev    |
| manidala-image          | https://manidala-image.soodooi2018.workers.dev          |
| manidala-recommendation | https://manidala-recommendation.soodooi2018.workers.dev |

## 数据库

- **数据库**: manidala-db (ID: 9aa23fdd-5100-413d-94d7-448c709e5abc)
- **表数量**: 55 张
- **核心表**: accounts, products, designs, images, tags, entity_tags

详见: [database/README.md](./database/README.md)

## 开发

### 环境准备

```bash
# 安装 Wrangler
npm install -g wrangler

# 登录 Cloudflare
npx wrangler login

# 复制环境变量
cp .env.example .env
```

### 后端开发

```bash
cd workers/manidala-admin
npx wrangler dev
```

### 前端开发

```bash
cd admin
npm install
npm run dev
```

## 部署

### 后端部署

```bash
deploy-all.bat  # Windows
./deploy-all.sh # Linux/Mac
```

### 前端部署

各前端项目独立部署（Vercel/Netlify/Cloudflare Pages）

## 待办事项

### 高优先级

- [ ] Git 推送: `git push -u origin main`
- [ ] 清理旧数据库表（验证后）
- [ ] 实现 Worker 业务逻辑

### 中优先级

- [ ] 前端工程初始化（admin, creator-hub 等）
- [ ] 用户认证系统
- [ ] 图片上传和处理

### 低优先级

- [ ] 推荐系统优化
- [ ] Shoplazza 同步完善
- [ ] AI 标签系统
