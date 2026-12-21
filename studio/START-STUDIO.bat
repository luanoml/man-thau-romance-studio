@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
set "HF_HUB_DISABLE_SYMLINKS_WARNING=1"

echo ======================================================
echo   SURVIVAL STUDIO 2D - DANG KHOI DONG...
echo ======================================================
where node >nul 2>&1
if errorlevel 1 goto :no_node

start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:4177"
node server.mjs
echo.
echo Server da dung.
pause
exit /b 0

:no_node
echo [LOI] Chua cai Node.js!
pause
exit /b 1