# 파로스(Pharos) 로컬 서버 실행 — Caddy 를 저장소 루트 기준으로 띄웁니다.
#
#   powershell -ExecutionPolicy Bypass -File hosting\local-windows\start-pharos.ps1
#
# 어느 폴더에서 실행해도 저장소 루트를 스스로 찾아 쓰므로 경로 문제가 없습니다.
# 창을 닫으면 서버가 멈추니, 늘 켜 두려면 docs/local-hosting.md 의 '로그온 시 자동 시작' 을 보세요.

[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$CaddyPath = 'caddy'
)

$ErrorActionPreference = 'Stop'

if (-not $RepoRoot) {
    $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
}
if (-not (Test-Path (Join-Path $RepoRoot 'index.html'))) {
    throw "저장소 루트에서 index.html 을 찾지 못했습니다: $RepoRoot"
}

$env:PHAROS_ROOT = $RepoRoot
$configPath = Join-Path $PSScriptRoot 'Caddyfile'

if (-not (Get-Command $CaddyPath -ErrorAction SilentlyContinue)) {
    Write-Host "caddy 를 찾을 수 없습니다. 먼저 설치한 뒤 새 PowerShell 창에서 다시 실행하세요:" -ForegroundColor Red
    Write-Host "  winget install --id CaddyServer.Caddy -e"
    exit 1
}

Write-Host "파로스 로컬 서버를 시작합니다."
Write-Host "  사이트 루트 : $RepoRoot"
Write-Host "  설정 파일   : $configPath"
Write-Host "  접속 주소   : http://localhost:8080"
Write-Host "  (이 창을 닫으면 서버가 멈춥니다. Ctrl+C 로도 멈춥니다.)"
Write-Host ""

& $CaddyPath run --config $configPath --adapter caddyfile
exit $LASTEXITCODE
