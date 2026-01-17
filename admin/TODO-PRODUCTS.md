# Products 页面待修复问题

## 本次修复清单

### 1. ✅ Margin 计算公式修正
- **公式**: 售价 = 成本 / (1 - 毛利率)
- **验证**: 成本$14, 毛利率50% → 售价=$28, 验证(28-14)/28=50%

### 2. ✅ 产品分类计数显示
- **修复**: 改进分类 API，正确解析 raw_list_data 中的分类层级
- **验证**: 分类现在显示中文名称和正确的产品计数

### 3. ✅ 设置修改保存到数据库
- **修复**: pricing_config 表自动创建，配置正确保存
- **验证**: profit_margin=0.5 (50%) 已保存

### 4. ✅ Columns 选择器添加更多字段
- **修复**: 添加 SKU, Weight, Category, Detail, Synced 等可选列

### 5. ✅ Note 列添加
- **修复**: base-products 和 end-products 都添加了可编辑的 Note 列

### 6. 🔧 SDS 同步状态显示 (待设计)
- **需求**: 显示 SDS 更新的产品和字段
- **方案**: 可以添加 sync_diff 字段记录变更

## 已部署
- 后端: https://manidala-admin.soodooi2018.workers.dev
- 前端: https://manidala-admin.pages.dev

## 验证步骤
1. ✅ 设置毛利率 50%，检查计算结果
2. ✅ 检查分类计数是否正确
3. ✅ 修改设置后刷新页面，检查是否保存
4. ✅ 检查列选择器是否有更多选项
