# 推荐系统需求文档

> **项目**: ManiDala POD Platform  
> **版本**: 1.0  
> **日期**: 2026-01-17  
> **目标市场**: 北美/欧洲跨境电商

---

## 1. 核心目标

### 1.1 业务目标
- 提升用户购买转化率 30%+
- 增加平均订单价值（AOV）25%+
- 提高用户停留时间 50%+
- 降低跳出率至 40% 以下

### 1.2 用户体验目标
- 个性化推荐准确率 > 70%
- 推荐响应时间 < 200ms
- 移动端体验流畅
- 多语言支持（英语优先）

---

## 2. 推荐维度要求

### 2.1 营销维度（必需）

#### A. New Arrivals（新品推荐）
**优先级**: ⭐⭐⭐⭐⭐

**规则**:
- 上架时间 < 30天
- 按上架时间倒序排列
- 首页展示前 12 个
- 每周更新

**标签**: `NEW` 徽章（深海蓝背景）

**目标用户**: 追求新鲜感的年轻创意人群

---

#### B. Best Sellers（畅销推荐）
**优先级**: ⭐⭐⭐⭐⭐

**规则**:
- 近 30 天销量 Top 20
- 评分 ≥ 4.0 星
- 库存充足
- 按销量 × 评分排序

**标签**: `BEST SELLER` 徽章

**目标用户**: 追求品质保证的主流消费者

---

#### C. Trending Now（热门趋势）
**优先级**: ⭐⭐⭐⭐

**规则**:
- 近 7 天浏览量增长 > 50%
- 加购率 > 15%
- 社交媒体提及量高
- 实时更新（每小时）

**标签**: `TRENDING` 徽章（橙色）

**目标用户**: 追随潮流的年轻用户

---

#### D. Seasonal Picks（当季推荐）
**优先级**: ⭐⭐⭐⭐

**季节规则**:
```javascript
春季 (3-5月): 轻薄服饰、户外用品、花卉图案
夏季 (6-8月): 泳装、防晒用品、清凉家居
秋季 (9-11月): 卫衣、毯子、温暖色调
冬季 (12-2月): 保暖服饰、节日礼品、冬季图案
```

**节日推荐**:
- 情人节 (2月): 情侣款、爱心图案
- 母亲节 (5月): 礼品套装、温馨设计
- 万圣节 (10月): 恐怖主题、派对用品
- 黑五/圣诞 (11-12月): 礼品、促销商品

**标签**: `SEASONAL` 徽章

---

#### E. Limited Edition（限量款）
**优先级**: ⭐⭐⭐

**规则**:
- 库存 < 50 件
- 独家设计师合作款
- 限时供应（< 90天）
- 稀缺性标注

**标签**: `LIMITED` 徽章（金色）

**心理触发**: 稀缺性、紧迫感

---

#### F. On Sale（促销推荐）
**优先级**: ⭐⭐⭐⭐

**规则**:
- 折扣 ≥ 20%
- 原价 > $20
- 库存充足
- 按折扣力度排序

**标签**: `-30% OFF` 徽章（红色）

**目标用户**: 价格敏感型消费者

---

### 2.2 个性化维度（高级）

#### A. For You（为你推荐）
**优先级**: ⭐⭐⭐⭐⭐

**算法**:
```
推荐分数 = 
  浏览历史匹配度 × 0.3 +
  购买历史相似度 × 0.4 +
  用户画像匹配 × 0.2 +
  实时行为权重 × 0.1
```

**数据来源**:
- 浏览记录（最近 30 天）
- 购买历史（最近 90 天）
- 收藏/加购记录
- 搜索关键词
- 停留时长

**更新频率**: 实时（每次访问）

---

#### B. Similar Items（相似推荐）
**优先级**: ⭐⭐⭐⭐

**触发场景**: 产品详情页

**相似度计算**:
```
相似度 = 
  分类匹配 × 0.3 +
  风格匹配 × 0.25 +
  价格区间 × 0.15 +
  颜色/图案 × 0.2 +
  材质匹配 × 0.1
```

**展示数量**: 8-12 个

---

#### C. Complete the Look（搭配推荐）
**优先级**: ⭐⭐⭐

**规则**:
- 同系列产品
- 互补品类（如 T恤 + 帽子）
- 颜色/风格协调
- 价格梯度合理

**展示位置**: 产品详情页底部

**目标**: 提升客单价

---

#### D. Customers Also Bought（协同过滤）
**优先级**: ⭐⭐⭐⭐

**算法**: 基于购买行为的协同过滤

**规则**:
```sql
SELECT p2.* 
FROM orders o1
JOIN order_items oi1 ON o1.id = oi1.order_id
JOIN order_items oi2 ON o1.id = oi2.order_id
JOIN products p2 ON oi2.product_id = p2.id
WHERE oi1.product_id = :current_product_id
  AND oi2.product_id != :current_product_id
GROUP BY p2.id
ORDER BY COUNT(*) DESC
LIMIT 8
```

**展示位置**: 产品详情页、购物车页

---

### 2.3 分类维度（基础）

#### A. Shop by Category（按类别浏览）
**优先级**: ⭐⭐⭐⭐⭐

**一级分类**（英文优先）:
```
1. Apparel (服饰)
   - T-Shirts
   - Hoodies & Sweatshirts
   - Tank Tops
   - Dresses
   - Activewear

2. Home & Living (家居生活)
   - Wall Art
   - Pillows & Cushions
   - Blankets & Throws
   - Mugs & Drinkware
   - Home Decor

3. Accessories (配饰)
   - Bags & Totes
   - Hats & Caps
   - Phone Cases
   - Stickers
   - Pins & Badges

4. Stationery (文具)
   - Notebooks & Journals
   - Greeting Cards
   - Stickers
   - Planners

5. Gifts (礼品)
   - For Her
   - For Him
   - For Kids
   - Personalized Gifts
```

**展示方式**:
- 粘性导航栏（顶部）
- 下拉菜单（二级分类）
- 产品数量标注

---

#### B. Shop by Style（按风格浏览）
**优先级**: ⭐⭐⭐

**风格标签**:
- Minimalist（极简）
- Vintage（复古）
- Bohemian（波西米亚）
- Modern（现代）
- Kawaii（可爱）
- Abstract（抽象）
- Nature（自然）
- Geometric（几何）

**实现方式**: AI 图像识别 + 人工标注

---

#### C. Shop by Color（按颜色浏览）
**优先级**: ⭐⭐

**色系分类**:
- Black & White（黑白）
- Pastels（粉彩）
- Earth Tones（大地色）
- Bright & Bold（鲜艳）
- Neutrals（中性色）

**展示**: 色块选择器

---

### 2.4 社交维度（增长）

#### A. Staff Picks（编辑精选）
**优先级**: ⭐⭐⭐⭐

**规则**:
- 设计质量高
- 独特性强
- 符合品牌调性
- 每月更新

**展示**: 首页专区 + 专题页

**目标**: 建立品牌权威性

---

#### B. Artist Spotlight（艺术家推荐）
**优先级**: ⭐⭐⭐

**规则**:
- 合作艺术家作品
- 粉丝数 > 1000
- 作品质量高
- 轮播展示

**展示**: 艺术家专页 + 首页轮播

**目标**: 建立社区生态

---

#### C. User Favorites（用户最爱）
**优先级**: ⭐⭐⭐

**规则**:
- 收藏量 Top 50
- 近 30 天数据
- 按收藏量排序

**社交证明**: "1.2K people love this"

---

## 3. 技术实现要求

### 3.1 数据结构

#### 产品表扩展字段
```sql
ALTER TABLE base_products ADD COLUMN (
  -- 营销标签
  is_new BOOLEAN DEFAULT FALSE,
  is_bestseller BOOLEAN DEFAULT FALSE,
  is_trending BOOLEAN DEFAULT FALSE,
  is_limited BOOLEAN DEFAULT FALSE,
  is_on_sale BOOLEAN DEFAULT FALSE,
  
  -- 季节标签
  season_tags TEXT, -- JSON: ["spring", "summer"]
  holiday_tags TEXT, -- JSON: ["valentines", "christmas"]
  
  -- 风格标签
  style_tags TEXT, -- JSON: ["minimalist", "vintage"]
  color_tags TEXT, -- JSON: ["black", "white"]
  
  -- 统计数据
  view_count INTEGER DEFAULT 0,
  favorite_count INTEGER DEFAULT 0,
  sales_count INTEGER DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  
  -- 推荐权重
  recommendation_score REAL DEFAULT 0,
  trending_score REAL DEFAULT 0,
  
  -- 时间戳
  last_viewed_at TEXT,
  last_sold_at TEXT,
  trending_updated_at TEXT
);
```

#### 推荐配置表
```sql
CREATE TABLE recommendation_config (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL, -- 'new_arrivals', 'bestsellers', etc.
  enabled BOOLEAN DEFAULT TRUE,
  priority INTEGER DEFAULT 0,
  max_items INTEGER DEFAULT 12,
  refresh_interval INTEGER DEFAULT 3600, -- seconds
  rules TEXT, -- JSON rules
  created_at TEXT,
  updated_at TEXT
);
```

#### 用户行为表
```sql
CREATE TABLE user_behaviors (
  id INTEGER PRIMARY KEY,
  user_id TEXT,
  session_id TEXT,
  product_id INTEGER,
  action TEXT, -- 'view', 'favorite', 'add_to_cart', 'purchase'
  duration INTEGER, -- seconds
  created_at TEXT,
  FOREIGN KEY (product_id) REFERENCES base_products(id)
);
```

---

### 3.2 API 端点

#### A. 获取推荐列表
```
GET /api/v2/recommendations/:category
```

**参数**:
- `category`: new_arrivals | bestsellers | trending | seasonal | for_you
- `limit`: 默认 12
- `offset`: 分页偏移
- `user_id`: 用户ID（个性化推荐）

**响应**:
```json
{
  "code": 200,
  "data": {
    "category": "new_arrivals",
    "title": "New Arrivals",
    "description": "Fresh designs just for you",
    "products": [...],
    "meta": {
      "total": 48,
      "page": 1,
      "limit": 12,
      "updated_at": "2026-01-17T14:00:00Z"
    }
  }
}
```

---

#### B. 获取相似产品
```
GET /api/v2/products/:id/similar
```

**参数**:
- `limit`: 默认 8
- `algorithm`: style | price | category

---

#### C. 记录用户行为
```
POST /api/v2/behaviors
```

**请求体**:
```json
{
  "user_id": "user_123",
  "session_id": "session_456",
  "product_id": 789,
  "action": "view",
  "duration": 45
}
```

---

### 3.3 性能要求

| 指标 | 要求 | 说明 |
|------|------|------|
| 响应时间 | < 200ms | P95 |
| 缓存命中率 | > 80% | Redis |
| 推荐准确率 | > 70% | A/B测试 |
| 更新频率 | 实时/小时/天 | 按类别 |
| 并发支持 | 1000+ QPS | CDN加速 |

---

### 3.4 缓存策略

```javascript
// 缓存层级
const CACHE_TTL = {
  new_arrivals: 3600,      // 1小时
  bestsellers: 1800,       // 30分钟
  trending: 300,           // 5分钟
  seasonal: 86400,         // 24小时
  for_you: 0,              // 不缓存（实时）
  similar: 3600            // 1小时
};

// 缓存键格式
const cacheKey = `rec:${category}:${userId}:${page}`;
```

---

## 4. 前端展示要求

### 4.1 首页布局

```
┌─────────────────────────────────────┐
│   Hero Banner (轮播)                │
├─────────────────────────────────────┤
│   New Arrivals (横向滚动)           │
├─────────────────────────────────────┤
│   Best Sellers (网格 4x3)           │
├─────────────────────────────────────┤
│   Trending Now (横向滚动)           │
├─────────────────────────────────────┤
│   Seasonal Picks (网格 4x2)         │
├─────────────────────────────────────┤
│   Shop by Category (图标网格)       │
├─────────────────────────────────────┤
│   Limited Edition (横向滚动)        │
└─────────────────────────────────────┘
```

---

### 4.2 产品详情页布局

```
┌─────────────────────────────────────┐
│   产品图片 + 信息                    │
├─────────────────────────────────────┤
│   Similar Items (横向滚动)          │
├─────────────────────────────────────┤
│   Complete the Look (网格 2x2)      │
├─────────────────────────────────────┤
│   Customers Also Bought (横向滚动)  │
└─────────────────────────────────────┘
```

---

### 4.3 组件规范

#### 推荐区块组件
```html
<section class="recommendation-section">
  <div class="section-header">
    <h2 class="section-title">New Arrivals</h2>
    <a href="/collections/new" class="view-all">View All →</a>
  </div>
  <div class="products-carousel">
    <!-- 产品卡片 -->
  </div>
</section>
```

**样式要求**:
- 标题字号: 20px, 字重: 600
- 间距: 上下 48px
- 横向滚动: 隐藏滚动条
- 响应式: 移动端 2列，桌面端 4-6列

---

#### 标签徽章组件
```html
<div class="product-badge badge-new">NEW</div>
<div class="product-badge badge-bestseller">BEST SELLER</div>
<div class="product-badge badge-trending">TRENDING</div>
<div class="product-badge badge-sale">-30% OFF</div>
```

**颜色规范**:
- NEW: 深海蓝 `#2A3B4C`
- BEST SELLER: 金色 `#D4AF37`
- TRENDING: 橙色 `#FF6B35`
- SALE: 红色 `#E63946`

---

## 5. 数据分析要求

### 5.1 关键指标（KPI）

| 指标 | 定义 | 目标 |
|------|------|------|
| CTR | 点击率 | > 5% |
| CVR | 转化率 | > 3% |
| AOV | 平均订单价值 | > $50 |
| RPV | 每访客收入 | > $2 |
| 推荐贡献率 | 推荐产生的GMV占比 | > 30% |

---

### 5.2 A/B 测试

**测试维度**:
1. 推荐算法对比（协同过滤 vs 内容推荐）
2. 展示位置对比（首页 vs 详情页）
3. 标题文案对比（"New Arrivals" vs "Just In"）
4. 产品数量对比（8个 vs 12个）

**测试工具**: Google Optimize / Cloudflare Workers

---

### 5.3 监控报表

**日报**:
- 各推荐类别的曝光/点击/转化
- Top 10 推荐产品
- 用户行为热力图

**周报**:
- 推荐效果趋势
- A/B 测试结果
- 异常数据分析

**月报**:
- 推荐系统ROI
- 用户画像更新
- 优化建议

---

## 6. 实施路线图

### Phase 1: 基础推荐（2周）
- ✅ 数据库字段扩展
- ✅ New Arrivals 推荐
- ✅ Best Sellers 推荐
- ✅ 基础API开发
- ✅ 前端组件开发

### Phase 2: 营销推荐（2周）
- ✅ Trending Now 算法
- ✅ Seasonal Picks 规则
- ✅ On Sale 推荐
- ✅ Limited Edition 标记
- ✅ 标签徽章系统

### Phase 3: 个性化推荐（3周）
- ✅ 用户行为追踪
- ✅ For You 算法
- ✅ Similar Items 算法
- ✅ 协同过滤实现
- ✅ 实时推荐引擎

### Phase 4: 优化迭代（持续）
- ✅ A/B 测试平台
- ✅ 数据分析看板
- ✅ 算法优化
- ✅ 性能优化
- ✅ 用户反馈收集

---

## 7. 成功案例参考

### 7.1 Redbubble
- 强大的"Similar Designs"推荐
- 艺术家作品集推荐
- 风格标签系统

### 7.2 Society6
- "Curated Collections"编辑精选
- "Shop by Room"场景推荐
- 艺术家推荐系统

### 7.3 Printful
- "Trending Products"实时热门
- "Seasonal Best Sellers"季节推荐
- 品类交叉推荐

---

## 8. 风险与挑战

### 8.1 技术风险
- **冷启动问题**: 新用户无历史数据
  - 解决: 基于热门产品 + 随机探索
  
- **数据稀疏**: POD产品SKU多，购买频次低
  - 解决: 基于内容推荐 + 协同过滤混合

- **实时性能**: 个性化推荐计算复杂
  - 解决: 离线计算 + 在线缓存

### 8.2 业务风险
- **推荐同质化**: 用户看到相似产品
  - 解决: 探索-利用平衡（Exploration-Exploitation）
  
- **库存问题**: 推荐缺货产品
  - 解决: 实时库存检查 + 自动降权

---

## 9. 总结

推荐系统是提升跨境电商转化率的核心武器。通过**营销维度**（新品、畅销、热门、当季）+ **个性化维度**（为你推荐、相似产品）+ **社交维度**（编辑精选、艺术家推荐）的三维推荐策略，结合精准的数据分析和持续优化，预期可实现：

- 📈 转化率提升 30%+
- 💰 客单价提升 25%+
- ⏱️ 停留时长提升 50%+
- 🎯 用户满意度提升 40%+

---

**文档版本**: 1.0  
**创建日期**: 2026-01-17  
**维护者**: ManiDala Team  
**状态**: ✅ 待评审
