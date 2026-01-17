@echo off
echo ============================================
echo  ManiDala 批量同步脚本
echo  - 同步产品详情 (约900个)
echo  - 批量翻译产品 (约2000个)
echo ============================================
echo.
echo 脚本将在后台运行，日志保存在当前目录
echo.

cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File "batch-sync.ps1"
