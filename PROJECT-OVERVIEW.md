# ManiDala 项目全景概览

> **更新日期**: 2026-01-17 | **项目经理**: Kilo Code

---

## 📊 项目总览

### 项目定位
ManiDala 是一个完整的 **POD（Print on Demand）设计平台生态系统**，连接设计师、消费者和生产工厂，提供从设计创作到产品销售的全链路解决方案。

### 核心价值
- 🎨 **创作者**: 上传设计作品，获得被动收入
- 🛍️ **消费者**: 购买独特的定制产品
- 🏭 **工厂**: SDS Design 提供生产和物流
- 🏪 **电商**: Shoplazza 提供销售平台

---

## 🏗️ 系统架构

### 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                    ManiDala 生态系统                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   前端应用    │  │   管理后台    │  │  创作者中心   │         │
│  │  (用户端)     │  │   (Admin)    │  │ (Creator Hub)│         │
│  │              │  │              │  │              │         │
│  │ • 产品浏览    │  │ • 产品管理    │  │ • 作品管理    │         │
│  │ • 设计器      │  │ • 订单管理    │  │ • 收益统计    │         │
│  │ • 购物车      │  │ • 数据分析    │  │ • 素材库      │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                 │                 │                  │
│         └─────────────────┼─────────────────┘                  │
│                           ↓                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Cloudflare Workers (API 层)                 │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │   │
│  │  │  Admin   │ │ Creator  │ │  Image   │ │   Rec    │   │   │
│  │  │  Worker  │ │  Worker  │ │  Worker  │ │  Worker  │   │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                           ↓                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Cloudflare 服务层                           │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │   │
│  │  │    D1    │ │    R2    │ │Vectorize │ │   AI     │   │   │
│  │  │  数据库   │ │  存储    │ │  向量库   │ │  模型    │   │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                           ↓                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  外部集成                                │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐                │   │
│  │  │   SDS    │ │Shoplazza │ │  支付网关 │                │   │
│  │  │  工厂API  │ │  电商API  │ │          │                │   │
│  │  └──────────┘ └──────────┘ └──────────┘                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📦 项目结构

### 目录树
```
manidala-v1/
├── admin/                           # 管理后台前端
│   ├── src/
│   │   ├── views/                   # 页面视图
│   │   ├── components/              # 组件
│   │   ├── stores/                  # 状态管理
│   │   ├── services/                # API 服务
│   │   └── router/                  # 路由配置
│   ├── docs/                        # 文档
│   └── tests/                       # 测试
│
├── creator-hub/                     # 创作者中心前端（待开发）
│   └── [同 admin 结构]
│
├── front/                           # 用户前端（待开发）
│   └── [同 admin 结构]
│
├── workers/                         # Cloudflare Workers 后端
│   ├── shared/                      # 共享模块
│   │   ├── auth.js                  # 认证模块
│   │   ├── cloudflare.js            # CF 服务封装
│   │   ├── cors.js                  # CORS 处理
│   │   └── logger.js                # 日志模块
│   │
│   ├── manidala-admin/              # 管理后台 API
│   │   ├── src/
│   │   │   ├── index.js             # 入口文件
│   │   │   ├── sync-api.js          # 同步 API
│   │   │   └── settings-api.js      # 设置 API
│   │   └── wrangler.toml            # Worker 配置
│   │
│   ├── manidala-creator-hub/        # 创作者中心 API
│   │   ├── src/index.js
│   │   ├── wrangler.toml
│   │   └── DEVELOPMENT.md           # 开发文档 ✨
│   │
│   ├── manidala-image/              # 图片处理 API
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── smart-naming.js      # AI 命名
│   │   │   ├── batch-vectorize.js   # 批量向量化
│   │   │   └── prompts.js           # AI 提示词
│   │   └── wrangler.toml
│   │
│   ├── manidala-recommendation/     # 推荐系统 API
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── recommendation-engine.js
│   │   │   ├── vector-engine.js
│   │   │   └── preference-engine.js
│   │   ├── schema.sql               # 推荐系统表结构
│   │   └── wrangler.toml
│   │
│   ├── manidala-sds/                # SDS 工厂集成
│   │   └── src/index.js
│   │
│   └── manidala-shoplazza/          # Shoplazza 电商集成
│       └── src/index.js
│
├── docs/                            # 项目文档
│   ├── SDS-DATA-MAPPING.md          # SDS 数据映射
│   └── SHOPLAZZA-API.md             # Shoplazza API
│
├── scripts/                         # 脚本工具
│   ├── batch-sync.bat               # 批量同步脚本
│   └── init-recommendation.html     # 推荐系统初始化
│
├── PRD.md                           # 产品需求文档
├── SYSTEM-ARCHITECTURE.md           # 系统架构文档
├── PROJECT-OVERVIEW.md              # 项目概览（本文档）✨
└── README.md                        # 项目说明
```

---

## 🎯 核心模块详解

### 1. 管理后台 (Admin)

**状态**: ✅ 已部署  
**URL**: https://manidala-admin.soodooi2018.workers.dev  
**技术栈**: Vue 3 + TypeScript + Vite + Pinia

**核心功能**:
- 📦 产品管理: SDS 产品同步、上下架
- 🎨 成品管理: 设计作品管理、Shoplazza 同步
- 📋 订单管理: 订单查询、状态跟踪
- 👥 客户管理: 客户信息、购买记录
- 📊 数据分析: 销售统计、趋势分析
- ⚙️ 系统设置: API 密钥、系统配置

**开发进度**: 80%
- ✅ 基础架构
- ✅ 产品管理
- ✅ 成品管理
- 🔄 订单管理（进行中）
- ⏳ 数据分析（待开发）

### 2. 创作者中心 (Creator Hub)

**状态**: 📝 规划中  
**URL**: https://manidala-creator-hub.soodooi2018.workers.dev  
**技术栈**: Vue 3 + TypeScript + Vite + Pinia

**核心功能**:
- 🎨 作品管理: 创建、编辑、发布设计作品
- 💰 收益中心: 收益统计、提现管理
- 📦 订单跟踪: 查看订单状态和物流
- 🖼️ 素材库: 图片上传、分类、搜索
- 📊 数据分析: 作品表现、销售趋势
- ⚙️ 设置中心: 个人资料、店铺设置

**开发计划**: 详见 [`DEVELOPMENT.md`](./workers/manidala-creator-hub/DEVELOPMENT.md)
- Week 1-2: 基础架构 + 认证系统
- Week 3-5: 核心功能（作品、订单、收益）
- Week 6-7: 辅助功能（素材库、设置）
- Week 8: 测试优化 + 部署上线

### 3. 用户前端 (Front)

**状态**: ⏳ 待开发  
**URL**: https://www.manidala.com  
**技术栈**: Vue 3 + TypeScript + Vite

**核心功能**:
- 🏠 首页: 产品展示、成品展示、图片瀑布流
- 🎨 设计器: 产品选择、图片选择、在线设计
- 🛍️ 产品页: 产品详情、规格选择、加入购物车
- 🖼️ 图片库: 图片浏览、智能搜索、收藏
- 🛒 购物车: 订单确认、支付结算
- 👤 个人中心: 订单查询、收藏管理

### 4. 图片处理系统 (Image Worker)

**状态**: ✅ 已部署  
**URL**: https://manidala-image.soodooi2018.workers.dev

**核心功能**:
- 📤 图片上传: 上传到 R2 存储
- 🏷️ AI 标签: 自动生成标签（分类、风格、颜色、情绪）
- 📝 AI 描述: 生成中英文描述和 SEO 关键词
- 🔍 向量搜索: 基于 CLIP 模型的语义搜索
- 🖼️ 图片处理: 缩略图生成、格式转换

**技术亮点**:
- Cloudflare AI (CLIP 模型)
- Cloudflare Vectorize (向量数据库)
- R2 存储 (图片存储)

### 5. 推荐系统 (Recommendation Worker)

**状态**: ✅ 已部署  
**URL**: https://manidala-recommendation.soodooi2018.workers.dev

**核心功能**:
- 🎯 个性化推荐: 基于用户行为的推荐
- 🔥 热门推荐: 基于销量和互动的推荐
- 🔍 相似推荐: 基于向量相似度的推荐
- 📊 行为追踪: 记录用户浏览、点击、购买行为
- 🧠 偏好学习: 分析用户偏好标签

**推荐场景**:
- 首页产品推荐
- 首页成品推荐
- 首页图片推荐
- 设计器产品推荐
- 设计器图片推荐

---

## 🗄️ 数据库设计

### D1 数据库: manidala-db
**ID**: 9aa23fdd-5100-413d-94d7-448c709e5abc

### 核心表结构

#### 1. 产品相关
```sql
products              -- 产品模板（来自 SDS）
├── id
├── product_id        -- SDS 产品ID
├── title             -- 产品名称
├── price             -- 价格
├── category          -- 分类
└── thumbnail         -- 缩略图
```

#### 2. 设计相关
```sql
designs               -- 设计作品
├── id
├── artist_id         -- 创作者ID
├── product_id        -- 产品ID
├── name              -- 作品名称
├── design_data       -- 设计数据(JSON)
├── preview_image     -- 预览图
├── price             -- 售价
├── sales_count       -- 销量
└── status            -- 状态
```

#### 3. 图片相关
```sql
images                -- 图片资源
├── id
├── spu_code          -- 图片编号
├── url               -- 图片URL
├── ai_tags           -- AI 标签(JSON)
├── ai_description    -- AI 描述(JSON)
└── vector_indexed    -- 是否已向量化
```

#### 4. 订单相关
```sql
orders                -- 订单
├── id
├── order_no          -- 订单号
├── artist_id         -- 创作者ID
├── design_id         -- 作品ID
├── customer_name     -- 客户名称
├── total_amount      -- 总金额
├── artist_revenue    -- 创作者收益
└── status            -- 订单状态
```

#### 5. 推荐系统
```sql
user_behaviors        -- 用户行为
├── id
├── session_id        -- 会话ID
├── action            -- 行为类型
├── target_type       -- 目标类型
└── target_id         -- 目标ID

user_preferences      -- 用户偏好
├── session_id
├── tag_taxonomy      -- 分类偏好
├── tag_style         -- 风格偏好
├── tag_color         -- 颜色偏好
└── tag_mood          -- 情绪偏好

image_stats           -- 图片统计
├── image_id
├── view_count        -- 浏览次数
├── click_count       -- 点击次数
├── engagement_score  -- 互动分数
└── trending_score    -- 热度分数
```

---

## 🔌 API 端点总览

### 管理后台 API
```
GET    /api/v1/products              # 获取产品列表
GET    /api/v1/products/:id          # 获取产品详情
POST   /api/v1/products/batch/publish # 批量上架

GET    /api/v1/end-products          # 获取成品列表
POST   /api/v1/end-products/:id/publish # 上架成品

GET    /api/sds/sync                 # SDS 同步
POST   /api/sds/sync/new-method-all  # 新方法同步
```

### 创作者中心 API（规划中）
```
GET    /api/designs                  # 获取作品列表
POST   /api/designs                  # 创建作品
PUT    /api/designs/:id              # 更新作品
DELETE /api/designs/:id              # 删除作品
POST   /api/designs/:id/publish      # 发布作品

GET    /api/orders                   # 获取订单列表
GET    /api/orders/:id               # 获取订单详情

GET    /api/revenue/stats            # 收益统计
GET    /api/revenue/records          # 收益明细
POST   /api/revenue/withdraw         # 申请提现
```

### 图片处理 API
```
GET    /api/images                   # 获取图片列表
POST   /api/images/upload            # 上传图片
POST   /api/search/text              # 文字搜索
POST   /api/search/image             # 图片搜索
POST   /api/generate-tags            # 生成标签
```

### 推荐系统 API
```
GET    /api/recommendations          # 获取推荐
POST   /api/track-behavior           # 追踪行为
GET    /api/user-preferences         # 获取用户偏好
```

---

## 🚀 部署架构

### Cloudflare 服务使用

| 服务 | 用途 | 状态 |
|------|------|------|
| **Workers** | 后端 API | ✅ 已部署 |
| **Pages** | 前端托管 | ⏳ 待部署 |
| **D1** | SQLite 数据库 | ✅ 已配置 |
| **R2** | 对象存储 | ✅ 已配置 |
| **Vectorize** | 向量数据库 | ✅ 已配置 |
| **AI** | AI 模型 (CLIP) | ✅ 已配置 |
| **CDN** | 全球加速 | ✅ 自动启用 |

### Worker 部署清单

| Worker | 域名 | 状态 | 功能 |
|--------|------|------|------|
| manidala-admin | manidala-admin.soodooi2018.workers.dev | ✅ | 管理后台 API |
| manidala-creator-hub | manidala-creator-hub.soodooi2018.workers.dev | ✅ | 创作者中心 API |
| manidala-image | manidala-image.soodooi2018.workers.dev | ✅ | 图片处理 API |
| manidala-recommendation | manidala-recommendation.soodooi2018.workers.dev | ✅ | 推荐系统 API |
| manidala-sds | manidala-sds.soodooi2018.workers.dev | ✅ | SDS 集成 |
| manidala-shoplazza | manidala-shoplazza.soodooi2018.workers.dev | ✅ | Shoplazza 集成 |

---

## 📈 开发进度

### 整体进度: 45%

```
后端基础架构    [████████████████████] 100%
管理后台前端    [████████████████░░░░] 80%
创作者中心      [░░░░░░░░░░░░░░░░░░░░] 0%
用户前端        [░░░░░░░░░░░░░░░░░░░░] 0%
图片处理系统    [████████████████████] 100%
推荐系统        [████████████████████] 100%
测试覆盖        [████░░░░░░░░░░░░░░░░] 20%
```

### 近期里程碑

- ✅ **M1**: 后端架构搭建完成 (2026-01-11)
- ✅ **M2**: 管理后台基础功能完成 (2026-01-14)
- ✅ **M3**: 图片处理和推荐系统完成 (2026-01-15)
- 📝 **M4**: 创作者中心开发文档完成 (2026-01-17)
- ⏳ **M5**: 创作者中心开发 (预计 2026-02-14)
- ⏳ **M6**: 用户前端开发 (预计 2026-03-14)
- ⏳ **M7**: 系统测试和优化 (预计 2026-03-28)
- ⏳ **M8**: 正式上线 (预计 2026-04-01)

---

## 🎯 下一步行动

### 立即开始
1. ✅ 完成创作者中心开发文档
2. 📝 创建创作者中心前端项目结构
3. 🔧 实现创作者中心基础架构
4. 🎨 开发作品管理模块

### 本周计划
- [ ] 初始化 creator-hub 前端项目
- [ ] 配置开发环境和工具链
- [ ] 实现认证系统
- [ ] 开发仪表盘页面

### 本月目标
- [ ] 完成创作者中心核心功能
- [ ] 实现作品、订单、收益模块
- [ ] 集成图片处理和推荐系统
- [ ] 完成单元测试

---

## 📚 相关文档

### 核心文档
- [PRD.md](./PRD.md) - 产品需求文档
- [SYSTEM-ARCHITECTURE.md](./SYSTEM-ARCHITECTURE.md) - 系统架构文档
- [admin/docs/README.md](./admin/docs/README.md) - 管理后台文档
- [workers/manidala-creator-hub/DEVELOPMENT.md](./workers/manidala-creator-hub/DEVELOPMENT.md) - 创作者中心开发文档 ✨

### 技术文档
- [docs/SDS-DATA-MAPPING.md](./docs/SDS-DATA-MAPPING.md) - SDS 数据映射
- [docs/SHOPLAZZA-API.md](./docs/SHOPLAZZA-API.md) - Shoplazza API
- [workers/manidala-recommendation/README.md](./workers/manidala-recommendation/README.md) - 推荐系统说明

### 部署文档
- [DEPLOYMENT-SUCCESS.md](./DEPLOYMENT-SUCCESS.md) - 部署成功记录
- [QUICK-DEPLOY-GUIDE.md](./QUICK-DEPLOY-GUIDE.md) - 快速部署指南

---

## 🤝 团队协作

### 开发流程
1. **需求评审** → 确认功能需求
2. **技术方案** → 设计技术实现
3. **开发实现** → 编码和自测
4. **代码审查** → PR Review
5. **测试验收** → QA 测试
6. **部署上线** → 发布到生产

### Git 工作流
```
main (生产)
  ↑
develop (开发)
  ↑
feature/* (功能分支)
```

### 沟通渠道
- 📧 邮件: team@manidala.com
- 💬 即时通讯: [团队群组]
- 📝 文档: [Notion/Confluence]
- 🐛 Bug 追踪: [GitHub Issues]

---

## 🎓 学习资源

### Cloudflare 文档
- [Workers 文档](https://developers.cloudflare.com/workers/)
- [D1 数据库](https://developers.cloudflare.com/d1/)
- [R2 存储](https://developers.cloudflare.com/r2/)
- [Vectorize](https://developers.cloudflare.com/vectorize/)
- [Workers AI](https://developers.cloudflare.com/workers-ai/)

### 前端技术
- [Vue 3 文档](https://vuejs.org/)
- [TypeScript 文档](https://www.typescriptlang.org/)
- [Vite 文档](https://vitejs.dev/)
- [Pinia 文档](https://pinia.vuejs.org/)
- [TailwindCSS 文档](https://tailwindcss.com/)

---

**文档维护**: Kilo Code  
**最后更新**: 2026-01-17  
**版本**: 1.0