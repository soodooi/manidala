# 待办事项 - Next Steps

## 当前状态

### 已完成 ✅
1. Scheduler Worker 已创建并部署
2. 系统监控页面已更新（6个 Workers）
3. 全局状态指示灯已优化（Workers + 接口）
4. 数据库翻译字段已添加
5. 翻译模块已创建（translator.js）

### 待完成 ⏳

#### 1. 修复详情同步问题
**问题**: 同步完成 0 个产品，剩余 83 个
**原因**: 需要检查 Admin Worker 的详情同步逻辑
**解决方案**:
- 检查 `/api/v2/sync/base-products/detail` 接口
- 确认 SDS API 调用是否成功
- 添加更详细的错误日志

#### 2. 产品列表显示价格和运费
**需求**: 在首页列表中显示所有价格相关字段
**字段**:
- `current_price` - 当前价格
- `original_price` - 原价
- `cost_price` - 成本价（供货价）
- `weight` - 重量（用于计算运费）
- 运费计算逻辑

**实现位置**: `manidala-v1/admin/src/views/base-products/index.vue`

#### 3. 产品重复性检查
**需求**: 检查是否有重复的产品
**检查维度**:
- 相同 `sds_id`
- 相同 `sku`
- 相同 `name`

**实现方案**:
```sql
-- 查找重复的 sds_id
SELECT sds_id, COUNT(*) as count 
FROM base_products 
GROUP BY sds_id 
HAVING count > 1;

-- 查找重复的 SKU
SELECT sku, COUNT(*) as count 
FROM base_products 
WHERE sku IS NOT NULL AND sku != ''
GROUP BY sku 
HAVING count > 1;
```

**功能位置**:
- Admin 后台添加"重复检查"按钮
- 显示重复产品列表
- 提供合并或删除选项

#### 4. 完成翻译功能集成
**待做**:
- 更新 Scheduler Worker 主文件，集成翻译模块
- 添加翻译 API 接口
- 在 Admin 后台添加翻译按钮和进度显示
- 测试翻译功能

## 优先级

### P0 - 紧急
1. 修复详情同步问题（影响数据完整性）
2. 产品列表显示价格字段（业务需求）

### P1 - 重要
3. 产品重复性检查（数据质量）
4. 完成翻译功能（国际化需求）

### P2 - 优化
5. Scheduler Worker 性能优化
6. 添加更多监控指标

## 下一步行动

1. **立即**: 检查并修复详情同步问题
2. **今天**: 更新产品列表页面，显示价格字段
3. **今天**: 添加产品重复性检查功能
4. **明天**: 完成翻译功能集成和测试

## 技术债务

1. Admin Worker 代码过长，需要模块化
2. 错误处理需要统一
3. 日志系统需要完善
4. 测试覆盖率需要提高

## 文档

- [x] Scheduler Worker README
- [x] 同步优化方案文档
- [ ] API 文档更新
- [ ] 部署指南更新
- [ ] 用户手册
