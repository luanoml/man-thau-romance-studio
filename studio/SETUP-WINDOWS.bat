@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
set "HF_HUB_DISABLE_SYMLINKS_WARNING=1"

echo ======================================================
echo   CAI DAT SURVIVAL STUDIO 2D - WINDOWS DOC LAP
echo ======================================================
echo.

where node >nul 2>&1
if errorlevel 1 goto :no_node

where ffmpeg >nul 2>&1
if errorlevel 1 goto :no_ffmpeg

echo [1/4] Cai dat goi Node.js - playwright-core...
call npm install
if errorlevel 1 goto :npm_fail

echo.
echo [2/4] Kiem tra uv va tao moi truong Python 3.12 64-bit...
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%LOCALAPPDATA%\uv\bin;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

where uv >nul 2>&1
if not errorlevel 1 goto :has_uv

echo Chua co uv - dang tu dong cai uv bang PowerShell...
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%LOCALAPPDATA%\uv\bin;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

where uv >nul 2>&1
if not errorlevel 1 goto :has_uv

where winget >nul 2>&1
if errorlevel 1 goto :no_uv
echo Dang thu cai uv bang winget...
winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
set "PATH=%USERPROFILE%\.local\bin;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

where uv >nul 2>&1
if errorlevel 1 goto :no_uv

:has_uv
echo Da tim thay uv. Dang tao moi truong .venv voi Python 3.12 64-bit...
uv venv --python 3.12 --clear .venv
if errorlevel 1 goto :venv_fail

echo.
echo [3/4] Cai dat VieNeu-TTS, onnxruntime, tokenizers, edge-tts...
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
if errorlevel 1 goto :pip_fail

echo.
echo [4/4] Tai san model giong doc VieNeu-TTS 48kHz - lan dau mat 1-2 phut...
.venv\Scripts\python.exe tts\vieneu_tts.py --list-voices >nul
if errorlevel 1 goto :vieneu_warn
echo [OK] Da cai dat va kiem tra thanh cong 25 giong doc VieNeu-TTS!
goto :after_vieneu

:vieneu_warn
echo [CANH BAO] Chua tai truoc duoc model VieNeu - co the do mang yeu.
echo Ban van co the mo app va bam nut Thu tai lai giong VieNeu trong tab Giong doc.

:after_vieneu
if not exist ".env" copy ".env.example" ".env" >nul

echo.
echo ======================================================
echo   CAI DAT HOAN TAT!
echo   Click dup file START-STUDIO.bat de mo phan mem.
echo ======================================================
pause
exit /b 0

:no_node
echo [LOI] Chua cai Node.js! Vui long cai Node.js LTS tai https://nodejs.org
pause
exit /b 1

:no_ffmpeg
echo [CANH BAO] Chua tim thay FFmpeg trong PATH!
echo Hay mo PowerShell va chay: winget install Gyan.FFmpeg
echo Sau do dong cua so nay va chay lai SETUP-WINDOWS.bat.
pause
exit /b 1

:npm_fail
echo [LOI] npm install that bai. Kiem tra ket noi mang va thu lai.
pause
exit /b 1

:no_uv
echo [LOI] Khong tu cai duoc uv. Hay mo PowerShell va chay thu cong:
echo   irm https://astral.sh/uv/install.ps1 ^| iex
echo Sau do dong cua so PowerShell va chay lai SETUP-WINDOWS.bat.
pause
exit /b 1

:venv_fail
echo [LOI] Khong tao duoc .venv Python 3.12.
pause
exit /b 1

:pip_fail
echo [LOI] Cai dat goi Python that bai.
pause
exit /b 1