# Cloudflare Workers 部署最佳实践

## 两种部署方式对比

### 1. Cloudflare Pages Functions（简单但有限制）

- **适用场景**：静态站点 + 简单 API
- **优点**：部署简单，自动与 Pages 关联
- **缺点**：
  - 函数触发有问题（`/api/*` 可能返回 HTML）
  - 路由配置复杂（需要 `_routes.json`）
  - 调试困难

### 2. Cloudflare Workers（推荐）

- **适用场景**：独立 API 服务
- **优点**：
  - 完全控制路由
  - 更可靠的函数触发
  - 支持自定义域名
  - 可以配置环境变量
- **缺点**：需要单独部署

## 推荐：使用独立 Worker

### 配置文件

`wrangler-worker.toml`:

```toml
name = "sds-best-practice-worker"
main = "worker.js"
compatibility_date = "2024-01-01"

[vars]
CORS_ORIGIN = "https://sds-best-practice.manidala.com"
```

### 部署命令

```bash
cd mnd-platform-v1/mnd-admin/best-practice/sds
npx wrangler deploy --config wrangler-worker.toml
```

### 自定义域名配置

在 Cloudflare Dashboard 中：

1. 进入 **Workers & Pages** → **sds-best-practice-worker**
2. 点击 **Settings** → **Domains & Routes**
3. 点击 **Add** → **Custom Domain**
4. 输入：`sds-best-practice.manidala.com`
5. 点击 **Add**

## Worker 代码结构

```javascript
// 入口函数
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API 路由处理
    if (url.pathname.startsWith("/api/")) {
      return await handleApi(request, env);
    }

    // 返回页面
    return new Response(HTML_CONTENT, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
};
```

## SDS API 签名计算

```javascript
function generateSignature(appId, appSecret, timestamp, params) {
  // 1. 合并所有参数
  const signParams = {
    _appid: appId,
    _appsecret: appSecret,
    _timestamp: timestamp,
    ...params,
  };

  // 2. 按 ASCII 顺序排序
  const sortedKeys = Object.keys(signParams).sort();

  // 3. 拼接签名字符串
  const signString = sortedKeys.map((k) => k + "=" + signParams[k]).join("&");

  // 4. MD5 加密
  return md5(signString);
}
```

## 常见问题

### 1. Pages Functions 返回 HTML 而不是 JSON

**原因**：函数没有被正确触发  
**解决**：改用独立的 Cloudflare Worker

### 2. 签名验证失败

**检查点**：

- timestamp 必须是毫秒值
- 签名字符串参数必须按 ASCII 顺序排列
- body 参数需要 JSON.stringify 后加入签名字符串

### 3. CORS 跨域问题

```javascript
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

## 相关文件

- [`worker.js`](worker.js) - Worker 入口文件
- [`wrangler-worker.toml`](wrangler-worker.toml) - Worker 配置
- [`sds-products-sync.html`](../sds-products-sync.html) - 同步页面
