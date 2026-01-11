# MND Admin V2 开发文档

> **版本**: 2.0 | **状态**: 规划中 | **日期**: 2026-01-11

---

## 📋 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [功能规划](#3-功能规划)
4. [数据库设计](#4-数据库设计)
5. [API接口规范](#5-api接口规范)
6. [前端架构](#6-前端架构)
7. [开发计划](#7-开发计划)
8. [部署方案](#8-部署方案)
9. [测试策略](#9-测试策略)

---

## 1. 项目概述

### 1.1 项目背景

MND Admin V2 是 Manidala POD（Print on Demand）平台的全新后台管理系统，基于 Cloudflare Workers + D1 Database 技术栈构建，提供完整的产品管理、订单管理、客户管理等功能。

### 1.2 核心目标

| 目标 | 描述 |
|------|------|
| **性能优化** | 页面加载 < 2秒，API响应 < 500ms |
| **用户体验** | 响应式设计，支持移动端 |
| **功能完善** | 完整的产品生命周期管理 |
| **可维护性** | 模块化架构，易于扩展 |

### 1.3 技术栈

```mermaid
graph TB
    subgraph 前端
        A[HTML5/CSS3] --> B[TailwindCSS]
        A --> C[Vanilla JS]
    end
    
    subgraph 后端
        D[Cloudflare Workers] --> E[D1 Database]
        D --> F[KV Storage]
        D --> G[R2 Storage]
    end
    
    subgraph 外部服务
        H[SDS API]
        I[Shoplazza API]
        J[AI Translation]
    end
    
    D --> H
    D --> I
    D --> J
```

---

## 2. 系统架构

### 2.1 部署架构

```
                                    ┌─────────────────────────────────────┐
                                    │         Cloudflare CDN              │
                                    │                                     │
                                    │   admin.manidala.com ──────────────┼─── 域名解析
                                    │          ↓                          │
                        ┌───────────┼──────────┼───────────────┐          │
                        │           │          │               │          │
                        ▼           ▼          │               ▼          │
                ┌───────────────┐ ┌──────────────┐ │   ┌─────────────────┐   │
                │   Worker      │ │  Pages       │ │   │   Pages         │   │
                │   (API)       │ │  (静态资源)   │ │   │   (自定义域名)  │   │
                │               │ │              │ │   │                 │   │
                │ 路由: /api/*  │ │  *           │ │   │  admin.manidala.com│
                └───────┬───────┘ └──────────────┘ │   └────────┬────────┘   │
                        │                          │            │             │
                        ▼                          │            │             │
                ┌───────────────┐                 │            │             │
                │   D1 数据库    │ ◄──────────────┘            │             │
                │  (manidala-db) │                          │             │
                └───────────────┘                          │             │
                        ▲                                  │             │
                        │                                  │             │
                        └──────────────────────────────────┴─────────────┘
```

### 2.2 目录结构

```
mnd-admin/
├── index.html                  # 前端主页面
├── mnd-admin-app.js           # 前端逻辑
├── wrangler.toml              # Worker配置
├── wrangler-pages.toml        # Pages配置
│
├── functions/                  # Worker API模块
│   ├── _worker.js             # 入口文件
│   ├── mnd-admin-v1-api.js    # API实现（编译后）
│   └── README.md              # API文档
│
├── products/                   # 产品管理模块
│   ├── api.js                 # 产品API
│   ├── utils.js               # 工具函数
│   └── README.md              # 模块文档
│
├── pricing/                    # 定价管理模块
│   ├── api.js                 # 定价API
│   └── README.md              # 模块文档
│
├── users/                      # 用户管理模块
│   ├── api.js                 # 用户API
│   └── README.md              # 模块文档
│
├── migrations/                 # 数据库迁移
│   ├── V1__init.sql
│   ├── V2__add_translation.sql
│   └── V3__add_pricing.sql
│
├── database-schema.sql        # 数据库Schema定义
├── API-FOR-ENGINEERS.md       # API接口文档
└── README.md                  # 项目说明
```

---

## 3. 功能规划

### 3.1 功能模块

```mermaid
graph TD
    A[MND Admin V2] --> B[仪表盘]
    A --> C[产品管理]
    A --> D[订单管理]
    A --> E[客户管理]
    A --> F[集合管理]
    A --> G[图片管理]
    A --> H[推荐系统]
    A --> I[系统设置]
    
    C --> C1[成品管理]
    C --> C2[产品库]
    C --> C3[批量操作]
    C --> C4[导入导出]
    
    D --> D1[订单列表]
    D --> D2[订单详情]
    D --> D3[履行状态]
    
    I --> I1[SDS配置]
    I --> I2[Shoplazza配置]
    I --> I3[汇率配置]
```

### 3.2 功能优先级

| 优先级 | 模块 | 功能 | 状态 |
|--------|------|------|------|
| P0 | 产品管理 | 成品列表、详情、同步 | 待开发 |
| P0 | 产品管理 | 产品库管理、筛选 | 待开发 |
| P0 | 仪表盘 | 统计概览、数据可视化 | 待开发 |
| P1 | 订单管理 | 订单列表、状态跟踪 | 待开发 |
| P1 | 客户管理 | 客户列表、同步 | 待开发 |
| P2 | 集合管理 | 分类管理、产品关联 | 待开发 |
| P2 | 图片管理 | 图片库、搜索 | 待开发 |
| P3 | 推荐系统 | 用户画像、推荐配置 | 待开发 |

---

## 4. 数据库设计

### 4.1 核心表结构

#### 4.1.1 sds_products（产品库）

```sql
CREATE TABLE sds_products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,                    -- 产品名称（中文）
    english_name TEXT,                     -- 产品名称（英文）
    sku TEXT,                              -- SKU编码
    cost_price REAL,                       -- 成本价（CNY）
    recommended_price REAL,                -- 推荐价（CNY）
    img_url TEXT,                          -- 产品图片URL
    parent_id INTEGER,                     -- 父产品ID
    category_id INTEGER,                   -- 分类ID
    categories TEXT,                       -- 分类路径（JSON）
    texture_name TEXT,                     -- 材质名称
    subproducts TEXT,                      -- 子产品信息（JSON）
    variants_count INTEGER DEFAULT 0,      -- 变体数量
    product_details TEXT,                  -- 产品详情（JSON）
    english_details TEXT,                  -- 英文详情（JSON）
    english_categories TEXT,               -- 英文分类（JSON）
    translated_at TEXT,                    -- 翻译时间
    published INTEGER DEFAULT 0,           -- 上架状态
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    synced_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sds_products_sku ON sds_products(sku);
CREATE INDEX idx_sds_products_category ON sds_products(category_id);
CREATE INDEX idx_sds_products_published ON sds_products(published);
```

#### 4.1.2 manidala_products（成品库）

```sql
CREATE TABLE manidala_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,                  -- 数据来源
    source_id TEXT NOT NULL,               -- 来源ID
    shoplazza_id TEXT UNIQUE,              -- Shoplazza商品ID
    shoplazza_link TEXT UNIQUE,            -- Shoplazza链接
    
    -- 基本信息
    name TEXT NOT NULL,
    main_image TEXT,
    images TEXT,                           -- 图片列表（JSON）
    featured_image TEXT,                   -- 预览图
    
    -- 业务信息
    spu_code TEXT,                         -- SPU编码
    category TEXT,
    album TEXT,                            -- 专辑
    design_id TEXT,                        -- 设计ID
    
    -- 价格信息
    sds_cost_price REAL,
    sds_recommended_price REAL,
    shoplazza_current_price REAL,
    shoplazza_original_price REAL,
    cost_price_usd REAL,                   -- 成本价（USD）
    
    -- 状态信息
    shoplazza_published INTEGER DEFAULT 0,
    shoplazza_shipping TEXT,
    shoplazza_vendor TEXT,
    tags TEXT,                             -- 标签（JSON）
    
    -- 关联字段
    sds_product_id INTEGER,
    sds_endproduct_id INTEGER,
    production_id INTEGER,
    
    -- 时间戳
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    synced_with_shoplazza_at TEXT,
    
    UNIQUE(source, source_id)
);

CREATE INDEX idx_manidala_products_source ON manidala_products(source);
CREATE INDEX idx_manidala_products_spu ON manidala_products(spu_code);
CREATE INDEX idx_manidala_products_shoplazza_id ON manidala_products(shoplazza_id);
```

#### 4.1.3 shoplazza_customers（客户表）

```sql
CREATE TABLE shoplazza_customers (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    phone TEXT,
    first_name TEXT,
    last_name TEXT,
    orders_count INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,
    currency TEXT,
    accept_email_marketing INTEGER DEFAULT 0,
    tags TEXT,
    note TEXT,
    state TEXT DEFAULT 'enabled',
    verified_email INTEGER DEFAULT 0,
    created_at TEXT,
    updated_at TEXT,
    raw_json TEXT,
    synced_at TEXT
);

CREATE INDEX idx_customers_email ON shoplazza_customers(email);
CREATE INDEX idx_customers_created_at ON shoplazza_customers(created_at);
```

### 4.2 配置表

#### 4.2.1 sds_config（SDS API配置）

```sql
CREATE TABLE sds_config (
    id INTEGER PRIMARY KEY,
    app_id TEXT NOT NULL,
    app_secret TEXT NOT NULL,
    merchant_no TEXT NOT NULL,
    api_base TEXT DEFAULT 'https://merchantapi.sdspod.com',
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

#### 4.2.2 sds_exchange_rates（汇率配置）

```sql
CREATE TABLE sds_exchange_rates (
    id INTEGER PRIMARY KEY,
    currency TEXT DEFAULT 'CNY_USD',
    rate REAL NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(currency)
);

INSERT INTO sds_exchange_rates (id, currency, rate) VALUES (1, 'CNY_USD', 0.1386);
```

---

## 5. API接口规范

### 5.1 响应格式

#### 成功响应

```json
{
  "success": true,
  "data": {},
  "message": "操作成功",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

#### 错误响应

```json
{
  "success": false,
  "error": "错误信息",
  "code": "ERROR_CODE",
  "details": {}
}
```

### 5.2 产品管理API

#### 5.2.1 获取成品列表

```
GET /api/end-products

Query Parameters:
- page: 页码（默认1）
- limit: 每页数量（默认20）
- search: 搜索关键词
- published: 过滤上架状态

Response:
{
  "success": true,
  "data": [],
  "count": 20,
  "total": 100,
  "page": 1,
  "limit": 20
}
```

#### 5.2.2 获取成品详情

```
GET /api/sds/endproducts/{id}

Response:
{
  "success": true,
  "data": {},
  "source": "database"
}
```

#### 5.2.3 获取产品库列表

```
GET /api/sds-products

Query Parameters:
- page: 页码（默认1）
- limit: 每页数量（默认20）
- offset: 偏移量
- published: 过滤上架状态（0/1）

Response:
{
  "success": true,
  "data": [],
  "count": 20,
  "total": 100,
  "page": 1,
  "totalPages": 5,
  "limit": 20
}
```

#### 5.2.4 获取产品详情

```
GET /api/sds/products/{id}

Response:
{
  "success": true,
  "data": {},
  "source": "database",
  "isComplete": true,
  "hasEnglish": true
}
```

### 5.3 同步API

#### 5.3.1 同步产品库

```
POST /api/sync/sds-products-library
Content-Type: application/json

{
  "page": 1,
  "size": 50
}

Response:
{
  "success": true,
  "synced": 50,
  "skipped": 0,
  "failed": 0,
  "total": 50,
  "page": 1
}
```

#### 5.3.2 同步成品

```
POST /api/sync/sds-end-products
Content-Type: application/json

{
  "page": 1,
  "size": 100
}

Response:
{
  "success": true,
  "synced": 100,
  "total": 100,
  "page": 1
}
```

#### 5.3.3 同步单个产品

```
POST /api/sync/product-detail/{id}

Response:
{
  "success": true,
  "message": "Product synced successfully"
}
```

### 5.4 批量操作API

#### 5.4.1 批量上架

```
POST /api/sds-products/batch/publish
Content-Type: application/json

{
  "product_ids": [1, 2, 3]
}

Response:
{
  "success": true,
  "published": 3,
  "notFound": 0,
  "failed": 0
}
```

#### 5.4.2 批量下架

```
POST /api/sds-products/batch/unpublish
```

#### 5.4.3 批量删除

```
POST /api/sds-products/batch/delete
```

### 5.5 翻译API

#### 5.5.1 获取翻译状态

```
GET /api/products/translation-status

Response:
{
  "success": true,
  "total": 100,
  "fully_translated": 50,
  "partially_translated": 30,
  "pending": 20,
  "translation_rate": 50
}
```

#### 5.5.2 批量翻译

```
POST /api/products/translate
Content-Type: application/json

{
  "product_ids": [1, 2, 3],
  "batchSize": 20
}

Response:
{
  "success": true,
  "translated": 20,
  "failed": 0,
  "processed": 20
}
```

---

## 6. 前端架构

### 6.1 技术选型

| 层级 | 技术 | 版本 |
|------|------|------|
| HTML | HTML5 | - |
| CSS框架 | TailwindCSS | 3.x |
| JS框架 | Vanilla JS | ES6+ |
| 图标 | Heroicons | - |

### 6.2 页面结构

```html
<!-- 布局结构 -->
<body class="bg-gray-100">
    <div class="flex h-screen">
        <!-- 左侧导航栏 -->
        <aside class="w-64 bg-white shadow-lg">
            <!-- Logo -->
            <!-- 导航菜单 -->
            <!-- 底部信息 -->
        </aside>
        
        <!-- 右侧工作区 -->
        <main class="flex-1 flex flex-col">
            <!-- 顶部栏 -->
            <header class="bg-white shadow-sm">
                <!-- 页面标题 -->
                <!-- 时间显示 -->
            </header>
            
            <!-- 内容区域 -->
            <div class="flex-1 overflow-y-auto p-6">
                <!-- 视图内容 -->
            </div>
        </main>
    </div>
    
    <!-- 弹窗容器 -->
    <div id="modal-container"></div>
    
    <!-- 脚本 -->
    <script src="mnd-admin-app.js"></script>
</body>
```

### 6.3 视图模块

| 视图ID | 名称 | 功能 |
|--------|------|------|
| dashboard | 仪表盘 | 统计概览、快捷操作 |
| products | 产品管理 | 成品/产品库列表、详情 |
| customers | 客户管理 | 客户列表、同步 |
| collections | 集合管理 | 分类管理 |
| orders | 订单管理 | 订单列表、状态 |
| images | 图片管理 | 图片库 |
| recommendations | 推荐系统 | 推荐配置 |
| settings | 系统设置 | 配置管理 |

### 6.4 核心功能

#### 6.4.1 视图切换

```javascript
function showView(viewName) {
    // 隐藏所有视图
    document.querySelectorAll('.view-content').forEach(view => {
        view.classList.add('hidden');
    });
    
    // 显示目标视图
    document.getElementById(`view-${viewName}`).classList.remove('hidden');
    
    // 更新导航状态
    updateNavState(viewName);
    
    // 更新页面标题
    document.getElementById('pageTitle').textContent = getViewTitle(viewName);
}
```

#### 6.4.2 分页功能

```javascript
// 分页状态
let currentPage = 1;
const pageSize = 20;

// 上一页
function previousPage() {
    if (currentPage > 1) {
        currentPage--;
        loadData();
    }
}

// 下一页
function nextPage() {
    currentPage++;
    loadData();
}

// 更新分页UI
function updatePagination(total) {
    const totalPages = Math.ceil(total / pageSize);
    document.getElementById('pageInfo').textContent = 
        `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, total)}`;
    document.getElementById('totalInfo').textContent = total;
    document.getElementById('btnPrev').disabled = currentPage <= 1;
    document.getElementById('btnNext').disabled = currentPage >= totalPages;
}
```

---

## 7. 开发计划

### 7.1 开发阶段

#### 阶段一：基础架构（Week 1）

- [x] 项目初始化
- [x] Cloudflare Worker配置
- [x] D1数据库设置
- [x] 基础API框架

#### 阶段二：核心功能（Week 2-3）

- [ ] 仪表盘开发
- [ ] 产品管理模块
- [ ] 成品管理模块
- [ ] 数据同步功能

#### 阶段三：业务功能（Week 4-5）

- [ ] 客户管理模块
- [ ] 订单管理模块
- [ ] 集合管理模块
- [ ] 图片管理模块

#### 阶段四：系统功能（Week 6）

- [ ] 系统设置页面
- [ ] SDS配置管理
- [ ] Shoplazza配置
- [ ] 汇率配置

### 7.2 开发规范

#### 7.2.1 代码规范

- **命名规范**:
  - 变量: `camelCase`
  - 常量: `UPPER_SNAKE_CASE`
  - 类名: `PascalCase`
  - 文件: `kebab-case.js`

- **提交规范**:
  ```
  feat: 新功能
  fix: Bug修复
  docs: 文档更新
  style: 代码格式
  refactor: 重构
  test: 测试
  chore: 构建/工具
  ```

#### 7.2.2 Git流程

```mermaid
graph LR
    A[develop] --> B[feature/xxx]
    B --> C[本地测试]
    C --> D[Pull Request]
    D --> E[Code Review]
    E --> F[合并到develop]
    F --> G[测试环境]
    G --> H[合并到main]
    H --> I[发布]
```

---

## 8. 部署方案

### 8.1 环境配置

| 环境 | 域名 | 用途 |
|------|------|------|
| 开发 | dev-admin.manidala.com | 开发测试 |
| 测试 | staging-admin.manidala.com | 预发布测试 |
| 生产 | admin.manidala.com | 正式环境 |

### 8.2 部署步骤

#### 8.2.1 部署Worker（API）

```bash
# 安装依赖
npm install -g wrangler

# 登录
npx wrangler login

# 部署到生产环境
npx wrangler deploy

# 部署到开发环境
npx wrangler deploy --env development
```

#### 8.2.2 部署Pages（前端）

```bash
# 部署到生产环境
npx wrangler pages deploy . --project-name=mnd-admin

# 部署到开发环境
npx wrangler pages deploy . --project-name=mnd-admin-dev
```

### 8.3 环境变量

```env
# Cloudflare D1
DB=manidala-db

# KV Storage（速率限制）
RATE_LIMIT_KV=rate-limit

# AI（翻译功能）
AI=@cf/meta/llama-3-8b-instruct

# Shoplazza API
SHOPLAZZA_ACCESS_TOKEN=
SHOPLAZZA_APP_UID=
SHOPLAZZA_APP_SECRET=
SHOPLAZZA_SHOP_NAME=
SHOPLAZZA_API_VERSION=2020-01
```

---

## 9. 测试策略

### 9.1 测试类型

| 类型 | 覆盖范围 | 工具 |
|------|----------|------|
| 单元测试 | 工具函数 | Jest |
| 集成测试 | API接口 | Supertest |
| E2E测试 | 关键流程 | Puppeteer |

### 9.2 测试用例

#### API测试

```javascript
// 测试获取产品列表
test('GET /api/sds-products returns paginated products', async () => {
    const response = await request(app)
        .get('/api/sds-products')
        .query({ page: 1, limit: 20 });
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body.total).toBeDefined();
});
```

### 9.3 质量标准

- **代码覆盖率**: > 80%
- **API可用性**: > 99.9%
- **页面加载时间**: < 2秒
- **API响应时间**: < 500ms

---

## 10. 附录

### 10.1 第三方服务

| 服务 | 用途 | 文档 |
|------|------|------|
| Cloudflare Workers | 后端API | https://developers.cloudflare.com/workers |
| Cloudflare D1 | 数据库 | https://developers.cloudflare.com/d1 |
| SDS API | 产品数据 | merchantapi.sdspod.com |
| Shoplazza API | 电商数据 | https://api.shoplazza.com |

### 10.2 常见问题

**Q: API返回404？**
A: 检查路由配置，确保 `admin.manidala.com/api/*` 指向 Worker

**Q: 数据库连接失败？**
A: 确认 D1 数据库已创建，且 `database_id` 正确

**Q: 同步速度慢？**
A: SDS API有限流，添加延迟（2-3秒）避免被限制

### 10.3 更新日志

| 版本 | 日期 | 更新内容 |
|------|------|----------|
| 2.0 | 2026-01-11 | 全新架构规划 |
| 1.0 | 2026-01-10 | 初始版本 |

---

*文档创建时间: 2026-01-11*
*最后更新: 2026-01-11*
