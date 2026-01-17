# ManiDala Best Practices

> 最佳实践测试 Worker 集合 - 用于验证各第三方服务的 API

---

## 目录

| 目录 | 服务 | 状态 | 说明 |
|------|------|------|------|
| [sds/](./sds/) | SDS Design POD | ✅ 已完成 | 产品同步测试 |
| [shoplazza/](./shoplazza/) | Shoplazza 电商 | ✅ 已完成 | 产品/订单/客户测试 |
| [image/](./image/) | Image System | ✅ 已完成 | 图片上传/搜索/AI 标签/去背景 |
| [cloudflare/](./cloudflare/) | Cloudflare | 📋 待开发 | Workers/D1/AI 测试 |

---

## 快速开始

### 1. SDS Best Practice

```bash
cd sds

# 部署
npx wrangler deploy --name sds-best-practice

# 访问
# https://sds-best-practice.manidala.com
```

### 2. Shoplazza Best Practice

```bash
cd shoplazza

# 部署
npx wrangler deploy --name shoplazza-best-practice

# 配置环境变量
npx wrangler secret put SHOPLAZZA_ACCESS_TOKEN
npx wrangler secret put SHOPLAZZA_SHOP_NAME

# 访问
# https://shoplazza-best-practice.manidala.com
```

---

## 添加新的 Best Practice

### 1. 创建目录结构

```bash
manidala-v1/best-practices/
├── new-service/
│   ├── worker.js           # 主 Worker 文件
│   ├── wrangler-worker.toml # Wrangler 配置
│   ├── deploy.bat          # 部署脚本 (Windows)
│   ├── deploy.sh           # 部署脚本 (Linux/Mac)
│   └── README.md           # 说明文档
```

### 2. Worker 模板

```javascript
// worker.js
const API_BASE = "https://api.example.com";
const API_KEY = ""; // 在环境变量中配置

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === "/health") {
    return jsonResponse({ success: true, service: "My Service Best Practice" });
  }

  if (pathname.startsWith("/api/")) {
    // API 实现
    return jsonResponse({ success: true, data: {...} });
  }

  // 返回 UI
  return new Response(getHTML(), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

export default { fetch: handleRequest };
```

### 3. Wrangler 配置

```toml
# wrangler-worker.toml
name = "my-service-best-practice"
main = "worker.js"
compatibility_date = "2024-01-01"

[vars]
SERVICE_NAME = "My Service"

# 环境变量
[env.production]
API_KEY = "your-api-key"
```

### 4. 部署脚本

```bash
# deploy.sh
#!/bin/bash
echo "部署 My Service Best Practice..."
npx wrangler deploy --name my-service-best-practice
echo "完成！访问: https://my-service-best-practice.manidala.com"
```

---

## 命名规范

| 类型 | 命名格式 | 示例 |
|------|----------|------|
| Worker | `{service}-best-practice` | `sds-best-practice` |
| Pages | `{service}-best-practice-pages` | `sds-best-practice-pages` |
| 目录 | 小写中划线 | `sds`, `shoplazza` |

---

## 环境变量管理

### 推荐方式：Wrangler Secrets

```bash
# 设置 secrets
npx wrangler secret put API_KEY
npx wrangler secret put API_SECRET
```

### 本地开发

创建 `.dev.vars` 文件：

```bash
# .dev.vars
API_KEY=your_dev_key
API_SECRET=your_dev_secret
```

---

## 测试模式

所有 Best Practice Worker 都支持**模拟模式**：

- 当 API 未配置或调用失败时
- 自动返回模拟数据
- 响应中包含 `_mock: true` 标记

```json
{
  "success": true,
  "data": [...],
  "_mock": true,
  "_error": "API error message"
}
```

---

## 相关文档

- [Cloudflare Workers 部署最佳实践](../docs/CLOUDFLARE-WORKERS.md)
- [SDS API 文档](../docs/SDS-API.md)
- [Shoplazza API 文档](../docs/SHOPLAZZA-API.md)

---

**最后更新**: 2026-01-12