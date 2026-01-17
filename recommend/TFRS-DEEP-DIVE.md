
# TensorFlow Recommenders (TFRS) 深度解析

> Google 开源的深度学习推荐系统框架完全指南

---

## 目录

1. [核心概念](#核心概念)
2. [推荐模型详解](#推荐模型详解)
3. [完整实战案例](#完整实战案例)
4. [生产部署方案](#生产部署方案)
5. [性能优化技巧](#性能优化技巧)
6. [与现有系统集成](#与现有系统集成)

---

## 核心概念

### 1. TFRS 架构

```
┌─────────────────────────────────────────────────────────┐
│                    TFRS 架构层次                         │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐  │
│  │  应用层 (Application Layer)                       │  │
│  │  - 推荐 API                                       │  │
│  │  - 在线服务                                       │  │
│  └───────────────────────────────────────────────────┘  │
│                        ↓                                │
│  ┌───────────────────────────────────────────────────┐  │
│  │  模型层 (Model Layer)                             │  │
│  │  - 双塔模型 (Two-Tower)                          │  │
│  │  - 深度交叉网络 (DCN)                            │  │
│  │  - 序列模型 (Sequential)                         │  │
│  └───────────────────────────────────────────────────┘  │
│                        ↓                                │
│  ┌───────────────────────────────────────────────────┐  │
│  │  任务层 (Task Layer)                              │  │
│  │  - 检索任务 (Retrieval)                          │  │
│  │  - 排序任务 (Ranking)                            │  │
│  │  - 多任务学习 (Multi-Task)                       │  │
│  └───────────────────────────────────────────────────┘  │
│                        ↓                                │
│  ┌───────────────────────────────────────────────────┐  │
│  │  特征层 (Feature Layer)                           │  │
│  │  - 用户特征                                       │  │
│  │  - 物品特征                                       │  │
│  │  - 上下文特征                                     │  │
│  └───────────────────────────────────────────────────┘  │
│                        ↓                                │
│  ┌───────────────────────────────────────────────────┐  │
│  │  数据层 (Data Layer)                              │  │
│  │  - TensorFlow Dataset                             │  │
│  │  - 数据预处理                                     │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 2. 推荐系统两阶段

#### 阶段 1: 召回 (Retrieval)
**目标**: 从百万级商品中快速筛选出候选集（几百个）

```python
# 双塔模型用于召回
class RetrievalModel(tfrs.Model):
    def __init__(self):
        super().__init__()
        # 用户塔：将用户特征编码为向量
        self.user_model = UserTower()
        # 物品塔：将物品特征编码为向量
        self.item_model = ItemTower()
        # 检索任务：最大化用户-物品向量相似度
        self.task = tfrs.tasks.Retrieval()
```

**原理**: 
- 用户向量 × 物品向量 = 相似度分数
- 使用 ANN (近似最近邻) 快速检索
- 时间复杂度: O(log n)

#### 阶段 2: 排序 (Ranking)
**目标**: 对候选集进行精排，预测点击率/转化率

```python
# 深度交叉网络用于排序
class RankingModel(tfrs.Model):
    def __init__(self):
        super().__init__()
        # 特征交叉层
        self.cross_layer = tfrs.layers.dcn.Cross()
        # 深度网络
        self.deep_layer = DeepNetwork()
        # 排序任务：预测评分
        self.task = tfrs.tasks.Ranking()
```

**原理**:
- 输入: 用户特征 + 物品特征 + 上下文特征
- 输出: 预测分数（点击率、转化率等）
- 时间复杂度: O(n) 但 n 很小（候选集）

---

## 推荐模型详解

### 1. 双塔模型 (Two-Tower Model)

#### 架构图
```
用户特征                     物品特征
   ↓                           ↓
[用户ID]                    [物品ID]
[年龄]                      [类别]
[性别]                      [价格]
[历史行为]                  [标签]
   ↓                           ↓
┌─────────┐               ┌─────────┐
│ 用户塔  │               │ 物品塔  │
│ Embedding               │ Embedding
│ + Dense                 │ + Dense
└─────────┘               └─────────┘
   ↓                           ↓
[128维向量]               [128维向量]
   └───────────┬───────────────┘
               ↓
          点积相似度
               ↓
           推荐分数
```

#### 完整代码实现

```python
import tensorflow as tf
import tensorflow_recommenders as tfrs
from typing import Dict, Text

class UserModel(tf.keras.Model):
    """用户塔模型"""
    
    def __init__(self, user_ids, embedding_dim=128):
        super().__init__()
        
        # 用户ID嵌入
        self.user_embedding = tf.keras.Sequential([
            tf.keras.layers.StringLookup(
                vocabulary=user_ids,
                mask_token=None
            ),
            tf.keras.layers.Embedding(
                len(user_ids) + 1,
                embedding_dim
            )
        ])
        
        # 用户特征处理
        self.age_embedding = tf.keras.layers.Embedding(100, 8)
        self.gender_embedding = tf.keras.layers.Embedding(3, 4)
        
        # 深度网络
        self.dense_layers = tf.keras.Sequential([
            tf.keras.layers.Dense(256, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(128, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(embedding_dim)
        ])
    
    def call(self, features):
        # 用户ID嵌入
        user_emb = self.user_embedding(features['user_id'])
        
        # 其他特征嵌入
        age_emb = self.age_embedding(features['age'])
        gender_emb = self.gender_embedding(features['gender'])
        
        # 拼接所有特征
        concatenated = tf.concat([
            user_emb,
            age_emb,
            gender_emb
        ], axis=1)
        
        # 通过深度网络
        return self.dense_layers(concatenated)


class ItemModel(tf.keras.Model):
    """物品塔模型"""
    
    def __init__(self, item_ids, categories, embedding_dim=128):
        super().__init__()
        
        # 物品ID嵌入
        self.item_embedding = tf.keras.Sequential([
            tf.keras.layers.StringLookup(
                vocabulary=item_ids,
                mask_token=None
            ),
            tf.keras.layers.Embedding(
                len(item_ids) + 1,
                embedding_dim
            )
        ])
        
        # 类别嵌入
        self.category_embedding = tf.keras.Sequential([
            tf.keras.layers.StringLookup(
                vocabulary=categories,
                mask_token=None
            ),
            tf.keras.layers.Embedding(
                len(categories) + 1,
                32
            )
        ])
        
        # 价格归一化
        self.price_normalization = tf.keras.layers.Normalization()
        
        # 深度网络
        self.dense_layers = tf.keras.Sequential([
            tf.keras.layers.Dense(256, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(128, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(embedding_dim)
        ])
    
    def call(self, features):
        # 物品ID嵌入
        item_emb = self.item_embedding(features['item_id'])
        
        # 类别嵌入
        category_emb = self.category_embedding(features['category'])
        
        # 价格归一化
        price_norm = self.price_normalization(
            tf.reshape(features['price'], [-1, 1])
        )
        
        # 拼接所有特征
        concatenated = tf.concat([
            item_emb,
            category_emb,
            price_norm
        ], axis=1)
        
        # 通过深度网络
        return self.dense_layers(concatenated)


class TwoTowerModel(tfrs.Model):
    """双塔推荐模型"""
    
    def __init__(self, user_model, item_model, items_dataset):
        super().__init__()
        
        self.user_model = user_model
        self.item_model = item_model
        
        # 检索任务
        self.task = tfrs.tasks.Retrieval(
            metrics=tfrs.metrics.FactorizedTopK(
                candidates=items_dataset.batch(128).map(
                    lambda x: (x['item_id'], self.item_model(x))
                )
            )
        )
    
    def compute_loss(self, features, training=False):
        # 计算用户向量
        user_embeddings = self.user_model({
            'user_id': features['user_id'],
            'age': features['age'],
            'gender': features['gender']
        })
        
        # 计算物品向量
        item_embeddings = self.item_model({
            'item_id': features['item_id'],
            'category': features['category'],
            'price': features['price']
        })
        
        # 计算检索损失
        return self.task(user_embeddings, item_embeddings)


# 训练示例
def train_two_tower_model():
    # 1. 准备数据
    train_data = tf.data.Dataset.from_tensor_slices({
        'user_id': ['user_1', 'user_2', 'user_3'],
        'age': [25, 30, 35],
        'gender': [0, 1, 0],
        'item_id': ['item_a', 'item_b', 'item_c'],
        'category': ['apparel', 'home', 'accessories'],
        'price': [29.99, 49.99, 19.99]
    })
    
    # 2. 构建模型
    user_model = UserModel(user_ids=['user_1', 'user_2', 'user_3'])
    item_model = ItemModel(
        item_ids=['item_a', 'item_b', 'item_c'],
        categories=['apparel', 'home', 'accessories']
    )
    
    items_dataset = tf.data.Dataset.from_tensor_slices({
        'item_id': ['item_a', 'item_b', 'item_c'],
        'category': ['apparel', 'home', 'accessories'],
        'price': [29.99, 49.99, 19.99]
    })
    
    model = TwoTowerModel(user_model, item_model, items_dataset)
    
    # 3. 编译模型
    model.compile(optimizer=tf.keras.optimizers.Adagrad(0.1))
    
    # 4. 训练模型
    model.fit(
        train_data.batch(32),
        epochs=10,
        verbose=1
    )
    
    # 5. 保存模型
    tf.saved_model.save(model, 'saved_models/two_tower')
    
    return model
```

### 2. 深度交叉网络 (Deep & Cross Network)

#### 架构图
```
用户特征 + 物品特征 + 上下文特征
              ↓
        [特征拼接]
              ↓
    ┌─────────┴─────────┐
    ↓                   ↓
[交叉层]            [深度层]
 Cross               Dense
 Cross               Dense
 Cross               Dense
    ↓                   ↓
    └─────────┬─────────┘
              ↓
          [输出层]
              ↓
         预测分数
```

#### 完整代码实现

```python
class DCNModel(tfrs.Model):
    """深度交叉网络排序模型"""
    
    def __init__(self, feature_columns, cross_layers=3, deep_layers=[512, 256, 128]):
        super().__init__()
        
        # 特征处理
        self.feature_layer = tf.keras.layers.DenseFeatures(feature_columns)
        
        # 交叉层
        self.cross_layers = [
            tfrs.layers.dcn.Cross()
            for _ in range(cross_layers)
        ]
        
        # 深度层
        self.deep_layers = [
            tf.keras.layers.Dense(units, activation='relu')
            for units in deep_layers
        ]
        
        # 输出层
        self.output_layer = tf.keras.layers.Dense(1, activation='sigmoid')
        
        # 排序任务
        self.task = tfrs.tasks.Ranking(
            loss=tf.keras.losses.BinaryCrossentropy(),
            metrics=[
                tf.keras.metrics.AUC(name='auc'),
                tf.keras.metrics.Precision(name='precision'),
                tf.keras.metrics.Recall(name='recall')
            ]
        )
    
    def call(self, features):
        # 特征处理
        x = self.feature_layer(features)
        
        # 交叉层分支
        cross_output = x
        for cross_layer in self.cross_layers:
            cross_output = cross_layer(cross_output)
        
        # 深度层分支
        deep_output = x
        for deep_layer in self.deep_layers:
            deep_output = deep_layer(deep_output)
        
        # 拼接两个分支
        combined = tf.concat([cross_output, deep_output], axis=1)
        
        # 输出预测
        return self.output_layer(combined)
    
    def compute_loss(self, features, training=False):
        labels = features.pop('label')
        predictions = self(features)
        return self.task(labels=labels, predictions=predictions)


# 使用示例
def train_dcn_model():
    # 定义特征列
    feature_columns = [
        tf.feature_column.numeric_column('age'),
        tf.feature_column.numeric_column('price'),
        tf.feature_column.categorical_column_with_vocabulary_list(
            'category',
            ['apparel', 'home', 'accessories']
        )
    ]
    
    # 构建模型
    model = DCNModel(feature_columns)
    
    # 编译
    model.compile(optimizer='adam')
    
    # 训练数据
    train_data = tf.data.Dataset.from_tensor_slices({
        'age': [25, 30, 35],
        'price': [29.99, 49.99, 19.99],
        'category': ['apparel', 'home', 'accessories'],
        'label': [1, 0, 1]
    })
    
    # 训练
    model.fit(train_data.batch(32), epochs=10)
    
    return model
```

### 3. 序列推荐模型 (Sequential Model)

#### 架构图
```
用户历史行为序列
[item_1, item_2, item_3, ...]
         ↓
    [Embedding]
         ↓
      [LSTM]
         ↓
    [Attention]
         ↓
    [用户向量]
         ↓
    与候选物品计算相似度
```

#### 完整代码实现

```python
class SequentialModel(tfrs.Model):
    """序列推荐模型"""
    
    def __init__(self, item_ids, embedding_dim=64, lstm_units=128):
        super().__init__()
        
        # 物品嵌入
        self.item_embedding = tf.keras.Sequential([
            tf.keras.layers.StringLookup(
                vocabulary=item_ids,
                mask_token=None
            ),
            tf.keras.layers.Embedding(
                len(item_ids) + 1,
                embedding_dim,
                mask_zero=True
            )
        ])
        
        # LSTM 层
        self.lstm = tf.keras.layers.LSTM(
            lstm_units,
            return_sequences=True
        )
        
        # 注意力层
        self.attention = tf.keras.layers.MultiHeadAttention(
            num_heads=4,
            key_dim=32
        )
        
        # 全局池化
        self.pooling = tf.keras.layers.GlobalAveragePooling1D()
        
        # 输出层
        self.output_dense = tf.keras.layers.Dense(embedding_dim)
        
        # 检索任务
        self.task = tfrs.tasks.Retrieval()
    
    def call(self, features):
        # 历史序列嵌入
        sequence_embeddings = self.item_embedding(
            features['history_items']
        )
        
        # LSTM 处理
        lstm_output = self.lstm(sequence_embeddings)
        
        # 注意力机制
        attention_output = self.attention(
            query=lstm_output,
            value=lstm_output,
            key=lstm_output
        )
        
        # 池化
        pooled = self.pooling(attention_output)
        
        # 输出用户向量
        return self.output_dense(pooled)
    
    def compute_loss(self, features, training=False):
        # 用户序列向量
        user_embeddings = self(features)
        
        # 目标物品向量
        item_embeddings = self.item_embedding(features['target_item'])
        
        # 计算损失
        return self.task(user_embeddings, item_embeddings)
```

---

## 完整实战案例

### 案例: 电商产品推荐系统

#### 1. 数据准备

```python
import pandas as pd
import tensorflow as tf

# 加载数据
def load_data():
    # 用户数据
    users = pd.DataFrame({
        'user_id': ['u1', 'u2', 'u3'],
        'age': [25, 30, 35],
        'gender': ['M', 'F', 'M'],
        'city': ['NYC', 'LA', 'SF']
    })
    
    # 产品数据
    products = pd.DataFrame({
        'product_id': ['p1', 'p2', 'p3'],
        'name': ['T-Shirt', 'Mug', 'Poster'],
        'category': ['Apparel', 'Home', 'Art'],
        'price': [29.99, 14.99, 19.99],
        'tags': [['mandala', 'geometric'], ['ceramic', 'art'], ['print', 'wall']]
    })
    
    # 交互数据
    interactions = pd.DataFrame({
        'user_id': ['u1', 'u1', 'u2', 'u2', 'u3'],
        'product_id': ['p1', 'p2', 'p2', 'p3', 'p1'],
        'rating': [5, 4, 5, 3, 4],
        'timestamp': pd.date_range('2026-01-01', periods=5, freq='D')
    })
    
    return users, products, interactions


# 转换为 TensorFlow Dataset
def create_tf_dataset(interactions, users, products):
    # 合并数据
    data = interactions.merge(users, on='user_id').merge(products, on='product_id')
    
    # 转换为字典
    dataset_dict = {
        'user_id': data['user_id'].values,
        'age': data['age'].values,
        'gender': data['gender'].values,
        'product_id': data['product_id'].values,
        'category': data['category'].values,
        'price': data['price'].values,
        'rating': data['rating'].values
    }
    
    # 创建 Dataset
    dataset = tf.data.Dataset.from_tensor_slices(dataset_dict)
    
    return dataset
```

#### 2. 构建完整推荐系统

```python
class EcommerceRecommender:
    """电商推荐系统"""
    
    def __init__(self):
        self.retrieval_model = None
        self.ranking_model = None
        self.index = None
    
    def build_retrieval_model(self, users, products):
        """构建召回模型"""
        user_ids = users['user_id'].unique()
        product_ids = products['product_id'].unique()
        categories = products['category'].unique()
        
        # 用户模型
        user_model = UserModel(user_ids)
        
        # 产品模型
        item_model = ItemModel(product_ids, categories)
        
        # 产品数据集
        products_dataset = tf.data.Dataset.from_tensor_slices({
            'item_id': products['product_id'].values,
            'category': products['category'].values,
            'price': products['price'].values
        })
        
        # 双塔模型
        self.retrieval_model = TwoTowerModel(
            user_model,
            item_model,
            products_dataset
        )
        
        return self.retrieval_model
    
    def train_retrieval(self, train_dataset, epochs=10):
        """训练召回模型"""
        self.retrieval_model.compile(
            optimizer=tf.keras.optimizers.Adagrad(0.1)
        )
        
        history = self.retrieval_model.fit(
            train_dataset.batch(32),
            epochs=epochs,
            verbose=1
        )
        
        return history
    
    def build_index(self, products):
        """构建检索索引"""
        # 使用 ScaNN 构建高效索引
        import scann
        
        # 获取所有产品的向量
        product_embeddings = []
        product_ids = []
        
        for _, product in products.iterrows():
            embedding = self.retrieval_model.item_model({
                'item_id': tf.constant([product['product_id']]),
                'category': tf.constant([product['category']]),
                'price': tf.constant([product['price']])
            })
            product_embeddings.append(embedding.numpy()[0])
            product_ids.append(product['product_id'])
        
        product_embeddings = np.array(product_embeddings)
        
        # 构建 ScaNN 索引
        self.index = scann.scann_ops_pybind.builder(
            product_embeddings,
            10,
            "dot_product"
        ).tree(
            num_leaves=100,
            num_leaves_to_search=10
        ).score_ah(
            2,
            anisotropic_quantization_threshold=0.2
        ).reorder(100).build()
        
        self.product_ids = product_ids
        
        return self.index
    
    def recommend(self, user_features, top_k=10):
        """生成推荐"""
        # 1. 召回阶段：获取用户向量
        user_embedding = self.retrieval_model.user_model(user_features)
        
        # 2. 使用索引快速检索
        neighbors, distances = self.index.search(
            user_embedding.numpy(),
            final_num_neighbors=top_k
        )
        
        # 3. 返回推荐结果
        recommendations = [
            {
                'product_id': self.product_ids[idx],
                'score': float(dist)
            }
            for idx, dist in zip(neighbors[0], distances[0])
        ]
        
        return recommendations


# 使用示例
def main():
    # 1. 加载数据
    users, products, interactions = load_data()
    
    # 2. 创建数据集
    train_dataset = create_tf_dataset(interactions, users, products)
    
    # 3. 构建推荐系统
    recommender = EcommerceRecommender()
    recommender.build_retrieval_model(users, products)
    
    # 4. 训练模型
    recommender.train_retrieval(train_dataset, epochs=10)
    
    # 5. 构建索引
    recommender.build_index(products)
    
    # 6. 生成推荐
    user_features = {
        'user_id': tf.constant(['u1']),
        'age': tf.constant([25]),
        'gender': tf.constant([0])
    }
    
    recommendations = recommender.recommend(user_features, top_k=5)
    print("Recommendations:", recommendations)
    
    return recommender
```

---

## 生产部署方案

### 1. TensorFlow Serving 部署

```bash
# 1. 导出模型
python export_model.py

# 2. 启动 TF Serving
docker run -p 8501:8501 \
  --mount type=bind,source=/path/to/model,target=/models/recommender \
  -e MODEL_NAME=recommender \
  -t tensorflow/serving

# 3. 测试 API
curl -X POST http://localhost:8501/v1/models/recommender:predict \
  -H "Content-Type: application/json" \
  -d '{
    "instances": [
      {
        "user_id": "u1",
        "age": 25,
        "gender": 0
      }
    ]
  }'
```

### 2. 与 Cloudflare Workers 集成

```javascript
// cloudflare-worker.js
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    if (url.pathname === '/api/recommendations') {
      // 1. 获取用户特征
      const userId = url.searchParams.get('user_id');
      
      // 2. 调用 TF Serving
      const tfServingUrl = 'http://your-tf-serving:8501/v1/models/recommender:predict';
      const response = await fetch(tfServingUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{
            user_id: userId,
            age: 25,
            gender: 0
          }]
        })
      });
      
      const predictions = await response.json();
      
      // 3. 返回推荐结果
      return new Response(JSON.stringify({
        code: 200,
        data: predictions.predictions
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    return new Response('Not Found', { status: 404 });
  }
};
```

---

## 性能优化技巧

### 1. 模型量化

```python
# 量化模型以减小大小和提升速度
converter = tf.lite.TFLiteConverter.from_saved_model('saved_model')
converter.optimizations = [tf.lite.Optimize.DEFAULT]
converter.target_spec.supported_types = [tf.float16]
quantized_model = converter.convert()

# 保存量化模型
with open('model_quantized.tflite', 'wb') as f:
    f.write(quantized_model)
```

### 2. 批量推理

```python
@tf.function
def batch_predict(user_ids, batch_size=128):
    """批量预测"""
    predictions = []
    for i in range(0, len(user_ids), batch_size):
        batch = user_ids[i:i+batch_size]
        pred = model.predict(batch)
        predictions.append(pred)
    return tf.concat(predictions, axis=0)
```

### 3. 缓存策略

```python
import redis

class CachedRecommender:
    def __init__(self, model, redis_client):
        self.model = model
        self.redis = redis_client
        self.cache_ttl = 3600  # 1小时
    
    def recommend(self, user_id, top_k=10):
        # 检查缓存
        cache_key = f"rec:{user_id}:{top_k}"
        cached = self.redis.get(cache_key)
        
        if cached:
            return json.loads(cached)
        
        # 生成推荐
        recommendations = self.model.recommend(user_id, top_k)
        
        # 写入缓存
        self.redis.setex(
            cache_key,
            self.cache_ttl,
            json.dumps(recommendations)
        )
        
        return recommendations
```

---

## 总结

### TFRS 适用场景

✅ **大规模推荐系统** (用户 > 100万)  
✅ **深度定制需求** (特殊业务逻辑)  
✅ **多模态推荐** (图片+文