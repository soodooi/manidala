@echo off
chcp 65001
echo ==============================================
echo 部署 Shoplazza Best Practice Worker
echo ==============================================

echo.
echo [1/3] 检查 Wrangler CLI...
npx wrangler --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Wrangler 未安装
    echo 安装命令: npm install -g wrangler
    pause
    exit /b 1
)
echo [OK] Wrangler 已安装

echo.
echo [2/3] 部署 Worker...
npx wrangler deploy --name shoplazza-best-practice
if errorlevel 1 (
    echo [ERROR] 部署失败
    pause
    exit /b 1
)

echo.
echo [3/3] 配置环境变量...
echo 请在 Cloudflare Dashboard 中配置以下环境变量：
echo   - SHOPLAZZA_ACCESS_TOKEN
echo   - SHOPLAZZA_SHOP_NAME
echo.

echo ==============================================
echo ✅ 部署完成！
echo ==============================================
echo 访问地址: https://shoplazza-best-practice.manidala.com
echo.
pause