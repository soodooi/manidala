# Shoplazza API 接口说明

> Shoplazza 电商平台 API - ManiDala 集成文档

---

## 一、概述

Shoplazza 是我们的电商平台，提供以下功能集成：

- **客户管理**：用户注册、登录、认证
- **产品同步**：同步产品到 Shoplazza
- **订单管理**：获取订单信息
- **数据同步**：客户、订单自动同步

---

## 二、API配置

### 2.1 应用信息

| 配置项 | 值 |
|--------|-----|
| 应用名称 | mnd-app |
| 开发者邮箱 | soodooi@yeah.net |
| App UID | BMgO4bIcU_LNVjZSyV8L5R-5K8C8dewzfSQRvCmIUYE |
| App Secret | bv32QA-nKpuLo__-jKbg0Pj-AoBlPeOjk-5Xrxp5UXE |
| Access Token | -l3oP4mY3B5WJ74zDbCHxG2m3ovlRuRBGel5m2rB7x0 |
| WebHook API版本 | 2020-01 |

### 2.2 API Base URL

```
https://{shop_name}.shoplazza.com/api/v{version}
```

**注意**：`{shop_name}` 需要替换为实际的店铺名称

### 2.3 认证方式

所有API请求需要在Header中添加认证信息：

```http
Authorization: Bearer {access_token}
Content-Type: application/json
```

---

## 三、API接口列表

### 3.1 客户相关

#### 3.1.1 获取客户列表

```http
GET https://{shop_name}.shoplazza.com/api/v1/customers
Authorization: Bearer {access_token}
```

**参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认1 |
| limit | int | 否 | 每页数量，默认50 |
| since_id | int | 否 | 从指定ID之后开始 |
| created_at_min | string | 否 | 创建时间起始 |
| created_at_max | string | 否 | 创建时间截止 |

**返回**：
```json
{
  "customers": [
    {
      "id": 123456,
      "email": "user@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "phone": "+1234567890",
      "orders_count": 5,
      "total_spent": 249.99,
      "accepts_marketing": true,
      "verified_email": true,
      "tags": ["VIP"],
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-10T00:00:00Z"
    }
  ],
  "count": 1,
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100
  }
}
```

#### 3.1.2 获取单个客户

```http
GET https://{shop_name}.shoplazza.com/api/v1/customers/{id}
Authorization: Bearer {access_token}
```

#### 3.1.3 创建客户

```http
POST https://{shop_name}.shoplazza.com/api/v1/customers
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "email": "newuser@example.com",
  "first_name": "Jane",
  "last_name": "Smith",
  "phone": "+1234567890",
  "password": "SecurePass123",
  "accepts_marketing": true
}
```

#### 3.1.4 更新客户

```http
PUT https://{shop_name}.shoplazza.com/api/v1/customers/{id}
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "first_name": "Updated",
  "note": "VIP customer"
}
```

#### 3.1.5 获取客户地址

```http
GET https://{shop_name}.shoplazza.com/api/v1/customers/{id}/addresses
Authorization: Bearer {access_token}
```

### 3.2 产品相关

#### 3.2.1 获取产品列表

```http
GET https://{shop_name}.shoplazza.com/api/v1/products
Authorization: Bearer {access_token}
```

**参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认1 |
| limit | int | 否 | 每页数量，默认50 |
| status | string | 否 | active/inactive/draft |
| collection_id | int | 否 | 分类ID |

**返回**：
```json
{
  "products": [
    {
      "id": 789012,
      "title": "曼陀罗精神T恤",
      "body_html": "<p>产品描述</p>",
      "vendor": "ManiDala",
      "product_type": "T-Shirt",
      "status": "active",
      "tags": ["mandala", "print-on-demand"],
      "variants": [
        {
          "id": 1001,
          "title": "S码 / 白色",
          "price": "29.99",
          "sku": "MND-TEE-S-WH",
          "inventory_quantity": 100,
          "weight": 0.2,
          "weight_unit": "kg"
        }
      ],
      "images": [
        {
          "id": 555,
          "src": "https://cdn.shoplazza.com/xxx.jpg",
          "alt": "产品图片"
        }
      ],
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-10T00:00:00Z"
    }
  ],
  "count": 1
}
```

#### 3.2.2 获取单个产品

```http
GET https://{shop_name}.shoplazza.com/api/v1/products/{id}
Authorization: Bearer {access_token}
```

#### 3.2.3 创建产品

```http
POST https://{shop_name}.shoplazza.com/api/v1/products
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "title": "新产品名称",
  "body_html": "<p>产品描述</p>",
  "vendor": "ManiDala",
  "product_type": "T-Shirt",
  "tags": ["new", "featured"],
  "variants": [
    {
      "price": "29.99",
      "sku": "MND-NEW-001",
      "inventory_quantity": 50
    }
  ],
  "images": [
    {
      "src": "https://example.com/image.jpg"
    }
  ]
}
```

#### 3.2.4 更新产品

```http
PUT https://{shop_name}.shoplazza.com/api/v1/products/{id}
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "title": "更新后的名称",
  "status": "active"
}
```

#### 3.2.5 删除产品

```http
DELETE https://{shop_name}.shoplazza.com/api/v1/products/{id}
Authorization: Bearer {access_token}
```

### 3.3 订单相关

#### 3.3.1 获取订单列表

```http
GET https://{shop_name}.shoplazza.com/api/v1/orders
Authorization: Bearer {access_token}
```

**参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码，默认1 |
| limit | int | 否 | 每页数量，默认50 |
| status | string | 否 | pending/paid/fulfilled/cancelled |
| created_at_min | string | 否 | 创建时间起始 |

**返回**：
```json
{
  "orders": [
    {
      "id": 345678,
      "order_number": "1001",
      "email": "customer@example.com",
      "financial_status": "paid",
      "fulfillment_status": "fulfilled",
      "currency": "USD",
      "total_price": "59.98",
      "subtotal_price": "49.98",
      "total_tax": "5.00",
      "total_shipping": "5.00",
      "line_items": [
        {
          "id": 111,
          "product_id": 789012,
          "variant_id": 1001,
          "title": "曼陀罗精神T恤",
          "quantity": 2,
          "price": "29.99"
        }
      ],
      "shipping_address": {
        "first_name": "John",
        "last_name": "Doe",
        "address1": "123 Main St",
        "city": "New York",
        "province": "NY",
        "country": "US",
        "zip": "10001",
        "phone": "+1234567890"
      },
      "customer": {
        "id": 123456,
        "email": "customer@example.com"
      },
      "created_at": "2024-01-15T10:00:00Z",
      "updated_at": "2024-01-15T12:00:00Z"
    }
  ],
  "count": 1
}
```

#### 3.3.2 获取单个订单

```http
GET https://{shop_name}.shoplazza.com/api/v1/orders/{id}
Authorization: Bearer {access_token}
```

#### 3.3.3 创建订单

```http
POST https://{shop_name}.shoplazza.com/api/v1/orders
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "email": "customer@example.com",
  "line_items": [
    {
      "product_id": 789012,
      "variant_id": 1001,
      "quantity": 1
    }
  ],
  "shipping_address": {
    "first_name": "John",
    "last_name": "Doe",
    "address1": "123 Main St",
    "city": "New York",
    "province": "NY",
    "country": "US",
    "zip": "10001"
  }
}
```

### 3.4 店铺相关

#### 3.4.1 获取店铺信息

```http
GET https://{shop_name}.shoplazza.com/api/v1/shop
Authorization: Bearer {access_token}
```

**返回**：
```json
{
  "shop": {
    "id": 1,
    "name": "ManiDala Store",
    "email": "soodooi@yeah.net",
    "domain": "manidala.shoplazza.com",
    "currency": "USD",
    "timezone": "UTC",
    "plan_name": "Pro",
    "created_at": "2020-01-01T00:00:00Z"
  }
}
```

---

## 四、WebHooks

### 4.1 配置WebHook

```http
POST https://{shop_name}.shoplazza.com/api/v1/webhooks
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "topic": "orders/create",
  "address": "https://your-worker.workers.dev/webhooks/shoplazza",
  "format": "json"
}
```

### 4.2 支持的事件

| 事件 | 说明 |
|------|------|
| customers/create | 客户创建 |
| customers/update | 客户更新 |
| orders/create | 订单创建 |
| orders/paid | 订单支付 |
| orders/fulfilled | 订单发货 |
| products/create | 产品创建 |
| products/update | 产品更新 |

### 4.3 WebHook签名验证

```javascript
function verifyWebhookSignature(body, signature, secret) {
  const crypto = require('crypto');
  const hash = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('base64');
  return signature === hash;
}
```

---

## 五、错误处理

### 5.1 错误码列表

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 401 | 未授权，Token无效 |
| 403 | 无权限访问 |
| 404 | 资源不存在 |
| 422 | 参数验证失败 |
| 429 | 请求过于频繁 |
| 500 | 服务器错误 |

### 5.2 错误返回格式

```json
{
  "error": {
    "code": 422,
    "message": "Validation failed",
    "errors": {
      "email": ["can't be blank"]
    }
  }
}
```

---

## 六、最佳实践

### 6.1 Token管理

```javascript
// Token已配置在环境中
const SHOPLAZZA_ACCESS_TOKEN = '-l3oP4mY3B5WJ74zDbCHxG2m3ovlRuRBGel5m2rB7x0';
```

### 6.2 API调用示例

```javascript
async function shoplazzaRequest(endpoint, method = 'GET', data = null) {
  const response = await fetch(`https://${SHOP_NAME}.shoplazza.com${endpoint}`, {
    method,
    headers: {
      'Authorization': `Bearer ${SHOPLAZZA_ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: data ? JSON.stringify(data) : null
  });
  
  return response.json();
}
```

### 6.3 客户同步

```javascript
async function syncCustomers() {
  const result = await shoplazzaRequest('/api/v1/customers?limit=250');
  const customers = result.customers;
  
  // 同步到D1数据库
  for (const customer of customers) {
    await db.insert('customers_sync').values({
      shoplazza_customer_id: customer.id,
      email: customer.email,
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone,
      orders_count: customer.orders_count,
      total_spent: customer.total_spent,
      synced_at: new Date().toISOString()
    }).onConflictDoUpdate({
      target: 'shoplazza_customer_id',
      set: {
        orders_count: customer.orders_count,
        total_spent: customer.total_spent,
        synced_at: new Date().toISOString()
      }
    });
  }
  
  return customers.length;
}
```

### 6.4 限流处理

- 默认限制：根据API版本不同有所差异
- 建议：批量操作使用 `limit=250` 参数
- 大批量同步建议分页处理，避免一次性请求过多数据

---

## 七、相关文档

- Shoplazza API文档：https://www.shoplazza.dev/reference/overview-23
- 开发者门户：https://open.shoplazza.com/

---

## 八、版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.0 | 2026-01-11 | 初始版本 |

---

**最后更新**：2026-01-11
