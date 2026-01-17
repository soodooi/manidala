# ManiDala Creator Hub - 创作者中心

创作者中心是 ManiDala POD 平台的核心应用，为艺术家提供作品管理、收益追踪和推广工具。

## 🚀 快速开始

### 前置要求

- Node.js 18+
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 📁 项目结构

```
creator-hub/
├── src/
│   ├── assets/          # 静态资源
│   │   └── styles/      # 全局样式
│   ├── components/      # 可复用组件
│   ├── router/          # 路由配置
│   ├── services/        # API 服务
│   ├── stores/          # Pinia 状态管理
│   ├── types/           # TypeScript 类型定义
│   ├── views/           # 页面组件
│   ├── App.vue          # 根组件
│   ├── main.ts          # 应用入口
│   └── env.d.ts         # 环境变量类型
├── public/              # 公共静态文件
├── index.html           # HTML 模板
├── package.json         # 项目配置
├── tsconfig.json        # TypeScript 配置
├── vite.config.ts       # Vite 配置
└── tailwind.config.js   # TailwindCSS 配置
```

## 🎯 核心功能

### 已实现功能

- ✅ 用户认证（登录/注册）
- ✅ 仪表盘（数据概览）
- ✅ 路由配置和导航
- ✅ API 服务封装
- ✅ TypeScript 类型定义
- ✅ TailwindCSS 样式系统

### 开发中功能

- 🚧 作品管理（Arts）
- 🚧 素材库（Images）
- 🚧 收益管理（Revenue）
- 🚧 推广链接（Affiliate）
- 🚧 个人资料（Profile）

### 计划功能

- 📋 作品编辑器（Fabric.js）
- 📋 AI 图像处理
- 📋 数据可视化（ECharts）
- 📋 文件上传（FilePond）
- 📋 多语言支持

## 🛠️ 技术栈

- **框架**: Vue 3 + TypeScript
- **构建工具**: Vite
- **路由**: Vue Router 4
- **状态管理**: Pinia
- **样式**: TailwindCSS
- **HTTP 客户端**: Axios
- **图表**: ECharts
- **画布编辑**: Fabric.js
- **文件上传**: FilePond

## 🔧 开发指南

### 环境变量

创建 `.env.development` 文件：

```env
VITE_API_URL=http://localhost:8787/api
```

### 开发模式登录

在开发模式下，可以使用任意邮箱和密码登录（自动模拟认证）。

### API 代理配置

Vite 已配置代理，所有 `/api` 请求会转发到 `http://localhost:8787`。

### 添加新页面

1. 在 `src/views/` 创建 Vue 组件
2. 在 `src/router/index.ts` 添加路由配置
3. 在导航菜单中添加链接

### 添加新 API

1. 在 `src/types/index.ts` 定义类型
2. 在 `src/services/api.ts` 添加 API 方法
3. 在组件中调用 API

## 📊 数据模型

### Arts (艺术作品)

```typescript
interface Art {
  id: string
  artist_id: string
  title_en: string
  title_zh: string
  description_en: string
  description_zh: string
  tags_en: string[]
  tags_zh: string[]
  image_url: string
  thumbnail_url: string
  quality_score: number
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  views: number
  likes: number
  sales: number
  created_at: string
  updated_at: string
}
```

### Revenue (收益记录)

```typescript
interface RevenueRecord {
  id: string
  artist_id: string
  type: 'sale' | 'affiliate'
  amount: number
  currency: string
  art_id?: string
  order_id?: string
  affiliate_link_id?: string
  status: 'pending' | 'completed' | 'failed'
  created_at: string
}
```

## 🎨 设计系统

### 颜色

- Primary: `#0ea5e9` (天蓝色)
- Success: `#10b981` (绿色)
- Warning: `#f59e0b` (橙色)
- Error: `#ef4444` (红色)

### 组件类

- `.btn` - 按钮基础样式
- `.btn-primary` - 主要按钮
- `.btn-secondary` - 次要按钮
- `.card` - 卡片容器
- `.input` - 输入框

## 📝 开发计划

### Week 1: 基础架构 ✅
- [x] 项目初始化
- [x] 路由配置
- [x] API 服务
- [x] 类型定义
- [x] 基础页面

### Week 2: 仪表盘 🚧
- [x] 数据卡片
- [ ] 图表集成
- [ ] 实时数据
- [ ] 响应式布局

### Week 3-4: 作品管理
- [ ] 作品列表
- [ ] 作品详情
- [ ] 作品编辑器
- [ ] AI 处理

### Week 5: 收益系统
- [ ] 收益统计
- [ ] 提现管理
- [ ] 交易记录

### Week 6: 素材库
- [ ] 图片上传
- [ ] 图片管理
- [ ] 图片转作品

### Week 7: 完善功能
- [ ] 推广链接
- [ ] 个人资料
- [ ] 设置页面

### Week 8: 测试上线
- [ ] 单元测试
- [ ] 集成测试
- [ ] 性能优化
- [ ] 部署上线

## 🔗 相关文档

- [产品需求文档 (PRD)](../workers/manidala-creator-hub/PRD-CREATOR-HUB.md)
- [技术规范文档 (TSD)](../workers/manidala-creator-hub/TSD-CREATOR-HUB.md)
- [Arts 定义](../workers/manidala-creator-hub/ARTS-DEFINITION.md)
- [快速开始指南](../workers/manidala-creator-hub/QUICK-START.md)

## 📞 支持

如有问题，请查看文档或联系开发团队。

---

**ManiDala Creator Hub** - 让创作更简单，让收益更透明
