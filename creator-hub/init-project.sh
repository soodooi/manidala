#!/bin/bash

# ManiDala Creator Hub - 项目初始化脚本
# 使用方法: bash init-project.sh

echo "🚀 开始初始化 ManiDala Creator Hub 项目..."

# 1. 创建 Vue 3 + TypeScript 项目
echo "📦 创建 Vue 3 项目..."
npm create vite@latest . -- --template vue-ts

# 2. 安装核心依赖
echo "📦 安装核心依赖..."
npm install

# 3. 安装路由和状态管理
echo "📦 安装 Vue Router 和 Pinia..."
npm install vue-router@4 pinia

# 4. 安装 UI 框架
echo "📦 安装 TailwindCSS..."
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p

# 5. 安装设计器相关
echo "📦 安装 Fabric.js..."
npm install fabric

# 6. 安装图表库
echo "📦 安装 ECharts..."
npm install echarts vue-echarts

# 7. 安装文件上传
echo "📦 安装 FilePond..."
npm install filepond vue-filepond filepond-plugin-image-preview

# 8. 安装 HTTP 客户端
echo "📦 安装 Axios..."
npm install axios

# 9. 安装工具库
echo "📦 安装工具库..."
npm install dayjs lodash-es

# 10. 安装开发工具
echo "📦 安装开发工具..."
npm install -D @types/node @types/lodash-es
npm install -D eslint@8 prettier@3
npm install -D @typescript-eslint/parser @typescript-eslint/eslint-plugin
npm install -D vitest @vue/test-utils

echo "✅ 项目初始化完成！"
echo ""
echo "📝 下一步:"
echo "1. 运行 npm run dev 启动开发服务器"
echo "2. 访问 http://localhost:5173"
echo ""