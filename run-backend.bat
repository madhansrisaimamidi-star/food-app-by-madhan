@echo off
setlocal
echo ========================================================
echo   FoodieExpress Node.js Express + MongoDB Atlas Backend
echo   API Base: http://localhost:5000/api
echo   Socket.IO Real-Time Sync: Active on port 5000
echo ========================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo Starting FoodieExpress Node.js server...
    npm start
    goto end
)

echo [ERROR] Node.js was not found. Please install Node.js from https://nodejs.org
pause

:end
endlocal
