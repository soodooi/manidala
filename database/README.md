# ManiDala 数据库

> 2026-01-11 更新

## 数据库信息

| 属性       | 值                                    |
| ---------- | ------------------------------------- |
| 数据库名称 | manidala-db                           |
| ID         | 9aa23fdd-5100-413d-94d-7-448c709e5abc |
| 供应商     | Cloudflare D1                         |

## 当前表数量

- **总计**: 55 张表
- **简化后**: ~18 张核心业务表

## 核心表结构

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

### 2. products（POD 产品模板）

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_code TEXT NOT NULL DEFAULT 'sds',  -- 'sds', 'printful'
  external_id TEXT,                           -- 关联 sds_products.id
  raw_data_id INTEGER,                       -- 关联 sds_raw_products.id
  sku TEXT,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  base_price REAL,
  currency TEXT DEFAULT 'USD',
  images TEXT,                                -- JSON 数组
  variants TEXT,                              -- JSON 数组
  attributes TEXT,                            -- JSON
  textures TEXT,                              -- JSON 数组
  specifications TEXT,                        -- JSON
  status INTEGER DEFAULT 1,
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

### 3. designs（设计成品）

```sql
CREATE TABLE designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER,
  factory_code TEXT NOT NULL DEFAULT 'sds',
  product_id INTEGER,
  name TEXT NOT NULL,
  description TEXT,
  design_data TEXT,
  preview_image TEXT,
  thumbnail TEXT,
  price REAL,
  currency TEXT DEFAULT 'USD',
  status INTEGER DEFAULT 0,  -- 0:草稿, 1:上架, 2:下架
  sales_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);
```

## 保留的原始数据表

以下 SDS 原始数据表保留，便于后续同步：

| 表名                   | 用途                 |
| ---------------------- | -------------------- |
| `sds_products`         | SDS 产品列表         |
| `sds_products_english` | SDS 产品英文名       |
| `sds_raw_products`     | SDS 产品原始详情数据 |

## 新增辅助表

| 表名                        | 用途           |
| --------------------------- | -------------- |
| `images`                    | 图片资源       |
| `tags`                      | 标签           |
| `entity_tags`               | 实体标签关联   |
| `user_favorites`            | 用户收藏       |
| `config`                    | 配置表         |
| `collection_items`          | 集合项         |
| `product_shoplazza_mapping` | Shoplazza 映射 |

## 使用方式

```bash
# 查看所有表
npx wrangler d1 execute manidala-db --command="SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'" --remote

# 查看表结构
npx wrangler d1 execute manidala-db --command="PRAGMA table_info(accounts)" --remote

# 查询 accounts 数据
npx wrangler d1 execute manidala-db --command="SELECT * FROM accounts LIMIT 10" --remote

# 查看表数量
npx wrangler d1 execute manidala-db --command="SELECT COUNT(*) as cnt FROM accounts" --remote

# 插入测试数据
npx wrangler d1 execute manidala-db --command="INSERT INTO accounts (email, username, role) VALUES ('test@example.com', 'test', 'customer')" --remote
```

## 备份与恢复

```bash
# 创建备份
npx wrangler d1 backup create manidala-db

# 查看备份列表
npx wrangler d1 backup list manidala-db

# 恢复备份（需要指定备份 ID）
npx wrangler d1 backup restore manidala-db <backup-id>
```

## 迁移日志

| 日期       | 说明                                                                |
| ---------- | ------------------------------------------------------------------- |
| 2026-01-11 | 创建 accounts 表，迁移 users + customers 数据                       |
| 2026-01-11 | 创建 designs 表，迁移 manidala_products 数据                        |
| 2026-01-11 | 创建 entity_tags, config, collection_items 表                       |
| 2026-01-11 | 简化架构，保留 sds_products, sds_products_english, sds_raw_products |

## 文档链接

- [数据库架构设计](./ARCHITECTURE.md)
- [Schema 定义](./schema.sql)
