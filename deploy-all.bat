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
echo ==============================================
echo ✅ 所有组件部署成功！
echo ==============================================
echo Admin 前端: https://manidala-admin.pages.dev
echo Admin API: https://manidala-admin.soodooi2018.workers.dev
echo ==============================================
pause
