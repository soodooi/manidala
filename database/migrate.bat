@echo off
echo ========================================
echo  ManiDala 数据库迁移
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] 执行迁移脚本...
wrangler d1 execute manidala-db --remote --file=./migrations/001_rebuild_products.sql

echo.
echo [2/2] 验证表结构...
wrangler d1 execute manidala-db --remote --command="SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"

echo.
echo ========================================
echo  迁移完成！
echo ========================================
pause
