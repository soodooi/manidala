# Shoplazza Best Practice Worker

> 用于测试和验证 Shoplazza API 的独立 Worker

## 功能

- 测试产品 API (`/api/products`)
- 测试订单 API (`/api/orders`)
- 测试客户 API (`/api/customers`)
- 模拟数据回退（当 API 未配置时）

## 部署

```bash
cd manidala-v1/best-practices/shoplazza
npx wrangler deploy --name shoplazza-best-practice
```

## 配置环境变量
开发token：
应用名称 mnd-app    7/20
开发者邮箱 soodooi@yeah.net
Token  -l3oP4mY3B5WJ74zDbCHxG2m3ovlRuRBGel5m2rB7x0
App UID  BMgO4bIcU_LNVjZSyV8L5R-5K8C8dewzfSQRvCmIUYE
App Secret  bv32QA-nKpuLo__-jKbg0Pj-AoBlPeOjk-5Xrxp5UXE
WebHook API version 2020-01



```bash
# 设置 Access Token
npx wrangler secret put SHOPLAZZA_ACCESS_TOKEN

# 设置店铺名称
npx wrangler secret put SHOPLAZZA_SHOP_NAME
```

## 访问地址

```
https://shoplazza-best-practice.manidala.com
```

## API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/products` | GET | 获取产品列表 |
| `/api/products/:id` | GET | 获取单个产品 |
| `/api/orders` | GET | 获取订单列表 |
| `/api/customers` | GET | 获取客户列表 |
| `/api/products` | POST | 创建产品 |

## 响应格式

```json
{
  "success": true,
  "data": [...],
  "page": 1,
  "size": 10
}
```

## 相关文档

- [Shoplazza API 文档](https://open.shoplazza.com/)
- [SDS Best Practice](../sds/)