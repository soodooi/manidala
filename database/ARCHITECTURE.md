# ManiDala 数据库架构设计

> 2026-01-11 更新
> 2026-01-11 简化方案：合并 users/artists/customers，保留 sds_products 和 sds_raw_products

## 核心概念

| 概念                     | 说明                            | 对应旧表                                                                                                                           |
| ------------------------ | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **accounts**             | 用户账户（艺术家/客户统一）     | users, customers, artists                                                                                                          |
| **sds_products**         | SDS 产品列表（保留原始表）      | sds_products                                                                                                                       |
| **sds_products_english** | SDS 产品英文名（保留原始表）    | sds_products_english                                                                                                               |
| **sds_raw_products**     | SDS 产品原始数据（保留原始表）  | sds_raw_products                                                                                                                   |
| **products**             | POD 产品模板（合并部分 SDS 表） | sds_pod_products, sds_product_details, sds_product_variants, sds_product_categories, sds_product_attributers, sds_product_textures |
| **designs**              | 设计成品                        | sds_end_products, manidala_products                                                                                                |

## SDS 产品同步流程（两步走）

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  1. 获取产品列表  │ ──▶ │  2. 获取产品详情  │ ──▶ │  3. 存储到数据库  │
│  GET /products  │     │  GET /products/ │     │                  │
│                 │     │  {id}/details   │     │                  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                      │                        │
        ▼                      ▼                        ▼
  sds_products        sds_raw_products           products
  (产品基础信息)       (完整原始数据)           (结构化产品模板)
```

### 同步步骤说明

1. **步骤 1：获取产品列表**

   - API: `GET /products?page={page}&pageSize={pageSize}`
   - 存储到 `sds_products`（产品基础信息：id, name, category, base_price 等）
   - 存储到 `sds_products_english`（英文名称）

2. **步骤 2：获取产品详情**

   - API: `GET /products/{id}/details`
   - 存储到 `sds_raw_products`（完整原始 JSON）
   - 解析并存储到 `products`（结构化数据：variants, attributes, textures 等）

3. **步骤 3：更新关联**
   - `products.external_id` 关联 `sds_products.id`
   - `products.raw_data_id` 关联 `sds_raw_products.id`

## 表结构设计

### 1. accounts（用户账户 - 合并 users, customers, artists）

```sql
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password_hash TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar TEXT,
  bio TEXT,
  role TEXT DEFAULT 'customer',  -- 'admin', 'artist', 'customer'
  status INTEGER DEFAULT 1,
  external_id TEXT,              -- Shoplazza customer ID
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

**合并说明：**

- `users` → 合并到 `accounts`（role='admin'）
- `customers` → 合并到 `accounts`（role='customer'）
- `artists` → 合并到 `accounts`（role='artist'）
- 删除：`user_sessions`, `user_favorites`, `user_preferences`, `user_uploads`, `user_behaviors`, `user_purchases`, `artist_stats`, `artist_tags`, `customers_sync`

### 2. products（POD 产品模板 - 合并部分 SDS 表，保留原始数据表）

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_code TEXT NOT NULL DEFAULT 'sds',  -- 'sds', 'printful', etc.
  external_id TEXT,                           -- 关联 sds_products.id
  raw_data_id INTEGER,                       -- 关联 sds_raw_products.id
  sku TEXT,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  subcategory TEXT,
  base_price REAL,
  currency TEXT DEFAULT 'USD',
  currency_unit TEXT DEFAULT '$',
  weight REAL,
  dimensions TEXT,                            -- JSON: {length, width, height, unit}
  images TEXT,                                -- JSON 数组
  variants TEXT,                              -- JSON 数组（合并 sds_product_variants）
  attributes TEXT,                            -- JSON（合并 sds_product_attributers）
  textures TEXT,                              -- JSON 数组（合并 sds_product_textures）
  templates TEXT,                             -- JSON 数组
  specifications TEXT,                        -- JSON（合并 sds_product_details）
  status INTEGER DEFAULT 1,
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

**保留的原始数据表：**

- `sds_products` - 产品列表（id, name, category, base_price 等）
- `sds_products_english` - 产品英文名
- `sds_raw_products` - 产品原始详情数据（完整 JSON）

**合并说明：**

- `sds_products` → 保留原始表
- `sds_products_english` → 保留原始表
- `sds_raw_products` → 保留原始表
- `sds_pod_products` → 删除，数据合并到 `products`
- `sds_product_details` → 合并到 `products.specifications`
- `sds_product_variants` → 合并到 `products.variants`
- `sds_product_categories` → 可删除，category 用字符串
- `sds_product_attributers` → 合并到 `products.attributes`
- `sds_product_textures` → 合并到 `products.textures`

### 3. designs（设计成品 - 合并 sds_end_products, manidala_products）

```sql
CREATE TABLE designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER,                          -- 设计师（关联 accounts）
  factory_code TEXT NOT NULL DEFAULT 'sds',
  product_id INTEGER,                         -- 基于哪个产品
  external_id TEXT,                           -- 工厂原始产品ID
  name TEXT NOT NULL,
  description TEXT,
  design_data TEXT,                           -- 设计数据
  preview_image TEXT,
  thumbnail TEXT,
  price REAL,
  currency TEXT DEFAULT 'USD',
  status INTEGER DEFAULT 0,                   -- 0:草稿, 1:上架, 2:下架
  sales_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  published_at TEXT,
  created_at TEXT,
  updated_at TEXT,
  FOREIGN KEY (artist_id) REFERENCES accounts(id)
);

-- Shoplazza 映射
CREATE TABLE product_shoplazza_mapping (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  design_id INTEGER,
  shoplazza_product_id TEXT,
  shoplazza_product_url TEXT,
  shoplazza_handle TEXT,
  synced INTEGER DEFAULT 0,
  synced_at INTEGER,
  FOREIGN KEY (design_id) REFERENCES designs(id)
);
```

**合并说明：**

- `sds_end_products` → 重命名为 `designs`，添加 `factory_code`
- `manidala_products` → 合并到 `designs`

### 4. images（图片资源 - 合并 images, sds_variant_images, sds_end_product_images, sds_end_product_layers）

```sql
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT DEFAULT 'design',                 -- 'design', 'product', 'variant', 'layer', 'texture'
  entity_id INTEGER,                          -- 关联的 design/product ID
  url TEXT,
  thumbnail TEXT,
  alt_text TEXT,
  metadata TEXT,                              -- JSON: width, height, size, etc.
  vector_embedding TEXT,                      -- Vectorize 存储 ID
  created_at TEXT
);
```

### 5. tags（标签系统 - 合并 tags, tag_confidence, tag_feedback, ai_tag_predictions）

```sql
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  type TEXT DEFAULT 'general',                -- 'style', 'color', 'theme', 'object', 'general'
  language TEXT DEFAULT 'zh',
  confidence REAL DEFAULT 1.0,
  usage_count INTEGER DEFAULT 0,
  created_at TEXT
);

CREATE TABLE entity_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,                  -- 'image', 'design', 'product'
  entity_id INTEGER NOT NULL,
  tag_id INTEGER,
  confidence REAL,
  source TEXT,                                -- 'ai', 'manual', 'user'
  created_at TEXT,
  FOREIGN KEY (tag_id) REFERENCES tags(id)
);
```

**合并说明：**

- `tags` → 保留
- `tag_confidence` → 合并到 `entity_tags.confidence`
- `tag_feedback` → 合并到 `entity_tags`
- `ai_tag_predictions` → 合并到 `entity_tags`

### 6. user_favorites（用户收藏 - 简化）

```sql
CREATE TABLE user_favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  entity_type TEXT NOT NULL,                  -- 'design', 'product', 'image'
  entity_id INTEGER NOT NULL,
  created_at TEXT,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);
```

**合并说明：**

- `user_favorites` → 简化，添加 `entity_type` 区分
- 删除：`user_preferences`, `user_uploads`, `user_behaviors`, `user_purchases`（根据业务需求保留或归档）

### 7. 其他保留表

```sql
-- 配置表
CREATE TABLE config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  category TEXT,
  updated_at TEXT
);

-- 同步日志
CREATE TABLE sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,                         -- 'shoplazza', 'sds'
  action TEXT NOT NULL,
  status TEXT,
  message TEXT,
  data TEXT,
  created_at TEXT
);

-- 搜索历史
CREATE TABLE search_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  query TEXT,
  results_count INTEGER,
  created_at TEXT
);

-- 集合/专辑
CREATE TABLE collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  status INTEGER DEFAULT 1,
  created_at TEXT
);

CREATE TABLE collection_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collection_id INTEGER NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT
);
```

## 迁移计划

### 阶段 1：创建新表结构

1. 创建 `accounts` 表
2. 创建 `products` 表
3. 创建 `designs` 表
4. 创建 `images` 表
5. 创建 `tags` 和 `entity_tags` 表
6. 创建 `user_favorites` 表
7. 创建 `config`, `sync_logs`, `search_history`, `collections`, `collection_items` 表

### 阶段 2：数据迁移

1. 迁移 users + customers + artists → accounts
2. 迁移 sds_pod_products 等 → products
3. 迁移 sds_end_products + manidala_products → designs
4. 迁移所有图片表 → images
5. 迁移标签数据 → tags + entity_tags

### 阶段 3：清理旧表

1. 验证数据完整性
2. 删除旧表：`users`, `customers`, `artists`, `sds_pod_products`, `sds_product_details`, `sds_product_variants`, `sds_product_categories`, `sds_product_attributers`, `sds_product_textures`, `sds_end_products`, `manidala_products`, `sds_variant_images`, `sds_end_product_images`, `sds_end_product_layers`, `tags`, `tag_confidence`, `tag_feedback`, `ai_tag_predictions`, `user_favorites`, `user_preferences`, `user_uploads`, `user_behaviors`, `user_purchases`, `artist_stats`, `artist_tags`, `customers_sync`

**保留的表：** `sds_products`, `sds_products_english`, `sds_raw_products`

## 预期效果

| 指标       | 迁移前 | 迁移后                                  |
| ---------- | ------ | --------------------------------------- |
| 表数量     | 51     | ~18                                     |
| 用户表     | 9+     | 1                                       |
| SDS 产品表 | 10+    | 4（保留 3 个原始表+新建 1 个 products） |
| 图片表     | 5+     | 1                                       |
| 标签表     | 4+     | 2                                       |
