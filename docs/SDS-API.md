# SDS Design API 接口说明

> SDS Design POD 产品设计 API - ManiDala 集成文档

---

## 一、概述

SDS Design 提供两种集成方式：

| 方式         | 说明                  | 适用场景                          |
| ------------ | --------------------- | --------------------------------- |
| **SDK 方式** | 前端直接集成 SDS SDK  | Designer 设计器中直接应用产品模板 |
| **API 方式** | 后端调用 SDS REST API | 产品同步、价格获取、下单处理      |

---

## 二、API 配置

### 2.1 基础信息

| 配置项       | 值                                            |
| ------------ | --------------------------------------------- |
| 商户号       | Pandagooo                                     |
| API Base URL | https://merchantapi.sdspod.com                |
| AppID        | d6397q2ctpqz4k8eqdp8d8y48uo0dmxn              |
| AppSecret    | 通过 Cloudflare Secrets 配置 `SDS_APP_SECRET` |

### 2.2 签名认证

所有 API 请求需要使用 `_sign` 签名认证（参考 mnd-admin 实现）：

**签名算法**：

```javascript
const signString = `_appid=${appId}&_appsecret=${appSecret}&_timestamp=${timestamp}`;
const sign = md5(signString); // 32位小写hex
```

**请求示例**：

```http
POST https://merchantapi.sdspod.com/oauth/token
Content-Type: application/json

?_appid=d6397q2ctpqz4k8eqdp8d8y48uo0dmxn&_timestamp=1704969600000&_sign={md5签名}
Body: {"grant_type": "app"}
```

**注意**：

- `_appsecret` 拼写（不是 `app_secret`）
- 时间戳为毫秒值
- 签名有效期 1 分钟

### 2.3 Token 获取

获取 access_token：

```http
POST https://merchantapi.sdspod.com/oauth/token
Content-Type: application/json
Content-Type: application/x-www-form-urlencoded

_appid=d6397q2ctpqz4k8eqdp8d8y48uo0dmxn&_timestamp=1544407499000&_sign=xxx&grant_type=app
```

**返回**：

```json
{
  "access_token": "xxx",
  "token_type": "Bearer",
  "expires_in": 7200
}
```

---

## 三、API 接口列表

### 3.1 产品相关

#### 3.1.1 获取产品列表

```http
GET https://merchantapi.sdspod.com/api/v1/products
Authorization: Bearer {access_token}
```

**参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认 1 |
| limit | int | 否 | 每页数量，默认 20 |
| category_id | int | 否 | 分类 ID |
| keyword | string | 否 | 关键词搜索 |

**返回**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": 202758,
        "name": "曼陀罗精神T恤",
        "category_id": 1001,
        "category_name": "T恤",
        "base_price": 25.0,
        "images": ["https://..."],
        "variants": [
          {
            "id": 202758001,
            "name": "S码",
            "price": 25.0
          }
        ]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100
    }
  }
}
```

#### 3.1.2 获取产品详情

```http
GET https://merchantapi.sdspod.com/api/v1/products/{product_id}
Authorization: Bearer {access_token}
```

**返回**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 202758,
    "name": "曼陀罗精神T恤",
    "description": "高品质纯棉T恤",
    "specs": [
      {
        "name": "尺码",
        "values": ["S", "M", "L", "XL"]
      },
      {
        "name": "颜色",
        "values": ["白色", "黑色", "灰色"]
      }
    ],
    "print_areas": [
      {
        "name": "正面",
        "width": 300,
        "height": 400,
        "dpi": 300
      }
    ],
    "base_price": 25.0
  }
}
```

#### 3.1.3 获取产品分类

```http
GET https://merchantapi.sdspod.com/api/v1/categories
Authorization: Bearer {access_token}
```

### 3.2 模板相关

#### 3.2.1 获取设计模板

```http
GET https://merchantapi.sdspod.com/api/v1/templates
Authorization: Bearer {access_token}
```

#### 3.2.2 创建设计

```http
POST https://merchantapi.sdspod.com/api/v1/designs
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "product_id": 202758,
  "name": "我的设计",
  "preview_image": "https://...",
  "print_file": "https://...",
  "design_data": {
    // 设计数据JSON
  }
}
```

### 3.3 订单相关

#### 3.3.1 创建订单

```http
POST https://merchantapi.sdspod.com/api/v1/orders
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "items": [
    {
      "product_id": 202758,
      "variant_id": 202758001,
      "quantity": 1,
      "design_id": 12345,
      "print_area": "正面"
    }
  ],
  "shipping_address": {
    "name": "张三",
    "phone": "+8613800000000",
    "address": "北京市朝阳区xxx",
    "city": "北京",
    "state": "北京",
    "country": "CN",
    "zip": "100000"
  }
}
```

#### 3.3.2 查询订单

```http
GET https://merchantapi.sdspod.com/api/v1/orders/{order_id}
Authorization: Bearer {access_token}
```

### 3.4 价格计算

#### 3.4.1 计算价格

```http
POST https://merchantapi.sdspod.com/api/v1/pricing/calculate
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "items": [
    {
      "product_id": 202758,
      "variant_id": 202758001,
      "quantity": 1
    }
  ],
  "shipping_country": "US"
}
```

---

## 四、SDK 集成方式

### 4.1 SDK 配置

**SDK 文件**：`mnd-platform-v1/designer/lib/sds-sdk.js`

```javascript
// SDS SDK 初始化
const SDS = new SDSConfig({
  appId: "d6397q2ctpqz4k8eqdp8d8y48uo0dmxn",
  appSecret:
    "c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo",
  merchantId: "Pandagooo",
});
```

### 4.2 SDK 功能

| 功能     | 方法                                 | 说明          |
| -------- | ------------------------------------ | ------------- |
| 获取产品 | `SDS.getProducts(params)`            | 获取产品列表  |
| 获取模板 | `SDS.getTemplates(params)`           | 获取设计模板  |
| 预览产品 | `SDS.previewDesign(designId)`        | 预览设计效果  |
| 计算价格 | `SDS.calculatePrice(items, country)` | 计算订单价格  |
| 创建订单 | `SDS.createOrder(orderData)`         | 创建 POD 订单 |

### 4.3 Designer 集成示例

```javascript
// 在Designer中选择产品模板
async function loadProductTemplates() {
  const products = await SDS.getProducts({
    category_id: 1001, // T恤分类
    page: 1,
    limit: 20,
  });
  return products;
}

// 将设计应用到产品
async function applyDesignToProduct(designData, productId) {
  const result = await SDS.createDesign({
    product_id: productId,
    design_data: designData,
    preview_image: canvas.toDataURL(),
  });
  return result.design_id;
}
```

---

## 五、错误处理

### 5.1 错误码列表

| 错误码 | 说明                |
| ------ | ------------------- |
| 0      | 成功                |
| 10001  | 无效的 access_token |
| 10002  | access_token 已过期 |
| 20001  | 产品不存在          |
| 20002  | 产品已下架          |
| 20003  | 库存不足            |
| 30001  | 订单创建失败        |
| 30002  | 订单不存在          |

### 5.2 错误返回格式

```json
{
  "code": 10001,
  "message": "无效的access_token",
  "data": null
}
```

---

## 六、最佳实践

### 6.1 Token 管理

```javascript
// 缓存token，避免频繁请求
let accessToken = null;
let tokenExpires = 0;

async function getValidToken() {
  const now = Date.now();
  if (accessToken && now < tokenExpires) {
    return accessToken;
  }

  const result = await refreshToken();
  accessToken = result.access_token;
  tokenExpires = now + (result.expires_in - 60) * 1000;
  return accessToken;
}
```

### 6.2 错误重试

```javascript
async function apiRequest(url, options, retries = 3) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();

    if (data.code === 10002) {
      // token过期，刷新后重试
      await refreshToken();
      return apiRequest(url, options, retries - 1);
    }

    return data;
  } catch (error) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1000));
      return apiRequest(url, options, retries - 1);
    }
    throw error;
  }
}
```

### 6.3 限流处理

- 默认限制：1000 请求/分钟
- 建议添加请求间隔：100ms
- 大批量操作使用队列处理

---

## 七、相关文档

- SDS 官方文档：https://www.yuque.com/burubujian/nxz7o2/akmq7wx35nmgv4rx
- API Base URL：https://merchantapi.sdspod.com

---

## 八、版本记录

| 版本  | 日期       | 说明     |
| ----- | ---------- | -------- |
| 1.0.0 | 2026-01-11 | 初始版本 |

---

**最后更新**：2026-01-11
