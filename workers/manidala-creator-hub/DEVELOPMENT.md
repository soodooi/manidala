
# ManiDala Creator Hub 开发文档

> **版本**: 1.0 | **创建日期**: 2026-01-17 | **项目经理**: Kilo Code
> **技术栈**: Vue 3 + TypeScript + Vite + Pinia + TailwindCSS + Cloudflare Workers

---

## 📋 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [功能模块](#3-功能模块)
4. [目录结构](#4-目录结构)
5. [API 接口设计](#5-api-接口设计)
6. [数据库设计](#6-数据库设计)
7. [开发计划](#7-开发计划)
8. [技术规范](#8-技术规范)
9. [部署说明](#9-部署说明)

---

## 1. 项目概述

### 1.1 产品定位

**ManiDala Creator Hub** 是面向设计师/创作者的工作台，提供设计作品管理、收益统计、订单跟踪等核心功能。

### 1.2 核心价值

- 🎨 **设计管理**: 上传、编辑、发布设计作品
- 💰 **收益追踪**: 实时查看销售数据和收益
- 📦 **订单管理**: 跟踪订单状态和物流信息
- 📊 **数据分析**: 可视化展示作品表现
- 🖼️ **素材库**: 管理个人图片素材资源

### 1.3 用户角色

| 角色 | 权限 | 说明 |
|------|------|------|
| **创作者** | 完整权限 | 管理自己的设计和收益 |
| **访客** | 只读权限 | 浏览公开作品 |

---

## 2. 系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                      Creator Hub 架构                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   前端层 (Vue 3)                         │   │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │   │
│  │  │  Dashboard  │ │  Designs    │ │  Orders     │       │   │
│  │  │  (仪表盘)    │ │  (作品管理)  │ │  (订单)     │       │   │
│  │  └─────────────┘ └─────────────┘ └─────────────┘       │   │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │   │
│  │  │  Revenue    │ │  Images     │ │  Settings   │       │   │
│  │  │  (收益)      │ │  (素材库)    │ │  (设置)     │       │   │
│  │  └─────────────┘ └─────────────┘ └─────────────┘       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              ↓                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              API 层 (Cloudflare Workers)                 │   │
│  │  • /api/designs          - 设计作品管理                  │   │
│  │  • /api/revenue          - 收益统计                      │   │
│  │  • /api/orders           - 订单管理                      │   │
│  │  • /api/images           - 素材管理                      │   │
│  │  • /api/analytics        - 数据分析                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              ↓                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   数据层                                 │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │   │
│  │  │ D1 数据库 │  │ R2 存储  │  │ Vectorize│              │   │
│  │  │ (designs) │  │ (images) │  │ (搜索)   │              │   │
│  │  └──────────┘  └──────────┘  └──────────┘              │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              ↓                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                 外部集成                                 │   │
│  │  • SDS Design API    - 产品数据                          │   │
│  │  • Shoplazza API     - 电商平台                          │   │
│  │  • Payment Gateway   - 支付结算                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 技术栈

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| **前端框架** | Vue | 3.4+ | 组合式 API |
| **类型系统** | TypeScript | 5.3+ | 类型安全 |
| **构建工具** | Vite | 5.1+ | 快速构建 |
| **状态管理** | Pinia | 2.1+ | 官方推荐 |
| **路由** | Vue Router | 4.3+ | SPA 路由 |
| **样式方案** | TailwindCSS | 3.4+ | 原子化 CSS |
| **HTTP 客户端** | Axios | 1.6+ | API 请求 |
| **图表库** | ECharts | 5.5+ | 数据可视化 |
| **后端运行时** | Cloudflare Workers | - | 边缘计算 |
| **数据库** | Cloudflare D1 | - | SQLite |
| **对象存储** | Cloudflare R2 | - | S3 兼容 |

---

## 3. 功能模块

### 3.1 模块总览

```
Creator Hub
├── 仪表盘 (Dashboard)
│   ├── 数据概览
│   ├── 收益趋势图
│   ├── 热门作品
│   └── 最近订单
│
├── 作品管理 (Designs)
│   ├── 作品列表
│   ├── 创建作品
│   ├── 编辑作品
│   ├── 发布/下架
│   └── 作品详情
│
├── 设计器 (Designer) ✨
│   ├── 产品选择
│   ├── 图片上传/选择
│   ├── 在线设计编辑
│   ├── 文字添加
│   ├── 滤镜效果
│   ├── 预览和保存
│   └── 一键发布
│
├── 订单管理 (Orders)
│   ├── 订单列表
│   ├── 订单详情
│   ├── 订单筛选
│   └── 导出订单
│
├── 收益中心 (Revenue)
│   ├── 收益统计
│   ├── 提现记录
│   ├── 收益明细
│   └── 结算设置
│
├── 素材库 (Images) ✨
│   ├── 图片列表（瀑布流）
│   ├── 上传图片（拖拽/批量）
│   ├── 图片编辑
│   │   ├── 裁剪
│   │   ├── 旋转
│   │   ├── 调整大小
│   │   ├── 滤镜
│   │   └── 去背景
│   ├── AI 功能
│   │   ├── 自动标签
│   │   ├── 智能描述
│   │   ├── 相似图片搜索
│   │   └── 图片增强
│   ├── 图片分类管理
│   └── 图片搜索（文字/图片）
│
└── 设置中心 (Settings)
    ├── 个人资料
    ├── 店铺设置
    ├── 支付设置
    └── API 密钥
```

### 3.2 功能详细说明

#### 3.2.1 仪表盘 (Dashboard)


#### 3.2.7 设计器 (Designer) ✨

**页面路径**: `/designer`

**功能点**:
- 🎨 产品选择: 从 SDS 产品库选择要设计的产品
- 🖼️ 图片管理: 上传/选择素材图片
- ✏️ 在线编辑: 拖拽、缩放、旋转图片
- 📝 文字工具: 添加文字、选择字体、调整样式
- 🎭 滤镜效果: 应用各种滤镜和特效
- 👁️ 实时预览: 3D 预览产品效果
- 💾 保存设计: 保存设计数据到数据库
- 🚀 一键发布: 直接发布到 Shoplazza

**核心组件**:
```
DesignerCanvas (设计画布)
├── ProductPreview (产品预览)
│   ├── 3D 旋转视图
│   ├── 多角度展示
│   └── 实时渲染
│
├── ToolBar (工具栏)
│   ├── 选择工具
│   ├── 文字工具
│   ├── 图片工具
│   ├── 形状工具
│   └── 滤镜工具
│
├── LayerPanel (图层面板)
│   ├── 图层列表
│   ├── 图层顺序
│   ├── 显示/隐藏
│   └── 锁定/解锁
│
├── PropertyPanel (属性面板)
│   ├── 位置和大小
│   ├── 旋转和倾斜
│   ├── 透明度
│   └── 混合模式
│
└── ImageLibrary (素材库)
    ├── 我的上传
    ├── 平台素材
    ├── AI 推荐
    └── 搜索功能
```

**技术实现**:
```typescript
// 使用 Fabric.js 或 Konva.js 实现画布
import { fabric } from 'fabric';

class DesignerCanvas {
  canvas: fabric.Canvas;
  
  // 初始化画布
  init() {
    this.canvas = new fabric.Canvas('designer-canvas');
    this.setupEventListeners();
  }
  
  // 添加图片
  addImage(imageUrl: string) {
    fabric.Image.fromURL(imageUrl, (img) => {
      this.canvas.add(img);
    });
  }
  
  // 添加文字
  addText(text: string) {
    const textObj = new fabric.Text(text, {
      left: 100,
      top: 100,
      fontSize: 30
    });
    this.canvas.add(textObj);
  }
  
  // 导出设计
  exportDesign() {
    return {
      json: this.canvas.toJSON(),
      preview: this.canvas.toDataURL()
    };
  }
}
```

**集成服务**:
- **图片处理**: 调用 manidala-image Worker
- **产品数据**: 调用 SDS API
- **AI 功能**: Cloudflare AI (图片增强、去背景)

**页面路径**: `/dashboard`

**功能点**:
- 📊 数据卡片: 总收益、总销量、作品数、订单数
- 📈 收益趋势图: 近30天收益曲线

**图片处理功能详解**:

```typescript
// 图片编辑功能
interface ImageEditor {
  // 基础编辑
  crop(x, y, width, height): Promise<string>;
  rotate(degrees: number): Promise<string>;
  resize(width, height): Promise<string>;
  flip(direction: 'horizontal' | 'vertical'): Promise<string>;
  
  // 滤镜效果
  applyFilter(filter: FilterType): Promise<string>;
  adjustBrightness(value: number): Promise<string>;
  adjustContrast(value: number): Promise<string>;
  adjustSaturation(value: number): Promise<string>;
  
  // AI 功能
  removeBackground(): Promise<string>;
  enhanceQuality(): Promise<string>;
  generateTags(): Promise<string[]>;
  findSimilar(): Promise<Image[]>;
}

// 滤镜类型
type FilterType = 
  | 'grayscale'    // 灰度
  | 'sepia'        // 复古
  | 'blur'         // 模糊
  | 'sharpen'      // 锐化
  | 'vintage'      // 怀旧
  | 'polaroid'     // 宝丽来
  | 'kodachrome';  // 柯达色
```

**集成 Cloudflare AI**:
```typescript
// 去背景功能
async function removeBackground(imageUrl: string, env: Env) {
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  
  // 调用 Cloudflare AI
  const result = await env.AI.run(
    '@cf/meta/segment-anything',
    { image: blob }
  );
  
  return result.mask; // 返回去背景后的图片
}

// 图片增强
async function enhanceImage(imageUrl: string, env: Env) {
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  
  const result = await env.AI.run(
    '@cf/meta/image-enhancement',
    { image: blob }
  );
  
  return result.enhanced_image;
}

// 自动标签生成
async function generateImageTags(imageUrl: string, env: Env) {
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  
  // 使用 CLIP 模型
  const result = await env.AI.run(
    '@cf/meta/clip-vit-base-patch32',
    { image: blob }
  );
  
  return result.tags;
}
```

**开源图片编辑库推荐**:
```bash
# 1. Fabric.js - 画布操作
https://github.com/fabricjs/fabric.js
- 强大的画布操作
- 支持图层管理
- 丰富的交互功能

# 2. Konva.js - 2D 画布
https://github.com/konvajs/konva
- 高性能
- 易于使用
- 支持动画

# 3. Cropper.js - 图片裁剪
https://github.com/fengyuanchen/cropperjs
- 专业的裁剪工具
- 支持缩放旋转
- 移动端友好

# 4. FilePond - 文件上传
https://github.com/pqina/filepond
- 拖拽上传
- 图片预览
- 进度显示

# 5. Pintura - 图片编辑器（商业，有免费版）
https://pqina.nl/pintura/
- 完整的编辑功能
- 滤镜和特效
- 响应式设计
```

- 🔥 热门作品: Top 10 销量作品
- 📦 最近订单: 最新5条订单
- 🎯 快捷操作: 创建作品、查看收益、管理订单

**数据来源**:
- `designs` 表 - 作品统计
- `orders` 表 - 订单统计
- `revenue_records` 表 - 收益统计

#### 3.2.2 作品管理 (Designs)

**页面路径**: `/designs`

**功能点**:
- 📋 作品列表: 网格/列表视图切换
- ➕ 创建作品: 上传设计、选择产品、设置价格
- ✏️ 编辑作品: 修改设计、更新信息
- 🚀 发布管理: 发布到 Shoplazza、下架
- 🔍 搜索筛选: 按状态、分类、时间筛选
- 📊 作品详情: 销量、收益、评价

**子页面**:
- `/designs` - 列表页
- `/designs/create` - 创建页
- `/designs/:id` - 详情页
- `/designs/:id/edit` - 编辑页

**弹窗组件**:
- `DesignPreviewModal` - 作品预览
- `PublishModal` - 发布设置
- `DeleteConfirmModal` - 删除确认

#### 3.2.3 订单管理 (Orders)

**页面路径**: `/orders`

**功能点**:
- 📋 订单列表: 分页展示
- 🔍 订单搜索: 按订单号、客户名搜索
- 🏷️ 状态筛选: 待付款、已付款、生产中、已发货、已完成
- 📦 订单详情: 产品信息、物流信息、客户信息
- 📥 导出订单: Excel/CSV 格式

**子页面**:
- `/orders` - 列表页
- `/orders/:id` - 详情页

**弹窗组件**:
- `OrderDetailModal` - 订单详情
- `TrackingModal` - 物流追踪

#### 3.2.4 收益中心 (Revenue)

**页面路径**: `/revenue`

**功能点**:
- 💰 收益统计: 总收益、可提现、已提现
- 📊 收益图表: 月度收益趋势
- 💳 提现管理: 申请提现、提现记录
- 📝 收益明细: 每笔订单的收益详情
- ⚙️ 结算设置: 提现方式、账户信息

**子页面**:
- `/revenue` - 统计页
- `/revenue/withdraw` - 提现页
- `/revenue/records` - 明细页

**弹窗组件**:
- `WithdrawModal` - 提现申请
- `RevenueDetailModal` - 收益详情

#### 3.2.5 素材库 (Images)

**页面路径**: `/images`

**功能点**:
- 🖼️ 图片网格: 瀑布流展示
- ⬆️ 上传图片: 拖拽上传、批量上传
- 🏷️ 图片分类: 自定义分类标签
- 🔍 智能搜索: 文字搜索、图片搜索
- 📊 使用统计: 图片使用次数

**子页面**:
- `/images` - 列表页
- `/images/upload` - 上传页

**弹窗组件**:
- `ImagePreviewModal` - 图片预览
- `ImageEditModal` - 图片编辑
- `ImageUploadModal` - 上传弹窗

#### 3.2.6 设置中心 (Settings)

**页面路径**: `/settings`

**功能点**:
- 👤 个人资料: 头像、昵称、简介
- 🏪 店铺设置: 店铺名称、Logo、描述
- 💳 支付设置: 收款账户、税务信息
- 🔑 API 密钥: 生成、管理 API Key
- 🔔 通知设置: 邮件、短信通知

**子页面**:
- `/settings/profile` - 个人资料
- `/settings/shop` - 店铺设置
- `/settings/payment` - 支付设置
- `/settings/api-keys` - API 密钥

---

## 4. 目录结构

### 4.1 前端目录结构

```
creator-hub/
├── public/                          # 静态资源
│   ├── favicon.ico
│   └── logo.png
│
├── src/
│   ├── assets/                      # 资源文件
│   │   ├── images/                  # 图片资源
│   │   ├── icons/                   # 图标
│   │   └── styles/                  # 全局样式
│   │       ├── main.css             # 主样式
│   │       ├── variables.css        # CSS 变量
│   │       └── tailwind.css         # Tailwind 配置
│   │
│   ├── components/                  # 组件
│   │   ├── common/                  # 通用组件
│   │   │   ├── BaseButton.vue
│   │   │   ├── BaseModal.vue
│   │   │   ├── BaseTable.vue
│   │   │   ├── BasePagination.vue
│   │   │   ├── BaseChart.vue
│   │   │   ├── ImageUploader.vue
│   │   │   ├── ImageGrid.vue
│   │   │   └── StateContainer.vue
│   │   │
│   │   ├── layout/                  # 布局组件
│   │   │   ├── MainLayout.vue       # 主布局
│   │   │   ├── AppHeader.vue        # 顶部导航
│   │   │   ├── AppSidebar.vue       # 侧边栏
│   │   │   └── AppFooter.vue        # 页脚
│   │   │
│   │   └── business/                # 业务组件
│   │       ├── DesignCard.vue       # 作品卡片
│   │       ├── OrderCard.vue        # 订单卡片
│   │       ├── RevenueChart.vue     # 收益图表
│   │       ├── DesignEditor.vue     # 设计编辑器
│   │       └── ImagePicker.vue      # 图片选择器
│   │
│   ├── views/                       # 页面视图
│   │   ├── dashboard/               # 仪表盘
│   │   │   └── index.vue
│   │   │
│   │   ├── designs/                 # 作品管理
│   │   │   ├── index.vue            # 列表页
│   │   │   ├── create.vue           # 创建页
│   │   │   ├── [id].vue             # 详情页
│   │   │   └── [id]/edit.vue        # 编辑页
│   │   │
│   │   ├── orders/                  # 订单管理
│   │   │   ├── index.vue            # 列表页
│   │   │   └── [id].vue             # 详情页
│   │   │
│   │   ├── revenue/                 # 收益中心
│   │   │   ├── index.vue            # 统计页
│   │   │   ├── withdraw.vue         # 提现页
│   │   │   └── records.vue          # 明细页
│   │   │
│   │   ├── images/                  # 素材库
│   │   │   ├── index.vue            # 列表页
│   │   │   └── upload.vue           # 上传页
│   │   │
│   │   ├── settings/                # 设置中心
│   │   │   ├── index.vue            # 设置首页
│   │   │   ├── profile.vue          # 个人资料
│   │   │   ├── shop.vue             # 店铺设置
│   │   │   ├── payment.vue          # 支付设置
│   │   │   └── api-keys.vue         # API 密钥
│   │   │
│   │   ├── auth/                    # 认证页面
│   │   │   ├── login.vue            # 登录
│   │   │   ├── register.vue         # 注册
│   │   │   └── forgot-password.vue  # 忘记密码
│   │   │
│   │   └── not-found/               # 404 页面
│   │       └── index.vue
│   │
│   ├── stores/                      # Pinia 状态管理
│   │   ├── user.ts                  # 用户状态
│   │   ├── designs.ts               # 作品状态
│   │   ├── orders.ts                # 订单状态
│   │   ├── revenue.ts               # 收益状态
│   │   ├── images.ts                # 图片状态
│   │   └── settings.ts              # 设置状态
│   │
│   ├── services/                    # API 服务层
│   │   ├── api.ts                   # Axios 封装
│   │   ├── auth.ts                  # 认证服务
│   │   ├── designs.ts               # 作品服务
│   │   ├── orders.ts                # 订单服务
│   │   ├── revenue.ts               # 收益服务
│   │   ├── images.ts                # 图片服务
│   │   └── settings.ts              # 设置服务
│   │
│   ├── composables/                 # 组合式函数
│   │   ├── useAuth.ts               # 认证逻辑
│   │   ├── useDesigns.ts            # 作品逻辑
│   │   ├── useOrders.ts             # 订单逻辑
│   │   ├── useRevenue.ts            # 收益逻辑
│   │   ├── useImages.ts             # 图片逻辑
│   │   └── useUpload.ts             # 上传逻辑
│   │
│   ├── router/                      # 路由配置
│   │   ├── index.ts                 # 路由主文件
│   │   ├── guards.ts                # 路由守卫
│   │   └── routes.ts                # 路由定义
│   │
│   ├── types/                       # TypeScript 类型
│   │   ├── api.d.ts                 # API 类型
│   │   ├── design.d.ts              # 作品类型
│   │   ├── order.d.ts               # 订单类型
│   │   ├── revenue.d.ts             # 收益类型
│   │   ├── image.d.ts               # 图片类型
│   │   └── global.d.ts              # 全局类型
│   │
│   ├── utils/                       # 工具函数
│   │   ├── format.ts                # 格式化工具
│   │   ├── validate.ts              # 验证工具
│   │   ├── storage.ts               # 存储工具
│   │   └── constants.ts             # 常量定义
│   │
│   ├── App.vue                      # 根组件
│   └── main.ts                      # 入口文件
│
├── tests/                           # 测试文件
│   ├── unit/                        # 单元测试
│   └── e2e/                         # E2E 测试
│
├── .env.development                 # 开发环境变量
├── .env.production                  # 生产环境变量
├── .eslintrc.js                     # ESLint 配置
├── .prettierrc                      # Prettier 配置
├── index.html                       # HTML 模板
├── package.json                     # 依赖配置
├── tsconfig.json                    # TypeScript 配置
├── vite.config.ts                   # Vite 配置
└── vitest.config.ts                 # 测试配置
```

### 4.2 后端目录结构

```
workers/manidala-creator-hub/
├── src/
│   ├── index.js                     # Worker 入口
│   ├── routes/                      # 路由模块
│   │   ├── designs.js               # 作品路由
│   │   ├── orders.js                # 订单路由
│   │   ├── revenue.js               # 收益路由
│   │   ├── images.js                # 图片路由
│   │   └── settings.js              # 设置路由
│   │
│   ├── services/                    # 业务逻辑
│   │   ├── design-service.js        # 作品服务
│   │   ├── order-service.js         # 订单服务
│   │   ├── revenue-service.js       # 收益服务
│   │   └── image-service.js         # 图片服务
│   │
│   └── utils/                       # 工具函数
│       ├── db-helper.js             # 数据库助手
│       ├── validator.js             # 验证器
│       └── formatter.js             # 格式化器
│
├── wrangler.toml                    # Worker 配置
└── package.json                     # 依赖配置
```

---

## 5. API 接口设计

### 5.1 接口规范

**Base URL**: `https://manidala-creator-hub.soodooi2018.workers.dev`

**请求头**:
```
Authorization: Bearer {token}
Content-Type: application/json
```

**响应格式**:
```json
{
  "success": true,
  "code": 200,
  "message": "操作成功",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

### 5.2 作品管理接口

#### 获取作品列表
```
GET /api/designs
Query: page, limit, status, search, sortBy
Response: { designs: [], meta: {} }
```

#### 获取作品详情
```
GET /api/designs/:id
Response: { design: {} }
```

#### 创建作品
```
POST /api/designs
Body: { name, description, product_id, design_data, price }
Response: { design: {} }
```

#### 更新作品
```
PUT /api/designs/:id
Body: { name, description, price, status }
Response: { design: {} }
```

#### 删除作品
```
DELETE /api/designs/:id
Response: { success: true }
```

#### 发布作品到 Shoplazza
```
POST /api/designs/:id/publish
Body: { shop_id, publish_settings }
Response: { external_id, publish_url }
```

### 5.3 订单管理接口

#### 获取订单列表
```
GET /api/orders
Query: page, limit, status, search, date_from, date_to
Response: { orders: [], meta: {} }
```

#### 获取订单详情
```
GET /api/orders/:id
Response: { order: {} }
```

#### 导出订单
```
GET /api/orders/export
Query: format (csv/excel), filters
Response: File Download
```

### 5.4 收益管理接口

#### 获取收益统计
```
GET /api/revenue/stats
Query: date_from, date_to
Response: { total, available, withdrawn, pending }
```

#### 获取收益明细
```
GET /api/revenue/records
Query: page, limit, type
Response: { records: [], meta: {} }
```

#### 申请提现
```
POST /api/revenue/withdraw
Body: { amount, payment_method, account_info }
Response: { withdraw_id, status }
```

#### 获取提现记录
```
GET /api/revenue/withdrawals
Query: page, limit, status
Response: { withdrawals: [], meta: {} }
```

### 5.5 素材管理接口

#### 获取图片列表
```
GET /api/images
Query: page, limit, category, search
Response: { images: [], meta: {} }
```

#### 上传图片
```
POST /api/images/upload
Body: FormData (file, category, tags)
Response: { image: {} }
```

#### 删除图片
```
DELETE /api/images/:id
Response: { success: true }
```

### 5.6 设置管理接口

#### 获取用户资料
```
GET /api/settings/profile
Response: { profile: {} }
```

#### 更新用户资料
```
PUT /api/settings/profile
Body: { name, avatar, bio }
Response: { profile: {} }
```

#### 获取 API 密钥
```
GET /api/settings/api-keys
Response: { keys: [] }
```

#### 生成 API 密钥
```
POST /api/settings/api-keys
Body: { name, permissions }
Response: { key: {} }
```

---

## 6. 数据库设计

### 6.1 核心表结构

#### designs 表（作品表）
```sql
CREATE TABLE designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,              -- 创作者ID
  factory_code TEXT DEFAULT 'sds',         -- 工厂代码
  product_id INTEGER,                      -- 产品ID
  external_id TEXT,                        -- Shoplazza 产品ID
  name TEXT NOT NULL,                      -- 作品名称
  description TEXT,                        -- 作品描述
  design_data TEXT,                        -- 设计数据(JSON)
  preview_image TEXT,                      -- 预览图
  thumbnail TEXT,                          -- 缩略图
  price REAL,                              -- 售价
  cost REAL,                               -- 成本
  currency TEXT DEFAULT 'USD',             -- 货币
  status INTEGER DEFAULT 0,                -- 状态: 0草稿 1已发布 2已下架
  sales_count INTEGER DEFAULT 0,           -- 销量
  views_count INTEGER DEFAULT 0,           -- 浏览量
  revenue REAL DEFAULT 0,                  -- 总收益
  published_at TEXT,                       -- 发布时间
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_designs_artist ON designs(artist_id);
CREATE INDEX idx_designs_status ON designs(status);
CREATE INDEX idx_designs_sales ON designs(sales_count DESC);
```

#### orders 表（订单表）
```sql
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT UNIQUE NOT NULL,           -- 订单号
  artist_id INTEGER NOT NULL,              -- 创作者ID
  design_id INTEGER NOT NULL,              -- 作品ID
  customer_name TEXT,                      -- 客户名称
  customer_email TEXT,                     -- 客户邮箱
  product_name TEXT,                       -- 产品名称
  quantity INTEGER DEFAULT 1,              -- 数量
  unit_price REAL,                         -- 单价
  total_amount REAL,                       -- 总金额
  artist_revenue REAL,                     -- 创作者收益
  status TEXT DEFAULT 'pending',           -- 状态
  payment_status TEXT DEFAULT 'unpaid',    -- 支付状态
  shipping_status TEXT DEFAULT 'pending',  -- 物流状态
  tracking_number TEXT,                    -- 物流单号
  external_order_id TEXT,                  -- 外部订单ID
  order_date TEXT,                         -- 下单时间
  paid_at TEXT,                            -- 支付时间
  shipped_at TEXT,                         -- 发货时间
  completed_at TEXT,                       -- 完成时间
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_artist ON orders(artist_id);
CREATE INDEX idx_orders_design ON orders(design_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_date ON orders(order_date DESC);
```

#### revenue_records 表（收益记录表）
```sql
CREATE TABLE revenue_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,              -- 创作者ID
  order_id INTEGER,                        -- 订单ID
  type TEXT NOT NULL,                      -- 类型: sale/refund/withdraw
  amount REAL NOT NULL,                    -- 金额
  currency TEXT DEFAULT 'USD',             -- 货币
  status TEXT DEFAULT 'pending',           -- 状态: pending/completed/failed
  description TEXT,                        -- 描述
  metadata TEXT,                           -- 元数据(JSON)
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_revenue_artist ON revenue_records(artist_id);
CREATE INDEX idx_revenue
_type ON revenue_records(type);
CREATE INDEX idx_revenue_date ON revenue_records(created_at DESC);
```

#### artist_profiles 表（创作者资料表）
```sql
CREATE TABLE artist_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,         -- 用户ID
  display_name TEXT,                       -- 显示名称
  avatar TEXT,                             -- 头像URL
  bio TEXT,                                -- 个人简介
  shop_name TEXT,                          -- 店铺名称
  shop_logo TEXT,                          -- 店铺Logo
  shop_description TEXT,                   -- 店铺描述
  payment_method TEXT,                     -- 收款方式
  payment_account TEXT,                    -- 收款账户
  total_revenue REAL DEFAULT 0,            -- 总收益
  available_balance REAL DEFAULT 0,        -- 可用余额
  withdrawn_amount REAL DEFAULT 0,         -- 已提现金额
  total_sales INTEGER DEFAULT 0,           -- 总销量
  total_designs INTEGER DEFAULT 0,         -- 作品总数
  status TEXT DEFAULT 'active',            -- 状态
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_artist_user ON artist_profiles(user_id);
```

#### withdrawal_requests 表（提现申请表）
```sql
CREATE TABLE withdrawal_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,              -- 创作者ID
  amount REAL NOT NULL,                    -- 提现金额
  currency TEXT DEFAULT 'USD',             -- 货币
  payment_method TEXT,                     -- 支付方式
  account_info TEXT,                       -- 账户信息(加密)
  status TEXT DEFAULT 'pending',           -- 状态: pending/processing/completed/rejected
  reject_reason TEXT,                      -- 拒绝原因
  processed_by INTEGER,                    -- 处理人ID
  processed_at TEXT,                       -- 处理时间
  transaction_id TEXT,                     -- 交易ID
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_withdrawal_artist ON withdrawal_requests(artist_id);
CREATE INDEX idx_withdrawal_status ON withdrawal_requests(status);
```

---

## 7. 开发计划

### 7.1 项目管理要求

作为项目经理，我对本项目有以下要求：

#### 📋 开发原则
1. **代码质量优先**: 所有代码必须通过 ESLint 和 TypeScript 检查
2. **组件化开发**: 遵循单一职责原则，组件粒度适中
3. **类型安全**: 充分利用 TypeScript 类型系统
4. **性能优化**: 注意懒加载、虚拟滚动等性能优化手段
5. **用户体验**: 加载状态、错误提示、空状态处理完善

#### 🔄 开发流程
1. **需求评审** → 确认功能需求和技术方案
2. **设计评审** → 确认 UI/UX 设计和交互逻辑
3. **开发实现** → 按模块进行开发
4. **代码审查** → 提交 PR 进行 Code Review
5. **测试验收** → 单元测试 + 集成测试
6. **部署上线** → 灰度发布 → 全量发布

#### 📊 进度管理
- 每日站会：同步进度和问题
- 每周周报：总结本周完成情况
- 里程碑检查：关键节点进行评审

### 7.2 开发阶段规划

#### Phase 1: 基础架构搭建（Week 1）

**目标**: 完成项目初始化和基础架构

**任务清单**:
- [ ] 初始化前端项目（Vue 3 + Vite + TypeScript）
- [ ] 配置 ESLint、Prettier、Tailwind CSS
- [ ] 搭建路由系统（Vue Router）
- [ ] 配置状态管理（Pinia）
- [ ] 封装 Axios HTTP 客户端
- [ ] 创建通用组件库（Button、Modal、Table 等）
- [ ] 实现主布局（Header、Sidebar、Footer）
- [ ] 配置环境变量和构建脚本
- [ ] 初始化后端 Worker 项目
- [ ] 配置 D1 数据库绑定

**验收标准**:
- ✅ 项目可正常启动和构建
- ✅ 路由跳转正常
- ✅ 通用组件可复用
- ✅ API 请求可正常发送

#### Phase 2: 认证系统（Week 1-2）

**目标**: 实现用户认证和权限管理

**任务清单**:
- [ ] 实现登录页面
- [ ] 实现注册页面
- [ ] 实现忘记密码功能
- [ ] 后端实现 JWT 认证
- [ ] 实现路由守卫
- [ ] 实现权限控制
- [ ] 实现用户信息管理

**验收标准**:
- ✅ 用户可正常登录/注册
- ✅ Token 自动刷新
- ✅ 未登录自动跳转登录页
- ✅ 权限控制生效

#### Phase 3: 仪表盘开发（Week 2）

**目标**: 实现数据概览和统计图表

**任务清单**:
- [ ] 设计仪表盘布局
- [ ] 实现数据卡片组件
- [ ] 集成 ECharts 图表库
- [ ] 实现收益趋势图
- [ ] 实现热门作品展示
- [ ] 实现最近订单列表
- [ ] 后端实现统计 API

**验收标准**:
- ✅ 数据卡片显示正确
- ✅ 图表渲染正常
- ✅ 数据实时更新

#### Phase 4: 作品管理模块（Week 3）

**目标**: 完成作品的 CRUD 和发布功能

**任务清单**:
- [ ] 实现作品列表页（网格/列表视图）
- [ ] 实现作品创建页
- [ ] 实现作品编辑页
- [ ] 实现作品详情页
- [ ] 实现作品预览功能
- [ ] 实现作品发布到 Shoplazza
- [ ] 实现作品搜索和筛选
- [ ] 后端实现作品 CRUD API
- [ ] 后端实现 Shoplazza 集成

**验收标准**:
- ✅ 作品可正常创建/编辑/删除
- ✅ 作品可发布到 Shoplazza
- ✅ 搜索筛选功能正常
- ✅ 预览功能正常

#### Phase 5: 订单管理模块（Week 4）

**目标**: 实现订单查看和管理功能

**任务清单**:
- [ ] 实现订单列表页
- [ ] 实现订单详情页
- [ ] 实现订单搜索和筛选
- [ ] 实现订单状态更新
- [ ] 实现物流追踪
- [ ] 实现订单导出功能
- [ ] 后端实现订单查询 API
- [ ] 后端实现订单同步逻辑

**验收标准**:
- ✅ 订单列表显示正确
- ✅ 订单详情完整
- ✅ 筛选功能正常
- ✅ 导出功能正常

#### Phase 6: 收益中心模块（Week 5）

**目标**: 实现收益统计和提现功能

**任务清单**:
- [ ] 实现收益统计页
- [ ] 实现收益趋势图
- [ ] 实现收益明细列表
- [ ] 实现提现申请功能
- [ ] 实现提现记录查询
- [ ] 实现结算设置
- [ ] 后端实现收益计算逻辑
- [ ] 后端实现提现审核流程

**验收标准**:
- ✅ 收益统计准确
- ✅ 图表显示正确
- ✅ 提现流程完整
- ✅ 明细记录完整

#### Phase 7: 素材库模块（Week 6）

**目标**: 实现图片上传和管理功能

**任务清单**:
- [ ] 实现图片列表页（瀑布流）
- [ ] 实现图片上传功能（拖拽上传）
- [ ] 实现图片预览功能
- [ ] 实现图片分类管理
- [ ] 实现图片搜索功能
- [ ] 实现图片批量操作
- [ ] 后端实现图片上传到 R2
- [ ] 后端实现图片 AI 标签生成

**验收标准**:
- ✅ 图片可正常上传
- ✅ 瀑布流布局正常
- ✅ 搜索功能正常
- ✅ AI 标签生成正常

#### Phase 8: 设置中心模块（Week 7）

**目标**: 实现个人和店铺设置功能

**任务清单**:
- [ ] 实现个人资料页
- [ ] 实现店铺设置页
- [ ] 实现支付设置页
- [ ] 实现 API 密钥管理
- [ ] 实现通知设置
- [ ] 后端实现设置更新 API
- [ ] 后端实现 API Key 生成和管理

**验收标准**:
- ✅ 资料可正常更新
- ✅ 店铺信息可修改
- ✅ API Key 可生成和撤销
- ✅ 通知设置生效

#### Phase 9: 测试和优化（Week 8）

**目标**: 完成测试和性能优化

**任务清单**:
- [ ] 编写单元测试（覆盖率 > 80%）
- [ ] 编写集成测试
- [ ] 性能优化（懒加载、代码分割）
- [ ] SEO 优化
- [ ] 无障碍优化
- [ ] 浏览器兼容性测试
- [ ] 移动端适配
- [ ] 安全性审查

**验收标准**:
- ✅ 测试覆盖率达标
- ✅ 性能指标达标
- ✅ 无严重 Bug
- ✅ 移动端体验良好

#### Phase 10: 部署上线（Week 8）

**目标**: 完成生产环境部署

**任务清单**:
- [ ] 配置生产环境变量
- [ ] 前端部署到 Cloudflare Pages
- [ ] 后端部署到 Cloudflare Workers
- [ ] 配置自定义域名
- [ ] 配置 CDN 加速
- [ ] 配置监控告警
- [ ] 编写部署文档
- [ ] 编写用户手册

**验收标准**:
- ✅ 生产环境可正常访问
- ✅ 域名解析正常
- ✅ 监控告警配置完成
- ✅ 文档完整

### 7.3 里程碑时间表

| 里程碑 | 时间节点 | 交付物 | 负责人 |
|--------|----------|--------|--------|
| M1: 基础架构完成 | Week 1 | 项目框架、通用组件 | 前端团队 |
| M2: 认证系统完成 | Week 2 | 登录注册、权限控制 | 全栈团队 |
| M3: 核心功能完成 | Week 5 | 作品、订单、收益模块 | 全栈团队 |
| M4: 辅助功能完成 | Week 7 | 素材库、设置中心 | 全栈团队 |
| M5: 测试优化完成 | Week 8 | 测试报告、优化方案 | 测试团队 |
| M6: 正式上线 | Week 8 | 生产环境、文档 | 运维团队 |

---

## 8. 技术规范

### 8.1 代码规范

#### 命名规范
```typescript
// 组件命名：PascalCase
const DesignCard = defineComponent({ ... })

// 函数命名：camelCase
function fetchDesigns() { ... }

// 常量命名：UPPER_SNAKE_CASE
const API_BASE_URL = 'https://api.example.com'

// 类型命名：PascalCase
interface DesignQuery { ... }
type DesignStatus = 'draft' | 'published'
```

#### 文件命名
```
组件文件：PascalCase.vue (DesignCard.vue)
工具文件：kebab-case.ts (format-date.ts)
类型文件：kebab-case.d.ts (design.d.ts)
```

#### 注释规范
```typescript
/**
 * 获取作品列表
 * @param query - 查询参数
 * @returns 作品列表和分页信息
 */
async function fetchDesigns(query: DesignQuery): Promise<DesignListResponse> {
  // 实现逻辑
}
```

### 8.2 Git 规范

#### 分支策略
```
main          - 生产环境分支
develop       - 开发环境分支
feature/*     - 功能分支
bugfix/*      - Bug 修复分支
hotfix/*      - 紧急修复分支
```

#### Commit 规范
```
feat: 新功能
fix: Bug 修复
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建/工具相关

示例：
feat: 实现作品列表页面
fix: 修复订单状态更新问题
docs: 更新 API 文档
```

### 8.3 API 规范

#### 请求规范
```typescript
// GET 请求
GET /api/designs?page=1&limit=20&status=published

// POST 请求
POST /api/designs
Content-Type: application/json
{
  "name": "My Design",
  "product_id": 123
}

// PUT 请求
PUT /api/designs/456
Content-Type: application/json
{
  "name": "Updated Name"
}

// DELETE 请求
DELETE /api/designs/456
```

#### 响应规范
```typescript
// 成功响应
{
  "success": true,
  "code": 200,
  "message": "操作成功",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}

// 错误响应
{
  "success": false,
  "code": 400,
  "message": "参数错误",
  "errors": [
    {
      "field": "name",
      "message": "名称不能为空"
    }
  ]
}
```

### 8.4 测试规范

#### 单元测试
```typescript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DesignCard from '@/components/DesignCard.vue'

describe('DesignCard', () => {
  it('renders design name correctly', () => {
    const wrapper = mount(DesignCard, {
      props: {
        design: {
          id: 1,
          name: 'Test Design'
        }
      }
    })
    expect(wrapper.text()).toContain('Test Design')
  })
})
```

#### 集成测试
```typescript
import { describe, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDesignsStore } from '@/stores/designs'

describe('Designs Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('fetches designs successfully', async () => {
    const store = useDesignsStore()
    await store.fetchDesigns()
    expect(store.designs.length).toBeGreaterThan(0)
  })
})
```

---

## 9. 部署说明

### 9.1 前端部署（Cloudflare Pages）

```bash
# 构建生产版本
npm run build

# 部署到 Cloudflare Pages
npx wrangler pages deploy dist --project-name=manidala-creator-hub
```

### 9.2 后端部署（Cloudflare Workers）

```bash
# 部署 Worker
cd workers/manidala-creator-hub
npx wrangler deploy
```

### 9.3 环境变量配置

#### 开发环境 (.env.development)
```env
VITE_API_BASE_URL=http://localhost:8787
VITE_SKIP_AUTH=true
VITE_ENABLE_MOCK=true
```

#### 生产环境 (.env.production)
```env
VITE_API_BASE_URL=https://manidala-creator-hub.soodooi2018.workers.dev
VITE_SKIP_AUTH=false
VITE_ENABLE_MOCK=false
```

### 9.4 监控和日志

- **性能监控**: Cloudflare Analytics
- **错误追踪**: Sentry
- **日志查看**: Cloudflare Workers Logs

---

## 附录

### A. 相关链接

- [项目仓库](https://github.com/your-org/manidala)
- [设计稿](https://figma.com/...)
- [API 文档](https://docs.manidala.com)
- [Cloudflare Dashboard](https://dash.cloudflare.com)

### B. 团队联系方式

| 角色 | 姓名 | 邮箱 |
|------|------|------|
| 项目经理 | Kilo Code | pm@manidala.com |
| 前端负责人 | - | frontend@manidala.com |
| 后端负责人 | - | backend@manidala.com |
| 测试负责人 | - | qa@manidala.com |

### C. 常见问题

**Q: 如何本地调试 Worker？**
```bash
cd workers/manidala-creator-hub
npx wrangler dev
```

**Q: 如何查看 D1 数据库？**
```bash
npx wrangler d1 execute manidala-db --command="SELECT * FROM designs LIMIT 10"
```

**Q: 如何重置开发环境？**
```bash
rm -rf node_modules
npm install
npm run dev
```

---

**文档版本**: 1.0  
**最后更新**: 2026-01-17  
**维护人**: Kilo Code