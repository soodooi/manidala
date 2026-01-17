# ManiDala Frontend

> ManiDala 前端展示系统 - 面向用户的公开网站

## 技术栈

- **框架**: Vue 3.4 + TypeScript 5.3
- **构建工具**: Vite 5.1
- **状态管理**: Pinia 2.1
- **路由**: Vue Router 4.3
- **样式**: TailwindCSS 3.4
- **动画**: GSAP + @vueuse/motion
- **HTTP客户端**: Axios 1.6

## 项目结构

```
manidala-front/
├── public/                     # 静态资源
├── src/
│   ├── assets/                 # 资源文件
│   │   └── styles/             # 全局样式
│   ├── components/             # 组件
│   │   ├── common/             # 公共组件
│   │   │   ├── BaseCard.vue    # 基础卡片
│   │   │   ├── LoadingSpinner.vue  # 加载动画
│   │   │   └── ImageMasonry.vue    # 图片瀑布流
│   │   ├── layout/             # 布局组件
│   │   │   ├── AppHeader.vue   # 导航栏
│   │   │   └── AppFooter.vue   # 页脚
│   │   ├── home/               # 首页组件
│   │   │   ├── HeroBanner.vue  # 首页横幅
│   │   │   └── ProductShowcase.vue  # 产品展示
│   │   └── designer/           # 设计器组件
│   │       └── DesignerCanvas.vue   # 设计画布
│   ├── composables/            # 组合式函数
│   ├── views/                  # 页面视图
│   │   ├── home/               # 首页
│   │   ├── designer/           # 设计器
│   │   ├── products/           # 产品页面
│   │   ├── designs/            # 成品页面
│   │   ├── images/             # 图片页面
│   │   └── not-found/          # 404页面
│   ├── stores/                 # Pinia 状态管理
│   ├── services/               # API 服务层
│   ├── router/                 # 路由配置
│   ├── utils/                  # 工具函数
│   ├── types/                  # TypeScript 类型
│   ├── App.vue                 # 根组件
│   └── main.ts                 # 入口文件
├── .env                        # 环境变量
├── index.html                  # HTML 模板
├── vite.config.ts              # Vite 配置
├── tailwind.config.js          # TailwindCSS 配置
├── tsconfig.json               # TypeScript 配置
└── package.json                # 依赖配置
```

## 核心页面

| 页面 | 路径 | 功能描述 |
|------|------|----------|
| 首页 | `/` | 产品展示、成品展示、图片瀑布流 |
| 设计器 | `/designer` | 产品选择、图片选择、设计画布 |
| 产品列表 | `/products` | 产品浏览和筛选 |
| 产品详情 | `/products/:id` | 产品详细信息 |
| 成品列表 | `/designs` | 设计师作品浏览 |
| 成品详情 | `/designs/:id` | 成品详细信息 |
| 图片灵感 | `/images` | 图片瀑布流展示 |

## 安装和运行

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 代码检查
npm run lint

# 代码格式化
npm run format
```

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| VITE_API_BASE_URL | API 基础地址 | https://manidala-api.manidala.com |
| VITE_R2_IMAGE_URL | 图片 CDN 地址 | https://images.manidala.com |
| VITE_RECOMMENDATION_API | 推荐 API 地址 | https://rec.manidala.com |
| VITE_SESSION_ID | 会话 ID | session_default |

## API 接口

### 产品接口
- `GET /api/products` - 获取产品列表
- `GET /api/products/:id` - 获取单个产品
- `GET /api/products/recommended` - 获取推荐产品

### 成品接口
- `GET /api/designs` - 获取成品列表
- `GET /api/designs/:id` - 获取单个成品
- `GET /api/designs/trending` - 获取热门成品

### 图片接口
- `GET /api/images` - 获取图片列表
- `GET /api/images/search` - 搜索图片
- `GET /api/images/trending` - 获取热门图片

## 推荐系统

支持基于用户行为的个性化推荐：
- 个性化推荐 (40%)
- 热门推荐 (30%)
- 相似推荐 (20%)
- 探索发现 (10%)

## 部署

项目支持 Cloudflare Pages 部署：

```bash
# 构建并部署到 Cloudflare Pages
npm run build
# 将 dist 目录内容部署到 Cloudflare Pages
```

## 许可证

MIT License
