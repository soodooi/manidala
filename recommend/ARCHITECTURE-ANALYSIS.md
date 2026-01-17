# ManiDala 推荐系统架构分析

## 当前架构概览

### 1. 双引擎架构

```
┌─────────────────────────────────────────────────────────────┐
│                    推荐系统架构                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────┐                │
│  │   Image Worker  │    │  Recommendation │                │
│  │                 │◄──►│  Worker         │                │
│  │ • 向量搜索      │    │ • 桶引擎        │                │
│  │ • 标签系统      │    │ • 个性化推荐    │                │
│  │ • 批量向量化    │    │ • 热门榜单      │                │
│  └─────────────────┘    └─────────────────┘                │
│           │                       │                        │
│           ▼                       ▼                        │
│  ┌─────────────────────────────────────────────────────────┤
│  │              共享资源                                   │
│  │ • D1 Database (manidala-db)                            │
│  │ • Vectorize Index (manidala-image-index)               │
│  │ • Cloudflare AI                                        │
│  └─────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────┘
```

### 2. 核心组件

#### A. 向量引擎 (Vector Engine)
- **用途**: 以图搜图、文字搜图、相似推荐
- **技术**: Cloudflare Vectorize + BGE-base-en-v1.5
- **复杂度**: O(log n)
- **文件**: [`workers/manidala-image/src/modules/recommend-api.js`](../workers/manidala-image/src/modules/recommend-api.js)

#### B. 桶引擎 (Bucket Engine)
- **用途**: 按标签/用户/SPU 快速获取、热门榜单
- **技术**: 预计算 + JSON 存储
- **复杂度**: O(1)
- **文件**: [`workers/manidala-recommendation/src/bucket-engine.js`](../workers/manidala-recommendation/src/bucket-engine.js)

#### C. 偏好引擎 (Preference Engine)
- **用途**: 用户行为追踪、偏好计算
- **技术**: 行为权重累加
- **文件**: [`workers/manidala-recommendation/src/preference-engine.js`](../workers/manidala-recommendation/src/preference-engine.js)

### 3. 推荐策略

#### 混合推荐权重
```javascript
{
  personalized: 0.40,    // 个性化推荐（基于用户偏好）
  trending: 0.25,        // 热门推荐（基于统计）
  vector_similar: 0.20,  // 相似推荐（基于向量）
  explore: 0.15          // 探索推荐（随机新内容）
}
```

#### 用户行为权重
```javascript
{
  view: 1,      // 浏览
  click: 2,     // 点击
  like: 5,      // 点赞
  download: 8   // 下载
}
```

---

## 开源推荐系统方案对比

### 方案 1: Recombee (推荐 ⭐⭐⭐⭐⭐)

**优势**:
- ✅ 专业的推荐系统 SaaS
- ✅ 支持协同过滤 + 内容推荐
- ✅ 实时推荐，响应快 (<50ms)
- ✅ 提供 REST API，易集成
- ✅ 自动 A/B 测试
- ✅ 免费额度: 100K 请求/月

**劣势**:
- ❌ 第三方服务，数据隐私
- ❌ 超出免费额度后收费

**适用场景**: 快速上线，不想自建推荐系统

**集成示例**:
```javascript
// 安装: npm install recombee-api-client
import recombee from 'recombee-api-client';

const client = new recombee.ApiClient(
  'your-database-id',
  'your-api-token'
);

// 推荐产品
const recommendations = await client.send(
  new recombee.requests.RecommendItemsToUser(
    'user-123',
    20,
    { scenario: 'homepage' }
  )
);
```

**官网**: https://www.recombee.com/

---

### 方案 2: Apache Mahout (开源 ⭐⭐⭐)

**优势**:
- ✅ 完全开源，Apache 基金会项目
- ✅ 支持协同过滤、聚类、分类
- ✅ 可扩展到大规模数据

**劣势**:
- ❌ 基于 Java/Scala，需要 JVM
- ❌ 学习曲线陡峭
- ❌ 需要自己部署维护

**适用场景**: 大规模数据，有 Java 技术栈

**官网**: https://mahout.apache.org/

---

### 方案 3: LightFM (Python 开源 ⭐⭐⭐⭐)

**优势**:
- ✅ 轻量级，易上手
- ✅ 混合推荐（协同 + 内容）
- ✅ 支持隐式反馈（浏览、点击）
- ✅ Python 生态，易集成

**劣势**:
- ❌ 需要 Python 环境
- ❌ 实时性不如专业服务

**适用场景**: 中小规模，有 Python 技术栈

**安装**:
```bash
pip install lightfm
```

**示例**:
```python
from lightfm import LightFM
from lightfm.data import Dataset

# 构建数据集
dataset = Dataset()
dataset.fit(users, items)

# 训练模型
model = LightFM(loss='warp')
model.fit(interactions, epochs=30)

# 推荐
scores = model.predict(user_id, item_ids)
```

**GitHub**: https://github.com/lyst/lightfm

---

### 方案 4: TensorFlow Recommenders (TFRS) (⭐⭐⭐⭐)

**优势**:
- ✅ Google 官方推荐框架
- ✅ 深度学习推荐
- ✅ 支持双塔模型、序列推荐
- ✅ 可部署到 TensorFlow Serving

**劣势**:
- ❌ 需要深度学习知识
- ❌ 计算资源要求高

**适用场景**: 大规模、复杂推荐场景

**GitHub**: https://github.com/tensorflow/recommenders

---

### 方案 5: Surprise (Python 开源 ⭐⭐⭐⭐)

**优势**:
- ✅ 专注协同过滤
- ✅ 内置多种算法（SVD、KNN、NMF）
- ✅ 易于评估和调优
- ✅ 文档完善

**劣势**:
- ❌ 仅支持协同过滤
- ❌ 不支持内容推荐

**适用场景**: 基于评分/购买的推荐

**安装**:
```bash
pip install scikit-surprise
```

**示例**:
```python
from surprise import SVD, Dataset, Reader
from surprise.model_selection import cross_validate

# 加载数据
reader = Reader(rating_scale=(1, 5))
data = Dataset.load_from_df(df[['user', 'item', 'rating']], reader)

# 训练模型
algo = SVD()
cross_validate(algo, data, measures=['RMSE', 'MAE'], cv=5)

# 预测
algo.fit(trainset)
prediction = algo.predict(uid='user-123', iid='item-456')
```

**GitHub**: https://github.com/NicolasHug/Surprise

---

### 方案 6: 自建轻量级推荐 (当前方案优化 ⭐⭐⭐⭐⭐)

**优势**:
- ✅ 完全控制，无第三方依赖
- ✅ 基于 Cloudflare 生态，成本低
- ✅ 边缘计算，响应快
- ✅ 已有基础架构

**劣势**:
- ❌ 需要自己维护算法
- ❌ 功能不如专业系统完善

**适用场景**: 当前项目（已有基础）

---

## 推荐方案选择

### 短期方案（1-2个月）: 优化现有系统

**理由**:
1. 已有双引擎架构，基础扎实
2. Cloudflare 生态完整（D1 + Vectorize + AI）
3. 边缘计算，全球低延迟
4. 成本可控

**优化方向**:
1. ✅ 完善产品推荐 API
2. ✅ 增加协同过滤算法
3. ✅ 优化缓存策略
4. ✅ 添加 A/B 测试

---

### 中期方案（3-6个月）: 混合架构

**方案**: 自建 + Recombee

**架构**:
```
┌─────────────────────────────────────────┐
│  前端                                    │
├─────────────────────────────────────────┤
│  ┌──────────┐         ┌──────────┐     │
│  │ 图片推荐 │         │ 产品推荐 │     │
│  │ (自建)   │         │ (Recombee)│    │
│  └──────────┘         └──────────┘     │
│       │                     │           │
│       ▼                     ▼           │
│  ┌──────────┐         ┌──────────┐     │
│  │ Vectorize│         │ Recombee │     │
│  │ + Bucket │         │ API      │     │
│  └──────────┘         └──────────┘     │
└─────────────────────────────────────────┘
```

**优势**:
- 图片推荐用向量搜索（已有）
- 产品推荐用专业服务（快速）
- 各司其职，最优组合

---

### 长期方案（6个月+）: 全自建

**条件**:
- 用户量 > 10万
- 产品数 > 1万
- 有专职算法工程师

**技术栈**:
- 离线训练: Python + LightFM/TFRS
- 在线服务: Cloudflare Workers
- 特征存储: D1 + KV
- 模型部署: Workers AI

---

## 前端产品推荐实施建议

### 1. API 设计

#### A. 获取推荐产品
```
GET /api/products/recommendations
```

**参数**:
```javascript
{
  scene: 'homepage' | 'category' | 'detail' | 'cart',
  user_id?: string,
  product_id?: number,  // 相似推荐
  category_id?: number, // 分类推荐
  limit: 20,
  strategy: 'mixed' | 'trending' | 'new' | 'bestseller'
}
```

**响应**:
```json
{
  "code": 200,
  "data": {
    "products": [
      {
        "product_id": 123,
        "product_name": "Mandala T-Shirt",
        "price": "29.99",
        "main_image": "https://...",
        "category": "Apparel",
        "tags": ["new", "trending"],
        "_rec_reason": "bestseller",
        "_rec_score": 0.85
      }
    ],
    "total": 20,
    "scene": "homepage",
    "strategy": "mixed"
  }
}
```

---

#### B. 记录用户行为
```
POST /api/behaviors/track
```

**请求体**:
```json
{
  "user_id": "user_123",
  "session_id": "session_456",
  "action": "view" | "click" | "add_to_cart" | "purchase",
  "target_type": "product" | "image",
  "target_id": 789,
  "metadata": {
    "duration": 45,
    "source": "recommendation"
  }
}
```

---

### 2. 前端集成示例

#### React 组件
```typescript
// components/ProductRecommendations.tsx
import { useEffect, useState } from 'react';

interface Product {
  product_id: number;
  product_name: string;
  price: string;
  main_image: string;
  _rec_reason: string;
}

export function ProductRecommendations({ 
  scene = 'homepage',
  limit = 12 
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecommendations();
  }, [scene]);

  async function fetchRecommendations() {
    try {
      const res = await fetch(
        `/api/products/recommendations?scene=${scene}&limit=${limit}`
      );
      const data = await res.json();
      setProducts(data.data.products);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    } finally {
      setLoading(false);
    }
  }

  function trackClick(product: Product) {
    fetch('/api/behaviors/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'click',
        target_type: 'product',
        target_id: product.product_id,
        metadata: { source: 'recommendation', reason: product._rec_reason }
      })
    });
  }

  if (loading) return <div>Loading...</div>;

  return (
    <section className="recommendations">
      <h2>Recommended for You</h2>
      <div className="product-grid">
        {products.map(product => (
          <div 
            key={product.product_id}
            onClick={() => trackClick(product)}
          >
            <img src={product.main_image} alt={product.product_name} />
            <h3>{product.product_name}</h3>
            <p>${product.price}</p>
            {product._rec_reason === 'new' && <span className="badge">NEW</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
```

---

### 3. 推荐场景配置

```javascript
// config/recommendations.js
export const RECOMMENDATION_SCENES = {
  homepage: {
    title: 'Recommended for You',
    strategy: 'mixed',
    limit: 12,
    sections: [
      { type: 'new_arrivals', title: 'New Arrivals', limit: 8 },
      { type: 'bestsellers', title: 'Best Sellers', limit: 12 },
      { type: 'trending', title: 'Trending Now', limit: 8 }
    ]
  },
  
  category: {
    title: 'You May Also Like',
    strategy: 'personalized',
    limit: 20
  },
  
  detail: {
    title: 'Similar Products',
    strategy: 'similar',
    limit: 8
  },
  
  cart: {
    title: 'Complete Your Order',
    strategy: 'complementary',
    limit: 6
  }
};
```

---

### 4. 性能优化

#### A. 缓存策略
```javascript
// 客户端缓存
const CACHE_TTL = {
  homepage: 5 * 60 * 1000,      // 5分钟
  category: 10 * 60 * 1000,     // 10分钟
  detail: 30 * 60 * 1000,       // 30分钟
  trending: 1 * 60 * 1000       // 1分钟
};

// 使用 SWR 或 React Query
import useSWR from 'swr';

function useRecommendations(scene: string) {
  return useSWR(
    `/api/products/recommendations?scene=${scene}`,
    fetcher,
    { refreshInterval: CACHE_TTL[scene] }
  );
}
```

#### B. 懒加载
```javascript
// 使用 Intersection Observer
import { useInView } from 'react-intersection-observer';

function RecommendationSection() {
  const { ref, inView } = useInView({ triggerOnce: true });
  
  return (
    <div ref={ref}>
      {inView && <ProductRecommendations />}
    </div>
  );
}
```

---

## 总结

### 推荐技术栈

| 组件 | 技术选择 | 理由 |
|------|---------|------|
| 图片推荐 | Cloudflare Vectorize | 已有，向量搜索快 |
| 产品推荐 | 自建 + Recombee (可选) | 灵活可控 |
| 用户行为 | D1 Database | 边缘存储，低延迟 |
| 缓存 | Cloudflare KV | 全球分布，快速读取 |
| 前端 | React + SWR | 现代化，易维护 |

### 实施优先级

1. **P0 (立即)**: 完善产品推荐 API
2. **P1 (1周)**: 前端组件开发
3. **P2 (2周)**: 行为追踪系统
4. **P3 (1个月)**: 个性化算法优化
5. **P4 (2个月)**: A/B 测试平台

### 预期效果

- 📈 转化率提升: 20-30%
- 💰 客单价提升: 15-25%
- ⏱️ 停留时长提升: 30-50%
- 🎯 用户满意度提升: 25-40%

---

**文档版本**: 1.0  
**创建日期**: 2026-01-17  
**维护者**: ManiDala Team