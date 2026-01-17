# ManiDala Creator Hub - 快速开始指南

> **更新日期**: 2026-01-17 | **状态**: 准备开发

---

## 🎯 项目概述

**ManiDala Creator Hub** 是面向艺术家的创作平台，核心功能：
- 🎨 Arts 管理（艺术作品）
- 🖼️ Images 管理（素材图片）
- 💰 收益中心（销售+推广）
- 🔗 推广系统（链接+佣金）
- 🤖 AI 处理（增强+翻译+推荐）

---

## 📚 文档清单

### 必读文档
1. **[README.md](./README.md)** - 文档导航
2. **[ARTS-DEFINITION.md](./ARTS-DEFINITION.md)** - Arts 定义和标准 ⭐⭐⭐⭐⭐
3. **[PRD-CREATOR-HUB.md](./PRD-CREATOR-HUB.md)** - 产品需求文档
4. **[TSD-CREATOR-HUB.md](./TSD-CREATOR-HUB.md)** - 技术实施文档

### 参考文档
5. **[DEVELOPMENT.md](./DEVELOPMENT.md)** - 详细开发文档
6. **[REVENUE-SYSTEM.md](./REVENUE-SYSTEM.md)** - 收益系统
7. **[AFFILIATE-SYSTEM.md](./AFFILIATE-SYSTEM.md)** - 推广系统
8. **[AFFILIATE-FLOW.md](./AFFILIATE-FLOW.md)** - 推广流程

---

## 🚀 开始开发

### Step 1: 创建数据库表

```bash
# 在 Cloudflare Dashboard 中执行
# 数据库: manidala-db
# 执行文件: schema.sql

# 或使用 wrangler
cd manidala-v1/workers/manidala-creator-hub
npx wrangler d1 execute manidala-db --file=./schema.sql
```

**包含的表**:
- ✅ arts (艺术作品)
- ✅ images (素材图片)
- ✅ affiliate_links (推广链接)
- ✅ affiliate_clicks (点击记录)
- ✅ affiliate_conversions (转化记录)
- ✅ revenue_records (收益记录)
- ✅ artist_accounts (创作者账户)
- ✅ withdrawal_requests (提现申请)
- ✅ artist_profiles (创作者资料)

### Step 2: 初始化前端项目

```bash
# 进入项目目录
cd manidala-v1/creator-hub

# 运行初始化脚本
bash init-project.sh

# 或手动初始化
npm create vite@latest . -- --template vue-ts
npm install
npm install vue-router pinia tailwindcss fabric echarts axios
```

### Step 3: 配置环境变量

创建 `.env.development`:
```env
VITE_API_BASE_URL=http://localhost:8787
VITE_SKIP_AUTH=true
VITE_ENABLE_MOCK=false
```

创建 `.env.production`:
```env
VITE_API_BASE_URL=https://manidala-creator-hub.soodooi2018.workers.dev
VITE_SKIP_AUTH=false
VITE_ENABLE_MOCK=false
```

### Step 4: 启动开发

```bash
# 启动前端
cd manidala-v1/creator-hub
npm run dev

# 启动后端 Worker（另一个终端）
cd manidala-v1/workers/manidala-creator-hub
npx wrangler dev
```

---

## 📋 开发检查清单

### Week 1: 基础架构 ✅

- [x] 完成所有文档
- [x] 创建数据库表结构
- [x] 创建初始化脚本
- [ ] 初始化前端项目
- [ ] 配置路由和状态管理
- [ ] 创建主布局组件
- [ ] 实现认证系统

### Week 2: 仪表盘

- [ ] 数据卡片组件
- [ ] ECharts 图表集成
- [ ] 收益趋势图
- [ ] 热门作品展示
- [ ] API 对接

### Week 3-4: Arts 管理

- [ ] Arts 列表页
- [ ] Arts 上传功能
- [ ] AI 处理集成
- [ ] 多语言翻译
- [ ] Arts 推荐系统
- [ ] 发布管理

### Week 5: 收益系统

- [ ] 收益统计页面
- [ ] 收益明细列表
- [ ] 提现申请功能
- [ ] Stripe Connect 集成
- [ ] 推广链接生成
- [ ] 推广统计

### Week 6: 素材库

- [ ] Images 列表（瀑布流）
- [ ] 拖拽上传
- [ ] 图片编辑器
- [ ] AI 功能集成
- [ ] 图片搜索

### Week 7: 完善功能

- [ ] 推广系统完善
- [ ] 用户体验优化
- [ ] 性能优化
- [ ] 帮助文档

### Week 8: 测试上线

- [ ] 单元测试
- [ ] 集成测试
- [ ] 性能测试
- [ ] 部署到生产环境

---

## 🛠️ 核心 API 端点

### Arts 管理
```
POST   /api/arts              # 创建 Art
GET    /api/arts              # 获取列表
GET    /api/arts/:id          # 获取详情
PUT    /api/arts/:id          # 更新
DELETE /api/arts/:id          # 删除
POST   /api/arts/process      # AI 处理
POST   /api/arts/translate    # 自动翻译
GET    /api/arts/recommend/:id # 推荐相似作品
```

### Images 管理
```
POST   /api/images/upload     # 上传图片
GET    /api/images            # 获取列表
DELETE /api/images/:id        # 删除
POST   /api/images/convert    # 转换为 Art
```

### 收益系统
```
GET    /api/revenue/stats     # 收益统计
GET    /api/revenue/records   # 收益明细
POST   /api/revenue/withdraw  # 申请提现
GET    /api/revenue/withdrawals # 提现记录
```

### 推广系统
```
POST   /api/affiliate/create-link    # 生成推广链接
GET    /api/affiliate/stats          # 推广统计
POST   /api/affiliate/track-click    # 追踪点击
POST   /api/affiliate/track-conversion # 追踪转化
```

### 仪表盘
```
GET    /api/dashboard/stats   # 仪表盘数据
GET    /api/dashboard/trending # 趋势数据
```

---

## 🤖 AI 功能集成

### Cloudflare AI 模型

```typescript
// 1. 图片增强
await env.AI.run('@cf/meta/image-enhancement', {
  image: buffer,
  scale: 2,
  denoise: true,
  sharpen: true
});

// 2. 去背景
await env.AI.run('@cf/meta/segment-anything', {
  image: buffer
});

// 3. 风格转换
await env.AI.run('@cf/meta/style-transfer', {
  image: buffer,
  style: 'watercolor'
});

// 4. 多语言翻译
await env.AI.run('@cf/meta/m2m100-1.2b', {
  text: 'Hello',
  source_lang: 'en',
  target_lang: 'zh'
});

// 5. 向量化（用于推荐）
await env.AI.run('@cf/meta/clip-vit-base-patch32', {
  image: buffer
});
```

---

## 📦 技术栈

### 前端
```
Vue 3.4+          # 前端框架
TypeScript 5.3+   # 类型系统
Vite 5.1+         # 构建工具
Pinia 2.1+        # 状态管理
Vue Router 4.3+   # 路由
TailwindCSS 3.4+  # 样式
Fabric.js 6.0+    # 设计器
ECharts 5.5+      # 图表
Axios 1.6+        # HTTP 客户端
FilePond 4.30+    # 文件上传
```

### 后端
```
Cloudflare Workers  # 后端 API
Cloudflare D1       # 数据库
Cloudflare R2       # 对象存储
Cloudflare Vectorize # 向量搜索
Cloudflare AI       # AI 模型
```

### 第三方服务
```
Stripe Connect    # 支付结算
Dub.co           # 短链接（可选）
Plausible        # 数据分析（可选）
```

---

## 🎯 核心概念

### Arts vs Images

| 特征 | Arts | Images |
|------|------|--------|
| 定义 | 艺术作品 | 普通图片 |
| 用途 | 商业销售 | 创作素材 |
| 质量 | 高质量、精细化 | 可能未处理 |
| 标准 | 符合艺术标准 | 无特定标准 |
| 多语言 | 支持自动翻译 | 可选 |

### 处理流程

```
Image (原始图片)
  ↓
AI 处理 (增强+艺术化)
  ↓
多语言翻译
  ↓
质量检测
  ↓
Art (艺术作品) ✅
```

---

## 📞 需要帮助？

### 常见问题

**Q: 如何执行数据库脚本？**
```bash
npx wrangler d1 execute manidala-db --file=./schema.sql
```

**Q: 如何查看数据库内容？**
```bash
npx wrangler d1 execute manidala-db --command="SELECT * FROM arts LIMIT 10"
```

**Q: 如何本地调试 Worker？**
```bash
cd workers/manidala-creator-hub
npx wrangler dev
```

**Q: 如何部署？**
```bash
# 前端
cd creator-hub
npm run build
npx wrangler pages deploy dist

# 后端
cd workers/manidala-creator-hub
npx wrangler deploy
```

---

## ✅ 准备工作完成

- ✅ 所有文档已创建
- ✅ 数据库表结构已定义
- ✅ 初始化脚本已准备
- ✅ API 端点已规划
- ✅ AI 功能已设计
- ✅ 技术栈已确定

**现在可以开始编码了！** 🎉

---

**文档版本**: 1.0  
**最后更新**: 2026-01-17  
**状态**: ✅ 准备就绪