# ManiDala 图片系统

AI 驱动的图片处理工具集，用于 POD (Print on Demand) 产品设计。

## 功能列表

| 功能 | 文件 | 说明 |
|------|------|------|
| 图生图 | `image-to-image.html` | 基于参考图片生成新风格图片 |
| 两图融合 | `image-blend.html` | 主图内容 + 风格图风格 = 新图片 |
| 去背景 | `remove-bg.html` | 一键移除背景，生成透明 PNG |
| 测试页面 | `test-generate.html` | 图生图功能测试 |
| 系统首页 | `index.html` | 完整功能入口（上传、搜索、标签等） |

## API 端点

后端: `https://manidala-image.soodooi2018.workers.dev`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/images/generate` | POST | 图生图/文生图 |
| `/api/images/blend` | POST | 两图融合 |
| `/api/images/remove-bg` | POST | 去背景 |
| `/api/images/presets` | GET | 获取预设列表 |

## 技术栈

- Cloudflare Workers AI (`stable-diffusion-v1-5-img2img`)
- Cloudflare AI LLaVA (风格分析)
- Replicate API (`lucataco/remove-bg`)

## 参数说明

### 图生图 (image-to-image)
- `strength`: 转换强度，默认 0.65 (0.2-0.9)
- `style/color/mood/product`: 预设选项
- `prompt`: 自定义提示词

### 两图融合 (image-blend)
- `main_image`: 主图（内容来源）
- `style_image`: 风格图（风格来源）
- `strength`: 风格强度，默认 0.6
- `custom_style`: 可编辑的风格描述

### 去背景 (remove-bg)
- `image`: 要处理的图片
- 返回透明 PNG，约 $0.0003/次
