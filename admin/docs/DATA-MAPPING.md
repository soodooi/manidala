# 数据映射文档

## 概念定义

| 概念 | 表名 | 来源 | 说明 |
|------|------|------|------|
| 基础产品 | `base_products` | SDS API | POD 供应商提供的基础产品（白坯） |
| 成品 | `end_products` | Shoplazza | 设计师定制后上架销售的产品 |

## base_products 表（SDS 基础产品）

字段与 SDS API 完全一致：

### 列表 API 字段 (`/gateway/products`)

| 数据库字段 | SDS 字段 | 类型 | 说明 |
|-----------|----------|------|------|
| sds_id | id | INTEGER | SDS 产品ID |
| name | name | TEXT | 产品名称（中文） |
| english_name | english_name | TEXT | 英文名称 |
| sku | sku | TEXT | SKU编码 |
| img_url | img_url | TEXT | 主图URL |
| thumb_img_url | thumb_img_url | TEXT | 缩略图URL |
| parent_id | parent_id | INTEGER | 父产品ID |
| category_id | category_id | INTEGER | 分类ID |

### 详情 API 字段 (`/gateway/products/{id}`)

| 数据库字段 | SDS 字段 | 类型 | 说明 |
|-----------|----------|------|------|
| cost_price | cost_price | REAL | 成本价 (CNY) |
| recommended_price | recommended_price | REAL | 建议零售价 (CNY) |
| current_price | current_price | REAL | 当前价格 |
| original_price | original_price | REAL | 原价 |
| description | description | TEXT | 产品描述 |
| weight | weight | REAL | 重量 |
| categories | categories | JSON | 分类数组 |
| texture | texture | JSON | 材质信息 |
| subproducts | subproducts | JSON | 子产品/规格 |
| print_areas | print_areas | JSON | 印刷区域 |
| dimensions | dimensions | JSON | 尺寸信息 |
| images | images | JSON | 图片数组 |

### 系统字段

| 数据库字段 | 类型 | 说明 |
|-----------|------|------|
| raw_list_data | TEXT | 列表 API 原始 JSON |
| raw_detail_data | TEXT | 详情 API 原始 JSON |
| has_detail | INTEGER | 0=只有列表数据, 1=已获取详情 |
| status | TEXT | active, inactive |
| synced_at | TEXT | 列表同步时间 |
| detail_synced_at | TEXT | 详情同步时间 |

## end_products 表（Shoplazza 成品）

字段与 Shoplazza API 完全一致：

### Shoplazza 字段

| 数据库字段 | Shoplazza 字段 | 类型 | 说明 |
|-----------|---------------|------|------|
| shoplazza_id | id | TEXT | Shoplazza 产品ID |
| title | title | TEXT | 产品标题 |
| body_html | body_html | TEXT | 产品描述 HTML |
| vendor | vendor | TEXT | 供应商 |
| product_type | product_type | TEXT | 产品类型 |
| handle | handle | TEXT | URL handle |
| tags | tags | TEXT | 标签 |
| image_src | image.src | TEXT | 主图 URL |
| images | images | JSON | 图片数组 |
| price | variants[0].price | REAL | 售价 |
| compare_at_price | variants[0].compare_at_price | REAL | 原价 |
| variants | variants | JSON | 变体数组 |
| options | options | JSON | 选项数组 |
| published_at | published_at | TEXT | 发布时间 |
| status | status | TEXT | draft, active, archived |

### 关联字段

| 数据库字段 | 类型 | 说明 |
|-----------|------|------|
| base_product_id | INTEGER | 关联的基础产品 sds_id |
| designer_id | INTEGER | 设计师ID |
| design_data | TEXT | 设计数据 JSON |
| raw_data | TEXT | Shoplazza 原始 JSON |

## 数据流

```
SDS API ──列表同步──> base_products (has_detail=0)
                          │
                          ▼
SDS API ──详情同步──> base_products (has_detail=1)
                          │
                          ▼ (设计师定制)
                     end_products
                          │
                          ▼ (上架)
                     Shoplazza
```

## API 端点

### 基础产品 (SDS)
- `POST /api/v2/sync/base-products` - 同步列表
- `POST /api/v2/sync/base-products/detail` - 同步详情
- `GET /api/v2/base-products` - 获取列表
- `GET /api/v2/base-products/:id` - 获取详情

### 成品 (Shoplazza)
- `POST /api/v2/sync/end-products` - 从 Shoplazza 同步
- `GET /api/v2/end-products` - 获取列表
- `GET /api/v2/end-products/:id` - 获取详情
