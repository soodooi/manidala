# Image System 图片规格标准

> **版本**: v1.0  
> **更新日期**: 2026-01-11  
> **状态**: 待评审

---

## 1. 使用场景分析

Image System 服务于以下四类客户场景：

| 场景 | 用途 | 核心诉求 |
|------|------|----------|
| **前端展示** | 网站/App 商品列表、详情页 | 加载快、显示清晰 |
| **预览窗口** | 设计器实时预览、缩略图 | 响应快、占用小 |
| **设计器用图** | 设计器画布编辑 | 色彩准确、可编辑 |
| **生产用图** | SDS 工厂印刷生产 | 高精度、色彩标准 |

---

## 2. 图片规格标准

### 2.1 规格等级定义

| 等级 | 代号 | 用途 | 尺寸 | DPI | 格式 | 最大文件 |
|------|------|------|------|-----|------|----------|
| **缩略图** | `thumb` | 列表预览 | 100×100 px | 72 | WebP | 20KB |
| **小图** | `small` | 卡片展示 | 400×400 px | 72 | WebP | 100KB |
| **中图** | `medium` | 详情页展示 | 800×800 px | 72 | WebP/JPG | 300KB |
| **原图** | `original` | 用户下载原图 | 原始尺寸 | 原始 | 原格式 | 50MB |
| **生产图** | `print` | 设计器编辑 + 工厂生产 | ≥3000px | 300 | PNG (带Alpha) | 50MB |

**说明**:
- `original`: 保持用户上传的原始文件，不做处理
- `print`: 标准化处理版本，用于设计器和生产，统一 sRGB 色彩空间

### 2.2 各场景规格要求

#### 2.2.1 前端展示场景

```
用途: 网站商品列表、详情页、搜索结果
├── 列表页缩略图: thumb (100×100, WebP, <20KB)
├── 卡片展示: small (400×400, WebP, <100KB)
└── 详情页主图: medium (800×800, WebP/JPG, <300KB)
```

#### 2.2.2 预览窗口场景

```
用途: 设计器实时预览、产品模板预览
├── 快速预览: thumb (100×100, WebP)
├── 模板预览: small (400×400, WebP)
└── 设计预览: medium (800×800, WebP)
```

#### 2.2.3 设计器编辑 + 生产场景

```
用途: 画布编辑、图层操作、工厂印刷
└── 统一使用: print (≥3000px, PNG带Alpha, 300DPI, sRGB)
```

**关键指标**:
- 格式: PNG-24 (带 Alpha 透明通道)
- 色彩空间: sRGB
- DPI: 300
- 用户可选择透明背景或保留原背景

#### 2.2.4 用户下载场景

```
用途: 创作者/用户下载原始文件
└── original (原始尺寸, 原格式, 不做处理)
```

---

## 3. SDS 产品印刷区域参考

根据 SDS API 返回的 `print_areas` 定义：

| 产品类型 | 印刷区域 | 尺寸 (px) | DPI | 实际尺寸 |
|----------|----------|-----------|-----|----------|
| T恤-正面 | front | 300×400 | 300 | 约 25×33 cm |
| T恤-背面 | back | 300×400 | 300 | 约 25×33 cm |
| 马克杯 | wrap | 900×380 | 300 | 约 76×32 cm |
| 手机壳 | full | 300×600 | 300 | 按机型 |
| 帆布包 | front | 350×400 | 300 | 约 30×34 cm |

**注意**: 具体尺寸以 SDS API 返回的 `print_areas` 为准。

---

## 4. 图片处理流程

### 4.1 上传处理流程

```
创作者上传原图
    │
    ▼
┌─────────────────────────────────────────────────────┐
│                   入口校验 (Gate 1)                  │
│  ├── 格式检查: JPG/PNG/WebP                         │
│  ├── 尺寸检查: ≥ 800×800 px                         │
│  ├── 文件大小: ≤ 10MB                               │
│  └── 色彩空间: sRGB (自动转换)                       │
└─────────────────────────────────────────────────────┘
    │ 通过
    ▼
┌─────────────────────────────────────────────────────┐
│                   自动处理                           │
│  ├── 生成 thumb (100×100)                           │
│  ├── 生成 small (400×400)                           │
│  ├── 生成 medium (800×800)                          │
│  ├── 生成 large (1200×1200)                         │
│  ├── 保存 original                                  │
│  └── CLIP 向量提取                                  │
└─────────────────────────────────────────────────────┘
    │
    ▼
  存储到 R2
```

### 4.2 生产图生成流程

```
设计完成，申请生产
    │
    ▼
┌─────────────────────────────────────────────────────┐
│                生产图校验 (Gate 2)                   │
│  ├── 尺寸检查: 符合产品模板 print_areas              │
│  ├── DPI 检查: ≥ 300                                │
│  ├── 色彩检查: sRGB/CMYK                            │
│  ├── 出血检查: 预留出血区                            │
│  └── 清晰度检查: 无明显模糊/锯齿                     │
└─────────────────────────────────────────────────────┘
    │
    ├── 通过 → 生成生产文件 → 提交 SDS
    │
    └── 不通过 → 返回错误提示 → 人工评审
```

---

## 5. 质量控制门禁

### 5.1 Gate 1: 上传入口校验

| 检查项 | 标准 | 不通过处理 |
|--------|------|------------|
| 格式 | JPG/PNG/WebP | 拒绝，提示支持格式 |
| 最小尺寸 | ≥ 800×800 px | 拒绝，提示最小尺寸 |
| 最大文件 | ≤ 10MB | 拒绝，提示压缩 |
| 色彩空间 | sRGB | 自动转换 |
| 宽高比 | 1:1 ~ 3:1 | 警告，允许上传 |

**实现位置**: `manidala-images` Worker 上传接口

### 5.2 Gate 2: 生产图校验

| 检查项 | 标准 | 不通过处理 |
|--------|------|------------|
| 尺寸匹配 | 符合 print_areas | 拒绝，提示调整 |
| DPI | ≥ 300 | 警告，可强制提交 |
| 分辨率 | 无明显模糊 | 人工评审 |
| 色彩溢出 | CMYK 安全色域 | 警告，预览效果 |
| 出血区域 | 预留 3mm | 警告，可能裁切 |

**实现位置**: 设计器导出 / 生产提交接口

### 5.3 人工评审触发条件

以下情况需要人工介入评审：

1. **DPI 不足但强制提交**: 记录日志，标记风险
2. **色彩溢出严重**: 预览 CMYK 效果，确认后提交
3. **尺寸边界情况**: 接近最小要求，评估印刷效果
4. **特殊产品模板**: 新产品首次使用，确认参数

---

## 6. 存储结构

### 6.1 R2 存储路径

```
manidala-images/
├── originals/           # 原图
│   └── {year}/{month}/{filename}
├── thumbnails/          # 缩略图 (100px)
│   └── {year}/{month}/{filename}
├── small/               # 小图 (400px)
│   └── {year}/{month}/{filename}
├── medium/              # 中图 (800px)
│   └── {year}/{month}/{filename}
├── large/               # 大图 (1200px)
│   └── {year}/{month}/{filename}
├── print/               # 生产图
│   └── {design_id}/{product_id}/{filename}
└── processed/           # 处理后图片 (抠图等)
    └── {year}/{month}/{filename}
```

### 6.2 URL 访问模式

```
# 原图
https://images.manidala.com/originals/2026/01/abc123.png

# 动态缩放 (通过 Cloudflare Image Resizing)
https://images.manidala.com/originals/2026/01/abc123.png?w=400&h=400&fit=cover

# 预生成缩略图
https://images.manidala.com/thumbnails/2026/01/abc123.webp
```

---

## 7. 数据库字段扩展

### 7.1 images 表扩展字段

```sql
ALTER TABLE images ADD COLUMN width INTEGER;           -- 原图宽度
ALTER TABLE images ADD COLUMN height INTEGER;          -- 原图高度
ALTER TABLE images ADD COLUMN dpi INTEGER;             -- DPI
ALTER TABLE images ADD COLUMN color_space TEXT;        -- 色彩空间: sRGB, CMYK
ALTER TABLE images ADD COLUMN file_size INTEGER;       -- 文件大小 (bytes)
ALTER TABLE images ADD COLUMN format TEXT;             -- 格式: jpg, png, webp
ALTER TABLE images ADD COLUMN has_alpha INTEGER;       -- 是否有透明通道
ALTER TABLE images ADD COLUMN quality_score REAL;      -- 质量评分 (0-1)
ALTER TABLE images ADD COLUMN quality_issues TEXT;     -- 质量问题 JSON
```

### 7.2 quality_issues 示例

```json
{
  "dpi_low": true,
  "size_small": false,
  "blur_detected": false,
  "color_out_of_gamut": ["#FF0000", "#00FF00"],
  "reviewed": false,
  "reviewer_id": null,
  "review_note": null
}
```

---

## 8. API 响应扩展

### 8.1 图片上传响应

```json
{
  "success": true,
  "data": {
    "id": 123,
    "spu_code": "MND-ART-2601-0078",
    "urls": {
      "original": "https://images.manidala.com/originals/...",
      "thumb": "https://images.manidala.com/thumbnails/...",
      "small": "https://images.manidala.com/small/...",
      "medium": "https://images.manidala.com/medium/...",
      "large": "https://images.manidala.com/large/..."
    },
    "specs": {
      "width": 2000,
      "height": 2000,
      "dpi": 150,
      "format": "png",
      "color_space": "sRGB",
      "file_size": 1024000,
      "has_alpha": true
    },
    "quality": {
      "score": 0.85,
      "issues": [],
      "print_ready": true
    }
  }
}
```

### 8.2 生产图校验响应

```json
{
  "success": false,
  "validation": {
    "passed": false,
    "checks": {
      "size_match": { "passed": true, "required": "300x400", "actual": "300x400" },
      "dpi": { "passed": false, "required": 300, "actual": 150, "severity": "warning" },
      "color_space": { "passed": true, "value": "sRGB" },
      "bleed": { "passed": true, "value": "3mm" }
    },
    "can_force_submit": true,
    "requires_review": true
  },
  "message": "DPI 不足 (150 < 300)，印刷效果可能受影响。确认后可强制提交。"
}
```

---

## 9. 开发任务

### 9.1 新增任务

| 任务 | 优先级 | 预估 | 阶段 |
|------|--------|------|------|
| 实现 Gate 1 上传校验 | P0 | 4h | Phase 2 |
| 图片元数据提取 (尺寸/DPI/色彩) | P0 | 4h | Phase 2 |
| 多尺寸图片自动生成 | P0 | 6h | Phase 2 |
| 实现 Gate 2 生产图校验 | P1 | 6h | Phase 5 |
| 质量评分算法 | P2 | 4h | Phase 5 |
| 人工评审后台界面 | P2 | 8h | Phase 5 |
| CMYK 色彩预览 | P3 | 6h | Phase 5 |

### 9.2 数据库迁移

```sql
-- migration_001_image_specs.sql
ALTER TABLE images ADD COLUMN width INTEGER;
ALTER TABLE images ADD COLUMN height INTEGER;
ALTER TABLE images ADD COLUMN dpi INTEGER DEFAULT 72;
ALTER TABLE images ADD COLUMN color_space TEXT DEFAULT 'sRGB';
ALTER TABLE images ADD COLUMN file_size INTEGER;
ALTER TABLE images ADD COLUMN format TEXT;
ALTER TABLE images ADD COLUMN has_alpha INTEGER DEFAULT 0;
ALTER TABLE images ADD COLUMN quality_score REAL;
ALTER TABLE images ADD COLUMN quality_issues TEXT;
```

---

## 10. 待确认事项

1. **SDS 具体产品模板参数**: 需要从 SDS API 获取完整的 print_areas 定义
2. **CMYK 转换需求**: 是否需要在系统内做 CMYK 转换，还是由 SDS 处理
3. **人工评审流程**: 评审人员角色、审批流程
4. **历史图片处理**: 已有图片是否需要补充元数据

---

**文档维护**: 本文档随项目迭代持续更新  
**最后更新**: 2026-01-11
