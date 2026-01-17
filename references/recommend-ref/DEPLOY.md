# 推荐系统部署步骤

## 1. 部署Workers

### manidala-images.js (images.manidala.com)
```bash
cd D:\code-space\mnd-app-v1.2\workers
wrangler deploy manidala-images.js --name manidala-images
```

绑定：
- R2 Bucket: `BUCKET`
- D1 Database: `DB`

### manidala-recommendation.js (rec.manidala.com)
```bash
wrangler deploy manidala-recommendation.js --name manidala-recommendation
```

绑定：
- D1 Database: `DB`

## 2. 初始化数据库

在Cloudflare Dashboard D1中执行：
```bash
# 基础表
D:\code-space\mnd-app-v1.2\database\images-schema.sql

# 推荐表
D:\code-space\mnd-app-v1.2\database\recommendation-schema.sql
```

## 3. 同步R2图片到D1

PowerShell:
```powershell
cd D:\code-space\mnd-app-v1.2\workers
.\sync-r2-to-d1.ps1
```

或者在浏览器访问管理后台：
```
https://admin.manidala.com/recommendation-admin.html
```
点击"同步 R2 到 D1"按钮

## 4. 测试推荐系统

### 方法1: 管理后台
访问: `https://admin.manidala.com/recommendation-admin.html`

### 方法2: PowerShell测试
```powershell
.\test-recommendation.ps1
```

### 方法3: 可视化测试页面
访问: `D:\code-space\mnd-app-v1.2\test\test-recommendation-visual.html`

## 5. 验证前端集成

### Designer页面
访问: `https://designer.manidala.com`
- 检查左侧产品推荐栏
- 检查素材库推荐

### Homepage页面
访问: `https://manidala.com`
- 检查首页推荐画廊

## 故障排除

### 问题: API返回空数据
1. 检查D1数据库是否有数据
2. 运行同步脚本
3. 检查Worker绑定是否正确

### 问题: 推荐不准确
1. 需要积累用户行为数据
2. 新用户会显示热门推荐
3. 前10次行为权重加倍

### 问题: CORS错误
检查Worker是否返回正确的CORS头部
