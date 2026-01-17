@echo off
echo ========================================
echo  ManiDala 推荐系统部署脚本
echo ========================================

echo.
echo [1/4] 部署数据库迁移...
cd database
call migrate.bat
cd ..

echo.
echo [2/4] 部署 Image Worker (推荐 API)...
cd workers\manidala-image
call wrangler deploy
cd ..\..

echo.
echo [3/4] 部署 Recommendation Worker...
cd workers\manidala-recommendation
call wrangler deploy
cd ..\..

echo.
echo [4/4] 验证部署...
echo 请访问以下 URL 验证部署:
echo.
echo Image Worker Health Check:
echo https://manidala-image.panda-goo.workers.dev/api/health
echo.
echo Recommendation Worker Health Check:
echo https://manidala-recommendation.panda-goo.workers.dev/api/health
echo.
echo 初始化工具:
echo file://%CD%\scripts\init-recommendation.html
echo.

echo ========================================
echo  部署完成！
echo ========================================
pause