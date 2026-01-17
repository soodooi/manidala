# Designer 推荐系统更新说明

## 更新内容

推荐系统已优化，**"成品推荐"** 正式更名为 **"产品推荐"**，更符合业务场景定义。

### 核心变更

| 项目 | 修改前 | 修改后 |
|------|--------|--------|
| 场景名称 | 成品推荐 | 产品推荐 |
| 数据源 | `sds_pod_products` 表 | `products` 表 |
| API scene | `designer_sidebar` | `designer_products` |

### Designer 侧边栏 API 对接

#### 产品推荐 API
```
GET https://rec.manidala.com/api/recommendations
  ?session_id=xxx
  &scene=designer_products
  &type=product
  &limit=20
```

**返回数据示例：**
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "product_id": "861021764068335616",
      "product_name": "Women's thin cardigan",
      "main_image": "http://cdn.sdspod.com/xxx.jpg",
      "thumbnail": "http://cdn.sdspod.com/xxx_thumb.jpg",
      "price": 39.3,
      "categories": null,
      "_rec_reason": "explore"
    }
  ],
  "type": "product",
  "strategy": "mixed",
  "scene": "designer_products"
}
```

#### 素材推荐 API
```
GET https://rec.manidala.com/api/recommendations
  ?session_id=xxx
  &scene=designer_images
  &type=image
  &limit=20
```

**返回数据示例：**
```json
{
  "success": true,
  "data": [
    {
      "id": 456,
      "filename": "flower_pattern.png",
      "url": "https://xxx.jpg",
      "thumbnail": "https://xxx_thumb.jpg",
      "title": "Flower Pattern"
    }
  ],
  "type": "image",
  "strategy": "mixed"
}
```

#### 行为跟踪 API
```
POST https://rec.manidala.com/api/track-behavior
Content-Type: application/json

{
  "session_id": "xxx",
  "action": "click",  // view/click/like/download/add_cart/purchase
  "target_type": "product",  // product 或 image
  "target_id": 123,
  "metadata": {}
}
```

### 推荐策略

产品推荐采用混合策略：个性化 50% + 热门 25% + 相似 15% + 探索 10%，与素材推荐保持一致。

### 行为跟踪

用户选择/点击产品时，系统自动记录行为用于优化后续推荐。

### 常见问题

**Q: 前端显示的不是产品库数据？**
A: 请确认：
1. 推荐系统 Worker 已部署最新代码
2. `sds_products` 表中有数据（可通过 mnd-admin 查看）
3. 数据库连接配置正确

---
**更新时间**: 2026-01-10