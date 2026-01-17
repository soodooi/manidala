# SDS API 同步实现指南

## 概述

本文档详细记录了 SDS (速达商) API 的正确集成方式，包括签名算法、MD5 实现、常见问题及解决方案。

## 关键发现

### ⚠️ 签名算法（最重要）

**错误方式**：只使用凭证参数生成签名
```javascript
// ❌ 错误：签名字符串只包含凭证参数
const signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
const signature = md5(signString);
// 结果：API 返回 75001 "校验失败或登录已过期"
```

**正确方式**：凭证参数 + 业务参数
```javascript
// ✅ 正确：签名字符串必须包含业务参数
const signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}&page=1&size=10`;
const signature = md5(signString);
// 结果：API 返回 200，数据正常
```

### 签名规则总结

1. **基础格式**：`_appid=xxx&_appsecret=xxx&_timestamp=xxx`
2. **业务参数**：按 key 的字母顺序追加到签名字符串
3. **MD5 加密**：对完整字符串进行 MD5 加密

```javascript
function generateSdsSignature(appId, appSecret, timestamp, requestParams = {}) {
  // 1. 构建基础签名字符串
  let signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
  
  // 2. 添加业务参数（按字母顺序排序）
  const sortedKeys = Object.keys(requestParams).sort();
  for (const key of sortedKeys) {
    signString += `&${key}=${requestParams[key]}`;
  }
  
  // 3. MD5 加密
  return md5(signString);
}
```

## MD5 实现

### ⚠️ 关键点：md5cmn 函数必须使用 t 参数

```javascript
// ✅ 正确实现
function md5cmn(q, a, b, x, s, t) {
  return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, q), addUnsigned(x, t)), s), b);
}

// ❌ 错误实现（缺少 t 参数）
function md5cmn(q, a, b, x, s, t) {
  const result = addUnsigned(a, q);
  const result2 = addUnsigned(result, x); // 缺少 t！
  return addUnsigned(rotateLeft(result2, s), b);
}
```

### MD5 验证

使用官方示例验证 MD5 实现是否正确：

```javascript
const testStr = '_appid=wx012e99156c141abc&_appsecret=71f991087d210c0b3870511375777a5b&_timestamp=1544407499000&password=ziguang&username=admin';
const expected = 'cc319b4c5c271360ecac66c68a019b79';
const result = md5(testStr);
console.log('MD5 正确:', result === expected);
```

## API 调用示例

### 获取产品列表

```javascript
async function getProductList(page = 1, size = 20) {
  const timestamp = Date.now().toString();
  const params = { page: page.toString(), size: size.toString() };
  const signature = generateSdsSignature(APP_ID, APP_SECRET, timestamp, params);
  
  const url = `https://merchantapi.sdspod.com/gateway/products?page=${page}&size=${size}&_appid=${APP_ID}&_timestamp=${timestamp}&_sign=${signature}`;
  
  const response = await fetch(url);
  return await response.json();
}
```

### 获取产品详情

```javascript
async function getProductDetail(productId) {
  const timestamp = Date.now().toString();
  // 注意：详情接口没有业务参数，传空对象
  const signature = generateSdsSignature(APP_ID, APP_SECRET, timestamp, {});
  
  const url = `https://merchantapi.sdspod.com/gateway/products/${productId}?_appid=${APP_ID}&_timestamp=${timestamp}&_sign=${signature}`;
  
  const response = await fetch(url);
  return await response.json();
}
```

## API 响应规范

### 成功响应

- HTTP 状态码：200
- 响应体：包含 `items`、`totalCount` 等字段
- `ret` 字段不存在或为 0

```json
{
  "items": [...],
  "totalCount": 2283,
  "pageSize": 10,
  "pageNum": 1
}
```

### 错误响应

- HTTP 状态码：200（注意：错误也返回 200）
- `ret` 字段非 0
- `msg` 字段包含错误信息

```json
{
  "ret": 75001,
  "msg": "校验失败或登录已过期"
}
```

### 常见错误码

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 75001 | 校验失败或登录已过期 | 检查签名算法，确保包含业务参数 |
| 75002 | 参数错误 | 检查请求参数格式 |

## 配置信息

### 当前凭证

```javascript
const SDS_CONFIG = {
  api_base: 'https://merchantapi.sdspod.com',
  app_id: 'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  app_secret: 'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo',
  merchant_no: 'Pandagooo'
};
```

### 数据库配置

凭证也存储在 D1 数据库 `manidala-db` 的 `sds_config` 表中：

```sql
SELECT * FROM sds_config WHERE status = 'active' LIMIT 1;
```

## 常见问题排查

### 问题1：API 返回 75001

**原因**：签名字符串没有包含业务参数

**解决**：
```javascript
// 确保调用时传入业务参数
const signature = generateSdsSignature(appId, appSecret, timestamp, { page: '1', size: '10' });
```

### 问题2：MD5 结果不正确

**原因**：md5cmn 函数实现错误，没有使用 t 参数

**解决**：检查 md5cmn 函数，确保使用了所有 6 个参数

### 问题3：同步显示 created: 0

**原因**：产品已存在于数据库中

**说明**：这是正常情况，表示产品已被同步过

## 测试方法

### 使用测试页面

1. 部署 Worker 后访问根路径
2. 点击"测试配置"验证凭证
3. 点击"测试 MD5"验证 MD5 实现
4. 点击"测试签名"对比不同签名方式

### 使用 curl

```bash
# 测试配置
curl https://your-worker.workers.dev/api/test/config

# 测试 MD5
curl https://your-worker.workers.dev/api/test/md5

# 测试签名
curl https://your-worker.workers.dev/api/test/signature

# 获取产品列表
curl "https://your-worker.workers.dev/api/products?page=1&size=10"
```

## 部署说明

### wrangler.toml 配置

```toml
name = "sds-sync-best-practice"
main = "sds-sync-worker.js"
compatibility_date = "2024-01-01"
```

### 部署命令

```bash
cd manidala-v1/workers/manidala-admin/best-practice
npx wrangler deploy
```

## 文件结构

```
best-practice/
├── sds-sync-worker.js    # 完整的 Worker 实现
├── SDS-SYNC-GUIDE.md     # 本文档
└── wrangler.toml         # Wrangler 配置
```

## 更新日志

- 2026-01-12: 初始版本，修复签名算法问题
