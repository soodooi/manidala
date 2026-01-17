@echo off
echo ============================================
echo  ManiDala Admin - 一键部署到 Cloudflare Pages
echo ============================================
echo.

cd /d "%~dp0"

echo [1/3] 正在安装依赖...
call npm install --prefer-offline --no-audit
if errorlevel 1 (
    echo 错误: npm install 失败
    pause
    exit /b 1
)
echo.

echo [2/3] 正在构建前端...
call npm run build
if errorlevel 1 (
    echo 错误: 构建失败
    pause
    exit /b 1
)
echo.

echo [3/3] 正在部署到 Cloudflare Pages...
npx wrangler pages deploy ./dist --project-name=manidala-admin --skip-caching
if errorlevel 1 (
    echo 错误: 部署失败
    pause
    exit /b 1
)
echo.

echo ============================================
echo  部署完成！
echo  访问: https://admin.manidala.com
echo ============================================
pause