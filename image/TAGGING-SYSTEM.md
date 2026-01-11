# Image Tagging System 图片标签系统设计

> **版本**: v1.0  
> **更新日期**: 2026-01-11  
> **参考**: Pinterest Pin2Interest 系统

---

## 1. 设计理念

参考 Pinterest 的 Pin2Interest 系统，设计一个多层级、可扩展的图片标签分类体系：

- **层级化分类**: 10 级深度，从粗到细
- **多标签**: 每张图片可属于多个分类
- **置信度评分**: 每个标签带有 AI 预测置信度
- **动态扩展**: 支持新增分类无需重新训练模型
- **多语言**: 标签概念与语言无关，支持国际化

---

## 2. 标签分类体系 (Taxonomy)

### 2.1 顶级分类 (Level 1) - 24 个

针对 Manidala POD 艺术平台，设计以下顶级分类：

| ID | 英文名 | 中文名 | 说明 |
|----|--------|--------|------|
| 1 | Art & Illustration | 艺术与插画 | 数字艺术、插画作品 |
| 2 | Mandala | 曼陀罗 | 曼陀罗图案 |
| 3 | Geometric | 几何图形 | 几何艺术、图案 |
| 4 | Nature | 自然 | 花卉、植物、风景 |
| 5 | Animals | 动物 | 动物主题 |
| 6 | Abstract | 抽象 | 抽象艺术 |
| 7 | Patterns | 图案纹理 | 重复图案、纹理 |
| 8 | Typography | 文字设计 | 字体、文字艺术 |
| 9 | Spiritual | 灵性 | 冥想、疗愈、宗教 |
| 10 | Vintage & Retro | 复古 | 复古风格 |
| 11 | Minimalist | 极简 | 极简主义设计 |
| 12 | Boho | 波西米亚 | 波西米亚风格 |
| 13 | Tribal | 部落 | 部落、民族风 |
| 14 | Psychedelic | 迷幻 | 迷幻艺术 |
| 15 | Watercolor | 水彩 | 水彩风格 |
| 16 | Line Art | 线条艺术 | 线描、线条画 |
| 17 | Cartoon | 卡通 | 卡通、动漫风格 |
| 18 | Pop Art | 波普艺术 | 波普风格 |
| 19 | Celestial | 星空宇宙 | 星星、月亮、宇宙 |
| 20 | Seasonal | 季节节日 | 节日、季节主题 |
| 21 | Quotes | 语录 | 励志语录、文字 |
| 22 | Cultural | 文化 | 文化元素、传统 |
| 23 | Fantasy | 奇幻 | 奇幻、魔幻 |
| 24 | Modern | 现代 | 现代设计风格 |

### 2.2 二级分类示例 (Level 2)

以 **Mandala (曼陀罗)** 为例：

```
Mandala (曼陀罗)
├── Traditional Mandala (传统曼陀罗)
├── Floral Mandala (花卉曼陀罗)
├── Geometric Mandala (几何曼陀罗)
├── Animal Mandala (动物曼陀罗)
├── Celestial Mandala (星空曼陀罗)
├── Healing Mandala (疗愈曼陀罗)
├── Zentangle Mandala (禅绕曼陀罗)
├── Half Mandala (半曼陀罗)
├── Mandala Frame (曼陀罗边框)
└── Mandala Elements (曼陀罗元素)
```

以 **Nature (自然)** 为例：

```
Nature (自然)
├── Flowers (花卉)
│   ├── Rose (玫瑰)
│   ├── Lotus (莲花)
│   ├── Sunflower (向日葵)
│   └── ...
├── Plants (植物)
│   ├── Leaves (叶子)
│   ├── Trees (树木)
│   ├── Succulents (多肉)
│   └── ...
├── Landscapes (风景)
├── Ocean (海洋)
├── Mountains (山脉)
└── Sky (天空)
```

### 2.3 完整分类层级示例

```
Level 1: Nature (自然)
  └── Level 2: Flowers (花卉)
        └── Level 3: Lotus (莲花)
              └── Level 4: Pink Lotus (粉色莲花)
                    └── Level 5: Watercolor Pink Lotus (水彩粉色莲花)
```

---

## 3. 标签类型

除了分类标签，还需要以下维度的标签：

### 3.1 风格标签 (Style)

| 标签 | 说明 |
|------|------|
| watercolor | 水彩风格 |
| line-art | 线条艺术 |
| flat | 扁平化 |
| 3d | 立体效果 |
| hand-drawn | 手绘风格 |
| digital | 数字艺术 |
| realistic | 写实风格 |
| cartoon | 卡通风格 |
| sketch | 素描风格 |
| vintage | 复古风格 |

### 3.2 颜色标签 (Color)

| 标签 | 说明 |
|------|------|
| colorful | 多彩 |
| monochrome | 单色 |
| black-white | 黑白 |
| pastel | 粉彩色 |
| neon | 霓虹色 |
| earth-tones | 大地色 |
| warm | 暖色调 |
| cool | 冷色调 |
| gold | 金色 |
| rainbow | 彩虹色 |

### 3.3 情绪/氛围标签 (Mood)

| 标签 | 说明 |
|------|------|
| peaceful | 平静 |
| energetic | 活力 |
| mysterious | 神秘 |
| romantic | 浪漫 |
| playful | 俏皮 |
| elegant | 优雅 |
| bold | 大胆 |
| dreamy | 梦幻 |
| dark | 暗黑 |
| bright | 明亮 |

### 3.4 用途标签 (Use Case)

| 标签 | 说明 |
|------|------|
| t-shirt | 适合T恤 |
| mug | 适合马克杯 |
| phone-case | 适合手机壳 |
| poster | 适合海报 |
| sticker | 适合贴纸 |
| tote-bag | 适合帆布包 |
| all-over-print | 适合满印 |

---

## 4. 技术实现

### 4.1 系统架构

```
图片上传
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI 标签生成流程                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. CLIP 特征提取                                           │
│     └── @cf/openai/clip-vit-base-patch32                   │
│                                                             │
│  2. 分类标签预测 (Taxonomy)                                  │
│     ├── 与预设分类提示词计算相似度                           │
│     ├── 多标签输出 (top-k)                                  │
│     └── 层级关系推断                                        │
│                                                             │
│  3. 风格/颜色/情绪标签                                       │
│     ├── 风格提示词匹配                                      │
│     ├── 颜色分析 (主色提取)                                 │
│     └── 情绪提示词匹配                                      │
│                                                             │
│  4. 置信度计算                                              │
│     └── 相似度分数 → 置信度                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
存储到数据库 (images + entity_tags)
```

### 4.2 CLIP 提示词设计

```javascript
// 分类提示词示例
const taxonomyPrompts = {
  'mandala': [
    'a mandala pattern',
    'mandala art design',
    'circular mandala illustration'
  ],
  'floral': [
    'floral pattern',
    'flower illustration',
    'botanical art'
  ],
  'geometric': [
    'geometric pattern',
    'geometric shapes art',
    'abstract geometric design'
  ],
  // ...
};

// 风格提示词
const stylePrompts = {
  'watercolor': 'watercolor painting style',
  'line-art': 'line art drawing',
  'flat': 'flat design illustration',
  // ...
};

// 颜色提示词
const colorPrompts = {
  'colorful': 'colorful vibrant image',
  'monochrome': 'monochrome single color image',
  'pastel': 'pastel soft colors',
  // ...
};
```

### 4.3 多标签输出格式

```json
{
  "image_id": 123,
  "tags": {
    "taxonomy": [
      { "level": 1, "label": "mandala", "label_zh": "曼陀罗", "score": 0.92 },
      { "level": 2, "label": "floral_mandala", "label_zh": "花卉曼陀罗", "score": 0.85 },
      { "level": 1, "label": "nature", "label_zh": "自然", "score": 0.78 },
      { "level": 2, "label": "flowers", "label_zh": "花卉", "score": 0.75 }
    ],
    "style": [
      { "label": "line-art", "label_zh": "线条艺术", "score": 0.88 },
      { "label": "hand-drawn", "label_zh": "手绘", "score": 0.72 }
    ],
    "color": [
      { "label": "black-white", "label_zh": "黑白", "score": 0.95 },
      { "label": "monochrome", "label_zh": "单色", "score": 0.90 }
    ],
    "mood": [
      { "label": "peaceful", "label_zh": "平静", "score": 0.82 },
      { "label": "elegant", "label_zh": "优雅", "score": 0.76 }
    ]
  },
  "primary_category": "mandala",
  "generated_at": "2026-01-11T10:30:00Z"
}
```

---

## 5. 数据库设计

### 5.1 标签分类表 (tag_taxonomy)

```sql
CREATE TABLE tag_taxonomy (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id INTEGER,                    -- 父级分类 ID
    level INTEGER NOT NULL,               -- 层级 (1-10)
    code TEXT UNIQUE NOT NULL,            -- 标签代码 (英文，唯一)
    name_en TEXT NOT NULL,                -- 英文名称
    name_zh TEXT,                         -- 中文名称
    type TEXT DEFAULT 'category',         -- 类型: category, style, color, mood, use_case
    clip_prompts TEXT,                    -- CLIP 提示词 JSON 数组
    usage_count INTEGER DEFAULT 0,        -- 使用次数
    status INTEGER DEFAULT 1,             -- 状态: 1=启用, 0=禁用
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES tag_taxonomy(id)
);

CREATE INDEX idx_taxonomy_parent ON tag_taxonomy(parent_id);
CREATE INDEX idx_taxonomy_level ON tag_taxonomy(level);
CREATE INDEX idx_taxonomy_type ON tag_taxonomy(type);
CREATE INDEX idx_taxonomy_code ON tag_taxonomy(code);
```

### 5.2 图片标签关联表 (image_tags)

```sql
CREATE TABLE image_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,              -- 关联 tag_taxonomy.id
    score REAL,                           -- AI 预测置信度 (0-1)
    source TEXT DEFAULT 'ai',             -- 来源: ai, manual, user
    is_primary INTEGER DEFAULT 0,         -- 是否主分类
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id),
    FOREIGN KEY (tag_id) REFERENCES tag_taxonomy(id)
);

CREATE INDEX idx_image_tags_image ON image_tags(image_id);
CREATE INDEX idx_image_tags_tag ON image_tags(tag_id);
CREATE INDEX idx_image_tags_score ON image_tags(score DESC);
```

### 5.3 标签反馈表 (tag_feedback)

```sql
CREATE TABLE tag_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    action TEXT NOT NULL,                 -- 'confirm', 'reject', 'add', 'remove'
    user_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (image_id) REFERENCES images(id),
    FOREIGN KEY (tag_id) REFERENCES tag_taxonomy(id)
);
```

---

## 6. API 设计

### 6.1 获取图片标签

```
GET /api/images/{id}/tags

Response:
{
  "success": true,
  "data": {
    "image_id": 123,
    "tags": {
      "taxonomy": [...],
      "style": [...],
      "color": [...],
      "mood": [...]
    },
    "primary_category": "mandala"
  }
}
```

### 6.2 按标签搜索图片

```
GET /api/images?tags=mandala,floral&style=watercolor&limit=20

Response:
{
  "success": true,
  "data": {
    "images": [...],
    "total": 156,
    "filters_applied": {
      "taxonomy": ["mandala", "floral"],
      "style": ["watercolor"]
    }
  }
}
```

### 6.3 获取标签分类树

```
GET /api/taxonomy?type=category&level=2

Response:
{
  "success": true,
  "data": [
    {
      "id": 2,
      "code": "mandala",
      "name_en": "Mandala",
      "name_zh": "曼陀罗",
      "level": 1,
      "children": [
        { "id": 21, "code": "floral_mandala", "name_en": "Floral Mandala", "name_zh": "花卉曼陀罗", "level": 2 },
        { "id": 22, "code": "geometric_mandala", "name_en": "Geometric Mandala", "name_zh": "几何曼陀罗", "level": 2 }
      ]
    }
  ]
}
```

### 6.4 用户反馈标签

```
POST /api/images/{id}/tags/feedback

Body:
{
  "tag_id": 21,
  "action": "confirm"  // confirm, reject, add, remove
}
```

---

## 7. 开发任务

| 任务 | 优先级 | 预估 | 阶段 |
|------|--------|------|------|
| 设计完整标签分类体系 | P0 | 8h | Phase 3 |
| 创建 tag_taxonomy 表并初始化数据 | P0 | 4h | Phase 3 |
| CLIP 提示词设计与调优 | P0 | 8h | Phase 3 |
| 多标签预测算法实现 | P0 | 12h | Phase 3 |
| 图片标签 API 开发 | P1 | 6h | Phase 3 |
| 标签搜索/筛选功能 | P1 | 8h | Phase 4 |
| 用户反馈收集 | P2 | 4h | Phase 4 |
| 标签准确率统计 | P2 | 4h | Phase 4 |
| 标签管理后台 | P2 | 8h | Phase 5 |

---

## 8. 与 SPU 编码的关系

原有的 SPU 编码 (`MND-{类型}-{年月}-{序号}`) 中的类型代码可以简化：

| 原类型 | 新方案 |
|--------|--------|
| MND (曼陀罗) | 由 AI 标签系统自动判断 |
| GEO (几何) | 由 AI 标签系统自动判断 |
| NAT (自然) | 由 AI 标签系统自动判断 |
| ABS (抽象) | 由 AI 标签系统自动判断 |
| ART (艺术) | 默认值 |

**建议**: SPU 编码简化为 `MND-{年月}-{序号}`，类型信息由标签系统提供，更灵活。

---

## 9. 待确认事项

1. **分类体系细化**: 需要产品/运营确认完整的分类层级
2. **提示词调优**: 需要实际测试 CLIP 提示词效果
3. **置信度阈值**: 多少分以上的标签才展示给用户？
4. **主分类选择**: 多个高分标签时如何选择主分类？

---

**文档维护**: 本文档随项目迭代持续更新  
**最后更新**: 2026-01-11
