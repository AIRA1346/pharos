# 파로스(Pharos) — Windows 작업 스케줄러에 5분마다 자동 업데이트를 등록합니다.
#
#   등록 : powershell -ExecutionPolicy Bypass -File hosting\local-windows\setup-task.ps1
#   해제 : powershell -ExecutionPolicy Bypass -File hosting\local-windows\setup-task.ps1 -Unregister
#   확인 : schtasks /Query /TN "Pharos Update" /V /FO LIST
#
# 관리자 권한은 보통 필요 없습니다(현재 사용자 계정으로 등록).
# '액세스가 거부되었습니다' 가 나오면 PowerShell 을 '관리자 권한으로 실행' 해서 다시 실행하세요.

[CmdletBinding()]
param(
    [string]$TaskName = 'Pharos Update',
    [int]$IntervalMinutes = 5,
    [string]$RepoRoot,
    [switch]$Unregister
)

$ErrorActionPreference = 'Stop'

if (-not $RepoRoot) {
    $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
}
$updateScript = Join-Path $PSScriptRoot 'update-pharos.ps1'

if ($Unregister) {
    $existing = schtasks.exe /Query /TN $TaskName 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "등록된 작업이 없습니다: $TaskName"
        exit 0
    }
    schtasks.exe /Delete /TN $TaskName /F | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "작업을 지우지 못했습니다. 관리자 권한으로 다시 실행해 보세요." -ForegroundColor Red
        exit 1
    }
    Write-Host "자동 업데이트 작업을 지웠습니다: $TaskName"
    exit 0
}

if (-not (Test-Path $updateScript)) {
    Write-Host "update-pharos.ps1 을 찾지 못했습니다: $updateScript" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $RepoRoot '.git'))) {
    Write-Host "git 저장소가 아닙니다. 먼저 git clone 한 폴더에서 실행하세요: $RepoRoot" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $RepoRoot 'index.html'))) {
    Write-Host "파로스 저장소가 맞는지 확인해 주세요(index.html 없음): $RepoRoot" -ForegroundColor Yellow
}

$action = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}" -RepoRoot "{1}"' -f $updateScript, $RepoRoot

Write-Host "자동 업데이트 작업을 등록합니다."
Write-Host "  작업 이름 : $TaskName"
Write-Host "  주기      : ${IntervalMinutes}분마다"
Write-Host "  실행       : $action"
Write-Host ""

schtasks.exe /Create /TN $TaskName /TR $action /SC MINUTE /MO $IntervalMinutes /RL LIMITED /F | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "작업을 등록하지 못했습니다. PowerShell 을 '관리자 권한으로 실행' 해서 다시 시도해 주세요." -ForegroundColor Red
    exit 1
}

Write-Host "등록 완료." -ForegroundColor Green
Write-Host ""
Write-Host "지금 한 번 시험 실행하려면:"
Write-Host "  schtasks /Run /TN `"$TaskName`""
Write-Host "결과 로그: $(Join-Path $PSScriptRoot 'logs\update.log')"
Write-Host "등록 해제: powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Unregister"
