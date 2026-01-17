# 前端设计标准规范

> **项目**: ManiDala POD Platform  
> **版本**: 1.0  
> **日期**: 2026-01-17  
> **适用范围**: 跨境电商产品展示页面

---

## 1. 设计理念

### 1.1 核心原则
- **少即是多**: 去除所有不必要的装饰元素
- **聚焦产品**: 让产品本身成为视觉焦点
- **国际化**: 符合国际市场审美和使用习惯
- **高性能**: 快速加载，流畅体验

### 1.2 目标用户
- 北美/欧洲市场的年轻创意人群（25-35岁）
- 追求个性化和独特性的消费者
- 注重设计质量和品牌调性的用户

---

## 2. 色彩规范

### 2.1 色彩定义

```css
:root {
  --primary-color: #2A3B4C;      /* 深海蓝 - 主色调 */
  --bg-main: #F5F5F5;            /* 高级灰 - 页面背景 */
  --bg-card: #FFFFFF;            /* 白色 - 卡片背景 */
  --bg-secondary: #E0E0E0;       /* 浅灰 - 辅助背景 */
  --text-primary: #333333;       /* 主文字颜色 */
  --text-secondary: #666666;     /* 辅助文字颜色 */
  --border-color: #E0E0E0;       /* 边框颜色 */
}
```

### 2.2 色彩应用

| 元素 | 颜色 | 用途 |
|------|------|------|
| 页面背景 | `#F5F5F5` | 营造高级质感 |
| 卡片背景 | `#FFFFFF` | 突出产品 |
| 主按钮 | `#2A3B4C` | 行动号召 |
| 价格 | `#2A3B4C` | 强调重点信息 |
| 主文字 | `#333333` | 保证可读性 |
| 辅助文字 | `#666666` | 层次分明 |

### 2.3 色彩使用原则
- ✅ 使用高对比度确保可读性
- ✅ 主色调用于关键元素（按钮、价格、链接）
- ✅ 避免使用过多颜色，保持简洁
- ❌ 不使用渐变色
- ❌ 不使用阴影效果

---

## 3. 字体规范

### 3.1 字体选择

**主字体**: Inter
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet">
```

**字体栈**:
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
```

### 3.2 字体层级

| 元素 | 字号 | 字重 | 行高 | 用途 |
|------|------|------|------|------|
| 产品名称 | 14px | 400 | 1.5 | 产品卡片标题 |
| 产品价格 | 16px | 600 | 1.5 | 价格显示 |
| 分类按钮 | 14px | 400 | 1.5 | 导航文字 |
| 产品计数 | 12px | 400 | 1.5 | 辅助信息 |
| 标签文字 | 11px | 600 | 1.5 | NEW/SALE标签 |

### 3.3 字体使用原则
- ✅ 使用无衬线字体（Sans-serif）
- ✅ 保持字体层级清晰
- ✅ 确保移动端可读性
- ❌ 不使用超过3种字号
- ❌ 不使用斜体

---

## 4. 布局规范

### 4.1 页面结构

```
┌─────────────────────────────────────┐
│   Category Navigation (Sticky)      │  ← 粘性导航
├─────────────────────────────────────┤
│                                     │
│   Products Grid                     │  ← 产品网格
│   ┌────┐ ┌────┐ ┌────┐ ┌────┐     │
│   │    │ │    │ │    │ │    │     │
│   └────┘ └────┘ └────┘ └────┘     │
│                                     │
└─────────────────────────────────────┘
```

### 4.2 间距规范

| 元素 | 间距 | 说明 |
|------|------|------|
| 页面左右边距 | 24px (桌面) / 16px (移动) | 内容区域边距 |
| 产品卡片间距 | 24px (桌面) / 16px (移动) | 网格间距 |
| 分类按钮间距 | 8px | 横向间距 |
| 卡片内边距 | 16px (桌面) / 12px (移动) | 产品信息区域 |
| 导航内边距 | 16px (垂直) / 24px (水平) | 分类导航区域 |

### 4.3 网格系统

**桌面端**:
```css
.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}
```

**移动端**:
```css
@media (max-width: 768px) {
  .products-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 16px;
  }
}
```

### 4.4 最大宽度
- 内容区域最大宽度: `1400px`
- 居中对齐: `margin: 0 auto`

---

## 5. 组件规范

### 5.1 分类导航

**设计要求**:
- 粘性定位（`position: sticky; top: 0`）
- 白色背景，底部1px边框
- 横向滚动，隐藏滚动条
- 按钮间距8px

**按钮样式**:
```css
.category-btn {
  padding: 8px 20px;
  border: 1px solid #E0E0E0;
  background: transparent;
  color: #333333;
  font-size: 14px;
  transition: all 0.2s;
}

.category-btn:hover {
  border-color: #2A3B4C;
  color: #2A3B4C;
}

.category-btn.active {
  background: #2A3B4C;
  color: white;
  border-color: #2A3B4C;
}
```

**功能要求**:
- 显示产品数量
- 点击筛选产品
- 自动滚动到顶部

---

### 5.2 产品卡片

**设计要求**:
- 白色背景，无圆角
- 图片比例1:1
- 无阴影，hover时添加1px边框
- 图片占比90%以上

**卡片结构**:
```html
<div class="product-card">
  <div class="product-badge">NEW</div>  <!-- 可选 -->
  <img class="product-image" src="..." alt="...">
  <div class="product-info">
    <div class="product-name">Product Name</div>
    <div class="product-price">$29.99</div>
  </div>
</div>
```

**交互效果**:
```css
.product-card:hover {
  transform: scale(0.98);
  border: 1px solid #2A3B4C;
}
```

**信息显示**:
- ✅ 产品图片（高质量）
- ✅ 产品名称（英文）
- ✅ 产品价格（USD）
- ✅ NEW标签（可选）
- ❌ 不显示评分
- ❌ 不显示描述

---

### 5.3 加载状态

**骨架屏设计**:
```css
.skeleton {
  background: linear-gradient(90deg, 
    #F5F5F5 25%, 
    #E0E0E0 50%, 
    #F5F5F5 75%
  );
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
}
```

**要求**:
- 使用骨架屏，不使用加载动画
- 保持与实际内容相同的布局
- 动画流畅，不卡顿

---

### 5.4 空状态

**设计要求**:
- 居中显示
- 简单图标 + 文字
- 无背景色

**结构**:
```html
<div class="empty-state">
  <svg class="empty-icon">...</svg>
  <p class="empty-text">No products found</p>
</div>
```

---

## 6. 交互规范

### 6.1 交互原则
- **轻量化**: 避免复杂动画
- **即时反馈**: 所有操作立即响应
- **流畅体验**: 动画时长不超过0.2s

### 6.2 Hover效果

| 元素 | 效果 | 时长 |
|------|------|------|
| 产品卡片 | 缩放0.98 + 边框高亮 | 0.2s |
| 分类按钮 | 边框和文字颜色变化 | 0.2s |
| 图片 | 无效果 | - |

### 6.3 点击效果
- 产品卡片: 跳转到产品详情页
- 分类按钮: 筛选产品 + 滚动到顶部
- 无需点击反馈动画

### 6.4 滚动行为
```javascript
window.scrollTo({ top: 0, behavior: 'smooth' });
```

---

## 7. 响应式设计

### 7.1 断点设置

| 设备 | 宽度 | 网格列数 | 卡片最小宽度 |
|------|------|----------|--------------|
| 桌面端 | > 768px | 自适应 | 280px |
| 移动端 | ≤ 768px | 自适应 | 160px |

### 7.2 移动端优化

**布局调整**:
- 减小间距（24px → 16px）
- 减小内边距（16px → 12px）
- 减小字号（14px → 13px）

**交互优化**:
- 增大点击区域
- 支持横向滑动
- 隐藏滚动条

---

## 8. 性能优化

### 8.1 图片优化
```html
<img 
  src="product.jpg" 
  alt="Product Name"
  loading="lazy"
  onerror="this.src='placeholder.jpg'"
>
```

**要求**:
- ✅ 使用懒加载（`loading="lazy"`）
- ✅ 提供占位图
- ✅ 使用CDN加速
- ✅ 图片压缩（WebP格式）

### 8.2 代码优化
- 最小化CSS/JS
- 使用CSS Grid而非Flexbox（性能更好）
- 避免不必要的重绘

### 8.3 加载策略
1. 首屏内容优先加载
2. 图片懒加载
3. 骨架屏占位
4. 异步加载数据

---

## 9. 国际化规范

### 9.1 语言
- **主语言**: 英文
- **备选语言**: 根据市场需求添加

### 9.2 货币
- **主货币**: USD（美元）
- **显示格式**: `$29.99`

### 9.3 分类翻译

| 中文 | 英文 |
|------|------|
| 家居 | Home Decor |
| 服饰 | Apparel |
| 文具 | Stationery |
| 包袋 | Bags & Accessories |
| 饮品器具 | Drinkware |
| 墙面艺术 | Wall Art |
| 抱枕 | Pillows |
| T恤 | T-Shirts |
| 卫衣 | Hoodies |
| 笔记本 | Notebooks |

### 9.4 SEO优化
```html
<title>Shop Custom Print Products | ManiDala</title>
<meta name="description" content="Discover unique custom print-on-demand products. High-quality printing, fast shipping, personalized designs.">
<html lang="en">
```

---

## 10. 代码规范

### 10.1 HTML结构
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page Title</title>
  <!-- Fonts -->
  <!-- Styles -->
</head>
<body>
  <!-- Navigation -->
  <!-- Main Content -->
  <!-- Scripts -->
</body>
</html>
```

### 10.2 CSS组织
```css
/* ========== Variables ========== */
:root { ... }

/* ========== Reset ========== */
* { ... }

/* ========== Layout ========== */
.category-nav { ... }
.main-content { ... }

/* ========== Components ========== */
.product-card { ... }

/* ========== Responsive ========== */
@media (max-width: 768px) { ... }
```

### 10.3 JavaScript规范
- 使用现代ES6+语法
- 函数命名清晰（驼峰命名）
- 添加必要注释
- 错误处理完善

---

## 11. 可访问性

### 11.1 语义化HTML
- 使用正确的HTML标签（`<nav>`, `<main>`, `<button>`）
- 图片添加`alt`属性
- 按钮使用`<button>`而非`<div>`

### 11.2 键盘导航
- 所有交互元素可通过Tab键访问
- 焦点状态清晰可见

### 11.3 对比度
- 文字与背景对比度 ≥ 4.5:1
- 重要元素对比度 ≥ 7:1

---

## 12. 测试清单

### 12.1 功能测试
- [ ] 产品加载正常
- [ ] 分类筛选工作正常
- [ ] 图片懒加载生效
- [ ] 点击跳转正常
- [ ] 空状态显示正常

### 12.2 性能测试
- [ ] 首屏加载时间 < 2s
- [ ] 图片加载优化
- [ ] 无内存泄漏
- [ ] 滚动流畅

### 12.3 兼容性测试
- [ ] Chrome (最新版)
- [ ] Safari (最新版)
- [ ] Firefox (最新版)
- [ ] Edge (最新版)
- [ ] iOS Safari
- [ ] Android Chrome

### 12.4 响应式测试
- [ ] 桌面端 (1920x1080)
- [ ] 平板端 (768x1024)
- [ ] 移动端 (375x667)
- [ ] 横屏模式

---

## 13. 维护指南

### 13.1 更新流程
1. 修改代码
2. 本地测试
3. 提交代码审查
4. 部署到测试环境
5. 验证功能
6. 部署到生产环境

### 13.2 版本管理
- 使用语义化版本号（Semantic Versioning）
- 记录变更日志（CHANGELOG.md）
- 标记重要版本（Git Tags）

### 13.3 文档更新
- 代码变更时同步更新文档
- 保持文档与实际代码一致
- 定期审查和优化规范

---

## 14. 参考资源

### 14.1 设计参考
- [Printful](https://www.printful.com/) - POD平台参考
- [Society6](https://society6.com/) - 艺术品电商
- [Redbubble](https://www.redbubble.com/) - 设计师社区

### 14.2 技术文档
- [CSS Grid Layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Grid_Layout)
- [Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)
- [Web Performance](https://web.dev/performance/)

---

## 15. 附录

### 15.1 完整示例
参考文件: `TESTS/test-products-en.html`

### 15.2 设计资源
- 字体: [Google Fonts - Inter](https://fonts.google.com/specimen/Inter)
- 图标: SVG内联图标
- 占位图: `https://via.placeholder.com/`

---

**文档版本**: 1.0  
**创建日期**: 2026-01-17  
**最后更新**: 2026-01-17  
**维护者**: ManiDala Team  
**状态**: ✅ 已发布
