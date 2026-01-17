@echo off
REM ManiDala D1 数据库更新脚本
REM Updated: 2026-01-11

echo ========== ManiDala D1 数据库更新 ==========
echo.

REM 设置数据库ID
set DATABASE_ID=9aa23fdd-5100-413d-94d7-448c709e5abc

echo [1/3] 备份现有数据...
echo 提示: 请先在 Cloudflare 控制台手动备份数据库
echo.

echo [2/3] 执行 schema 更新...
echo 注意: 以下操作会清空 products 表数据，如需保留请先备份
echo.

choice /C YN /M "是否清空 products 表并重新创建? (Y: 是, N: 否)"
if errorlevel 2 (
    echo 已取消
    exit /b 1
)

echo 执行 DDL 更新...
npx wrangler d1 execute manidala-db --file=./database/schema.sql --remote

echo.
echo [3/3] 验证更新结果...
npx wrangler d1 execute manidala-db --command="SELECT sql FROM sqlite_master WHERE type='table' AND name='products'" --remote

echo.
echo ========== 更新完成 ==========
echo.
echo 下一步操作:
echo 1. 运行 SDS 同步: POST /api/v1/sds/sync/full
echo 2. 验证数据: GET /api/v1/products
