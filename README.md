# ManiDala 项目

## 项目结构

```
manidala-v1/
├── admin/           # 后台管理前端（Vue/React）
├── creator-hub/     # 创作者中心前端（Vue/React）
├── image/           # 图片处理前端（Vue/React）
├── recommendation/  # 推荐系统前端（Vue/React）
├── shop-cards/      # Shoplazza HTML 卡片（嵌入式）
├── workers/         # Cloudflare Workers 后端
│   ├── shared/      # 共享模块
│   ├── manidala-admin/
│   ├── manidala-creator-hub/
│   ├── manidala-image/
│   └── manidala-recommendation/
└── docs/            # 文档
```

## 前后端对应

| 前端工程       | 后端 Worker             | 位置                               | 状态      |
| -------------- | ----------------------- | ---------------------------------- | --------- |
| admin          | manidala-admin          | `workers/manidala-admin/`          | ✅ 已部署 |
| creator-hub    | manidala-creator-hub    | `workers/manidala-creator-hub/`    | ✅ 已部署 |
| image          | manidala-image          | `workers/manidala-image/`          | ✅ 已部署 |
| recommendation | manidala-recommendation | `workers/manidala-recommendation/` | ✅ 已部署 |
| shop-cards     | manidala-admin          | `workers/manidala-admin/`          | ⏳ 待开发 |

## API 地址

| Worker                  | URL                                                     |
| ----------------------- | ------------------------------------------------------- |
| manidala-admin          | https://manidala-admin.soodooi2018.workers.dev          |
| manidala-creator-hub    | https://manidala-creator-hub.soodooi2018.workers.dev    |
| manidala-image          | https://manidala-image.soodooi2018.workers.dev          |
| manidala-recommendation | https://manidala-recommendation.soodooi2018.workers.dev |

## 开发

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

各前端项目独立部署（Vercel/Netlify/AWS S3/Cloudflare Pages）
