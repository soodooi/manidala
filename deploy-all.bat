@echo off
chcp 65001
echo ==============================================
echo 一键部署 ManiDala 所有 Cloudflare Workers
echo ==============================================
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
echo ✅ 所有Worker部署成功！
pause
