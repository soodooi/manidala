
# ManiDala 创作者中心 - 技术实施文档 (TSD)

> **版本**: 1.0 | **日期**: 2026-01-17 | **技术负责人**: Kilo Code  
> **状态**: 待开发 | **技术栈**: Vue 3 + Cloudflare Workers

---

## 📋 文档目录

1. [技术架构](#1-技术架构)
2. [技术选型](#2-技术选型)
3. [核心实现](#3-核心实现)
4. [数据库设计](#4-数据库设计)
5. [API 设计](#5-api-设计)
6. [部署方案](#6-部署方案)

---

## 1. 技术架构

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                    创作者中心架构                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         前端层 (Vue 3 + TypeScript)                  │   │
│  │  • 设计器 (Fabric.js)                                │   │
│  │  • 素材库 (瀑布流)                                   │   │
│  │  • 收益中心 (ECharts)                                │   │
│  │  • 推广系统 (追踪 SDK)                               │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         API 层 (Cloudflare Workers)                  │   │
│  │  • 作品管理 API                                      │   │
│  │  • 收益计算 API                                      │   │
│  │  • 推广追踪 API                                      │   │
│  │  • 图片处理 API                                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         数据层 (Cloudflare Services)                 │   │
│  │  • D1 数据库 (SQLite)                                │   │
│  │  • R2 存储 (图片)                                    │   │
│  │  • Vectorize (向量搜索)                              │   │
│  │  • AI (图片处理)                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         外部集成                                     │   │
│  │  • SDS API (产品数据)                                │   │
│  │  • Shoplazza API (电商平台)                          │   │
│  │  • Stripe Connect (支付)                             │   │
│  │  • Dub.co (短链接)                                   │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. 技术选型

### 2.1 前端技术栈

| 技术 | 版本 | 用途 | 理由 |
|------|------|------|------|
| **Vue** | 3.4+ | 前端框架 | 组合式 API，性能优秀 |
| **TypeScript** | 5.3+ | 类型系统 | 类型安全，减少错误 |
| **Vite** | 5.1+ | 构建工具 | 快速构建，HMR |
| **Pinia** | 2.1+ | 状态管理 | 官方推荐，简单易用 |
| **Vue Router** | 4.3+ | 路由 | SPA 路由管理 |
| **TailwindCSS** | 3.4+ | 样式 | 原子化 CSS，快速开发 |
| **Axios** | 1.6+ | HTTP 客户端 | 成熟稳定 |
| **ECharts** | 5.5+ | 图表库 | 功能强大，可视化 |
| **Fabric.js** | 6.0+ | 画布操作 | 设计器核心 |
| **FilePond** | 4.30+ | 文件上传 | 拖拽上传，体验好 |

### 2.2 后端技术栈

| 技术 | 用途 | 理由 |
|------|------|------|
| **Cloudflare Workers** | 后端 API | 边缘计算，全球加速 |
| **Cloudflare D1** | 数据库 | SQLite，低成本 |
| **Cloudflare R2** | 对象存储 | S3 兼容，无出口费用 |
| **Cloudflare Vectorize** | 向量搜索 | 图片相似搜索 |
| **Cloudflare AI** | AI 模型 | 图片处理，标签生成 |

### 2.3 第三方服务

| 服务 | 用途 | 成本 |
|------|------|------|
| **Stripe Connect** | 支付结算 | 2.9% + $0.30/笔 |
| **Dub.co** | 短链接 | $24/月 或 自托管 |
| **Plausible** | 数据分析 | $19/月 或 自托管 |

---

## 3. 核心实现

### 3.1 设计器实现

```typescript
// 使用 Fabric.js 实现设计器
import { fabric } from 'fabric';

class DesignerCanvas {
  private canvas: fabric.Canvas;
  private product: Product;
  
  constructor(canvasId: string) {
    this.canvas = new fabric.Canvas(canvasId, {
      width: 800,
      height: 600,
      backgroundColor: '#ffffff'
    });
    this.setupEventListeners();
  }
  
  // 添加图片
  async addImage(imageUrl: string) {
    const img = await fabric.Image.fromURL(imageUrl);
    img.set({
      left: 100,
      top: 100,
      scaleX: 0.5,
      scaleY: 0.5
    });
    this.canvas.add(img);
    this.canvas.setActiveObject(img);
  }
  
  // 添加文字
  addText(text: string) {
    const textObj = new fabric.Text(text, {
      left: 100,
      top: 100,
      fontSize: 30,
      fill: '#000000',
      fontFamily: 'Arial'
    });
    this.canvas.add(textObj);
    this.canvas.setActiveObject(textObj);
  }
  
  // 应用滤镜
  applyFilter(filterType: string) {
    const activeObject = this.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'image') {
      const filter = new fabric.Image.filters[filterType]();
      (activeObject as fabric.Image).filters = [filter];
      (activeObject as fabric.Image).applyFilters();
      this.canvas.renderAll();
    }
  }
  
  // 导出设计
  exportDesign() {
    return {
      json: JSON.stringify(this.canvas.toJSON()),
      preview: this.canvas.toDataURL({
        format: 'png',
        quality: 0.8
      })
    };
  }
  
  // 加载设计
  loadDesign(jsonData: string) {
    this.canvas.loadFromJSON(jsonData, () => {
      this.canvas.renderAll();
    });
  }
}
```

### 3.2 推广链接追踪

```typescript
// 前端追踪 SDK
class AffiliateTracker {
  private apiUrl: string;
  
  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
    this.init();
  }
  
  // 初始化
  init() {
    const refCode = this.getRefCodeFromUrl();
    if (refCode) {
      this.trackClick(refCode);
      this.setCookie('affiliate_ref', refCode, 30);
    }
  }
  
  // 获取推广码
  private getRefCodeFromUrl(): string | null {
    const params = new URLSearchParams(window.location.search);
    return params.get('ref');
  }
  
  // 追踪点击
  async trackClick(refCode: string) {
    await fetch(`${this.apiUrl}/api/affiliate/track-click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref_code: refCode,
        page_url: window.location.href,
        referrer: document.referrer
      })
    });
  }
  
  // 追踪转化
  async trackConversion(orderId: string, amount: number) {
    const
refCode = this.getCookie('affiliate_ref');
    if (!refCode) return;
    
    await fetch(`${this.apiUrl}/api/affiliate/track-conversion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref_code: refCode,
        order_id: orderId,
        order_amount: amount
      })
    });
  }
  
  // Cookie 操作
  private setCookie(name: string, value: string, days: number) {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  }
  
  private getCookie(name: string): string | null {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()!.split(';').shift()!;
    return null;
  }
}
```

### 3.3 收益计算

```typescript
// 后端收益计算逻辑
async function calculateRevenue(order: Order, env: Env): Promise<RevenueBreakdown> {
  const db = env.DB;
  
  // 1. 获取工厂成本
  const factoryCost = await getFactoryCost(order.product_id, order.quantity, env);
  
  // 2. 计算物流费用
  const shippingFee = 3.0 + (order.quantity - 1) * 0.5;
  
  // 3. 计算平台抽成 (15%)
  const platformFee = order.total_amount * 0.15;
  
  // 4. 计算创作者收益
  const artistRevenue = order.total_amount - factoryCost - shippingFee - platformFee;
  
  // 5. 检查推广来源
  const affiliateCommission = await calculateAffiliateCommission(order, env);
  
  return {
    total_amount: order.total_amount,
    factory_cost: factoryCost,
    shipping_fee: shippingFee,
    platform_fee: platformFee,
    artist_revenue: artistRevenue,
    affiliate_commission: affiliateCommission
  };
}
```

---

## 4. 数据库设计

### 4.1 核心表结构

```sql
-- 设计作品表
CREATE TABLE designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  product_id INTEGER,
  name TEXT NOT NULL,
  description TEXT,
  design_data TEXT,              -- JSON: Fabric.js 数据
  preview_image TEXT,
  thumbnail TEXT,
  price REAL,
  cost REAL,
  status INTEGER DEFAULT 0,      -- 0:草稿 1:已发布 2:已下架
  sales_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广链接表
CREATE TABLE affiliate_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  code TEXT UNIQUE NOT NULL,
  short_code TEXT UNIQUE,
  target_type TEXT,
  target_id INTEGER,
  click_count INTEGER DEFAULT 0,
  conversion_count INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  commission REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广点击记录表
CREATE TABLE affiliate_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  visitor_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  clicked_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 推广转化记录表
CREATE TABLE affiliate_conversions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  order_id INTEGER NOT NULL,
  visitor_id TEXT,
  order_amount REAL,
  commission_amount REAL,
  commission_rate REAL,
  converted_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 收益记录表
CREATE TABLE revenue_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  order_id INTEGER,
  type TEXT NOT NULL,            -- 'sale', 'affiliate_commission', 'refund'
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'failed'
  description TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创作者账户表
CREATE TABLE artist_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER UNIQUE NOT NULL,
  total_revenue REAL DEFAULT 0,
  available_balance REAL DEFAULT 0,
  frozen_balance REAL DEFAULT 0,
  withdrawn_amount REAL DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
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
  payment_method TEXT NOT NULL,
  payment_account_id TEXT,
  status TEXT DEFAULT 'pending',
  transaction_id TEXT,
  processed_at TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_designs_artist ON designs(artist_id);
CREATE INDEX idx_affiliate_artist ON affiliate_links(artist_id);
CREATE INDEX idx_affiliate_code ON affiliate_links(code);
CREATE INDEX idx_clicks_link ON affiliate_clicks(link_id);
CREATE INDEX idx_conversions_link ON affiliate_conversions(link_id);
CREATE INDEX idx_revenue_artist ON revenue_records(artist_id);
```

---

## 5. API 设计

### 5.1 作品管理 API

```typescript
// GET /api/designs - 获取作品列表
interface DesignsQuery {
  page?: number;
  limit?: number;
  status?: 'draft' | 'published' | 'archived';
  search?: string;
  sortBy?: 'createdAt' | 'salesCount' | 'revenue';
}

// POST /api/designs - 创建作品
interface CreateDesignRequest {
  name: string;
  description?: string;
  product_id: number;
  design_data: string;      // Fabric.js JSON
  preview_image: string;
  price: number;
}

// PUT /api/designs/:id - 更新作品
// DELETE /api/designs/:id - 删除作品
// POST /api/designs/:id/publish - 发布作品
```

### 5.2 推广系统 API

```typescript
// POST /api/affiliate/create-link - 生成推广链接
interface CreateLinkRequest {
  target_type: 'design' | 'product' | 'homepage';
  target_id?: number;
}

interface CreateLinkResponse {
  id: number;
  code: string;
  full_link: string;
  short_link: string;
  qr_code: string;
}

// POST /api/affiliate/track-click - 追踪点击
// POST /api/affiliate/track-conversion - 追踪转化
// GET /api/affiliate/stats - 获取统计数据
```

### 5.3 收益系统 API

```typescript
// GET /api/revenue/stats - 获取收益统计
interface RevenueStats {
  total_revenue: number;
  available_balance: number;
  frozen_balance: number;
  withdrawn_amount: number;
  pending_amount: number;
}

// GET /api/revenue/records - 获取收益明细
// POST /api/revenue/withdraw - 申请提现
// GET /api/revenue/withdrawals - 获取提现记录
```

---

## 6. 部署方案

### 6.1 前端部署 (Cloudflare Pages)

```bash
# 构建
npm run build

# 部署
npx wrangler pages deploy dist --project-name=manidala-creator-hub
```

### 6.2 后端部署 (Cloudflare Workers)

```bash
# 部署 Worker
cd workers/manidala-creator-hub
npx wrangler deploy
```

### 6.3 环境变量

```env
# 开发环境
VITE_API_BASE_URL=http://localhost:8787
VITE_SKIP_AUTH=true

# 生产环境
VITE_API_BASE_URL=https://manidala-creator-hub.soodooi2018.workers.dev
VITE_SKIP_AUTH=false
```

### 6.4 监控和日志

- **性能监控**: Cloudflare Analytics
- **错误追踪**: Sentry
- **日志查看**: Cloudflare Workers Logs

---

## 附录

### A. 开源库清单

```bash
# 前端核心
npm install vue@3.4 vue-router@4.3 pinia@2.1
npm install typescript@5.3 vite@5.1

# UI 和样式
npm install tailwindcss@3.4 @headlessui/vue

# 设计器
npm install fabric@6.0

# 图表
npm install echarts@5.5 vue-echarts

# 文件上传
npm install filepond@4.30 vue-filepond

# 图片编辑
npm install cropperjs@1.6

# HTTP 客户端
npm install axios@1.6

# 工具库
npm install dayjs@1.11 lodash-es@4.17
```

### B. 开发工具

```bash
# 代码质量
npm install -D eslint@8.57 prettier@3.2
npm install -D @typescript-eslint/parser @typescript-eslint/eslint-plugin

# 测试
npm install -D vitest@1.3 @vue/test-utils@2.4

# 类型定义
npm install -D @types/node @types/fabric
```

### C. 相关文档

- [产品需求文档](./PRD-CREATOR-HUB.md)
- [系统架构文档](../../SYSTEM-ARCHITECTURE.md)
- [API 文档](./API.md)

---

**文档版本**: 1.0  
**最后更新**: 2026-01-17  
**技术负责人**: Kilo Code  
**审核状态**: ✅ 已批准