# ManiDala Admin 后台管理前端

> **版本**: 2.1 | **状态**: 开发中 | **日期**: 2026-01-14
> **技术栈**: Vue 3 + TypeScript + Vite + Pinia + TailwindCSS

---

## 快速开始

```bash
cd admin
npm install
npm run dev        # 开发模式
npm run build      # 构建生产
npm run test       # 运行测试
npm run test:run   # 单次运行测试
```

---

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_API_BASE_URL` | API 地址 | `/api` |
| `VITE_SKIP_AUTH` | 跳过认证 | `false` |
| `VITE_ENABLE_MOCK` | 启用 Mock | `false` |
| `VITE_API_TIMEOUT` | 请求超时(ms) | `30000` |

---

## 项目结构

```
admin/
├── src/
│   ├── components/         # 组件
│   │   ├── common/         # 通用组件
│   │   └── layout/         # 布局组件
│   ├── views/              # 页面视图
│   ├── stores/             # Pinia 状态管理
│   ├── services/           # API 服务层
│   ├── router/             # 路由配置
│   └── types/              # TypeScript 类型
├── tests/                  # 单元测试
├── docs/                   # 技术文档
└── package.json
```

---

## 文档

详细技术文档请查看: [docs/README.md](./docs/README.md)

---

*最后更新: 2026-01-14*
