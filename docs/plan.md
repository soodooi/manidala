# 项目开发记录

> 所有开发过程中遇到的问题记录在此文件，解决后填写解决方案。

---

## 项目文档

| 文档                                           | 说明                             |
| ---------------------------------------------- | -------------------------------- |
| [README.md](../README.md)                      | 项目概览和快速开始               |
| [PRD.md](../PRD.md)                            | 产品需求文档                     |
| [database/README.md](../database/README.md)    | 数据库说明                       |
| [SDS-API.md](SDS-API.md)                       | SDS Design POD 产品 API 接口说明 |
| [SHOPLAZZA-API.md](SHOPLAZZA-API.md)           | Shoplazza 电商平台 API 接口说明  |
| [CLOUDFLARE-WORKERS.md](CLOUDFLARE-WORKERS.md) | Cloudflare Workers 完整清单      |

---

## Cloudflare Workers 概览

| Worker | | 状态 |
用途 | 域名|--------|------|------|------|
| manidala-admin | 管理后台 API | api.manidala.com | ✅ 已部署 |
| manidala-creator-hub | 创作者中心 | creator.manidala.com | ✅ 已部署 |
| manidala-image | 图片处理+搜索 | images.manidala.com | ✅ 已部署 |
| manidala-recommendation | 推荐系统 | rec.manidala.com | ✅ 已部署 |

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

## 数据库架构（2026-01-11 更新）

### 简化后的核心表

| 表名                        | 说明                                       | 状态      |
| --------------------------- | ------------------------------------------ | --------- |
| `accounts`                  | 用户账户（合并 users, customers, artists） | ✅ 已迁移 |
| `products`                  | POD 产品模板                               | ✅ 已创建 |
| `designs`                   | 设计成品                                   | ✅ 已迁移 |
| `images`                    | 图片资源                                   | ✅ 已有   |
| `tags`                      | 标签                                       | ✅ 已有   |
| `entity_tags`               | 实体标签关联                               | ✅ 已创建 |
| `product_shoplazza_mapping` | Shoplazza 映射                             | ✅ 已创建 |

### 保留的原始数据表

| 表名                   | 说明                 |
| ---------------------- | -------------------- |
| `sds_products`         | SDS 产品列表         |
| `sds_products_english` | SDS 产品英文名       |
| `sds_raw_products`     | SDS 产品原始详情数据 |

### 数据迁移统计

| 源表                | 目标表                       | 记录数 |
| ------------------- | ---------------------------- | ------ |
| `users`             | `accounts` (role='admin')    | 1      |
| `customers`         | `accounts` (role='customer') | 4      |
| `manidala_products` | `designs`                    | 268    |

### 待清理旧表（验证后可删除）

- `users`, `customers`, `artists`
- `user_sessions`, `user_favorites`, `user_preferences`, `user_uploads`, `user_behaviors`, `user_purchases`
- `sds_pod_products`, `sds_product_details`, `sds_product_variants`, `sds_product_categories`, `sds_product_attributers`, `sds_product_textures`
- `sds_end_products`, `manidala_products`

详见: [database/ARCHITECTURE.md](../database/ARCHITECTURE.md)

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

xxx

---
```

---

## 问题记录

### 2026-01-11 数据库架构优化

**状态**：✅ 已完成

**修改内容**：

1. 创建 `accounts` 表，合并 users, customers, artists
2. 创建 `designs` 表，迁移 manidala_products
3. 创建 `entity_tags`, `config`, `collection_items` 表
4. 保留 `sds_products`, `sds_products_english`, `sds_raw_products`
5. 更新文档：README.md, ARCHITECTURE.md, schema.sql

### 待记录问题

请在此处添加遇到的问题：

---
