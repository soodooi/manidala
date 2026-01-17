# 艺术品数据采集规范

## 📋 概述

本文档定义艺术品爬虫的数据采集标准，确保数据可用于前端展示、AI 二次创作和 POD 生产。

---

## 1. 核心数据结构

### 1.1 必需字段

| 字段 | 类型 | 必需 | 说明 | 示例 |
|-----|------|------|------|------|
| `spu` | String | ✅ | 唯一商品标识 | `ART-VG-001` |
| `artist` | String | ✅ | 艺术家名称 | `Vincent van Gogh` |
| `title` | String | ✅ | 作品标题 | `Starry Night` |
| `description` | String | ✅ | 作品描述（500+ 字符） | 详细的作品介绍... |
| `image_url` | String | ✅ | 原始图片 URL | `https://...` |
| `year` | Integer | ⚠️ | 创作年份 | `1889` |
| `style` | String | ⚠️ | 艺术风格 | `Post-Impressionism` |
| `medium` | String | ⚠️ | 创作媒介 | `Oil on canvas` |
| `dimensions` | Object | ⚠️ | 尺寸信息 | `{width: 73.7, height: 92.1, unit: "cm"}` |
| `museum` | String | ⚠️ | 收藏机构 | `MoMA` |
| `copyright_status` | String | ✅ | 版权状态 | `public_domain` / `copyrighted` |
| `source_url` | String | ✅ | 来源页面 | `https://...` |

### 1.2 扩展字段（AI 创作用）

| 字段 | 类型 | 说明 | 用途 |
|-----|------|------|------|
| `color_palette` | Array | 主色调 RGB 值 | AI 配色参考 |
| `tags` | Array | 标签列表 | 分类和搜索 |
| `mood` | String | 情绪标签 | AI 风格迁移 |
| `composition` | String | 构图类型 | AI 布局参考 |
| `subject_matter` | Array | 主题元素 | AI 元素识别 |

### 1.3 完整数据示例

```json
{
  "spu": "ART-VG-STARRY-001",
  "artist": "Vincent van Gogh",
  "artist_cn": "文森特·梵高",
  "title": "The Starry Night",
  "title_cn": "星夜",
  "description": "The Starry Night is an oil on canvas painting by Dutch Post-Impressionist painter Vincent van Gogh. Painted in June 1889, it depicts the view from the east-facing window of his asylum room at Saint-Rémy-de-Provence, just before sunrise, with the addition of an imaginary village...",
  "description_cn": "《星夜》是荷兰后印象派画家文森特·梵高的油画作品...",
  
  "year": 1889,
  "style": "Post-Impressionism",
  "medium": "Oil on canvas",
  "dimensions": {
    "width": 73.7,
    "height": 92.1,
    "unit": "cm"
  },
  
  "museum": "Museum of Modern Art (MoMA)",
  "museum_location": "New York, USA",
  "copyright_status": "public_domain",
  "license": "CC0",
  
  "images": {
    "original": {
      "url": "https://example.com/original.jpg",
      "width": 4000,
      "height": 5000,
      "format": "jpg",
      "size_mb": 12.5
    },
    "display": {
      "url": "https://r2.example.com/display/starry-night.webp",
      "width": 1200,
      "height": 1500,
      "format": "webp",
      "size_kb": 180
    },
    "thumbnail": {
      "url": "https://r2.example.com/thumb/starry-night.webp",
      "width": 400,
      "height": 500,
      "format": "webp",
      "size_kb": 35
    },
    "pod_ready": {
      "url": "https://r2.example.com/pod/starry-night.png",
      "width": 4500,
      "height": 5625,
      "format": "png",
      "dpi": 300,
      "color_space": "sRGB",
      "size_mb": 45
    }
  },
  
  "color_palette": [
    {"hex": "#1E3A8A", "rgb": [30, 58, 138], "percentage": 35},
    {"hex": "#FCD34D", "rgb": [252, 211, 77], "percentage": 25},
    {"hex": "#1F2937", "rgb": [31, 41, 55], "percentage": 20},
    {"hex": "#60A5FA", "rgb": [96, 165, 250], "percentage": 15},
    {"hex": "#F3F4F6", "rgb": [243, 244, 246], "percentage": 5}
  ],
  
  "tags": ["landscape", "night", "stars", "village", "impressionism", "swirls"],
  "mood": "dreamy, melancholic, mystical",
  "composition": "vertical, spiral movement, foreground-background depth",
  "subject_matter": ["sky", "stars", "moon", "cypress tree", "village", "church"],
  
  "ai_metadata": {
    "suitable_for_remix": true,
    "complexity_level": "high",
    "dominant_shapes": ["spiral", "curved", "organic"],
    "texture_type": "impasto, thick brushstrokes",
    "recommended_styles": ["abstract", "modern", "digital art"]
  },
  
  "pod_metadata": {
    "print_ready": true,
    "recommended_products": ["canvas", "poster", "framed_print", "metal_print"],
    "min_print_size": {"width": 30, "height": 40, "unit": "cm"},
    "max_print_size": {"width": 150, "height": 187.5, "unit": "cm"},
    "bleed_area": {"top": 3, "right": 3, "bottom": 3, "left": 3, "unit": "mm"}
  },
  
  "source_url": "https://www.moma.org/collection/works/79802",
  "crawled_at": "2026-01-17T10:30:00Z",
  "updated_at": "2026-01-17T10:30:00Z"
}
```

---

## 2. 图片标准规范

### 2.1 图片类型定义

| 类型 | 用途 | 尺寸要求 | 格式 | DPI | 色彩空间 |
|-----|------|---------|------|-----|---------|
| **original** | 原始存档 | 原始尺寸 | JPG/PNG | 原始 | 原始 |
| **display** | 前端展示 | 1200×1500 | WebP | 72 | sRGB |
| **thumbnail** | 缩略图 | 400×500 | WebP | 72 | sRGB |
| **pod_ready** | POD 打印 | 4500×5625+ | PNG | 300 | sRGB/Adobe RGB |

### 2.2 前端展示标准

```javascript
// 响应式图片配置
const displayStandards = {
  // 列表页缩略图
  thumbnail: {
    width: 400,
    height: 500,
    format: 'webp',
    quality: 85,
    lazy: true
  },
  
  // 详情页展示
  display: {
    width: 1200,
    height: 1500,
    format: 'webp',
    quality: 90,
    lazy: false
  },
  
  // 移动端优化
  mobile: {
    width: 800,
    height: 1000,
    format: 'webp',
    quality: 80
  }
}
```

### 2.3 POD 打印标准

```javascript
const podStandards = {
  // 最小要求
  minimum: {
    width: 3000,
    height: 3750,
    dpi: 300,
    format: 'PNG',
    colorSpace: 'sRGB',
    bitDepth: 8
  },
  
  // 推荐标准
  recommended: {
    width: 4500,
    height: 5625,
    dpi: 300,
    format: 'PNG',
    colorSpace: 'Adobe RGB',
    bitDepth: 16
  },
  
  // 高端打印
  premium: {
    width: 6000,
    height: 7500,
    dpi: 600,
    format: 'TIFF',
    colorSpace: 'Adobe RGB',
    bitDepth: 16
  }
}
```

### 2.4 图片质量检查

```python
def validate_image_quality(image_data):
    """验证图片质量"""
    checks = {
        'min_width': 3000,
        'min_height': 3000,
        'min_dpi': 300,
        'allowed_formats': ['PNG', 'TIFF', 'JPG'],
        'max_compression': 0.95,  # 最大压缩率
        'color_depth': 8  # 最小色深
    }
    
    results = {
        'passed': True,
        'issues': [],
        'warnings': []
    }
    
    # 检查尺寸
    if image_data['width'] < checks['min_width']:
        results['issues'].append(f"Width too small: {image_data['width']}px")
        results['passed'] = False
    
    # 检查 DPI
    if image_data.get('dpi', 72) < checks['min_dpi']:
        results['warnings'].append(f"Low DPI: {image_data.get('dpi')}dpi")
    
    # 检查格式
    if image_data['format'] not in checks['allowed_formats']:
        results['issues'].append(f"Invalid format: {image_data['format']}")
        results['passed'] = False
    
    return results
```

---

## 3. AI 二次创作数据要求

### 3.1 AI 提示词生成

```python
def generate_ai_prompt(artwork_data):
    """根据艺术品数据生成 AI 提示词"""
    
    # 基础描述
    base_prompt = f"{artwork_data['title']} by {artwork_data['artist']}"
    
    # 风格描述
    style_prompt = f"in the style of {artwork_data['style']}"
    
    # 色彩描述
    colors = [c['hex'] for c in artwork_data['color_palette'][:3]]
    color_prompt = f"dominant colors: {', '.join(colors)}"
    
    # 情绪描述
    mood_prompt = f"mood: {artwork_data['mood']}"
    
    # 构图描述
    composition_prompt = f"composition: {artwork_data['composition']}"
    
    # 完整提示词
    full_prompt = f"{base_prompt}, {style_prompt}, {color_prompt}, {mood_prompt}, {composition_prompt}"
    
    return {
        'base': base_prompt,
        'full': full_prompt,
        'negative': "low quality, blurry, distorted, watermark",
        'parameters': {
            'style_weight': 0.7,
            'color_weight': 0.5,
            'composition_weight': 0.6
        }
    }
```

### 3.2 风格迁移参数

```json
{
  "style_transfer": {
    "source_artwork": "ART-VG-STARRY-001",
    "target_style": "modern_abstract",
    "parameters": {
      "style_strength": 0.8,
      "preserve_colors": false,
      "preserve_composition": true,
      "detail_level": "high"
    }
  }
}
```

### 3.3 AI 创作元数据

```json
{
  "ai_creation": {
    "base_artwork": "ART-VG-STARRY-001",
    "creation_method": "style_transfer",
    "model": "stable-diffusion-xl",
    "prompt": "Starry Night in cyberpunk style...",
    "parameters": {
      "steps": 50,
      "cfg_scale": 7.5,
      "seed": 42
    },
    "created_at": "2026-01-17T11:00:00Z",
    "creator": "AI-Generator-v2"
  }
}
```

---

## 4. 数据采集流程

### 4.1 爬取阶段

```python
async def crawl_artwork(url):
    """爬取艺术品数据"""
    
    # 1. 获取页面内容
    result = await crawler.arun(url)
    
    # 2. 提取基础信息
    artwork = {
        'spu': generate_spu(result),
        'artist': extract_artist(result),
        'title': extract_title(result),
        'description': extract_description(result),
        'year': extract_year(result),
        'style': extract_style(result),
        'medium': extract_medium(result)
    }
    
    # 3. 下载原始图片
    original_image = await download_image(result.image_url)
    
    # 4. 生成多尺寸图片
    images = await generate_image_variants(original_image)
    artwork['images'] = images
    
    # 5. 提取色彩信息
    artwork['color_palette'] = extract_color_palette(original_image)
    
    # 6. 生成 AI 元数据
    artwork['ai_metadata'] = generate_ai_metadata(artwork)
    
    # 7. 验证数据完整性
    if validate_artwork_data(artwork):
        return artwork
    else:
        raise ValueError("Incomplete artwork data")
```

### 4.2 图片处理流程

```python
async def generate_image_variants(original_image):
    """生成多尺寸图片变体"""
    
    variants = {}
    
    # 保存原始图片
    variants['original'] = await save_to_r2(
        original_image,
        path='original/',
        format='jpg',
        quality=95
    )
    
    # 生成展示图
    display_image = resize_image(original_image, width=1200, height=1500)
    variants['display'] = await save_to_r2(
        display_image,
        path='display/',
        format='webp',
        quality=90
    )
    
    # 生成缩略图
    thumb_image = resize_image(original_image, width=400, height=500)
    variants['thumbnail'] = await save_to_r2(
        thumb_image,
        path='thumb/',
        format='webp',
        quality=85
    )
    
    # 生成 POD 打印图
    pod_image = prepare_for_pod(original_image)
    variants['pod_ready'] = await save_to_r2(
        pod_image,
        path='pod/',
        format='png',
        dpi=300
    )
    
    return variants
```

### 4.3 数据验证

```python
def validate_artwork_data(artwork):
    """验证艺术品数据完整性"""
    
    # 必需字段检查
    required_fields = ['spu', 'artist', 'title', 'description', 'image_url']
    for field in required_fields:
        if not artwork.get(field):
            print(f"❌ Missing required field: {field}")
            return False
    
    # 描述长度检查
    if len(artwork['description']) < 500:
        print(f"⚠️ Description too short: {len(artwork['description'])} chars")
        return False
    
    # 图片质量检查
    if 'images' in artwork:
        if 'pod_ready' in artwork['images']:
            pod_img = artwork['images']['pod_ready']
            if pod_img['width'] < 3000 or pod_img['height'] < 3000:
                print(f"⚠️ POD image too small: {pod_img['width']}×{pod_img['height']}")
                return False
    
    # 版权状态检查
    if artwork.get('copyright_status') not in ['public_domain', 'copyrighted', 'cc0', 'cc_by']:
        print(f"⚠️ Unknown copyright status: {artwork.get('copyright_status')}")
    
    return True
```

---

## 5. 数据存储规范

### 5.1 数据库表结构

```sql
CREATE TABLE artworks (
    id TEXT PRIMARY KEY,
    spu TEXT UNIQUE NOT NULL,
    artist TEXT NOT NULL,
    artist_cn TEXT,
    title TEXT NOT NULL,
    title_cn TEXT,
    description TEXT NOT NULL,
    description_cn TEXT,
    
    year INTEGER,
    style TEXT,
    medium TEXT,
    dimensions TEXT,  -- JSON
    
    museum TEXT,
    museum_location TEXT,
    copyright_status TEXT NOT NULL,
    license TEXT,
    
    images TEXT NOT NULL,  -- JSON
    color_palette TEXT,    -- JSON
    tags TEXT,             -- JSON
    mood TEXT,
    composition TEXT,
    subject_matter TEXT,   -- JSON
    
    ai_metadata TEXT,      -- JSON
    pod_metadata TEXT,     -- JSON
    
    source_url TEXT NOT NULL,
    crawled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_artist (artist),
    INDEX idx_style (style),
    INDEX idx_year (year),
    INDEX idx_copyright (copyright_status)
);
```

### 5.2 R2 存储结构

```
r2://manidala-artworks/
├── original/
│   ├── ART-VG-STARRY-001.jpg
│   └── ART-MO-WATERLILIES-002.jpg
├── display/
│   ├── ART-VG-STARRY-001.webp
│   └── ART-MO-WATERLILIES-002.webp
├── thumb/
│   ├── ART-VG-STARRY-001.webp
│   └── ART-MO-WATERLILIES-002.webp
└── pod/
    ├── ART-VG-STARRY-001.png
    └── ART-MO-WATERLILIES-002.png
```

---

## 6. API 接口规范

### 6.1 获取艺术品列表

```http
GET /api/artworks?page=1&limit=20&style=impressionism

Response:
{
  "data": [
    {
      "spu": "ART-VG-STARRY-001",
      "artist": "Vincent van Gogh",
      "title": "The Starry Night",
      "images": {
        "thumbnail": "https://...",
        "display": "https://..."
      },
      "year": 1889,
      "style": "Post-Impressionism"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150
  }
}
```

### 6.2 获取艺术品详情

```http
GET /api/artworks/ART-VG-STARRY-001

Response:
{
  "spu": "ART-VG-STARRY-001",
  "artist": "Vincent van Gogh",
  "title": "The Starry Night",
  "description": "...",
  "images": {
    "original": "https://...",
    "display": "https://...",
    "thumbnail": "https://...",
    "pod_ready": "https://..."
  },
  "color_palette": [...],
  "ai_metadata": {...},
  "pod_metadata": {...}
}
```

### 6.3 AI 创作接口

```http
POST /api/ai/create

Request:
{
  "base_artwork": "ART-VG-STARRY-001",
  "style": "cyberpunk",
  "parameters": {
    "style_strength": 0.8,
    "preserve_composition": true
  }
}

Response:
{
  "job_id": "ai-job-12345",
  "status": "processing",
  "estimated_time": 30
}
```

---

## 7. 质量控制清单

### 7.1 数据采集检查

- [ ] SPU 唯一且符合命名规范
- [ ] 艺术家名称准确无误
- [ ] 作品标题完整
- [ ] 描述长度 ≥ 500 字符
- [ ] 原始图片分辨率 ≥ 3000px
- [ ] 版权状态明确标注
- [ ] 来源 URL 可访问

### 7.2 图片质量检查

- [ ] 原始图片清晰无水印
- [ ] 展示图尺寸 1200×1500
- [ ] 缩略图尺寸 400×500
- [ ] POD 图尺寸 ≥ 4500×5625
- [ ] POD 图 DPI = 300
- [ ] 色彩空间正确（sRGB/Adobe RGB）

### 7.3 AI 元数据检查

- [ ] 色彩调色板已提取
- [ ] 标签列表完整
- [ ] 情绪标签准确
- [ ] 构图类型已标注
- [ ] 主题元素已识别

---

## 8. 版本历史

| 版本 | 日期 | 修改内容 |
|-----|------|---------|
| 1.0 | 2026-01-17 | 初始版本 |

---

**维护者**: Manidala 开发团队  
**最后更新**: 2026-01-17
