@echo off
chcp 65001
echo ==============================================
echo ManiDala Image System Setup
echo ==============================================

echo.
echo ===== Step 1: Deploy Worker =====
cd workers\manidala-image
npx wrangler deploy --name manidala-image
cd ..\..

echo.
echo ===== Step 2: Apply Database Migration =====
npx wrangler d1 execute manidala-db --command="ALTER TABLE images ADD COLUMN status TEXT DEFAULT 'active'" --remote

echo.
echo ===== Step 3: Seed Tags =====
echo Please run this command manually if the worker is accessible:
echo curl -X POST "https://manidala-image.soodooi2018.workers.dev/api/tags/seed" -H "Content-Type: application/json" -d "{\"limit\":500}"

echo.
echo ===== Step 4: Build Frontend =====
cd front
npm install
npm run build
cd ..

echo.
echo ==============================================
echo Setup Complete!
echo ==============================================
echo Worker: https://manidala-image.soodooi2018.workers.dev
echo.

pause
