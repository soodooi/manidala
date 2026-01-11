# ManiDala

> POD 设计平台 - 2026-01-11

## 项目介绍

ManiDala 是一个 POD（Print on Demand）设计平台，支持设计师上传和出售设计作品，集成 SDS Design 工厂和 Shoplazza 电商平台。

## 快速开始

```bash
# 克隆项目
git clone <repo-url>
cd manidala-v1

# 安装依赖
npm install -g wrangler

# 登录 Cloudflare
npx wrangler login

# 部署所有 Worker
deploy-all.bat  # Windows
./deploy-all.sh # Linux/Mac
```

## 文档

- [PRD.md](./PRD.md) - 产品需求文档
- [database/README.md](./database/README.md) - 数据库说明
- [docs/](./docs/) - API 文档

## 技术栈

- Cloudflare Workers (后端)
- Cloudflare D1 (数据库)
- Cloudflare R2 (存储)
- Cloudflare Vectorize (向量搜索)
- Shoplazza API (电商)
- SDS Design API (POD 工厂)
