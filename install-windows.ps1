# One-click installer for Windows — installs Màn Thầu Romance Studio 2D as a global Antigravity Plugin
param(
  [switch]$SkipEngineSetup
)
$ErrorActionPreference = "Stop"
$srcDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$destDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\man-thau-romance-studio"

Write-Host "============================================================"
Write-Host "  CAI DAT PLUGIN: Man Thau Romance Studio 2D (Antigravity)"
Write-Host "============================================================"
Write-Host "Nguon : $srcDir"
Write-Host "Dich  : $destDir"

New-Item -ItemType Directory -Force -Path $destDir | Out-Null

# Copy plugin files cleanly without .git, .venv, node_modules, output, or secret config
$excludeDirs = @(".git", ".venv", "node_modules", "output", "projects", "__pycache__")
robocopy $srcDir $destDir /E /XD $excludeDirs /XF ".ai-config.json" ".env" "*.log" "*.mp4" | Out-Null
if ($LASTEXITCODE -ge 8) {
  throw "Robocopy failed with code $LASTEXITCODE"
}

Write-Host "`n[OK] Da cai dat plugin vao Antigravity: $destDir"

if (-not $SkipEngineSetup) {
  $setupBat = Join-Path $destDir "studio\SETUP-WINDOWS.bat"
  if (Test-Path $setupBat) {
    Write-Host "`n>>> Dang cai dat moi truong Survival Studio 2D (Node.js + Python VieNeu-TTS)..."
    Set-Location (Join-Path $destDir "studio")
    cmd /c "SETUP-WINDOWS.bat"
  }
}

Write-Host "`n============================================================"
Write-Host "  HOAN TAT! Mo Antigravity va thu go:"
Write-Host "  'Lam 3 tap truyen ngon tinh hien dai lat keo dai 30 phut'"
Write-Host "============================================================"
