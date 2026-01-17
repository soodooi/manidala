@echo off
chcp 65001
echo ==============================================
echo 一键部署 ManiDala 所有组件到 Cloudflare
echo ==============================================

echo.
echo ===== 步骤 1: 构建 Admin 前端 =====
cd admin
call npm install
call npm run build
cd ..

echo.
echo ===== 步骤 2: 部署 Admin 到 Cloudflare Pages =====
cd admin
if exist "..\.wrangler\pages.toml" (
  npx wrangler pages deploy ./dist --project-name=manidala-admin
) else (
  echo 首次部署需先创建 Pages 项目，请访问 Cloudflare Dashboard 创建
  echo 或运行: npx wrangler pages project create manidala-admin --production-branch=main
)
cd ..

echo.
echo ===== 步骤 3: 部署 Workers =====
set WORKERS=manidala-admin manidala-creator-hub manidala-image manidala-recommendation

for %%w in (%WORKERS%) do (
  echo.
  echo ===== 部署中: %%w =====
  cd workers\%%w
  npx wrangler deploy --name %%w
  cd ..\..
  echo ===== 部署完成: %%w =====
)

echo.
echo ===== 步骤 3: 部署 Workers =====
set WORKERS=manidala-admin manidala-creator-hub manidala-image manidala-recommendation

for %%w in (%WORKERS%) do (
  echo.
  echo ===== 部署中: %%w =====
  cd workers\%%w
  npx wrangler deploy --name %%w
  cd ..\..
  echo ===== 部署完成: %%w =====
)

echo.
echo ===== 步骤 4: 部署 Best Practice Workers =====
set BP_WORKERS=image-best-practice

for %%w in (%BP_WORKERS%) do (
  echo.
  echo ===== 部署中: %%w =====
  cd best-practices\%%w
  npx wrangler deploy --name %%w
  cd ..\..
  echo ===== 部署完成: %%w =====
)

echo.
echo ===== 步骤 5: 部署统一 Best Practice =====
npx wrangler deploy "%CD%\best-practices\src\index.js" --name manidala-best-practice --compatibility-date 2024-01-01

echo.
echo ==============================================
echo ✅ 所有组件部署成功！
echo ==============================================
echo Admin 前端: https://manidala-admin.pages.dev
echo Admin API: https://manidala-admin.soodooi2018.workers.dev
echo.
echo Best Practice Workers:
echo   - Image System: https://image-best-practice.manidala.workers.dev
echo   - 统一测试: https://manidala-best-practice.manidala.com
echo.
echo 配置命令:
echo   npx wrangler secret put SDS_APP_ID
echo   npx wrangler secret put SDS_APP_SECRET
echo   npx wrangler secret put SHOPLAZZA_ACCESS_TOKEN
echo   npx wrangler secret put SHOPLAZZA_SHOP_NAME
echo ==============================================
pause