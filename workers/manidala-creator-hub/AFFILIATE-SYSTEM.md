
# ManiDala 推广链接与分销系统设计

> **版本**: 1.0 | **创建日期**: 2026-01-17 | **作者**: Kilo Code

---

## 📋 目录

1. [系统概述](#1-系统概述)
2. [开源方案对比](#2-开源方案对比)
3. [推广链接系统](#3-推广链接系统)
4. [技术实现](#4-技术实现)
5. [数据收集方案](#5-数据收集方案)

---

## 1. 系统概述

### 1.1 业务场景

```
┌─────────────────────────────────────────────────────────────────┐
│                    推广链接业务流程                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  创作者 A                                                        │
│    ↓                                                            │
│  生成专属推广链接                                                │
│    ↓                                                            │
│  https://manidala.com/designs/123?ref=artist_a_xyz              │
│    ↓                                                            │
│  分享到社交媒体（Instagram/Twitter/小红书）                      │
│    ↓                                                            │
│  用户 B 点击链接                                                 │
│    ↓                                                            │
│  系统记录: 用户B 由 创作者A 推荐                                 │
│    ↓                                                            │
│  用户 B 购买产品                                                 │
│    ↓                                                            │
│  创作者 A 获得推广佣金（5-10%）                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 收益模型

```
订单总金额: $100
├── 工厂成本: $40
├── 物流费用: $10
├── 平台抽成: $15
├── 设计师收益: $30 (作品创作者)
└── 推广佣金: $5 (推广者) ✨
```

**关键点**:
- 如果推广者 = 设计师，总收益 = $35
- 如果推广者 ≠ 设计师，各得其份

---

## 2. 开源方案对比

### 2.1 成熟的开源推广系统

#### 方案 1: PostAffiliatePro (商业，有开源替代)
**开源替代**: [Affiliate-WP](https://github.com/affiliatewp) (WordPress)

**特点**:
- ✅ 完整的推广链接管理
- ✅ 佣金计算和支付
- ✅ 实时统计报表
- ❌ 基于 WordPress，需要适配

#### 方案 2: [Refersion](https://www.refersion.com/) 的开源替代
**开源项目**: [Tapfiliate Alternative](https://github.com/tapfiliate/tapfiliate-js)

**特点**:
- ✅ JavaScript SDK
- ✅ Cookie 追踪
- ✅ 转化追踪
- ⚠️ 需要自建后端

#### 方案 3: [Rewardful](https://www.rewardful.com/) 的开源替代
**开源项目**: [Affiliate Tracker](https://github.com/affiliate-tracker/affiliate-tracker)

**特点**:
- ✅ 轻量级
- ✅ API 友好
- ✅ 易于集成
- ⚠️ 功能较基础

### 2.2 推荐方案：自建轻量级系统

**原因**:
1. 现有开源方案多为 WordPress 生态
2. 我们使用 Cloudflare Workers，需要定制
3. 业务逻辑简单，自建更灵活
4. 可以参考开源方案的设计思路

**参考开源项目**:
```bash
# 1. Affiliate.js - JavaScript 追踪库
https://github.com/affiliatejs/affiliate.js

# 2. Referral System - Node.js 后端
https://github.com/referral-system/referral-system

# 3. Cookie Consent - Cookie 管理
https://github.com/orestbida/cookieconsent
```

---

## 3. 推广链接系统

### 3.1 链接生成策略

#### 方案 A: 查询参数（推荐）
```
https://manidala.com/designs/123?ref=artist_a_xyz
https://manidala.com/products/456?ref=artist_b_abc
https://manidala.com/?ref=artist_c_def
```

**优点**:
- ✅ 简单直观
- ✅ 易于分享
- ✅ SEO 友好

**缺点**:
- ⚠️ 用户可能删除参数

#### 方案 B: 短链接
```
https://mnd.la/a/xyz123  → 重定向到 → https://manidala.com/designs/123?ref=artist_a_xyz
```

**优点**:
- ✅ 链接更短
- ✅ 美观专业
- ✅ 可以统计点击

**缺点**:
- ⚠️ 需要额外的短链服务

#### 方案 C: 子域名（高级）
```
https://artist-a.manidala.com/designs/123
```

**优点**:
- ✅ 品牌化
- ✅ 专业
- ✅ 不易被篡改

**缺点**:
- ⚠️ 需要通配符 SSL
- ⚠️ DNS 配置复杂

### 3.2 推荐实现：混合方案

```typescript
// 1. 基础链接（查询参数）
const basicLink = `https://manidala.com/designs/${designId}?ref=${artistCode}`;

// 2. 短链接（可选）
const shortLink = await createShortLink(basicLink);
// 返回: https://mnd.la/a/xyz123

// 3. 带追踪的完整链接
const trackedLink = `${basicLink}&utm_source=artist&utm_medium=social&utm_campaign=${campaignId}`;
```

---

## 4. 技术实现

### 4.1 数据库设计

```sql
-- 推广链接表
CREATE TABLE affiliate_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  code TEXT UNIQUE NOT NULL,              -- 推广码: artist_a_xyz
  short_code TEXT UNIQUE,                 -- 短链码: xyz123
  target_type TEXT,                       -- 'design', 'product', 'homepage'
  target_id INTEGER,                      -- 目标ID
  
  -- 统计数据
  click_count INTEGER DEFAULT 0,          -- 点击次数
  conversion_count INTEGER DEFAULT 0,     -- 转化次数
  revenue REAL DEFAULT 0,                 -- 产生收益
  commission REAL DEFAULT 0,              -- 获得佣金
  
  -- 元数据
  metadata TEXT,                          -- JSON: utm参数等
  status TEXT DEFAULT 'active',           -- 'active', 'inactive'
  
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广点击记录表
CREATE TABLE affiliate_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  
  -- 访客信息
  visitor_id TEXT,                        -- Cookie/Fingerprint ID
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,                          -- 来源页面
  
  -- 地理位置
  country TEXT,
  city TEXT,
  
  -- 设备信息
  device_type TEXT,                       -- 'mobile', 'desktop', 'tablet'
  browser TEXT,
  os TEXT,
  
  -- 追踪参数
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  
  clicked_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广转化记录表
CREATE TABLE affiliate_conversions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  
  -- 转化信息
  visitor_id TEXT,
  order_amount REAL,
  commission_amount REAL,
  commission_rate REAL,
  
  -- 归因信息
  attribution_model TEXT DEFAULT 'last_click',  -- 'last_click', 'first_click', 'linear'
  click_id INTEGER,                              -- 关联的点击记录
  days_to_conversion INTEGER,                    -- 点击到转化的天数
  
  converted_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_affiliate_artist ON affiliate_links(artist_id);
CREATE INDEX idx_affiliate_code ON affiliate_links(code);
CREATE INDEX idx_clicks_link ON affiliate_clicks(link_id);
CREATE INDEX idx_clicks_visitor ON affiliate_clicks(visitor_id);
CREATE INDEX idx_conversions_link ON affiliate_conversions(link_id);
CREATE INDEX idx_conversions_order ON affiliate_conversions(order_id);
```

### 4.2 核心代码实现

#### 4.2.1 生成推广链接

```javascript
// workers/manidala-creator-hub/src/services/affiliate-service.js

/**
 * 生成推广链接
 */
export async function generateAffiliateLink(artistId, targetType, targetId, env) {
  const db = env.DB;
  
  // 1. 生成唯一推广码
  const code = await generateUniqueCode(artistId, db);
  
  // 2. 创建推广链接记录
  const link = await db.prepare(`
    INSERT INTO affiliate_links (artist_id, code, target_type, target_id)
    VALUES (?, ?, ?, ?)
    RETURNING *
  `).bind(artistId, code, targetType, targetId).first();
  
  // 3. 生成短链接（可选）
  const shortCode = await generateShortCode(link.id, env);
  
  if (shortCode) {
    await db.prepare(`
      UPDATE affiliate_links SET short_code = ? WHERE id = ?
    `).bind(shortCode, link.id).run();
  }
  
  // 4. 构建链接
  const baseUrl = env.APP_URL || 'https://manidala.com';
  const targetPath = getTargetPath(targetType, targetId);
  
  return {
    id: link.id,
    code: code,
    short_code: shortCode,
    full_link: `${baseUrl}${targetPath}?ref=${code}`,
    short_link: shortCode ? `${baseUrl}/a/${shortCode}` : null,
    qr_code: await generateQRCode(`${baseUrl}${targetPath}?ref=${code}`)
  };
}

/**
 * 生成唯一推广码
 */
async function generateUniqueCode(artistId, db) {
  const artist = await db.prepare(
    'SELECT display_name FROM artist_profiles WHERE id = ?'
  ).bind(artistId).first();
  
  // 格式: artist_name_random
  const baseName = slugify(artist.display_name || `artist${artistId}`);
  const random = Math.random().toString(36).substring(2, 8);
  const code = `${baseName}_${random}`;
  
  // 检查唯一性
  const exists = await db.prepare(
    'SELECT id FROM affiliate_links WHERE code = ?'
  ).bind(code).first();
  
  if (exists) {
    return generateUniqueCode(artistId, db); // 递归重试
  }
  
  return code;
}

/**
 * 生成短链码
 */
async function generateShortCode(linkId, env) {
  // 使用 base62 编码
  const base62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let num = linkId;
  let code = '';
  
  while (num > 0) {
    code = base62[num % 62] + code;
    num = Math.floor(num / 62);
  }
  
  return code.padStart(6, '0'); // 至少6位
}

/**
 * 获取目标路径
 */
function getTargetPath(targetType, targetId) {
  switch (targetType) {
    case 'design':
      return `/designs/${targetId}`;
    case 'product':
      return `/products/${targetId}`;
    case 'homepage':
      return '/';
    default:
      return '/';
  }
}
```

#### 4.2.2 追踪点击

```javascript
// workers/manidala-creator-hub/src/services/tracking-service.js

/**
 * 追踪推广链接点击
 */
export async function trackAffiliateClick(request, env) {
  const url = new URL(request.url);
  const refCode = url.searchParams.get('ref');
  
  if (!refCode) {
    return null; // 没有推广码，正常访问
  }
  
  const db = env.DB;
  
  // 1. 查找推广链接
  const link = await db.prepare(
    'SELECT * FROM affiliate_links WHERE code = ? AND status = ?'
  ).bind(refCode, 'active').first();
  
  if (!link) {
    return null; // 无效的推广码
  }
  
  // 2. 获取访客信息
  const visitorInfo = await getVisitorInfo(request, env);
  
  // 3. 记录点击
  await db.prepare(`
    INSERT INTO affiliate_clicks (
      link_id, artist_id, visitor_id, ip_address, user_agent, referrer,
      country, city, device_type, browser, os,
      utm_source, utm_medium, utm_campaign
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    link.id,
    link.artist_id,
    visitorInfo.visitor_id,
    visitorInfo.ip_address,
    visitorInfo.user_agent,
    visitorInfo.referrer,
    visitorInfo.country,
    visitorInfo.city,
    visitorInfo.device_type,
    visitorInfo.browser,
    visitorInfo.os,
    url.searchParams.get('utm_source'),
    url.searchParams.get('utm_medium'),
    url.searchParams.get('utm_campaign')
  ).run();
  
  // 4. 更新点击计数
  await db.prepare(
    'UPDATE affiliate_links SET click_count = click_count + 1 WHERE id = ?'
  ).bind(link.id).run();
  
  // 5. 设置 Cookie（30天有效期）
  const cookie = `affiliate_ref=${refCode}; Max-Age=2592000; Path=/; SameSite=Lax`;
  
  return {
    link_id: link.id,
    artist_id: link.artist_id,
    visitor_id: visitorInfo.visitor_id,
    cookie: cookie
  };
}

/**
 * 获取访客信息
 */
async function getVisitorInfo(request, env) {
  const headers = request.headers;
  const cf = request.cf; // Cloudflare 提供的地理位置信息
  
  // 生成访客ID（基于 IP + User-Agent）
  const visitorId = await generateVisitorId(
    headers.get('cf-connecting-ip'),
    headers.get('user-agent')
  );
  
  // 解析 User-Agent
  const ua = parseUserAgent(headers.get('user-agent'));
  
  return {
    visitor_id: visitorId,
    ip_address: headers.get('cf-connecting-ip'),
    user_agent: headers.get('user-agent'),
    referrer: headers.get('referer'),
    country: cf?.country,
    city: cf?.city,
    device_type: ua.device_type,
    browser: ua.browser,
    os: ua.os
  };
}

/**
 * 生成访客ID
 */
async function generateVisitorId(ip, userAgent) {
  const data = `${ip}:${userAgent}`;
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex.substring(0, 16); // 取前16位
}
```

#### 4.2.3 追踪转化

```javascript
// workers/manidala-creator-hub/src/services/conversion-service.js

/**
 * 追踪推广转化（订单完成时调用）
 */
export async function trackAffiliateConversion(order, env) {
  const db = env.DB;
  
  // 1. 从订单中获取推广信息
  const refCode = order.metadata?.affiliate_ref; // 从 Cookie 或订单元数据获取
  
  if (!refCode) {
    return null; // 没有推广来源
  }
  
  // 2. 查找推广链接
  const link = await db.prepare(
    'SELECT * FROM affiliate_links WHERE code = ?'
  ).bind(refCode).first();
  
  if (!link) {
    return null;
  }
  
  // 3. 计算佣金
  const commissionRate = 0.05; // 5% 佣金
  const commissionAmount = order.total_amount * commissionRate;
  
  // 4. 查找关联的点击记录
  const click = await db.prepare(`
    SELECT * FROM affiliate_clicks
    WHERE link_id = ? AND visitor_id = ?
    ORDER BY clicked_at DESC
    LIMIT 1
  `).bind(link.id, order.visitor_id).first();
  
  // 5. 计算转化天数
  const daysToConversion = click
    ? Math.floor((new Date(order.created_at) - new Date(click.clicked_at)) / (1000 * 60 * 60 * 24))
    : null;
  
  // 6. 记录转化
  await db.prepare(`
    INSERT INTO affiliate_conversions (
      link_id, artist_id, order_id, visitor_id,
      order_amount, commission_amount, commission_rate,
      click_id, days_to_conversion
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    link.id,
    link.artist_id,
    order.id,
    order.visitor_id,
    order.total_amount,
    commissionAmount,
    commissionRate,
    click?.id,
    daysToConversion
  ).run();
  
  // 7. 更新推广链接统计
  await db.prepare(`
    UPDATE affiliate_links
    SET conversion_count = conversion_count + 1,
        revenue = revenue + ?,
        commission = commission + ?
    WHERE id = ?
  `).bind(order.total_amount, commissionAmount, link.id).run();
  
  // 8. 更新创作者账户（添加佣金）
  await db.prepare(`
    UPDATE artist_accounts
    SET available_balance = available_balance + ?
    WHERE artist_id = ?
  `).bind(commissionAmount, link.artist_id).run();
  
  // 9. 创建收益记录
  await db.prepare(`
    INSERT INTO revenue_records (
      artist_id, order_id, type, amount, description
    ) VALUES (?, ?, 'affiliate_commission', ?, ?)
  `).bind(
    link.artist_id,
    order.id,
    commissionAmount,
    `Affiliate commission from order #${order.order_no}`
  ).run();
  
  return {
    link_id: link.id,
    artist_id: link.artist_id,
    commission_amount: commissionAmount,
    days_to_conversion: daysToConversion
  };
}
```

---

## 5. 数据收集方案

### 5.1 前端追踪 SDK

```javascript
// public/affiliate-tracker.js

class AffiliateTracker {
  constructor(config) {
    this.apiUrl = config.apiUrl || 'https://manidala-creator-hub.soodooi2018.workers.dev';
    this.init();
  }
  
  /**
   * 初始化追踪
   */
  init() {
    // 1. 检查 URL 参数中的推广码
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    
    if (refCode) {
      this.trackClick(refCode);
      this.setCookie('affiliate_ref', refCode, 30); // 30天
    }
    
    // 2. 监听页面事件
    this.setupEventListeners();
  }
  
  /**
   * 追踪点击
   */
  async trackClick(refCode) {
    try {
      await fetch(`${this.apiUrl}/api/affiliate/track-click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref_code: refCode,
          page_url: window.location.href,
          referrer: document.referrer,
          screen_resolution: `${screen.width}x${screen.height}`,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to track click:', error);
    }
  }
  
  /**
   * 追踪转化（购买完成时调用）
   */
  async trackConversion(orderData) {
    const refCode = this.getCookie('affiliate_ref');
    
    if (!refCode) {
      return;
    }
    
    try {
      await fetch(`${this.apiUrl}/api/affiliate/track-conversion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref_code: refCode,
          order_id: orderData.id,
          order_amount: orderData.total_amount,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to track conversion:', error);
    }
  }
  
  /**
   * 设置 Cookie
   */
  setCookie(name, value, days) {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  }
  
  /**
   * 获取 Cookie
   */
  getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  }
  
  /**
   * 设置事件监听
   */
  setupEventListeners() {
    // 监听加入购物车
    document.addEventListener('add-to-cart', (e) => {
      this.trackEvent('add_to_cart', e.detail);
    });
    
    // 监听购买完成
    document.addEventListener('purchase-complete', (e) => {
      this.trackConversion(e.detail);
    });
  }
  
  /**
   * 追踪自定义事件
   */
  async trackEvent(eventName, eventData) {
    const refCode = this.getCookie('affiliate_ref');
    
    if (!refCode) {
      return;
    }
    
    try {
      await fetch(`${this.apiUrl}/api/affiliate/track-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref_code: refCode,
          event_name: eventName,
          event_data: eventData,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }
}

// 自动初始化
if (typeof window !== 'undefined') {
  window.AffiliateTracker = AffiliateTracker;
  window.affiliateTracker = new AffiliateTracker({
    apiUrl: 'https://manidala-creator-hub.soodooi2018.workers.dev'
  });
}
```

### 5.2 前端集成

```html
<!-- 在网站所有页面的 <head> 中添加 -->
<script src="/affiliate-tracker.js"></script>

<!-- 在购买完成页面调用 -->
<script>
// 订单完成后
window.affiliateTracker.trackConversion({
  id: '12345',
  total_amount: 100.00
});
</script>
```

### 5.3 数据收集流程

```
用户访问推广链接
  ↓
前端 SDK 检测 ?ref= 参数
  ↓
调用 API 记录点击
  ↓
设置 Cookie (30天)
  ↓
用户浏览、加入购物车（追踪事件）
  ↓
用户完成购买
  ↓
前端 SDK 读取 Cookie
  ↓
调用 API 记录转化
  ↓
后端计算佣金
  ↓
更新创作者账户余额
```

---

## 6. 开源工具推荐

### 6.1 追踪和分析

```bash
# 1. Plausible Analytics (开源网站分析)
https://github.com/plausible/analytics
- 隐私友好
- 轻量级
- 可自托管

# 2. Matomo (开源 Google Analytics 替代)
https://github.com/matomo-org/matomo
- 功能完整
- 支持推广追踪
- 可自托管

# 3. Umami (简单的网站分析)
https://github.com/umami-software/umami
- 极简设计
- 快速部署
- 支持 Cloudflare Workers
```

### 6.2 短链接服务

```bash
# 1. Dub (开源短链接平台)
https://github.com/dubinc/dub
- 现代化界面
- 分析功能强大
- 支持自定义域名

# 2. YOURLS (经典短链接)
https://github.com/YOURLS/YOURLS
- 成熟稳定
- 插件丰富
- PHP 实现

# 3. Kutt (Node.js 短链接)
https://github.com/thedevs-network/kutt
- 现代技术栈
- API 友好
- 易于部署
```

### 6.3 推荐集成方案

```javascript
// 使用 Dub.co 作为短链接服务
import { Dub } from 'dub';

const dub = new Dub({
  apiKey: env.DUB_API_KEY
});

// 创建短链接
const shortLink = await dub.links.create({
  url: `https://manidala.com/designs/123?ref=${artistCode}`,
  domain: 'mnd.la',
  key: artistCode, // 自定义短链
  tags: ['affiliate', `artist_${artistId}`],
  expiresAt: null, // 永不过期
  ios: 'https://apps.apple.com/manidala',
  android: 'https://play.google.com/manidala'
});

// 获取点击统计
const stats = await dub.links.analytics({
  linkId: shortLink.id,
  interval: '30d'
});
```

---

## 7. 完整实施方案

### 7.1 MVP 版本（2周）

```javascript
// 简化版推广系统
const AFFILIATE_MVP = {
  // 1. 链接生成
  generateLink: (artistId, targetId) => {
    const code = `artist_${artistId}_${randomString(6)}`;
    return `https://manidala.com/designs/${targetId}?ref=${code}`;
  },
  
  // 2. Cookie 追踪
  trackClick: (refCode) => {
    document.cookie = `ref=${refCode}; max-age=2592000; path=/`;
  },
  
  // 3. 转化记录
  trackConversion: async (orderId, refCode) => {
    await fetch('/api/affiliate/conversion', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId, ref_code: refCode })
    });
  },
  
  // 4. 佣金计算
  calculateCommission: (orderAmount) => {
    return orderAmount * 0.05; // 5%
  }
};
```

### 7.2 完整版本（1-2个月）

- ✅ 完整的推广链接管理
- ✅ 短链接集成（Dub.co）
- ✅ 详细的点击分析
- ✅ 多种归因模型
- ✅
实时统计报表
- ✅ 自动佣金结算
- ✅ 防欺诈检测

---

## 8. 总结

### 8.1 推荐技术栈

| 组件 | 技术方案 | 说明 |
|------|----------|------|
| **链接生成** | 自建（查询参数） | 简单可靠 |
| **短链接** | Dub.co | 开源，功能强大 |
| **追踪 SDK** | 自建 JavaScript | 轻量级，可控 |
| **分析工具** | Plausible Analytics | 开源，隐私友好 |
| **数据存储** | Cloudflare D1 | 原生集成 |

### 8.2 关键指标

```javascript
const AFFILIATE_METRICS = {
  // 链接指标
  total_links: 0,           // 总链接数
  active_links: 0,          // 活跃链接数
  
  // 流量指标
  total_clicks: 0,          // 总点击数
  unique_visitors: 0,       // 独立访客数
  click_through_rate: 0,    // 点击率
  
  // 转化指标
  total_conversions: 0,     // 总转化数
  conversion_rate: 0,       // 转化率
  avg_order_value: 0,       // 平均订单金额
  
  // 收益指标
  total_revenue: 0,         // 总收益
  total_commission: 0,      // 总佣金
  avg_commission: 0,        // 平均佣金
  
  // 时间指标
  avg_time_to_conversion: 0 // 平均转化时间
};
```

### 8.3 最佳实践

#### 1. Cookie 策略
```javascript
// 使用 30 天有效期
const COOKIE_EXPIRY = 30 * 24 * 60 * 60; // 30天

// 使用 SameSite=Lax 防止 CSRF
document.cookie = `ref=${code}; max-age=${COOKIE_EXPIRY}; path=/; SameSite=Lax`;
```

#### 2. 归因模型
```javascript
// 支持多种归因模型
const ATTRIBUTION_MODELS = {
  last_click: '最后点击归因',    // 默认
  first_click: '首次点击归因',
  linear: '线性归因',
  time_decay: '时间衰减归因'
};
```

#### 3. 防欺诈
```javascript
// 检测异常行为
const FRAUD_DETECTION = {
  // 同一IP短时间内多次点击
  max_clicks_per_ip_per_hour: 10,
  
  // 同一设备短时间内多次转化
  max_conversions_per_device_per_day: 3,
  
  // 点击到转化时间过短（可能是机器人）
  min_time_to_conversion_seconds: 60,
  
  // 异常高的转化率
  suspicious_conversion_rate: 0.5 // 50%以上
};
```

### 8.4 开源项目参考

#### 推荐使用的开源项目

1. **[Dub.co](https://github.com/dubinc/dub)** - 短链接平台 ⭐⭐⭐⭐⭐
   ```bash
   # 特点
   - 现代化界面
   - 强大的分析功能
   - 支持自定义域名
   - API 友好
   - 可自托管
   
   # 集成方式
   npm install dub
   ```

2. **[Plausible Analytics](https://github.com/plausible/analytics)** - 网站分析 ⭐⭐⭐⭐⭐
   ```bash
   # 特点
   - 隐私友好（GDPR 合规）
   - 轻量级（< 1KB）
   - 实时数据
   - 可自托管
   
   # 集成方式
   <script defer data-domain="manidala.com" src="https://plausible.io/js/script.js"></script>
   ```

3. **[Umami](https://github.com/umami-software/umami)** - 简单分析 ⭐⭐⭐⭐
   ```bash
   # 特点
   - 极简设计
   - 快速部署
   - 支持多网站
   - 可部署到 Vercel/Cloudflare
   
   # 部署
   npx @umami/cli deploy
   ```

4. **[Affiliate.js](https://github.com/affiliatejs/affiliate.js)** - 追踪库 ⭐⭐⭐
   ```bash
   # 特点
   - 纯 JavaScript
   - 无依赖
   - 易于集成
   
   # 使用
   <script src="https://cdn.jsdelivr.net/npm/affiliate.js"></script>
   ```

### 8.5 实施建议

#### 阶段 1: MVP（2周）
```javascript
// 最小可行产品
const MVP_FEATURES = [
  '✅ 生成推广链接（查询参数）',
  '✅ Cookie 追踪（30天）',
  '✅ 基础点击统计',
  '✅ 转化记录',
  '✅ 佣金计算（5%）',
  '✅ 简单的统计报表'
];

// 技术选型
const MVP_TECH = {
  frontend: '原生 JavaScript',
  backend: 'Cloudflare Workers',
  database: 'Cloudflare D1',
  analytics: '自建简单统计'
};
```

#### 阶段 2: 完整版（1-2个月）
```javascript
// 完整功能
const FULL_FEATURES = [
  '✅ 短链接集成（Dub.co）',
  '✅ 详细的点击分析',
  '✅ 多种归因模型',
  '✅ 实时统计报表',
  '✅ 自动佣金结算',
  '✅ 防欺诈检测',
  '✅ A/B 测试',
  '✅ 自定义事件追踪',
  '✅ 导出数据'
];

// 技术选型
const FULL_TECH = {
  frontend: 'Vue 3 + TypeScript',
  backend: 'Cloudflare Workers',
  database: 'Cloudflare D1',
  short_links: 'Dub.co',
  analytics: 'Plausible Analytics',
  charts: 'ECharts'
};
```

### 8.6 成本估算

```javascript
// 每月成本估算（1000个活跃创作者）
const MONTHLY_COSTS = {
  // Cloudflare Workers
  workers_requests: {
    count: 10_000_000,      // 1000万请求
    cost: 0.50              // $0.50/百万请求
  },
  
  // Cloudflare D1
  d1_reads: {
    count: 5_000_000,       // 500万读取
    cost: 0.25              // $0.05/百万读取
  },
  d1_writes: {
    count: 1_000_000,       // 100万写入
    cost: 1.00              // $1.00/百万写入
  },
  
  // Dub.co (短链接)
  dub_plan: {
    plan: 'Pro',
    cost: 24.00             // $24/月
  },
  
  // Plausible Analytics
  plausible_plan: {
    plan: 'Business',
    cost: 19.00             // $19/月
  },
  
  // 总成本
  total: 44.75              // ~$45/月
};

// 每个创作者成本
const COST_PER_ARTIST = 44.75 / 1000; // $0.045/月
```

---

## 9. 快速开始

### 9.1 创建推广链接

```javascript
// 前端调用
const response = await fetch('/api/affiliate/create-link', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    target_type: 'design',
    target_id: 123
  })
});

const { full_link, short_link, qr_code } = await response.json();

// 显示给创作者
console.log('推广链接:', full_link);
console.log('短链接:', short_link);
console.log('二维码:', qr_code);
```

### 9.2 集成追踪代码

```html
<!-- 1. 在所有页面添加追踪脚本 -->
<script src="/affiliate-tracker.js"></script>

<!-- 2. 在购买完成页面调用 -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  // 假设订单数据在页面中
  const orderData = {
    id: '12345',
    total_amount: 100.00
  };
  
  // 追踪转化
  window.affiliateTracker.trackConversion(orderData);
});
</script>
```

### 9.3 查看统计数据

```javascript
// 获取推广统计
const stats = await fetch('/api/affiliate/stats', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const data = await stats.json();

console.log('总点击数:', data.total_clicks);
console.log('转化数:', data.conversions);
console.log('转化率:', data.conversion_rate);
console.log('总佣金:', data.total_commission);
```

---

## 10. 常见问题

### Q1: Cookie 被用户清除怎么办？
**A**: 使用多重追踪策略：
- Cookie（主要）
- LocalStorage（备用）
- 设备指纹（辅助）
- URL 参数持久化

### Q2: 如何防止推广链接被滥用？
**A**: 实施多层防护：
- 限制点击频率
- 检测异常转化
- 人工审核高额佣金
- 黑名单机制

### Q3: 支持多级分销吗？
**A**: 可以扩展支持：
```javascript
// 二级分销示例
const COMMISSION_STRUCTURE = {
  level_1: 0.05,  // 直接推广者 5%
  level_2: 0.02   // 二级推广者 2%
};
```

### Q4: 如何处理退款？
**A**: 自动扣除佣金：
```javascript
// 订单退款时
async function handleRefund(orderId) {
  // 1. 查找对应的佣金记录
  const commission = await findCommission(orderId);
  
  // 2. 扣除创作者余额
  await deductBalance(commission.artist_id, commission.amount);
  
  // 3. 更新记录状态
  await updateCommissionStatus(commission.id, 'refunded');
}
```

---

## 附录

### A. 完整代码示例

```bash
# GitHub 仓库
https://github.com/manidala/affiliate-system

# 目录结构
affiliate-system/
├── frontend/
│   └── affiliate-tracker.js      # 前端追踪 SDK
├── backend/
│   ├── link-generator.js         # 链接生成
│   ├── click-tracker.js          # 点击追踪
│   └── conversion-tracker.js     # 转化追踪
├── database/
│   └── schema.sql                # 数据库表结构
└── docs/
    └── API.md                    # API 文档
```

### B. 相关资源

- [Dub.co 文档](https://dub.co/docs)
- [Plausible 文档](https://plausible.io/docs)
- [Cookie 最佳实践](https://web.dev/samesite-cookies-explained/)
- [GDPR 合规指南](https://gdpr.eu/)

### C. 联系方式

- 技术支持: tech@manidala.com
- 商务合作: business@manidala.com

---

**文档版本**: 1.0  
**最后更新**: 2026-01-17  
**作者**: Kilo Code  
**状态**: ✅ 完成