# ManiDala 推荐与监控系统架构

## 系统划分

### 系统 1: 推荐系统 (Recommendation System)
**职责**: 为用户提供个性化的产品和图片推荐

### 系统 2: 监控系统 (Analytics & Monitoring System)
**职责**: 收集用户行为数据、分析推荐效果、系统性能监控

---

## 完整架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         前端应用                                 │
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │  推荐展示层      │              │  数据采集层      │        │
│  │  - 产品推荐组件  │              │  - 行为追踪      │        │
│  │  - 图片推荐组件  │              │  - 性能监控      │        │
│  │  - 个性化展示    │              │  - 错误上报      │        │
│  └──────────────────┘              └──────────────────┘        │
│           │                                  │                  │
└───────────┼──────────────────────────────────┼──────────────────┘
            │                                  │
            ▼                                  ▼
┌─────────────────────────────┐    ┌─────────────────────────────┐
│   系统 1: 推荐系统           │    │   系统 2: 监控系统           │
├─────────────────────────────┤    ├─────────────────────────────┤
│                             │    │                             │
│  ┌────────────────────┐    │    │  ┌────────────────────┐    │
│  │ Recommendation     │    │    │  │ Analytics Worker   │    │
│  │ Worker             │    │    │  │                    │    │
│  │                    │    │    │  │ - 行为数据收集     │    │
│  │ - 产品推荐 API     │    │    │  │ - 实时统计         │    │
│  │ - 图片推荐 API     │    │    │  │ - 效果分析         │    │
│  │ - 个性化算法       │    │    │  │ - A/B 测试         │    │
│  │ - 热门榜单         │    │    │  └────────────────────┘    │
│  └────────────────────┘    │    │                             │
│           │                │    │  ┌────────────────────┐    │
│           ▼                │    │  │ Monitoring Worker  │    │
│  ┌────────────────────┐    │    │  │                    │    │
│  │ Image Worker       │    │    │  │ - 系统性能监控     │    │
│  │                    │    │    │  │ - 错误日志         │    │
│  │ - 向量搜索         │    │    │  │ - 告警通知         │    │
│  │ - 标签系统         │    │    │  │ - 健康检查         │    │
│  │ - 批量向量化       │    │    │  └────────────────────┘    │
│  └────────────────────┘    │    │                             │
│           │                │    │           │                 │
└───────────┼────────────────┘    └───────────┼─────────────────┘
            │                                 │
            ▼                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                        共享数据层                                │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │ D1 Database  │  │ Vectorize    │  │ Analytics DB │         │
│  │              │  │ Index        │  │              │         │
│  │ - 产品数据   │  │              │  │ - 行为数据   │         │
│  │ - 图片数据   │  │ - 图片向量   │  │ - 统计数据   │         │
│  │ - 用户偏好   │  │ - 语义搜索   │  │ - 效果指标   │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │ KV Cache     │  │ R2 Storage   │  │ Queue        │         │
│  │              │  │              │  │              │         │
│  │ - 推荐缓存   │  │ - 日志文件   │  │ - 异步任务   │         │
│  │ - 热门榜单   │  │ - 报表数据   │  │ - 数据同步   │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 系统 1: 推荐系统详细设计

### 1.1 核心组件

#### A. Recommendation Worker
**部署**: `manidala-recommendation.soodooi2018.workers.dev`

**API 端点**:
```
GET  /api/products              # 产品推荐
GET  /api/images                # 图片推荐
GET  /api/recommendations       # 混合推荐
GET  /api/recommend/home        # 首页推荐
GET  /api/recommend/gallery     # 瀑布流推荐
GET  /api/recommend/similar     # 相似推荐
GET  /api/recommend/users       # 用户推荐
GET  /api/recommend/by-tag      # 标签推荐
```

**核心功能**:
- 双引擎推荐（向量 + 桶）
- 个性化算法
- 热门榜单生成
- 缓存管理

#### B. Image Worker
**部署**: `manidala-image.soodooi2018.workers.dev`

**API 端点**:
```
GET  /api/images/by-user/:userId    # 按用户获取
GET  /api/images/by-spu/:spuCode    # 按 SPU 获取
POST /api/images/batch              # 批量获取
POST /api/search/vector             # 向量搜索
GET  /api/images/trending           # 热门图片
GET  /api/images/latest             # 最新图片
```

**核心功能**:
- 向量搜索引擎
- 图片标签系统
- 批量向量化
- 图片元数据管理

### 1.2 推荐算法

#### 混合推荐策略
```javascript
{
  personalized: 0.40,    // 基于用户偏好
  trending: 0.25,        // 基于热度
  vector_similar: 0.20,  // 基于相似度
  explore: 0.15          // 随机探索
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

### 1.3 数据存储

**D1 Database (manidala-db)**:
- `base_products` - 产品数据
- `images` - 图片数据
- `user_preferences` - 用户偏好
- `tag_buckets` - 标签桶
- `user_buckets` - 用户桶
- `spu_buckets` - SPU 桶
- `trending_lists` - 热门榜单

**Vectorize Index**:
- 图片向量索引
- 语义搜索

**KV Cache**:
- 推荐结果缓存（5-60分钟）
- 热门榜单缓存

---

## 系统 2: 监控系统详细设计

### 2.1 核心组件

#### A. Analytics Worker
**部署**: `manidala-analytics.soodooi2018.workers.dev` (待创建)

**API 端点**:
```
POST /api/track/behavior        # 行为追踪
POST /api/track/impression      # 曝光追踪
POST /api/track/click           # 点击追踪
POST /api/track/conversion      # 转化追踪
GET  /api/stats/recommendations # 推荐效果统计
GET  /api/stats/products        # 产品统计
GET  /api/stats/users           # 用户统计
GET  /api/reports/daily         # 日报
GET  /api/reports/weekly        # 周报
```

**核心功能**:
- 实时行为数据收集
- 推荐效果分析
- A/B 测试管理
- 数据聚合和报表

#### B. Monitoring Worker
**部署**: `manidala-monitoring.soodooi2018.workers.dev` (待创建)

**API 端点**:
```
GET  /api/health                # 健康检查
GET  /api/metrics               # 性能指标
POST /api/alerts                # 告警通知
GET  /api/logs                  # 日志查询
GET  /api/errors                # 错误统计
```

**核心功能**:
- 系统性能监控
- 错误日志收集
- 告警通知
- 健康检查

### 2.2 数据采集

#### 前端埋点
```typescript
// 推荐曝光
trackImpression({
  type: 'recommendation',
  scene: 'homepage',
  products: [123, 456, 789],
  timestamp: Date.now()
});

// 推荐点击
trackClick({
  type: 'recommendation',
  product_id: 123,
  position: 2,
  reason: 'bestseller',
  timestamp: Date.now()
});

// 转化事件
trackConversion({
  type: 'purchase',
  product_id: 123,
  from_recommendation: true,
  timestamp: Date.now()
});
```

#### 服务端日志
```javascript
// 推荐请求日志
{
  timestamp: '2026-01-17T07:00:00Z',
  type: 'recommendation_request',
  scene: 'homepage',
  user_id: 'user_123',
  session_id: 'session_456',
  response_time: 150,
  product_count: 12
}

// 推荐结果日志
{
  timestamp: '2026-01-17T07:00:00Z',
  type: 'recommendation_result',
  products: [123, 456, 789],
  strategies: {
    personalized: 5,
    trending: 4,
    explore: 3
  }
}
```

### 2.3 数据存储

**Analytics DB (D1)**:
- `user_behaviors` - 用户行为记录
- `recommendation_logs` - 推荐日志
- `conversion_events` - 转化事件
- `ab_tests` - A/B 测试配置
- `performance_metrics` - 性能指标

**R2 Storage**:
- 原始日志文件（按日期分区）
- 聚合报表数据
- 导出数据

**Queue (Durable Objects)**:
- 异步数据处理
- 批量写入
- 数据同步

### 2.4 监控指标

#### 推荐系统指标
```javascript
{
  // 性能指标
  response_time_p50: 120,      // ms
  response_time_p95: 200,      // ms
  response_time_p99: 350,      // ms
  cache_hit_rate: 0.85,        // 85%
  
  // 业务指标
  ctr: 0.05,                   // 点击率 5%
  cvr: 0.03,                   // 转化率 3%
  recommendation_coverage: 0.8, // 推荐覆盖率 80%
  
  // 质量指标
  diversity: 0.7,              // 多样性
  novelty: 0.6,                // 新颖性
  serendipity: 0.5             // 惊喜度
}
```

#### 系统健康指标
```javascript
{
  // 可用性
  uptime: 0.9999,              // 99.99%
  error_rate: 0.001,           // 0.1%
  
  // 资源使用
  cpu_usage: 0.45,             // 45%
  memory_usage: 0.60,          // 60%
  
  // 请求量
  qps: 1200,                   // 每秒请求数
  daily_requests: 100000000    // 日请求量
}
```

---

## 系统交互流程

### 流程 1: 推荐请求
```
1. 用户访问页面
   ↓
2. 前端请求推荐 API
   ↓
3. 推荐系统返回结果
   ↓
4. 前端展示推荐内容
   ↓
5. 监控系统记录曝光
```

### 流程 2: 用户交互
```
1. 用户点击推荐产品
   ↓
2. 前端发送点击事件
   ↓
3. 监控系统记录点击
   ↓
4. 推荐系统更新用户偏好
   ↓
5. 下次推荐更个性化
```

### 流程 3: 效果分析
```
1. 监控系统收集数据
   ↓
2. 定时任务聚合统计
   ↓
3. 生成分析报表
   ↓
4. 发现优化机会
   ↓
5. 调整推荐策略
```

---

## 部署架构

### 推荐系统部署
```bash
# 1. 部署 Recommendation Worker
cd workers/manidala-recommendation
wrangler deploy

# 2. 部署 Image Worker
cd workers/manidala-image
wrangler deploy

# 3. 初始化数据库
wrangler d1 execute manidala-db --file=database/migrations/005_recommendation_buckets.sql --remote

# 4. 初始化推荐桶
curl -X POST https://manidala-recommendation.soodooi2018.workers.dev/api/admin/init-buckets
```

### 监控系统部署 (待实现)
```bash
# 1. 创建 Analytics Worker
cd workers/manidala-analytics
wrangler deploy

# 2. 创建 Monitoring Worker
cd workers/manidala-monitoring
wrangler deploy

# 3. 初始化监控数据库
wrangler d1 execute manidala-analytics-db --file=database/migrations/analytics.sql --remote

# 4. 配置告警规则
curl -X POST https://manidala-monitoring.soodooi2018.workers.dev/api/alerts/config
```

---

## 开发优先级

### Phase 1: 推荐系统优化 (当前)
- ✅ 双引擎架构完成
- ✅ 产品推荐 API
- ✅ 图片推荐 API
- ✅ 前端集成指南
- 🔄 性能优化

### Phase 2: 监控系统基础 (1-2周)
- ⏳ 创建 Analytics Worker
- ⏳ 实现行为追踪 API
- ⏳ 基础数据收集
- ⏳ 简单统计报表

### Phase 3: 监控系统完善 (2-4周)
- ⏳ 创建 Monitoring Worker
- ⏳ 性能监控
- ⏳ 错误追踪
- ⏳ 告警系统

### Phase 4: 数据分析平台 (1-2个月)
- ⏳ 可视化看板
- ⏳ A/B 测试平台
- ⏳ 自动化报表
- ⏳ 智能优化建议

---

## 技术栈对比

| 组件 | 推荐系统 | 监控系统 |
|------|---------|---------|
| **计算** | Cloudflare Workers | Cloudflare Workers |
| **数据库** | D1 (manidala-db) | D1 (analytics-db) |
| **缓存** | KV | KV |
| **存储** | - | R2 |
| **队列** | - | Durable Objects |
| **向量** | Vectorize | - |
| **AI** | Cloudflare AI | - |

---

## 成本估算

### 推荐系统 (当前)
- Workers 请求: 免费额度内
- D1 数据库: 免费额度内
- Vectorize: $0.04/1M 查询
- **月成本**: < $10

### 监控系统 (预估)
- Workers 请求: 免费额度内
- D1 数据库: 免费额度内
- R2 存储: $0.015/GB
- Durable Objects: $0.15/M 请求
- **月成本**: < $20

### 总成本
- **月成本**: < $30
- **年成本**: < $360

---

## 总结

### 系统分离的优势
1. ✅ **职责清晰**: 推荐专注算法，监控专注数据
2. ✅ **独立扩展**: 各自优化，互不影响
3. ✅ **故障隔离**: 监控挂了不影响推荐
4. ✅ **团队协作**: 可以并行开发

### 系统协作的关键
1. 🔗 **统一数据格式**: 行为数据标准化
2. 🔗 **异步通信**: 避免同步依赖
3. 🔗 **共享存储**: D1 + KV 共享
4. 🔗 **API 网关**: 统一入口管理

---

**文档版本**: 1.0  
**创建日期**: 2026-01-17  
**维护者**: ManiDala Team