# ManiDala 批量同步脚本
$API_BASE = "https://manidala-admin.soodooi2018.workers.dev/api"

Clear-Host
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ManiDala 批量同步脚本" -ForegroundColor Cyan
Write-Host "  按 Ctrl+C 可随时停止" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 获取初始状态
Write-Host "正在获取当前状态..." -ForegroundColor Gray
try {
    $detailStatus = Invoke-RestMethod -Uri "$API_BASE/v1/status/sds-detail" -Method GET -TimeoutSec 30
    $transStatus = Invoke-RestMethod -Uri "$API_BASE/v2/translate/status" -Method GET -TimeoutSec 30
    $totalProducts = $detailStatus.data.totalInDb
    $detailDone = $detailStatus.data.totalWithDetail
    $detailPending = $totalProducts - $detailDone
    $transDone = $transStatus.data.completed
    $transPending = $transStatus.data.pending
    Write-Host "产品总数: $totalProducts" -ForegroundColor White
    Write-Host "详情: $detailDone 已同步, $detailPending 待同步" -ForegroundColor Yellow
    Write-Host "翻译: $transDone 已完成, $transPending 待翻译" -ForegroundColor Yellow
} catch { Write-Host "获取状态失败" -ForegroundColor Red; $totalProducts = 2284 }

Write-Host ""
Write-Host ">>> 阶段1: 同步产品详情" -ForegroundColor Cyan
$detailSynced = 0; $errors = 0

while ($true) {
    try {
        $body = @{batchSize=20} | ConvertTo-Json
        $result = Invoke-RestMethod -Uri "$API_BASE/v2/sync/base-products/detail" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 120
        $synced = $result.data.synced; $pending = $result.data.pending
        $detailSynced += $synced
        $done = $totalProducts - $pending
        $pct = [math]::Round(($done / $totalProducts) * 100, 1)
        $bar = ("=" * [math]::Floor($pct/2.5)) + ("." * (40 - [math]::Floor($pct/2.5)))
        Write-Host "`r[$bar] $pct% 剩余:$pending 累计:$detailSynced   " -NoNewline -ForegroundColor Green
        if ($pending -eq 0) { Write-Host "`n详情同步完成!" -ForegroundColor Green; break }
        Start-Sleep -Seconds 2; $errors = 0
    } catch {
        $errors++; Write-Host "`n错误: $($_.Exception.Message)" -ForegroundColor Red
        if ($errors -ge 5) { Start-Sleep -Seconds 30; $errors = 0 } else { Start-Sleep -Seconds 5 }
    }
}

Write-Host ""
Write-Host ">>> 阶段2: 批量翻译" -ForegroundColor Cyan
try { $ts = Invoke-RestMethod -Uri "$API_BASE/v2/translate/status" -Method GET -TimeoutSec 30; $transTotal = $ts.data.total } catch { $transTotal = $totalProducts }
$translateSynced = 0; $errors = 0

while ($true) {
    try {
        $body = @{batch_size=5} | ConvertTo-Json
        $result = Invoke-RestMethod -Uri "$API_BASE/v2/translate/batch" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 180
        $translated = $result.data.translated; $pending = $result.data.pending
        $translateSynced += $translated
        $done = $transTotal - $pending
        $pct = [math]::Round(($done / $transTotal) * 100, 1)
        $bar = ("=" * [math]::Floor($pct/2.5)) + ("." * (40 - [math]::Floor($pct/2.5)))
        Write-Host "`r[$bar] $pct% 剩余:$pending 累计:$translateSynced   " -NoNewline -ForegroundColor Blue
        if ($pending -eq 0) { Write-Host "`n翻译完成!" -ForegroundColor Green; break }
        Start-Sleep -Seconds 3; $errors = 0
    } catch {
        $errors++; Write-Host "`n错误: $($_.Exception.Message)" -ForegroundColor Red
        if ($errors -ge 5) { Start-Sleep -Seconds 60; $errors = 0 } else { Start-Sleep -Seconds 10 }
    }
}

Write-Host "`n全部完成!" -ForegroundColor Green
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
