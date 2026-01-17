# ManiDala Scheduler Worker

定时任务调度器，负责自动化同步和并行处理。

## 功能

### 1. 自动定时同步
- **每天凌晨 2:00 (UTC)** 自动执行全量同步
- 可配置多个 Cron 时间（如每小时增量同步）

### 2. 并行处理
- 同时触发多个同步任务
- 可配置并发数（默认 10）
- 大幅提升同步速度

### 3. 同步类型

#### 增量同步（Incremental）
- 只同步最近更新的产品
- 适合频繁执行（每小时）
- 时间：< 5 分钟

#### 全量同步（Full）
- 同步所有产品
- 使用并行处理
- 时间：10-30 分钟

#### Shoplazza 同步
- 同步成品数据
- 并行处理多页
- 时间：< 5 分钟

## API 接口

### 健康检查
```bash
GET /health
```

### 手动触发增量同步
```bash
POST /sync/incremental
```

### 手动触发全量同步
```bash
POST /sync/full
```

### 手动触发 Shoplazza 同步
```bash
POST /sync/shoplazza
```

### 查看同步日志
```bash
GET /sync/logs?limit=20
```

### 查看同步状态
```bash
GET /sync/status
```

## 部署

```bash
cd manidala-v1/workers/manidala-scheduler
npx wrangler deploy
```

## 配置 Cron

在 `wrangler.toml` 中配置：

```toml
[triggers]
# 每天凌晨 2:00 (UTC)
crons = ["0 2 * * *"]

# 或者多个时间
# crons = ["0 2 * * *", "0 */6 * * *"]  # 每天2点 + 每6小时
```

## 性能优化

### 当前配置
- 并发数：10
- 每批延迟：100ms
- 超时时间：60秒

### 调整并发数
修改 `triggerParallelSync` 函数的 `concurrency` 参数：

```javascript
const listResult = await triggerParallelSync(env, 'base-products-list', {
  url: `${env.ADMIN_WORKER_URL}/api/v2/sync/base-products`,
  pages: 50,
  concurrency: 20  // 增加到 20
});
```

## 监控

### 查看日志
```bash
npx wrangler tail
```

### 查看 Cron 执行历史
在 Cloudflare Dashboard:
1. Workers & Pages
2. 选择 manidala-scheduler
3. Triggers 标签
4. 查看 Cron Triggers 执行历史

## 数据库表

需要创建 `sync_logs` 表：

```sql
CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_sync_logs_created ON sync_logs(created_at);
CREATE INDEX idx_sync_logs_type ON sync_logs(type);
```

## 性能对比

| 方案 | 10,000 产品 | 50,000 产品 |
|------|------------|------------|
| 串行同步 | 100 分钟 | 500 分钟 |
| Scheduler (并发10) | 10-20 分钟 | 50-100 分钟 |
| Scheduler (并发20) | 5-10 分钟 | 25-50 分钟 |

## 注意事项

1. **免费套餐限制**：每天 100,000 次请求
2. **CPU 时间**：每个请求最多 10ms（免费）
3. **D1 写入限制**：每天 100,000 行（免费）
4. **建议**：如果产品数 > 50,000，考虑升级到付费套餐

## 故障排查

### Cron 没有执行
1. 检查 wrangler.toml 配置
2. 查看 Cloudflare Dashboard 的 Cron Triggers
3. 确认时区（UTC）

### 同步失败
1. 查看日志：`npx wrangler tail`
2. 检查 Admin Worker 是否在线
3. 查看 sync_logs 表的错误信息

### 性能慢
1. 增加并发数
2. 减少批次延迟
3. 优化 Admin Worker 的数据库操作
