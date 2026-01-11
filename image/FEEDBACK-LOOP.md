# AI 反馈闭环系统设计

> **版本**: v1.0  
> **更新日期**: 2026-01-11  
> **目标**: 通过用户行为数据持续提升 AI 能力

---

## 1. 闭环架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         AI 反馈闭环系统                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌──────────┐      ┌──────────┐      ┌──────────┐      ┌──────────┐   │
│   │  AI 预测  │ ──▶ │ 用户行为  │ ──▶ │ 数据收集  │ ──▶ │ 模型优化  │   │
│   └──────────┘      └──────────┘      └──────────┘      └──────────┘   │
│        ▲                                                      │         │
│        └──────────────────────────────────────────────────────┘         │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. 反馈信号采集

### 2.1 运营显式反馈 (Admin 后台)

由内部运营人员在 Admin 后台操作，信号强度高、质量可控：

| 行为 | 信号 | 权重 | 操作位置 |
|------|------|------|----------|
| 确认标签 | ✅ 正向 | 1.0 | Admin - 图片详情 |
| 拒绝标签 | ❌ 负向 | 1.0 | Admin - 图片详情 |
| 添加标签 | ➕ 正向 | 1.0 | Admin - 图片详情 |
| 删除标签 | ➖ 负向 | 1.0 | Admin - 图片详情 |
| 修改描述 | 📝 修正 | 0.8 | Admin - 图片详情 |
| 批量审核 | 📋 批量 | 1.0 | Admin - 审核队列 |

**审核工作流**:
1. AI 预测完成后，图片进入"待审核"队列
2. 运营人员在 Admin 后台审核标签和描述
3. 确认/修正后标记为"已审核"
4. 审核数据用于优化 AI 模型

### 2.2 用户隐式反馈 (自动采集)

用户端无感知采集，通过行为推断：

| 行为 | 信号 | 权重 | 采集位置 |
|------|------|------|----------|
| 搜索点击 | 🔍 相关 | 0.6 | 搜索结果页 |
| 搜索跳过 | 🔍 不相关 | 0.3 | 搜索结果页 |
| 停留时间 | ⏱️ 兴趣 | 0.4 | 图片详情页 |
| 收藏 | ❤️ 喜欢 | 0.7 | 图片详情页 |
| 下载 | 📥 使用 | 0.8 | 图片详情页 |
| 购买 | 💰 转化 | 1.0 | 订单系统 |
| 相似搜索 | 🔄 关联 | 0.5 | 搜索系统 |

### 2.3 搜索行为信号

| 行为 | 信号 | 说明 |
|------|------|------|
| 查询-点击对 | Query → Image | 文本查询与点击图片的关联 |
| 图片-图片对 | Image → Image | 以图搜图的点击关联 |
| 筛选-结果对 | Filter → Results | 标签筛选与结果的关联 |
| 无结果查询 | Query → ∅ | 搜索无结果的查询词 |
| 翻页深度 | Pagination | 用户翻页行为 |

---

## 3. 数据存储设计

### 3.1 用户行为表 (user_behaviors)

```sql
CREATE TABLE user_behaviors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    session_id TEXT,
    
    -- 行为类型
    behavior_type TEXT NOT NULL,      -- 'tag_confirm', 'tag_reject', 'search_click', 'favorite', 'download', 'purchase'
    
    -- 关联实体
    image_id INTEGER,
    tag_id INTEGER,
    
    -- 搜索上下文
    search_query TEXT,                -- 搜索查询词
    search_type TEXT,                 -- 'text', 'image', 'tag'
    search_position INTEGER,          -- 结果排名位置
    
    -- 行为详情
    action_data TEXT,                 -- JSON: 额外数据
    
    -- 时间
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_behaviors_user ON user_behaviors(user_id);
CREATE INDEX idx_behaviors_image ON user_behaviors(image_id);
CREATE INDEX idx_behaviors_tag ON user_behaviors(tag_id);
CREATE INDEX idx_behaviors_type ON user_behaviors(behavior_type);
CREATE INDEX idx_behaviors_created ON user_behaviors(created_at);
```

### 3.2 搜索日志表 (search_logs)

```sql
CREATE TABLE search_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    session_id TEXT,
    
    -- 搜索信息
    query_type TEXT NOT NULL,         -- 'text', 'image', 'crop', 'tag'
    query_text TEXT,
    query_image_id INTEGER,
    query_tags TEXT,                  -- JSON 数组
    
    -- 结果信息
    results_count INTEGER,
    results_ids TEXT,                 -- JSON: 返回的图片 ID 列表
    clicked_ids TEXT,                 -- JSON: 被点击的图片 ID 列表
    
    -- 性能
    took_ms INTEGER,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_search_logs_query ON search_logs(query_text);
CREATE INDEX idx_search_logs_type ON search_logs(query_type);
```

### 3.3 标签统计表 (tag_statistics)

```sql
CREATE TABLE tag_statistics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tag_id INTEGER NOT NULL,
    
    -- 统计数据
    total_predictions INTEGER DEFAULT 0,   -- AI 预测次数
    confirmed_count INTEGER DEFAULT 0,     -- 用户确认次数
    rejected_count INTEGER DEFAULT 0,      -- 用户拒绝次数
    manual_added_count INTEGER DEFAULT 0,  -- 手动添加次数
    
    -- 准确率
    accuracy_rate REAL,                    -- confirmed / (confirmed + rejected)
    
    -- 搜索相关
    search_impressions INTEGER DEFAULT 0,  -- 搜索展示次数
    search_clicks INTEGER DEFAULT 0,       -- 搜索点击次数
    ctr REAL,                              -- 点击率
    
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tag_id) REFERENCES tag_taxonomy(id)
);
```

---

## 4. 闭环优化策略

### 4.1 标签置信度动态调整

根据用户反馈调整标签的展示阈值：

```javascript
// 伪代码: 动态置信度阈值
function getDisplayThreshold(tagId) {
  const stats = getTagStatistics(tagId);
  
  // 基础阈值
  let threshold = 0.7;
  
  // 根据准确率调整
  if (stats.accuracy_rate > 0.9) {
    threshold = 0.5;  // 高准确率，降低阈值，展示更多
  } else if (stats.accuracy_rate < 0.7) {
    threshold = 0.85; // 低准确率，提高阈值，减少错误
  }
  
  return threshold;
}
```

### 4.2 提示词优化

根据反馈数据优化 CLIP 提示词：

```javascript
// 收集高确认率的图片特征
async function optimizePrompts(tagCode) {
  // 获取该标签下确认率高的图片
  const confirmedImages = await getHighConfidenceImages(tagCode);
  
  // 分析共同特征
  const commonFeatures = analyzeFeatures(confirmedImages);
  
  // 生成新的提示词候选
  const newPrompts = generatePromptCandidates(commonFeatures);
  
  // A/B 测试新提示词
  return newPrompts;
}
```

### 4.3 搜索排序优化

利用点击数据优化搜索排序：

```javascript
// 混合排序: 向量相似度 + 点击率
function hybridRanking(results, query) {
  return results.map(r => ({
    ...r,
    finalScore: 
      r.vectorSimilarity * 0.6 +      // 向量相似度
      r.historicalCTR * 0.2 +          // 历史点击率
      r.tagRelevance * 0.2             // 标签相关性
  })).sort((a, b) => b.finalScore - a.finalScore);
}
```

### 4.4 描述质量评估

根据用户编辑行为评估描述质量：

```javascript
// 描述质量评分
function evaluateDescriptionQuality(imageId) {
  const behaviors = getBehaviors(imageId, 'description_edit');
  
  // 如果用户频繁编辑，说明 AI 描述质量不高
  const editRate = behaviors.length / totalViews;
  
  // 分析编辑内容，提取改进方向
  const editPatterns = analyzeEditPatterns(behaviors);
  
  return { editRate, editPatterns };
}
```

---

## 5. Admin 审核界面设计

### 5.1 审核队列页面

```
┌─────────────────────────────────────────────────────────────────────────┐
│  图片审核队列                                    待审核: 156 | 今日已审: 42 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  筛选: [全部 ▼] [待审核 ▼] [低置信度优先 ▼]              [批量审核]      │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ 📷 MND-2601-0078                                                │   │
│  │                                                                 │   │
│  │ AI 标签:                                                        │   │
│  │ ┌─────────┐ ┌─────────┐ ┌─────────┐                            │   │
│  │ │ 曼陀罗  │ │ 花卉    │ │ 线条艺术 │                            │   │
│  │ │ 92% [✓][✗] │ 85% [✓][✗] │ 88% [✓][✗]                         │   │
│  │ └─────────┘ └─────────┘ └─────────┘  [+ 添加标签]              │   │
│  │                                                                 │   │
│  │ AI 描述: "一幅精美的花卉曼陀罗..."  [✏️ 编辑]                   │   │
│  │                                                                 │   │
│  │                              [通过] [需修改] [跳过]             │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 批量审核模式

```
┌─────────────────────────────────────────────────────────────────────────┐
│  批量审核 - 已选择 12 张图片                                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐                       │
│  │ ☑️  │ │ ☑️  │ │ ☑️  │ │ ☑️  │ │ ☑️  │ │ ☑️  │                       │
│  └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘                       │
│                                                                         │
│  批量操作:                                                              │
│  [✓ 全部通过] [+ 添加标签: ______] [- 移除标签: ______]                │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.3 AI 准确率仪表盘

```
┌─────────────────────────────────────────────────────────────────────────┐
│  AI 标签准确率统计                                                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  整体准确率: 87.3%  ↑2.1% (vs 上周)                                     │
│                                                                         │
│  分类准确率:                                                            │
│  ├── 曼陀罗: 94.2% ████████████████████░░░░                            │
│  ├── 花卉:   89.1% ██████████████████░░░░░░                            │
│  ├── 几何:   85.6% █████████████████░░░░░░░                            │
│  ├── 抽象:   78.3% ███████████████░░░░░░░░░  ⚠️ 需关注                 │
│  └── 线条:   91.0% ██████████████████░░░░░░                            │
│                                                                         │
│  本周审核: 324 张 | 确认: 282 | 修正: 42                                │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 6. 数据分析与报表

### 6.1 标签准确率报表

```sql
-- 各标签准确率统计
SELECT 
  t.code,
  t.name_zh,
  s.total_predictions,
  s.confirmed_count,
  s.rejected_count,
  ROUND(s.accuracy_rate * 100, 2) as accuracy_pct
FROM tag_statistics s
JOIN tag_taxonomy t ON s.tag_id = t.id
ORDER BY s.accuracy_rate DESC;
```

### 6.2 搜索质量报表

```sql
-- 搜索点击率统计
SELECT 
  query_type,
  COUNT(*) as total_searches,
  AVG(CASE WHEN clicked_ids IS NOT NULL THEN 1 ELSE 0 END) as click_rate,
  AVG(took_ms) as avg_response_time
FROM search_logs
WHERE created_at > datetime('now', '-7 days')
GROUP BY query_type;
```

### 6.3 用户反馈趋势

```sql
-- 每日反馈趋势
SELECT 
  DATE(created_at) as date,
  behavior_type,
  COUNT(*) as count
FROM user_behaviors
WHERE created_at > datetime('now', '-30 days')
GROUP BY DATE(created_at), behavior_type
ORDER BY date;
```

---

## 7. 优化周期

### 7.1 实时优化 (Real-time)

- 标签置信度阈值动态调整
- 搜索排序权重微调
- 热门标签权重提升

### 7.2 每日优化 (Daily)

- 标签准确率统计更新
- 搜索 CTR 计算
- 异常检测 (准确率骤降)

### 7.3 每周优化 (Weekly)

- 提示词效果评估
- 低准确率标签分析
- 新标签候选发现

### 7.4 每月优化 (Monthly)

- 模型效果评估报告
- 提示词库更新
- 分类体系调整建议

---

## 8. 开发任务

| 任务 | 优先级 | 预估 | 阶段 | 位置 |
|------|--------|------|------|------|
| 用户行为表设计与创建 | P1 | 2h | Phase 3 | 数据库 |
| 隐式行为采集 API | P1 | 4h | Phase 5 | 前端/后端 |
| 搜索日志记录 | P1 | 3h | Phase 5 | 后端 |
| Admin 审核队列页面 | P1 | 8h | Phase 6 | Admin |
| Admin 标签确认/修改功能 | P1 | 6h | Phase 6 | Admin |
| Admin 批量审核功能 | P2 | 4h | Phase 6 | Admin |
| 标签统计定时任务 | P2 | 4h | Phase 6 | 后端 |
| 动态置信度阈值 | P2 | 4h | Phase 6 | 后端 |
| AI 准确率仪表盘 | P2 | 6h | Phase 6 | Admin |
| 提示词优化工具 | P3 | 8h | 后续 | Admin |

---

## 9. 预期效果

| 指标 | 初始值 | 3个月目标 | 6个月目标 |
|------|--------|-----------|-----------|
| 标签准确率 | 75% | 85% | 90% |
| 搜索点击率 | 15% | 25% | 35% |
| 描述编辑率 | 40% | 25% | 15% |
| 用户满意度 | - | 70% | 85% |

---

**文档维护**: 本文档随项目迭代持续更新  
**最后更新**: 2026-01-11
