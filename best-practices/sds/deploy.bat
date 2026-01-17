@echo off
REM SDS Best Practice Cloudflare Worker 部署脚本

echo ===== SDS Best Practice Worker 部署 =====

REM 检查 wrangler
if not defined CLOUDFLARE_API_TOKEN (
    echo [ERROR] 请先设置 CLOUDFLARE_API_TOKEN 环境变量
    echo 设置方法: set CLOUDFLARE_API_TOKEN=你的token
    pause
    exit /b 1
)

echo [INFO] Token 已配置

REM 部署到 Cloudflare Workers
echo [INFO] 正在部署到 Cloudflare Workers...
npx wrangler deploy --config wrangler-worker.toml

if %errorlevel% equ 0 (
    echo.
    echo [SUCCESS] 部署成功！
    echo.
    echo 请在 Cloudflare Dashboard 中添加自定义域名:
    echo   - 进入 Workers & Pages -> sds-best-practice-worker
    echo   - Settings -> Domains & Routes -> Add Custom Domain
    echo   - 输入: sds-best-practice.manidala.com
) else (
    echo.
    echo [ERROR] 部署失败
)

pause
