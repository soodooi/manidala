@echo off
chcp 65001 >nul
echo ============================================
echo ManiDala Image Best Practice 部署
echo ============================================
echo.

cd /d "%~dp0"

echo [1/3] 正在检查 wrangler 配置...
echo.
if not exist wrangler.toml (
    echo 错误: wrangler.toml 不存在
    pause
    exit /b 1
)

echo [2/3] 正在部署到 Cloudflare Workers...
echo.
npx wrangler deploy --name image-best-practice

echo.
echo [3/3] 获取部署结果...
echo.

echo ============================================
echo ✅ 部署完成！
echo ============================================
echo.
echo 请访问:
echo   - 测试页面: https://image-best-practice.soodooi2018.workers.dev/
echo   - 健康检查: https://image-best-practice.soodooi2018.workers.dev/health
echo.
echo 功能测试:
echo   1. 打开测试页面
echo   2. 上传图片测试自动 SPU/标题/标签/描述
echo   3. 测试标题推荐和标签生成演示
echo ============================================
pause
