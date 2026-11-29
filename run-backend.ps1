Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  FoodieExpress Node.js Express + MongoDB Atlas Backend" -ForegroundColor Green
Write-Host "  API Base: http://localhost:5000/api" -ForegroundColor Yellow
Write-Host "  Socket.IO Real-Time Sync: Active on port 5000" -ForegroundColor Magenta
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

if (Get-Command node -ErrorAction SilentlyContinue) {
    Write-Host "Starting FoodieExpress Node.js backend server..." -ForegroundColor Green
    npm start
} else {
    Write-Host "[ERROR] Node.js was not found. Please install Node.js." -ForegroundColor Red
}
