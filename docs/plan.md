# 项目 Debug 记录

> 所有开发过程中遇到的问题记录在此文件，解决后填写解决方案。

---

## 项目文档

| 文档                                           | 说明                             |
| ---------------------------------------------- | -------------------------------- |
| [README.md](../README.md)                      | 项目概览和快速开始               |
| [SDS-API.md](SDS-API.md)                       | SDS Design POD 产品 API 接口说明 |
| [SHOPLAZZA-API.md](SHOPLAZZA-API.md)           | Shoplazza 电商平台 API 接口说明  |
| [CLOUDFLARE-WORKERS.md](CLOUDFLARE-WORKERS.md) | Cloudflare Workers 完整清单      |

---

## Cloudflare Workers 概览

| Worker                  | 用途          | 域名                 | 状态      |
| ----------------------- | ------------- | -------------------- | --------- |
| manidala-admin          | 管理后台 API  | api.manidala.com     | ✅ 已部署 |
| manidala-creator-hub    | 创作者中心    | creator.manidala.com | ✅ 已部署 |
| manidala-image          | 图片处理+搜索 | images.manidala.com  | ✅ 已部署 |
| manidala-recommendation | 推荐系统      | rec.manidala.com     | ✅ 已部署 |

---

## 部署验证（2026-01-11）

### Wrangler CLI 验证成功 ✅

| 命令                  | 状态 | 说明                      |
| --------------------- | ---- | ------------------------- |
| `npx wrangler login`  | ✅   | 打开浏览器登录 Cloudflare |
| `npx wrangler deploy` | ✅   | 部署 Worker 到 Cloudflare |

### 快速部署

**脚本位置**：`D:\code-space\manidala\manidala-v1\deploy-all.bat`

```powershell
cd D:\code-space\manidala\manidala-v1
deploy-all.bat
```

---

## API 配置汇总

### SDS Design API

| 配置项    | 值                                                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 商户号    | Pandagooo                                                                                                                        |
| API URL   | https://merchantapi.sdspod.com                                                                                                   |
| AppID     | d6397q2ctpqz4k8eqdp8d8y48uo0dmxn                                                                                                 |
| AppSecret | c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo |

### Shoplazza API

| 配置项       | 值                                            |
| ------------ | --------------------------------------------- |
| 应用名称     | mnd-app                                       |
| App UID      | BMgO4bIcU_LNVjZSyV8L5R-5K8C8dewzfSQRvCmIUYE   |
| App Secret   | bv32QA-nKpuLo\_\_-jKbg0Pj-AoBlPeOjk-5Xrxp5UXE |
| Access Token | -l3oP4mY3B5WJ74zDbCHxG2m3ovlRuRBGel5m2rB7x0   |
| API 版本     | 2020-01                                       |

---

## manidala-admin 开发计划

### 目标

- SDS 产品数据同步
- Shoplazza 订单对接
- 英文产品管理

### 数据库表设计

```sql
-- SDS 产品表
CREATE TABLE sds_pod_products (
  id INTEGER PRIMARY KEY,
  sds_product_id INTEGER,
  name TEXT,
  category_id INTEGER,
  base_price REAL,
  images TEXT,
  variants TEXT,
  print_areas TEXT,
  status TEXT,
  synced_at TEXT
);

-- 英文产品表
CREATE TABLE english_products (
  id INTEGER PRIMARY KEY,
  sds_product_id INTEGER,
  title TEXT,
  description TEXT,
  tags TEXT,
  images TEXT,
  price REAL,
  status TEXT,
  created_at TEXT
);

-- 客户表
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  shoplazza_customer_id INTEGER,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  orders_count INTEGER,
  total_spent REAL,
  synced_at TEXT
);

-- 订单表
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  shoplazza_order_id INTEGER,
  order_number TEXT,
  email TEXT,
  status TEXT,
  total_price REAL,
  line_items TEXT,
  shipping_address TEXT,
  customer_id INTEGER,
  created_at TEXT
);
```

---

## 记录规范

### 问题模板

```markdown
## [日期] 问题标题

**模块**：xxx
**优先级**：P0/P1/P2/P3
**状态**：🟡 进行中 / ✅ 已解决

### 问题描述

xxx

### 错误日志
```

xxx

```

### 解决方案
待填写

---
```

---

## 问题记录

### 待记录问题

请在此处添加遇到的问题：

---
