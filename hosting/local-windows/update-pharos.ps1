# 파로스(Pharos) 자동 업데이트 — GitHub main 을 ff-only 로 당겨 옵니다.
#
#   powershell -ExecutionPolicy Bypass -File hosting\local-windows\update-pharos.ps1
#
# 작업 스케줄러가 5분마다 이 스크립트를 실행합니다(setup-task.ps1).
# 결과는 같은 폴더의 logs\update.log 에 쌓이고, 새 커밋이 없으면 한 줄로만 남깁니다.

[CmdletBinding()]
param(
    [string]$RepoRoot,
    [string]$Branch = 'main',
    [string]$GitPath = 'git'
)

$ErrorActionPreference = 'Stop'

if (-not $RepoRoot) {
    $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
}

$logDir = Join-Path $PSScriptRoot 'logs'
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}
$logFile = Join-Path $logDir 'update.log'

function Write-Log {
    param(
        [string]$Message,
        [string]$Level = 'INFO'
    )
    $line = '{0} [{1}] {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Level, $Message
    Write-Host $line
    Add-Content -Path $logFile -Value $line -Encoding UTF8
}

# 로그가 너무 커지지 않게 마지막 2000줄만 남깁니다.
function Limit-Log {
    if (-not (Test-Path $logFile)) { return }
    $lines = @(Get-Content -Path $logFile -Encoding UTF8)
    if ($lines.Count -gt 2000) {
        $lines | Select-Object -Last 2000 | Set-Content -Path $logFile -Encoding UTF8
    }
}

# ── 분야별 데이터 저장소 확장 지점 ───────────────────────────────────
# 3단계에서 데이터를 분야별 저장소로 나누면(예: pharos-data-music),
# 아래 배열에 한 줄만 추가하면 이 스크립트가 함께 당겨 옵니다.
#   Path 는 저장소(pharos) 옆에 만들 폴더 이름, Url 은 그 저장소 주소입니다.
#   예)
#   $ExtraRepos = @(
#       @{ Path = 'data-game';  Url = 'https://github.com/AIRA1346/pharos-data-game.git'  },
#       @{ Path = 'data-music'; Url = 'https://github.com/AIRA1346/pharos-data-music.git' }
#   )
# 켠 뒤에는 Caddyfile 의 '/data/music/*' handle_path 블록도 함께 열어 주세요.
$ExtraRepos = @()

function Invoke-Git {
    param([string]$WorkingDir, [string[]]$Arguments)
    # git 은 진행 상황을 stderr 로도 씁니다. 여기서는 stderr 를 오류로 끝내지 않고
    # 출력으로 합쳐서 로그에 남깁니다(성공한 pull 이 실패로 기록되지 않도록).
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = & $GitPath -C $WorkingDir @Arguments 2>&1
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previous
    }
    return @{ Code = $code; Output = ($output -join "`n").Trim() }
}

function Get-HeadSha {
    param([string]$WorkingDir)
    $r = Invoke-Git -WorkingDir $WorkingDir -Arguments @('rev-parse', '--short', 'HEAD')
    if ($r.Code -eq 0) { return $r.Output }
    return 'unknown'
}

# 저장소 하나를 최신으로 맞춥니다(pull --ff-only, 없으면 clone).
function Update-Repo {
    param(
        [string]$Path,
        [string]$Url,
        [string]$Label
    )

    if (-not (Test-Path (Join-Path $Path '.git'))) {
        if (-not $Url) {
            Write-Log "$Label — git 저장소가 아닙니다: $Path" 'WARN'
            return $false
        }
        Write-Log "$Label — 처음 받습니다(clone): $Url"
        $r = Invoke-Git -WorkingDir (Split-Path -Parent $Path) -Arguments @('clone', '--depth', '1', $Url, (Split-Path -Leaf $Path))
        if ($r.Code -ne 0) {
            Write-Log "$Label — clone 실패: $($r.Output)" 'ERROR'
            return $false
        }
        Write-Log "$Label — clone 완료"
        return $true
    }

    $current = Invoke-Git -WorkingDir $Path -Arguments @('rev-parse', '--abbrev-ref', 'HEAD')
    if ($current.Code -ne 0) {
        Write-Log "$Label — git 상태를 읽지 못했습니다: $($current.Output)" 'ERROR'
        return $false
    }
    if ($current.Output -ne $Branch) {
        Write-Log "$Label — 현재 브랜치가 '$($current.Output)' 이라 $Branch 만 자동 업데이트합니다. 건너뜁니다." 'WARN'
        return $false
    }

    # 손으로 고친 파일이 있으면 자동으로 건드리지 않습니다(충돌·덮어쓰기 방지).
    # 추적 중인 파일만 봅니다 — logs/ 같은 새로 생긴 파일 때문에 멈추지 않도록.
    $status = Invoke-Git -WorkingDir $Path -Arguments @('status', '--porcelain', '--untracked-files=no')
    if ($status.Code -eq 0 -and $status.Output) {
        $changed = ($status.Output -split "`n").Count
        Write-Log "$Label — 커밋되지 않은 변경 $changed 건이 있어 이번 차례는 건너뜁니다." 'WARN'
        return $false
    }

    $before = Get-HeadSha -WorkingDir $Path
    $pull = Invoke-Git -WorkingDir $Path -Arguments @('pull', '--ff-only', 'origin', $Branch)
    if ($pull.Code -ne 0) {
        Write-Log "$Label — pull 실패: $($pull.Output)" 'ERROR'
        return $false
    }

    $after = Get-HeadSha -WorkingDir $Path
    if ($before -eq $after) {
        Write-Log "$Label — 새 커밋 없음 ($after)"
    }
    else {
        Write-Log "$Label — 업데이트 $before → $after"
        $subject = Invoke-Git -WorkingDir $Path -Arguments @('log', '-1', '--pretty=%s')
        if ($subject.Code -eq 0) { Write-Log "$Label — 최신 커밋: $($subject.Output)" }
    }
    return $true
}

try {
    if (-not (Test-Path $RepoRoot)) {
        throw "저장소 폴더가 없습니다: $RepoRoot"
    }
    if (-not (Test-Path (Join-Path $RepoRoot '.git'))) {
        throw "git 저장소가 아닙니다: $RepoRoot (먼저 git clone 해 주세요)"
    }

    Update-Repo -Path $RepoRoot -Url '' -Label 'pharos' | Out-Null

    foreach ($repo in $ExtraRepos) {
        $extraPath = Join-Path (Split-Path -Parent $RepoRoot) $repo.Path
        Update-Repo -Path $extraPath -Url $repo.Url -Label $repo.Path | Out-Null
    }

    Limit-Log
    exit 0
}
catch {
    Write-Log "업데이트 중 오류: $($_.Exception.Message)" 'ERROR'
    Limit-Log
    exit 1
}
