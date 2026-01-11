# Cloudflare Workers 完整清单

> ManiDala Platform 所有 Cloudflare Workers 汇总

---

## 一、Workers 概览

| 序号 | Worker 名称             | 用途          | 域名                 | 状态      |
| ---- | ----------------------- | ------------- | -------------------- | --------- |
| 1    | manidala-admin          | 管理后台 API  | api.manidala.com     | ⏳ 待部署 |
| 2    | manidala-creator-hub    | 创作者中心    | creator.manidala.com | ⏳ 待部署 |
| 3    | manidala-image          | 图片处理+搜索 | images.manidala.com  | ⏳ 待部署 |
| 4    | manidala-recommendation | 推荐系统      | rec.manidala.com     | ⏳ 待部署 |

---

## 二、Worker 详细说明

### 2.1 manidala-admin（管理后台）

**位置**：`manidala-v1/workers/manidala-admin/`

| 项目        | 值              |
| ----------- | --------------- |
| Worker 名称 | manidala-admin  |
| 主文件      | `src/index.js`  |
| 配置文件    | `wrangler.toml` |
| 兼容性日期  | 2024-07-04      |

**功能**：

- 产品管理（SDS 产品同步、英文产品）
- 客户管理
- 定价管理
- 订单管理

**主要 API 端点**：
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/products` | GET | 获取产品列表 |
| `/api/products/sync` | POST | 同步 SDS 产品 |
| `/api/pricing` | GET/POST | 定价管理 |
| `/api/customers` | GET | 客户列表 |

**数据库**：

- D1: `manidala-db`

**部署命令**：

```bash
cd workers/manidala-admin
npx wrangler deploy --name manidala-admin
```

---

### 2.2 manidala-creator-hub（创作者中心）

**位置**：`manidala-v1/workers/manidala-creator-hub/`

| 项目        | 值                   |
| ----------- | -------------------- |
| Worker 名称 | manidala-creator-hub |
| 主文件      | `src/index.js`       |
| 配置文件    | `wrangler.toml`      |
| 兼容性日期  | 2024-07-04           |

**功能**：

- Dashboard 数据统计
- 内容管理（设计作品）
- 产品展示
- 收益中心
- 社媒同步

**主要 API 端点**：
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/dashboard/stats` | GET | 统计数据 |
| `/api/contents` | GET/POST | 内容管理 |
| `/api/products` | GET | 产品列表 |

**数据库**：

- D1: `manidala-db`

**部署命令**：

```bash
cd workers/manidala-creator-hub
npx wrangler deploy --name manidala-creator-hub
```

---

### 2.3 manidala-image（图片处理+搜索）

**位置**：`manidala-v1/workers/manidala-image/`

| 项目        | 值              |
| ----------- | --------------- |
| Worker 名称 | manidala-image  |
| 主文件      | `src/index.js`  |
| 配置文件    | `wrangler.toml` |
| 兼容性日期  | 2024-07-04      |

**功能**：

- 图片上传
- 图片处理（缩放、裁剪、格式转换）
- 图片去背景（AI）
- 标签生成（AI）
- 图片搜索（向量检索）

**主要 API 端点**：
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/images` | POST | 上传图片 |
| `/api/images/process` | POST | 处理图片 |
| `/api/images/remove-bg` | POST | AI 去背景 |
| `/api/images/generate-tags` | POST | AI 标签生成 |
| `/api/search/text` | GET | 文本搜索 |
| `/api/search/image` | POST | 以图搜图 |

**依赖服务**：

- R2 Storage: `manidala-images`
- Vectorize: `manidala-image-index`
- Workers AI: `@cf/meta/clip-vit-base-patch32`

**部署命令**：

```bash
cd workers/manidala-image
npx wrangler deploy --name manidala-image
```

---

### 2.4 manidala-recommendation（推荐系统）

**位置**：`manidala-v1/workers/manidala-recommendation/`

| 项目        | 值                      |
| ----------- | ----------------------- |
| Worker 名称 | manidala-recommendation |
| 主文件      | `src/index.js`          |
| 配置文件    | `wrangler.toml`         |
| 兼容性日期  | 2024-07-04              |

**功能**：

- 设计推荐
- 产品推荐
- 相似设计查找
- 个性化推荐

**主要 API 端点**：
| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/recommendations/designs` | GET | 推荐设计 |
| `/api/recommendations/products` | GET | 推荐产品 |
| `/api/recommendations/similar` | GET | 相似设计 |

**依赖服务**：

- Vectorize: `manidala-image-index`
- D1: `manidala-db`

**部署命令**：

```bash
cd workers/manidala-recommendation
npx wrangler deploy --name manidala-recommendation
```

---

## 三、部署清单

### 3.1 通用部署步骤

```bash
# 1. 登录Cloudflare
npx wrangler login

# 2. 进入Worker目录
cd workers/{worker-name}

# 3. 部署Worker
npx wrangler deploy --name {worker-name}
```

### 3.2 一键部署

```bash
# Windows
deploy-all.bat

# Linux/Mac
./deploy-all.sh
```

### 3.3 环境变量配置

在 `.env` 文件中配置：

```env
API_AUTH_KEY=manidala_api_key_2026
API_ACCESS_TOKEN=manidala_token_2026
SHOPLAZZA_ACCESS_TOKEN=xxx
SHOPLAZZA_SHOP_NAME=mnd-app
R2_BUCKET_NAME=manidala-images
```

---

## 四、故障排查

### 4.1 常见问题

| 问题        | 解决方案                        |
| ----------- | ------------------------------- |
| 部署失败    | 检查 wrangler.toml 配置是否正确 |
| 429 错误    | 添加请求限流或等待重试          |
| D1 查询超时 | 优化 SQL 查询，添加索引         |
| Token 过期  | 刷新并更新环境变量              |
| CORS 错误   | 检查 Worker 的 CORS 头配置      |

### 4.2 查看日志

```bash
# 实时查看Worker日志
npx wrangler tail worker-name
```

### 4.3 本地测试

```bash
npx wrangler dev --name worker-name
```

---

## 五、版本记录

| 版本  | 日期       | 说明                                                  |
| ----- | ---------- | ----------------------------------------------------- |
| 1.0.0 | 2026-01-11 | 初始版本，4 个 Worker                                 |
| 1.1.0 | 2026-01-11 | 移除 manidala-image-search，功能整合到 manidala-image |

---

**最后更新**：2026-01-11
