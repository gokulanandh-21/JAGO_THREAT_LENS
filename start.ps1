$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$python = "C:\Program Files\Python312\python.exe"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   ThreatLens SIEM - Starting..."        -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$backendJob = Start-Job -ScriptBlock {
    Set-Location -LiteralPath "$using:root\backend"
    & "$using:python" -m uvicorn main:app --reload --port 8000
}

$frontendJob = Start-Job -ScriptBlock {
    Set-Location -LiteralPath "$using:root\frontend"
    npm run dev
}

Write-Host "[Backend]  Starting on http://localhost:8000" -ForegroundColor Magenta
Write-Host "[Frontend] Starting on http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to stop both servers..." -ForegroundColor Yellow
Write-Host ""

$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Write-Host "`nStopping servers..." -ForegroundColor Yellow
Stop-Job $backendJob -ErrorAction SilentlyContinue
Stop-Job $frontendJob -ErrorAction SilentlyContinue
Remove-Job $backendJob -ErrorAction SilentlyContinue
Remove-Job $frontendJob -ErrorAction SilentlyContinue

Stop-Process -Name "python" -Force -ErrorAction SilentlyContinue
Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue

Write-Host "Done!" -ForegroundColor Green
