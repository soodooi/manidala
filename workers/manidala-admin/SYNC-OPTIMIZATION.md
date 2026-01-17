# SDS 同步优化方案

## 当前问题
- 串行同步，速度慢
- 每天需要验证价格、上下架状态
- 同步时间过长

## 优化方案

### 方案 1：并行批处理（推荐）
**优点**：
- 实现简单，无需额外 Worker
- 可控制并发数，避免 API 限流
- 适合中等规模（< 50,000 产品）

**性能提升**：
- 当前：100 产品/分钟
- 优化后：500-1000 产品/分钟
- **提升 5-10 倍**

**实现**：
```javascript
// 并行处理，控制并发数为 10
const concurrency = 10;
for (let i = 0; i < items.length; i += concurrency) {
  const chunk = items.slice(i, i + concurrency);
  await Promise.all(chunk.map(item => syncProduct(item)));
}
```

### 方案 2：多 Worker 分片（高性能）
**优点**：
- 极高并发，可达 10,000+ 产品/分钟
- 适合大规模（> 50,000 产品）
- 自动扩展

**实现**：
- 主 Worker 分配任务（按页范围）
- 多个子请求并行执行
- 使用 `fetch()` 调用自己的 API

**示例**：
```javascript
// 主 Worker 触发 10 个并行任务
const tasks = [];
for (let i = 0; i < 10; i++) {
  const startPage = i * 10 + 1;
  const endPage = (i + 1) * 10;
  tasks.push(
    fetch(`https://manidala-admin.soodooi2018.workers.dev/api/v2/sync/base-products/range`, {
      method: 'POST',
      body: JSON.stringify({ startPage, endPage })
    })
  );
}
await Promise.all(tasks);
```

### 方案 3：Cloudflare Cron + Queues（企业级）
**优点**：
- 自动定时同步
- 最高性能和可靠性
- 失败自动重试

**需要**：
- Cloudflare Workers Paid Plan ($5/月)
- Cloudflare Queues

## 推荐实现：增量同步 + 并行处理

### 每日同步策略

**1. 快速验证（每小时）**
- 只同步最近更新的产品
- 验证价格变化
- 检查上下架状态
- 时间：< 1 分钟

**2. 完整同步（每天凌晨）**
- 全量同步所有产品
- 使用并行处理
- 时间：10-30 分钟（取决于产品数量）

### 代码实现

#### 1. 增量同步接口
```javascript
// POST /api/v2/sync/base-products/incremental
// 只同步最近 24 小时更新的产品
```

#### 2. 并行同步接口
```javascript
// POST /api/v2/sync/base-products/parallel
// 并发处理多个页面
```

#### 3. 价格验证接口
```javascript
// POST /api/v2/sync/base-products/verify-prices
// 快速验证所有产品价格
```

## 性能对比

| 方案 | 产品数量 | 同步时间 | 并发数 | 成本 |
|------|---------|---------|--------|------|
| 当前串行 | 10,000 | 100 分钟 | 1 | 免费 |
| 并行批处理 | 10,000 | 10-20 分钟 | 10 | 免费 |
| 多 Worker | 10,000 | 2-5 分钟 | 100 | 免费 |
| Cron + Queues | 100,000 | 10-20 分钟 | 1000+ | $5/月 |

## 建议

**如果产品数 < 10,000**：
→ 使用方案 1（并行批处理）

**如果产品数 10,000-50,000**：
→ 使用方案 2（多 Worker 分片）

**如果产品数 > 50,000**：
→ 使用方案 3（Cron + Queues）

## 下一步

1. 确认产品总数
2. 选择合适方案
3. 实现代码优化
4. 设置定时任务
5. 监控同步性能
