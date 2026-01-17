@echo off
echo Deploying ManiDala Frontend to Cloudflare Pages...
echo.

wrangler pages deploy . --project-name=manidala-frontend

echo.
echo Deployment complete!
pause
