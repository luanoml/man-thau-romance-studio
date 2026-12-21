<#
.SYNOPSIS
  Portable Windows batch renderer for Màn Thầu Romance Studio 2D.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File render_batch.ps1 -JobsJson .\jobs.json -SeoJson .\seo.json -Fps 15
#>
param(
  [Parameter(Mandatory = $true)][string]$JobsJson,
  [string]$SeoJson = "",
  [int]$Fps = 15
)

$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$studioDir = (Resolve-Path (Join-Path $scriptDir "..\..\..\studio")).Path
$seoScript = Join-Path $scriptDir "sync_youtube_seo.mjs"
$logDir = Join-Path $studioDir "output"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir ("render-batch-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".log")

try {
  Add-Type -Namespace Win32 -Name StudioPower -MemberDefinition @"
    [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    public static extern uint SetThreadExecutionState(uint esFlags);
"@
  [Win32.StudioPower]::SetThreadExecutionState([uint32]2147483649) | Out-Null
} catch {}

function Write-Log($msg) {
  $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  $line = "[$ts] $msg"
  Write-Host $line
  Add-Content -Path $logFile -Value $line -Encoding utf8
}

$jobs = Get-Content -Path $JobsJson -Raw -Encoding utf8 | ConvertFrom-Json
Set-Location $studioDir
Write-Log "=== START BATCH RENDER ($($jobs.Count) videos @ ${Fps} FPS) ==="

for ($i = 0; $i -lt $jobs.Count; $i++) {
  $j = $jobs[$i]
  $num = $i + 1
  $outDir = Split-Path -Parent $j.outMp4
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  $tmpThumb = Join-Path $env:TEMP ("studio-tmp-thumb-" + $num + ".png")

  Write-Log "--------------------------------------------------------------"
  Write-Log ">>> START VIDEO $num/$($jobs.Count): $($j.name)"
  & node cli.mjs $j.projectPath --out "$($j.outMp4)" --thumb "$tmpThumb" --fps $Fps 2>&1 | ForEach-Object {
    $l = "$_"
    Write-Host $l
    Add-Content -Path $logFile -Value $l -Encoding utf8
  }
  $code = $LASTEXITCODE
  Remove-Item -Path $tmpThumb -Force -ErrorAction SilentlyContinue
  if ($code -eq 0 -and (Test-Path $j.outMp4)) {
    $mb = [math]::Round((Get-Item $j.outMp4).Length / 1MB, 1)
    Write-Log ">>> DONE VIDEO $num/$($jobs.Count): $($j.outMp4) ($mb MB)"
  } else {
    Write-Log ">>> ERROR VIDEO $num/$($jobs.Count) (exit=$code)"
  }
}

if ($SeoJson -and (Test-Path $SeoJson)) {
  Write-Log ">>> Syncing exact SRT chapter timestamps into SEO-YouTube.txt..."
  & node $seoScript --manifest $SeoJson 2>&1 | ForEach-Object { Write-Log "$_" }
}

try { [Win32.StudioPower]::SetThreadExecutionState([uint32]2147483648) | Out-Null } catch {}
Write-Log "=== BATCH RENDER COMPLETE ==="
