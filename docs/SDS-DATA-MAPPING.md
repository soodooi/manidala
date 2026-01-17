# SDS 产品数据映射分析

> **分析日期**: 2026-01-11
> **核心目标**: 确认 SDS API 字段与数据库字段完整对应

---

## 一、发现：两套表结构

### 1.1 schema.sql 定义的结构

```sql
-- manidala-v1/database/schema.sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_code TEXT DEFAULT 'sds',
  external_id TEXT,
  raw_data_id INTEGER,
  sku TEXT,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  subcategory TEXT,
  base_price REAL,
  currency TEXT DEFAULT 'USD',
  currency_unit TEXT DEFAULT '$',
  weight REAL,
  dimensions TEXT,
  images TEXT,
  variants TEXT,
  attributes TEXT,
  textures TEXT,
  templates TEXT,
  specifications TEXT,
  status INTEGER DEFAULT 1,
  synced_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

### 1.2 Worker 实际使用的结构

```sql
-- manidala-v1/workers/manidala-admin/src/index.js
INSERT INTO products
(product_id, product_type, handle, title, description, category, price, images, status, created_at, updated_at)
```

**实际字段**：
| 字段 | 说明 |
|------|------|
| `id` | 自增 ID |
| `product_id` | SDS 产品 ID (字符串) |
| `product_type` | 产品类型 (pod) |
| `handle` | URL 句柄 |
| `title` | 产品标题 |
| `title_en` | 英文标题 |
| `description` | 描述 |
| `price` | 价格 |
| `compare_at_price` | 原价 |
| `category` | 分类 |
| `thumbnail` | 缩略图 |
| `main_image` | 主图 |
| `images` | 图片数组 |
| `tags` | 标签 |
| `designer_url` | 设计师 URL |
| `shoplazza_url` | Shoplazza URL |
| `features` | 特性 |
| `spu_code` | SPU 编码 |
| `collection_id` | 集合 ID |
| `sku` | SKU |
| `vendor` | 供应商 |
| `pod_designer` | POD 设计师 |
| `status` | 状态 |
| `created_at` | 创建时间 |
| `updated_at` | 更新时间 |

---

## 二、字段对比

### 2.1 SDS API vs Worker 实际使用字段

| SDS API 字段    | Worker 实际字段        | 状态        |
| --------------- | ---------------------- | ----------- |
| `id`            | `product_id`           | ✅          |
| `name`          | `title`                | ✅          |
| `description`   | `description`          | ✅          |
| `category_id`   | -                      | ❌ **缺失** |
| `category_name` | `category`             | ✅          |
| `base_price`    | `price`                | ✅          |
| `currency`      | -                      | ❌ **缺失** |
| `images`        | `images` / `thumbnail` | ✅          |
| `variants`      | -                      | ❌ **缺失** |
| `specs`         | `features`             | ⚠️ 部分     |
| `print_areas`   | -                      | ❌ **缺失** |
| `templates`     | -                      | ❌ **缺失** |
| `materials`     | -                      | ❌ **缺失** |
| `weight`        | -                      | ❌ **缺失** |
| `dimensions`    | -                      | ❌ **缺失** |

---

## 三、缺失字段清单

| SDS API 字段  | Worker 状态 | 建议                              |
| ------------- | ----------- | --------------------------------- |
| `category_id` | ❌ 缺失     | 添加 `category_id` 字段           |
| `currency`    | ❌ 缺失     | 添加 `currency` 字段              |
| `variants`    | ❌ 缺失     | 添加 `variants` 字段              |
| `specs`       | ⚠️ 部分     | 重命名为 `specs`，使用 `features` |
| `print_areas` | ❌ 缺失     | 添加 `print_areas` 字段           |
| `templates`   | ❌ 缺失     | 添加 `templates` 字段             |
| `materials`   | ❌ 缺失     | 添加 `materials` 字段             |
| `weight`      | ❌ 缺失     | 添加 `weight` 字段                |
| `dimensions`  | ❌ 缺失     | 添加 `dimensions` 字段            |

---

## 四、结论

### 4.1 问题

1. **schema.sql 与实际使用不一致** - 需要统一
2. **缺失多个字段** - 需要补充

### 4.2 建议操作

| 操作         | 说明                                                                                   |
| ------------ | -------------------------------------------------------------------------------------- |
| 统一表结构   | 以 Worker 实际使用的字段为准                                                           |
| 添加缺失字段 | category_id, currency, variants, print_areas, templates, materials, weight, dimensions |

---

## 五、待用户确认

1. 是否以 Worker 实际使用的表结构为准？
2. 是否需要补充缺失的字段？
