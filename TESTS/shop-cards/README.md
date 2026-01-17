# Shoplazza HTML 卡片

用于 Shoplaza 店铺的嵌入式 HTML 卡片，展示产品或设计。

## 项目结构

```
shop-cards/
├── src/
├── public/
├── package.json
└── README.md
```

## 部署

部署到 Cloudflare Pages 或静态托管。

## 对接后端

- **Worker**: `manidala-admin`
- **位置**: `../workers/manidala-admin/`
- **API**: https://manidala-admin.soodooi2018.workers.dev

## 功能

- 产品卡片展示
- 设计预览
- 价格显示
- 购买链接

## 在 Shoplazza 中使用

在 Shoplazza 的自定义 HTML 模块中引入：

```html
<script src="https://your-domain.com/shop-cards/embed.js"></script>
<div data-product-id="123"></div>
```
