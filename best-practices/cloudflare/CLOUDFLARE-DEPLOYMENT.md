# Cloudflare 部署最佳实践

## 目录

- [部署方式对比](#部署方式对比)
- [Workers 部署](#workers-部署)
- [Pages Functions 部署](#pages-functions-部署)
- [SDS API 签名计算](#sds-api-签名计算)
- [常见问题](#常见问题)

---

## 部署方式对比

### Cloudflare Workers ✅ 推荐

**适用场景**：独立 API 服务、需要完全控制路由

**优点**：

- 完全控制路由和请求处理
- 可靠的函数触发
- 支持自定义域名
- 可以配置环境变量和绑定（KV、D1、AI 等）
- 独立的部署和版本管理

**配置文件** `wrangler.toml`:

```toml
name = "my-worker"
main = "src/index.js"
compatibility_date = "2024-01-01"

[vars]
ENVIRONMENT = "production"

[[kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace-id"

[[d1_databases]]
binding = "DB"
database_name = "my-db"
database_id = "your-d1-id"
```

**部署命令**:

```bash
npx wrangler deploy
```

**自定义域名**（在 Cloudflare Dashboard 配置）：

- 进入 Workers & Pages → 选择 Worker → Settings → Domains & Routes
- Add → Custom Domain → 输入域名

### Cloudflare Pages Functions ❌ 谨慎使用

**适用场景**：静态站点 + 简单 API

**缺点**：

- `/api/*` 路由可能触发失败（返回 HTML 而不是 JSON）
- 需要配置 `_routes.json` 来控制函数触发
- 调试困难，日志不清晰

**目录结构**:

```
functions/
  _worker.js      # 或者 index.js
  _routes.json    # 路由配置（可选）
```

**问题示例**：

```
请求 /api/sync/sds-products-library
返回: <!DOCTYPE html>... (应该是 JSON)
原因: Pages Functions 没有正确触发
```

---

## Workers 部署

### 1. 创建项目

```bash
mkdir my-worker
cd my-worker
npm init -y
npm install wrangler --save-dev
```

### 2. 配置文件 `wrangler.toml`

```toml
name = "my-project"
main = "src/index.js"
compatibility_date = "2024-01-01"

# 环境变量
[vars]
ENVIRONMENT = "production"
API_BASE = "https://api.example.com"

# KV 命名空间
[[kv_namespaces]]
binding = "KV_CACHE"
id = "your-kv-id"

# D1 数据库
[[d1_databases]]
binding = "DB"
database_name = "my-db"
database_id = "your-d1-id"
```

### 3. 入口文件 `src/index.js`

```javascript
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS 处理
    if (request.method === "OPTIONS") {
      return handleCORS();
    }

    // API 路由
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url);
    }

    // 默认返回页面
    return new Response(HTML_CONTENT, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
};

function handleCORS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
```

### 4. 部署

```bash
# 开发环境预览
npx wrangler dev

# 部署到生产
npx wrangler deploy
```

### 5. 环境管理

```bash
# 部署到特定环境
npx wrangler deploy --env production

# 查看环境变量
npx wrangler secret list
```

---

## Pages Functions 部署

### 目录结构

```
public/
  index.html
functions/
  _worker.js      # 主函数文件
  _routes.json    # 路由配置
```

### `_routes.json` 配置

```json
{
  "routes": ["/api/*"],
  "exclude": ["/api/health"]
}
```

### `wrangler-pages.toml`

```toml
name = "my-pages"
compatibility_date = "2024-01-01"

[build]
command = "echo 'Static site - no build needed'"

[site]
bucket = "./public"

exclude = ["node_modules/", ".git/"]
```

### 部署

```bash
npx wrangler pages deploy ./public --project-name=my-pages
```

---

## SDS API 签名计算

### 官方签名算法

```javascript
function generateSdsSignature(appId, appSecret, timestamp, requestParams) {
  // 1. 合并所有参数
  const signParams = {
    _appid: appId,
    _appsecret: appSecret,
    _timestamp: timestamp,
    ...requestParams,
  };

  // 2. 删除空值
  Object.keys(signParams).forEach((key) => {
    if (signParams[key] === "" || signParams[key] === null) {
      delete signParams[key];
    }
  });

  // 3. 按 ASCII 顺序排序
  const sortedKeys = Object.keys(signParams).sort();

  // 4. 拼接签名字符串
  const signString = sortedKeys.map((k) => k + "=" + signParams[k]).join("&");

  // 5. MD5 加密
  return md5(signString);
}
```

### 示例

**输入参数**：

- `_appid`: wx012e99156c141abc
- `_appsecret`: 71f991087d210c0b3870511375777a5b
- `_timestamp`: 1544407499000
- `page`: 1
- `size`: 10

**签名字符串**（按 ASCII 顺序）：

```
_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_size=10&_timestamp=1544407499000&page=1
```

**最终 URL**：

```
https://merchantapi.sdspod.com/gateway/products?page=1&size=10&_appid=...&_timestamp=...&_sign=...
```

### 完整请求示例

```javascript
async function fetchSdsProducts(page, size) {
  const appId = "your-app-id";
  const appSecret = "your-app-secret";
  const merchantNo = "your-merchant-no";

  const timestamp = Date.now().toString();
  const params = { page: page.toString(), size: size.toString() };

  const sign = generateSdsSignature(appId, appSecret, timestamp, params);

  const url =
    `https://merchantapi.sdspod.com/gateway/products?page=${page}&size=${size}` +
    `&_appid=${appId}&_timestamp=${timestamp}&_sign=${sign}` +
    `&_merchant_no=${merchantNo}`;

  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  return await response.json();
}
```

---

## 常见问题

### Q1: Pages Functions 返回 HTML 而不是 JSON

**症状**：

```
请求 /api/xxx
返回: <!DOCTYPE html>...
```

**原因**：Pages Functions 没有正确触发

**解决方案**：

1. 改用独立的 Cloudflare Worker
2. 或确保 `_routes.json` 正确配置

### Q2: 签名验证失败

**检查点**：

- [ ] timestamp 必须是毫秒值（13 位数字）
- [ ] 签名字符串参数必须按 ASCII 顺序排列
- [ ] 如果有 POST body，需要将 `JSON.stringify(body)` 加入签名字符串
- [ ] MD5 算法正确实现

### Q3: CORS 跨域问题

**解决方案**：

```javascript
function handleCORS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
```

### Q4: Worker 部署到错误的账户

**解决方案**：

```bash
# 退出当前登录
npx wrangler logout

# 重新登录
npx wrangler login
```

### Q5: 环境变量不生效

**检查点**：

- [ ] `wrangler.toml` 中正确配置 `[vars]`
- [ ] 使用 `env.VARIABLE_NAME` 访问（不是 `process.env`）
- [ ] 重新部署后环境变量才生效

---

## 相关文档

- [Wrangler 官方文档](https://developers.cloudflare.com/workers/wrangler/)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)
- [SDS API 文档](SDS-API.md)
