
# ManiDala 创作者收益系统设计方案

> **版本**: 1.0 | **创建日期**: 2026-01-17 | **作者**: Kilo Code

---

## 📋 目录

1. [收益模型](#1-收益模型)
2. [技术实现方案](#2-技术实现方案)
3. [核心壁垒分析](#3-核心壁垒分析)
4. [解决方案](#4-解决方案)
5. [实施路线图](#5-实施路线图)

---

## 1. 收益模型

### 1.1 收益来源

```
┌─────────────────────────────────────────────────────────────────┐
│                      收益流转模型                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  消费者支付                                                      │
│      ↓                                                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              订单总金额 (100%)                           │   │
│  └─────────────────────────────────────────────────────────┘   │
│      ↓                                                          │
│  ┌──────────────┬──────────────┬──────────────┬──────────┐     │
│  │   平台抽成    │  创作者收益   │  工厂成本    │  物流费  │     │
│  │   (10-20%)   │   (30-40%)   │   (30-40%)  │  (10%)   │     │
│  └──────────────┴──────────────┴──────────────┴──────────┘     │
│                       ↓                                         │
│              ┌─────────────────┐                                │
│              │  创作者账户余额  │                                │
│              └─────────────────┘                                │
│                       ↓                                         │
│              ┌─────────────────┐                                │
│              │   提现到银行卡   │                                │
│              └─────────────────┘                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 定价策略

#### 基础定价公式
```
售价 = 工厂成本 + 创作者收益 + 平台抽成 + 物流费用

示例（T恤）:
- 工厂成本: $8 (SDS 提供)
- 创作者收益: $5 (创作者设定)
- 平台抽成: $2 (15%)
- 物流费用: $3
- 最终售价: $18
```

#### 定价建议系统
```typescript
interface PricingSuggestion {
  product_type: string;        // 产品类型
  factory_cost: number;        // 工厂成本
  suggested_price: number;     // 建议售价
  min_price: number;           // 最低售价
  max_price: number;           // 最高售价
  artist_revenue_range: {      // 创作者收益范围
    min: number;               // 最低收益
    recommended: number;       // 推荐收益
    max: number;               // 最高收益
  };
  market_average: number;      // 市场平均价
  competition_level: string;   // 竞争程度
}
```

### 1.3 收益计算逻辑

```typescript
/**
 * 订单收益计算
 */
function calculateRevenue(order: Order): RevenueBreakdown {
  const totalAmount = order.total_amount;
  const quantity = order.quantity;
  const unitPrice = order.unit_price;
  
  // 获取工厂成本（从 SDS API）
  const factoryCost = getFactoryCost(order.product_id) * quantity;
  
  // 物流费用（固定或按重量计算）
  const shippingFee = calculateShippingFee(order);
  
  // 平台抽成（15%）
  const platformFee = totalAmount * 0.15;
  
  // 创作者收益 = 总金额 - 工厂成本 - 物流费 - 平台抽成
  const artistRevenue = totalAmount - factoryCost - shippingFee - platformFee;
  
  return {
    total_amount: totalAmount,
    factory_cost: factoryCost,
    shipping_fee: shippingFee,
    platform_fee: platformFee,
    artist_revenue: artistRevenue,
    artist_revenue_rate: (artistRevenue / totalAmount) * 100
  };
}
```

---

## 2. 技术实现方案

### 2.1 数据流架构

```
┌─────────────────────────────────────────────────────────────────┐
│                    收益系统数据流                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐                                               │
│  │ Shoplazza    │  订单创建                                      │
│  │ (电商平台)    │ ─────────────┐                                │
│  └──────────────┘              │                                │
│                                ↓                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Webhook 接收器 (Worker)                        │   │
│  │  • 接收订单创建/支付/发货/完成事件                        │   │
│  │  • 验证 Webhook 签名                                     │   │
│  │  • 解析订单数据                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                ↓                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           订单处理服务 (Order Service)                   │   │
│  │  • 保存订单到 D1 数据库                                  │   │
│  │  • 关联创作者和设计作品                                  │   │
│  │  • 触发收益计算                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                ↓                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         收益计算服务 (Revenue Service)                   │   │
│  │  • 获取工厂成本（SDS API）                               │   │
│  │  • 计算物流费用                                          │   │
│  │  • 计算平台抽成                                          │   │
│  │  • 计算创作者收益                                        │   │
│  │  • 创建收益记录                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                ↓                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         账户服务 (Account Service)                       │   │
│  │  • 更新创作者账户余额                                    │   │
│  │  • 记录交易历史                                          │   │
│  │  • 触发通知（邮件/站内信）                               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                ↓                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         提现服务 (Withdrawal Service)                    │   │
│  │  • 处理提现申请                                          │   │
│  │  • 验证账户余额                                          │   │
│  │  • 调用支付网关                                          │   │
│  │  • 更新提现状态                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 核心代码实现

#### 2.2.1 Webhook 接收器

```javascript
// workers/manidala-creator-hub/src/webhooks/shoplazza-webhook.js

/**
 * Shoplazza Webhook 处理器
 */
export async function handleShoplazzaWebhook(request, env) {
  // 1. 验证 Webhook 签名
  const signature = request.headers.get('X-Shoplazza-Hmac-Sha256');
  const isValid = await verifyWebhookSignature(request, signature, env.SHOPLAZZA_WEBHOOK_SECRET);
  
  if (!isValid) {
    return new Response('Invalid signature', { status: 401 });
  }
  
  // 2. 解析 Webhook 数据
  const payload = await request.json();
  const eventType = payload.event_type;
  
  // 3. 根据事件类型处理
  switch (eventType) {
    case 'order.created':
      await handleOrderCreated(payload.data, env);
      break;
    case 'order.paid':
      await handleOrderPaid(payload.data, env);
      break;
    case 'order.fulfilled':
      await handleOrderFulfilled(payload.data, env);
      break;
    case 'order.cancelled':
      await handleOrderCancelled(payload.data, env);
      break;
    default:
      console.log(`Unknown event type: ${eventType}`);
  }
  
  return new Response('OK', { status: 200 });
}

/**
 * 处理订单支付事件
 */
async function handleOrderPaid(orderData, env) {
  const db = env.DB;
  
  // 1. 保存订单到数据库
  const order = await saveOrder(orderData, db);
  
  // 2. 计算收益
  const revenue = await calculateOrderRevenue(order, env);
  
  // 3. 创建收益记录
  await createRevenueRecord(order, revenue, db);
  
  // 4. 更新创作者账户余额
  await updateArtistBalance(order.artist_id, revenue.artist_revenue, db);
  
  // 5. 发送通知
  await sendRevenueNotification(order.artist_id, revenue, env);
}
```

#### 2.2.2 收益计算服务

```javascript
// workers/manidala-creator-hub/src/services/revenue-service.js

/**
 * 计算订单收益
 */
export async function calculateOrderRevenue(order, env) {
  // 1. 获取工厂成本
  const factoryCost = await getFactoryCost(order.product_id, order.quantity, env);
  
  // 2. 计算物流费用
  const shippingFee = calculateShippingFee(order);
  
  // 3. 计算平台抽成（15%）
  const platformFee = order.total_amount * 0.15;
  
  // 4. 计算创作者收益
  const artistRevenue = order.total_amount - factoryCost - shippingFee - platformFee;
  
  // 5. 验证收益合理性
  if (artistRevenue < 0) {
    throw new Error('Invalid revenue calculation: negative artist revenue');
  }
  
  return {
    order_id: order.id,
    total_amount: order.total_amount,
    factory_cost: factoryCost,
    shipping_fee: shippingFee,
    platform_fee: platformFee,
    artist_revenue: artistRevenue,
    artist_revenue_rate: (artistRevenue / order.total_amount) * 100,
    currency: order.currency || 'USD',
    calculated_at: new Date().toISOString()
  };
}

/**
 * 获取工厂成本（从 SDS API）
 */
async function getFactoryCost(productId, quantity, env) {
  // 从缓存获取
  const cacheKey = `factory_cost:${productId}`;
  const cached = await env.KV.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached).cost * quantity;
  }
  
  // 调用 SDS API
  const response = await fetch(`${env.SDS_API_URL}/products/${productId}`, {
    headers: {
      'Authorization': `Bearer ${env.SDS_API_KEY}`
    }
  });
  
  const product = await response.json();
  const unitCost = product.cost || product.price * 0.4; // 默认成本为售价的40%
  
  // 缓存1小时
  await env.KV.put(cacheKey, JSON.stringify({ cost: unitCost }), {
    expirationTtl: 3600
  });
  
  return unitCost * quantity;
}

/**
 * 计算物流费用
 */
function calculateShippingFee(order) {
  // 简化版：固定费用
  // 实际应根据重量、目的地等计算
  const baseShippingFee = 3.0;
  const perItemFee = 0.5;
  
  return baseShippingFee + (order.quantity - 1) * perItemFee;
}
```

#### 2.2.3 提现服务

```javascript
// workers/manidala-creator-hub/src/services/withdrawal-service.js

/**
 * 处理提现申请
 */
export async function processWithdrawal(withdrawalRequest, env) {
  const db = env.DB;
  
  // 1. 验证账户余额
  const artist = await getArtistProfile(withdrawalRequest.artist_id, db);
  
  if (artist.available_balance < withdrawalRequest.amount) {
    throw new Error('Insufficient balance');
  }
  
  // 2. 验证最低提现金额
  const MIN_WITHDRAWAL = 50; // $50
  if (withdrawalRequest.amount < MIN_WITHDRAWAL) {
    throw new Error(`Minimum withdrawal amount is $${MIN_WITHDRAWAL}`);
  }
  
  // 3. 创建提现记录
  const withdrawal = await createWithdrawalRecord(withdrawalRequest, db);
  
  // 4. 冻结余额
  await freezeBalance(withdrawalRequest.artist_id, withdrawalRequest.amount, db);
  
  // 5. 调用支付网关（异步处理）
  await initiatePayment(withdrawal, env);
  
  // 6. 发送通知
  await sendWithdrawalNotification(withdrawalRequest.artist_id, withdrawal, env);
  
  return withdrawal;
}

/**
 * 调用支付网关
 */
async function initiatePayment(withdrawal, env) {
  // 集成 Stripe Connect 或 PayPal Payouts
  const paymentGateway = env.PAYMENT_GATEWAY; // 'stripe' or 'paypal'
  
  if (paymentGateway === 'stripe') {
    return await processStripeTransfer(withdrawal, env);
  } else if (paymentGateway === 'paypal') {
    return await processPayPalPayout(withdrawal, env);
  }
  
  throw new Error('Unsupported payment gateway');
}

/**
 * Stripe 转账
 */
async function processStripeTransfer(withdrawal, env) {
  const stripe = require('stripe')(env.STRIPE_SECRET_KEY);
  
  try {
    const transfer = await stripe.transfers.create({
      amount: Math.round(withdrawal.amount * 100), // 转换为分
      currency: withdrawal.currency.toLowerCase(),
      destination: withdrawal.stripe_account_id,
      description: `Withdrawal #${withdrawal.id}`,
      metadata: {
        withdrawal_id: withdrawal.id,
        artist_id: withdrawal.artist_id
      }
    });
    
    // 更新提现状态
    await updateWithdrawalStatus(withdrawal.id, 'completed', transfer.id, env.DB);
    
    return transfer;
  } catch (error) {
    // 处理失败，解冻余额
    await unfreezeBalance(withdrawal.artist_id, withdrawal.amount, env.DB);
    await updateWithdrawalStatus(withdrawal.id, 'failed', null, env.DB);
    
    throw error;
  }
}
```

### 2.3 数据库表设计

```sql
-- 收益记录表
CREATE TABLE revenue_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  type TEXT NOT NULL,                    -- 'sale', 'refund', 'adjustment'
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- 收益明细
  total_amount REAL,                     -- 订单总金额
  factory_cost REAL,                     -- 工厂成本
  shipping_fee REAL,                     -- 物流费用
  platform_fee REAL,                     -- 平台抽成
  artist_revenue REAL,                   -- 创作者收益
  artist_revenue_rate REAL,              -- 收益率
  
  status TEXT DEFAULT 'pending',         -- 'pending', 'completed', 'failed'
  description TEXT,
  metadata TEXT,                         -- JSON 元数据
  
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创作者账户表
CREATE TABLE artist_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER UNIQUE NOT NULL,
  
  -- 余额信息
  total_revenue REAL DEFAULT 0,          -- 总收益
  available_balance REAL DEFAULT 0,      -- 可用余额
  frozen_balance REAL DEFAULT 0,         -- 冻结余额（提现中）
  withdrawn_amount REAL DEFAULT 0,       -- 已提现金额
  
  -- 统计信息
  total_orders INTEGER DEFAULT 0,        -- 总订单数
  total_sales INTEGER DEFAULT 0,         -- 总销量
  
  currency TEXT DEFAULT 'USD',
  
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 提现申请表
CREATE TABLE withdrawal_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- 支付信息
  payment_method TEXT NOT NULL,          -- 'stripe', 'paypal', 'bank_transfer'
  payment_account_id TEXT,               -- Stripe Account ID / PayPal Email
  account_info TEXT,                     -- 加密的账户信息
  
  -- 状态信息
  status TEXT DEFAULT 'pending',         -- 'pending', 'processing', 'completed', 'rejected', 'failed'
  reject_reason TEXT,
  transaction_id TEXT,                   -- 支付网关交易ID
  
  -- 审核信息
  processed_by INTEGER,
  processed_at TEXT,
  
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_revenue_artist ON revenue_records(artist_id);
CREATE INDEX idx_revenue_order ON revenue_records(order_id);
CREATE INDEX idx_revenue_created ON revenue_records(created_at DESC);

CREATE INDEX idx_withdrawal_artist ON withdrawal_requests(artist_id);
CREATE INDEX idx_withdrawal_status ON withdrawal_requests(status);
CREATE INDEX idx_withdrawal_created ON withdrawal_requests(created_at DESC);
```

---

## 3. 核心壁垒分析

### 3.1 技术壁垒

#### ⚠️ 壁垒 1: Shoplazza Webhook 集成

**问题**:
- Shoplazza 需要配置 Webhook URL
- 需要验证 Webhook 签名
- 需要处理重试和幂等性

**难度**: ⭐⭐⭐

**解决方案**:
```javascript
// 1. 在 Shoplazza 后台配置 Webhook
// URL: https://manidala-creator-hub.soodooi2018.workers.dev/webhooks/shoplazza
// Events: order.created, order.paid, order.fulfilled, order.cancelled

// 2. 验证签名
function verifyWebhookSignature(request, signature, secret) {
  const body = await request.text();
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(body);
  const calculatedSignature = hmac.digest('base64');
  
  return signature === calculatedSignature;
}

// 3. 幂等性处理（使用订单ID作为唯一键）
async function processOrderIdempotent(orderId, handler, db) {
  const processed = await db.prepare(
    'SELECT id FROM processed_webhooks WHERE order_id = ?'
  ).bind(orderId).first();
  
  if (processed) {
    return { status: 'already_processed' };
  }
  
  const result = await handler();
  
  await db.prepare(
    'INSERT INTO processed_webhooks (order_id, processed_at) VALUES (?, ?)'
  ).bind(orderId, new Date().toISOString()).run();
  
  return result;
}
```

#### ⚠️ 壁垒 2: SDS 成本价获取

**问题**:
- SDS API 可能不直接提供成本价
- 成本价可能动态变化
- 需要缓存策略

**难度**: ⭐⭐⭐⭐

**解决方案**:
```javascript
// 方案 1: 从 SDS API 获取（如果提供）
async function getFactoryCostFromAPI(productId, env) {
  const response = await fetch(`${env.SDS_API_URL}/products/${productId}/cost`, {
    headers: { 'Authorization': `Bearer ${env.SDS_API_KEY}` }
  });
  return await response.json();
}

// 方案 2: 使用固定成本率（40-50%）
function estimateFactoryCost(retailPrice) {
  return retailPrice * 0.45; // 45% 作为成本
}

// 方案 3: 维护成本价映射表
const COST_MAPPING = {
  't-shirt': 8.0,
  'mug': 5.0,
  'poster': 3.0,
  'phone-case': 6.0,
  'tote-bag': 7.0
};

// 方案 4: 定期同步成本价到 D1
async function syncFactoryCosts(env) {
  const products = await fetchAllSDSProducts(env);
  
  for (const product of products) {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO product_costs (product_id, cost, updated_at) VALUES (?, ?, ?)'
    ).bind(product.id, product.cost, new Date().toISOString()).run();
  }
}
```

#### ⚠️ 壁垒 3: 支付网关集成

**问题**:
- 需要 Stripe Connect 或 PayPal Payouts 账户
- 需要处理多币种
- 需要处理支付失败和退款

**难度**: ⭐⭐⭐⭐⭐

**解决方案**:
```javascript
// Stripe Connect 集成
// 1. 创作者需要完成 Stripe Connect 认证
async function createStripeConnectAccount(artistId, env) {
  const stripe = require('stripe')(env.STRIPE_SECRET_KEY);
  
  const account = await stripe.accounts.create({
    type: 'express',
    country: 'US',
    email: artist.email,
    capabilities: {
      transfers: { requested: true }
    },
    metadata: {
      artist_id: artistId
    }
  });
  
  // 生成认证链接
  const accountLink = await stripe.accountLinks.create({
    account: account.id,
    refresh_url: `${env.APP_URL}/settings/payment/refresh`,
    return_url: `${env.APP_URL}/settings/payment/success`,
    type: 'account_onboarding'
  });
  
  return { account_id: account.id, onboarding_url: accountLink.url };
}

// 2. 执行转账
async function transferToArtist(artistId, amount, env) {
  const stripe = require('stripe')(env.STRIPE_SECRET_KEY);
  
  const artist = await getArtistStripeAccount(artistId, env.DB);
  
  const transfer = await stripe.transfers.create({
    amount: Math.round(amount * 100),
    currency: 'usd',
    destination: artist.stripe_account_id,
    transfer_group: `artist_${artistId}_${Date.now()}`
  });
  
  return transfer;
}
```

### 3.2 业务壁垒

#### ⚠️ 壁垒 4: 收益结算时机

**问题**:
- 何时将收益计入创作者账户？
  - 订单支付后立即计入？
  - 订单发货后计入？
  - 订单完成后计入？
- 如何处理退款和纠纷？

**难度**: ⭐⭐⭐

**解决方案**:
```javascript
// 采用分阶段结算策略
const REVENUE_SETTLEMENT_POLICY = {
  // 阶段 1: 订单支付后 - 记录收益但不可提现
  on_paid: {
    record_revenue: true,
    available_for_withdrawal: false,
    status: 'pending'
  },
  
  // 阶段 2: 订单发货后 - 收益可见但仍不可提现
  on_fulfilled: {
    record_revenue: true,
    available_for_withdrawal: false,
    status: 'processing'
  },
  
  // 阶段 3: 订单完成后 + 7天冷静期 - 收益可提现
  on_completed_plus_7days: {
    record_revenue: true,
    available_for_withdrawal: true,
    status: 'completed'
  }
};

// 实现
async function updateRevenueStatus(orderId, newStatus, env) {
  const db = env.DB;
  
  // 更新收益记录状态
  await db.prepare(
    'UPDATE revenue_records SET status = ?, updated_at = ? WHERE order_id = ?'
  ).bind(newStatus, new Date().toISOString(), orderId).run();
  
  // 如果状态变为 completed，更新可用余额
  if (newStatus === 'completed') {
    const revenue = await db.prepare(
      'SELECT artist_id, artist_revenue FROM revenue_records WHERE order_id = ?'
    ).bind(orderId).first();
    
    await db.prepare(
      'UPDATE artist_accounts SET available_balance = available_balance + ? WHERE artist_id = ?'
    ).bind(revenue.artist_revenue, revenue.artist_id).run();
  }
}

// 定时任务：每天检查并释放已完成订单的收益
async function releaseCompletedRevenue(env) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  
  const completedOrders = await env.DB.prepare(`
    SELECT r.id, r.artist_id, r.artist_revenue
    FROM revenue_records r
    JOIN orders o ON r.order_id = o.id
    WHERE r.status = 'processing'
    AND o.status = 'completed'
    AND o.completed_at < ?
  `).bind(sevenDaysAgo).all();
  
  for (const record of completedOrders.results) {
    await updateRevenueStatus(record.order_id, 'completed', env);
  }
}
```

#### ⚠️ 壁垒 5: 税务和合规

**问题**:
- 需要处理不同国家的税务要求
- 需要生成税务报表
- 需要符合反洗钱(AML)规定

**难度**: ⭐⭐⭐⭐⭐

**解决方案**:
```javascript
// 1. 收集创作者税务信息
interface TaxInformation {
  country: string;
  tax_id: string;              // SSN/EIN (US) or VAT (EU)
  tax_form: string;            // W-9 (US) or W-8BEN (Non-US)
  tax_treaty: boolean;         // 是否适用税收协定
}

// 2. 自动扣税（美国创作者）
function calculateTaxWithholding(amount, taxInfo) {
  if (taxInfo.country === 'US') {
    // 美国创作者不扣税，年底发1099表
    return { amount, tax_withheld: 0 };
  } else {
    // 非美国创作者扣30%（如无税收协定）
    const taxRate = taxInfo.tax_treaty ? 0 : 0.30;
    const taxWithheld = amount * taxRate;
    return { amount: amount - taxWithheld, tax_withheld: taxWithheld };
  }
}

// 3. 生成年度税务报表
async function generateAnnualTaxReport(artistId, year, env) {
  const revenues = await env.DB.prepare(`
    SELECT SUM(artist_revenue) as total_revenue
    FROM revenue_records
    WHERE artist_id = ?
    AND strftime('%Y', created_at) = ?
    AND status = 'completed'
  `).bind(artistId, year.toString()).first();
  
  return {
    artist_id: artistId,
    year: year,
    total_revenue: revenues
.total_revenue,
    tax_form: '1099-MISC', // or '1099-K'
    generated_at: new Date().toISOString()
  };
}
```

#### ⚠️ 壁垒 6: 多币种支持

**问题**:
- 不同国家创作者使用不同货币
- 汇率波动
- 货币转换费用

**难度**: ⭐⭐⭐⭐

**解决方案**:
```javascript
// 1. 使用统一基准货币（USD）
// 2. 提现时按实时汇率转换
async function convertCurrency(amount, fromCurrency, toCurrency, env) {
  if (fromCurrency === toCurrency) {
    return amount;
  }
  
  // 从缓存获取汇率
  const cacheKey = `exchange_rate:${fromCurrency}:${toCurrency}`;
  let rate = await env.KV.get(cacheKey);
  
  if (!rate) {
    // 调用汇率 API（如 exchangerate-api.com）
    const response = await fetch(
      `https://api.exchangerate-api.com/v4/latest/${fromCurrency}`
    );
    const data = await response.json();
    rate = data.rates[toCurrency];
    
    // 缓存1小时
    await env.KV.put(cacheKey, rate.toString(), { expirationTtl: 3600 });
  }
  
  return amount * parseFloat(rate);
}

// 3. 显示多币种余额
async function getArtistBalanceInMultipleCurrencies(artistId, env) {
  const account = await getArtistAccount(artistId, env.DB);
  const baseCurrency = 'USD';
  const targetCurrencies = ['EUR', 'GBP', 'CNY', 'JPY'];
  
  const balances = {
    [baseCurrency]: account.available_balance
  };
  
  for (const currency of targetCurrencies) {
    balances[currency] = await convertCurrency(
      account.available_balance,
      baseCurrency,
      currency,
      env
    );
  }
  
  return balances;
}
```

---

## 4. 解决方案

### 4.1 MVP 阶段（最小可行产品）

#### 简化方案
```javascript
// 1. 固定成本率模型
const COST_RATE = 0.45; // 45% 作为成本
const PLATFORM_FEE_RATE = 0.15; // 15% 平台抽成
const SHIPPING_FEE = 3.0; // 固定物流费

function calculateRevenueSimple(orderAmount, quantity) {
  const factoryCost = orderAmount * COST_RATE;
  const platformFee = orderAmount * PLATFORM_FEE_RATE;
  const shippingFee = SHIPPING_FEE;
  const artistRevenue = orderAmount - factoryCost - platformFee - shippingFee;
  
  return {
    total: orderAmount,
    factory_cost: factoryCost,
    platform_fee: platformFee,
    shipping_fee: shippingFee,
    artist_revenue: Math.max(0, artistRevenue)
  };
}

// 2. 手动提现（管理员审核）
// - 创作者提交提现申请
// - 管理员审核后手动转账
// - 更新提现状态

// 3. 延迟结算（订单完成后7天）
// - 避免退款风险
// - 给予足够的纠纷处理时间
```

### 4.2 完整方案（生产环境）

#### 阶段 1: 基础收益系统（Week 1-2）
- [ ] 实现订单 Webhook 接收
- [ ] 实现收益计算逻辑
- [ ] 创建收益记录表
- [ ] 实现账户余额管理
- [ ] 实现收益统计 API

#### 阶段 2: 提现系统（Week 3-4）
- [ ] 集成 Stripe Connect
- [ ] 实现提现申请流程
- [ ] 实现提现审核机制
- [ ] 实现自动转账
- [ ] 实现提现记录查询

#### 阶段 3: 高级功能（Week 5-6）
- [ ] 实现多币种支持
- [ ] 实现税务信息收集
- [ ] 实现自动税务报表
- [ ] 实现收益预测
- [ ] 实现收益分析图表

#### 阶段 4: 优化和安全（Week 7-8）
- [ ] 实现防欺诈检测
- [ ] 实现异常交易监控
- [ ] 实现数据加密
- [ ] 性能优化
- [ ] 安全审计

---

## 5. 实施路线图

### 5.1 技术选型

| 组件 | 技术方案 | 原因 |
|------|----------|------|
| **支付网关** | Stripe Connect | 支持全球支付，API 完善 |
| **备选方案** | PayPal Payouts | 覆盖更多国家 |
| **汇率服务** | exchangerate-api.com | 免费，实时汇率 |
| **税务合规** | Stripe Tax | 自动计算税费 |
| **数据加密** | Cloudflare Workers Crypto API | 原生支持 |

### 5.2 开发优先级

#### P0 - 核心功能（必须）
1. ✅ 订单数据同步
2. ✅ 收益计算逻辑
3. ✅ 账户余额管理
4. ✅ 收益记录查询
5. ⏳ 提现申请功能

#### P1 - 重要功能（应该）
1. ⏳ Stripe Connect 集成
2. ⏳ 自动转账
3. ⏳ 提现状态追踪
4. ⏳ 收益统计图表
5. ⏳ 邮件通知

#### P2 - 增强功能（可以）
1. ⏳ 多币种支持
2. ⏳ 税务报表
3. ⏳ 收益预测
4. ⏳ 防欺诈检测
5. ⏳ 数据导出

### 5.3 风险控制

#### 风险 1: 支付失败
**缓解措施**:
- 实现重试机制（指数退避）
- 记录失败原因
- 人工介入处理
- 通知创作者

#### 风险 2: 欺诈交易
**缓解措施**:
- 设置提现限额（单次/每日/每月）
- 实现异常检测（突然大额提现）
- 要求身份验证（KYC）
- 延迟结算（7天冷静期）

#### 风险 3: 汇率波动
**缓解措施**:
- 使用实时汇率
- 显示汇率和转换费用
- 允许创作者选择提现时机
- 提供汇率锁定选项（高级功能）

#### 风险 4: 税务合规
**缓解措施**:
- 收集必要的税务信息
- 使用 Stripe Tax 自动计算
- 生成年度税务报表
- 咨询专业税务顾问

### 5.4 成本估算

#### 平台成本
```
每笔交易成本:
- Stripe 手续费: 2.9% + $0.30
- 货币转换费: 1%
- 提现手续费: $0.25

示例（$100 订单）:
- Stripe 费用: $3.20
- 转换费用: $1.00
- 提现费用: $0.25
- 总成本: $4.45 (4.45%)

平台抽成 15% 可覆盖:
- 支付成本: 4.45%
- 运营成本: 5%
- 利润: 5.55%
```

### 5.5 监控指标

#### 关键指标（KPI）
```javascript
const REVENUE_METRICS = {
  // 收益指标
  total_revenue: 0,              // 总收益
  artist_revenue: 0,             // 创作者收益
  platform_revenue: 0,           // 平台收益
  
  // 提现指标
  withdrawal_count: 0,           // 提现次数
  withdrawal_amount: 0,          // 提现金额
  withdrawal_success_rate: 0,    // 提现成功率
  avg_withdrawal_time: 0,        // 平均提现时间
  
  // 异常指标
  failed_payments: 0,            // 失败支付
  disputed_orders: 0,            // 纠纷订单
  refund_rate: 0,                // 退款率
  
  // 用户指标
  active_artists: 0,             // 活跃创作者
  avg_revenue_per_artist: 0,     // 人均收益
  top_earners: []                // 收益榜
};
```

---

## 6. 总结

### 6.1 核心壁垒总结

| 壁垒 | 难度 | 解决方案 | 优先级 |
|------|------|----------|--------|
| Shoplazza Webhook | ⭐⭐⭐ | 签名验证 + 幂等性 | P0 |
| SDS 成本价 | ⭐⭐⭐⭐ | 固定成本率 + 定期同步 | P0 |
| 支付网关 | ⭐⭐⭐⭐⭐ | Stripe Connect | P0 |
| 结算时机 | ⭐⭐⭐ | 分阶段结算 + 7天冷静期 | P0 |
| 税务合规 | ⭐⭐⭐⭐⭐ | Stripe Tax + 专业咨询 | P1 |
| 多币种 | ⭐⭐⭐⭐ | 统一基准货币 + 实时汇率 | P2 |

### 6.2 实施建议

#### MVP 阶段（1-2个月）
1. 使用固定成本率模型
2. 手动审核提现
3. 仅支持 USD
4. 延迟结算（7天）
5. 基础收益统计

#### 完整版（3-6个月）
1. 集成 SDS API 获取实时成本
2. 自动化提现（Stripe Connect）
3. 支持多币种
4. 实时结算（风控后）
5. 完整税务合规

### 6.3 关键成功因素

1. **数据准确性**: 确保收益计算准确无误
2. **支付可靠性**: 提现成功率 > 99%
3. **合规性**: 符合各国税务和金融法规
4. **用户体验**: 提现流程简单快捷
5. **透明度**: 清晰展示收益明细

### 6.4 下一步行动

1. ✅ 完成收益系统设计文档
2. 📝 申请 Stripe Connect 账户
3. 🔧 实现订单 Webhook 接收
4. 💰 实现收益计算逻辑
5. 🏦 实现提现申请功能
6. 🧪 测试完整收益流程
7. 🚀 灰度发布给部分创作者

---

## 附录

### A. 代码示例仓库

```bash
# 完整代码示例
git clone https://github.com/manidala/revenue-system-examples
cd revenue-system-examples

# 查看示例
- /webhook-handler       # Webhook 处理器
- /revenue-calculator    # 收益计算器
- /stripe-integration    # Stripe 集成
- /withdrawal-service    # 提现服务
```

### B. 相关文档

- [Stripe Connect 文档](https://stripe.com/docs/connect)
- [Shoplazza Webhook 文档](https://docs.shoplazza.com/webhooks)
- [SDS API 文档](https://docs.sdsdesign.com)
- [税务合规指南](./TAX-COMPLIANCE.md)

### C. 联系方式

- 技术支持: tech@manidala.com
- 财务咨询: finance@manidala.com
- 法务咨询: legal@manidala.com

---

**文档版本**: 1.0  
**最后更新**: 2026-01-17  
**作者**: Kilo Code  
**审核**: [待审核]