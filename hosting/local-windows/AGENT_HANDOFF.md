# 파로스 집 PC 로컬 서빙 — 에이전트 인수인계서

**대상**: 집 PC(`DESKTOP-9LGIIKV`, Windows)에서 도는 에이전트
**기준 시각**: 2026-12-09 12:10 KST
**사람용 배경 설명**: [docs/local-hosting.md](../../docs/local-hosting.md) (1~5단계 전체 가이드)

이 문서 하나만 읽고 바로 실행할 수 있게 적었습니다. 값이 확실하지 않은 것(저장소 경로 등)은 아래 명령으로 직접 확인합니다.

---

## 0. 먼저 읽을 것 — 하지 말아야 하는 일

1. **라이브 `https://pharos.akashalibrary.com/` 은 지금도 GitHub Pages(v3.82 · 929.7MB / 1GB)에서 정상 운영 중입니다.** 이번 작업에서 이 도메인의 DNS 레코드·GitHub Pages 설정·저장소의 `CNAME` 파일을 **바꾸지 않습니다.** 집 PC 서빙이 확인된 뒤, 별도 단계에서 사용자 승인을 받고 전환합니다.
2. 사이트 파일은 **읽기만** 합니다 — `index.html`, `404.html`, `data/`, `assets/`, `js/`, `web/`, `item/`, `compare/`.
3. 저장소 작업 트리를 **깨끗하게** 유지합니다. 파일을 직접 고치면 5분 자동 `git pull` 이 그 회차를 건너뜁니다.
4. 같은 PC에서 **`arche-home-api` 터널**이 Windows 서비스로 돌고 있고 `wiki.akashalibrary.com`, `arche-api.akashalibrary.com` 이 여기 물려 있습니다. **기존 ingress 규칙은 한 줄도 바꾸지 않고**, 새 규칙 하나만 추가합니다.
5. 터널 토큰·비밀번호·인증서는 이 문서에 적지 않습니다.

---

## 1. 현재 상태 (2026-12-09 12:10 KST)

| 항목 | 상태 |
| --- | --- |
| 라이브 사이트 | GitHub Pages · v3.82 · 929.7MB/1GB · 정상(HTTP 200, `server: GitHub.com`) |
| 집 PC 저장소 | Windows `DESKTOP-9LGIIKV` · **D드라이브의 `pharos` 클론**(C가 아님) |
| Caddy | `hosting/local-windows/Caddyfile` · `:8080`. 사용자가 2026-12-09 11:59 KST에 `http://localhost:8080/` 이 뜨는 것을 확인함. 단 **터미널 창에 붙어 있는 상태**(창을 닫으면 종료)이고 재부팅 자동 시작은 없음 |
| 5분 자동 업데이트 | `setup-task.ps1` 로 등록하는 `Pharos Update` 작업 — **등록 여부 미확인** |
| Cloudflare DNS | `pharos-test.akashalibrary.com` → `334c4b24-4c7b-45ee-b032-4e147d296e09.cfargotunnel.com` (Proxied) **이미 등록됨** |
| `pharos-test` 현재 응답 | **HTTP 404** — Cloudflare 프록시 IP(`104.21.26.11`·`172.67.135.31`, `server: cloudflare`)까지는 연결돼 있고, 터널에 이 호스트 규칙이 없어 기본 404를 돌려주는 상태입니다. **아래 3-A 의 ingress 한 줄이 빠진 것뿐입니다.** |
| 터널 관리 방식 | `arche-home-api` 는 **로컬 `config.yml` 관리형** — 대시보드에서 라우트를 추가할 수 없습니다. 파일을 고치고 서비스를 재시작해야 합니다 |

---

## 2. 공통 필수 작업 (A·B 어느 쪽을 골라도 먼저)

### 2-0. 저장소 루트 확인

```powershell
cd <D드라이브 pharos 클론 폴더>
git rev-parse --show-toplevel
git status --porcelain      # 출력이 비어 있어야 정상
git pull --ff-only
```

### 2-1. 5분 자동 업데이트(`Pharos Update`) 등록 확인

```powershell
schtasks /Query /TN "Pharos Update" /V /FO LIST
```

- **이미 있으면**: 바로 한 번 돌려 확인
  ```powershell
  schtasks /Run /TN "Pharos Update"
  Start-Sleep 10
  Get-Content hosting\local-windows\logs\update.log -Tail 5
  ```
- **없으면**: 등록 (관리자 권한 보통 불필요, '액세스가 거부되었습니다' 가 뜨면 관리자 PowerShell로)
  ```powershell
  powershell -ExecutionPolicy Bypass -File hosting\local-windows\setup-task.ps1
  ```

기대 결과: 로그에 5분 간격으로 `새 커밋 없음` 또는 `업데이트 abc1234 → def5678` 한 줄씩. 결과 파일은 `hosting\local-windows\logs\update.log`.

### 2-2. Caddy를 백그라운드 + 재부팅 자동 시작으로

`Caddyfile` 전역 블록이 `admin off` 라서 `caddy start`(관리 API 사용)는 쓸 수 없습니다. **작업 스케줄러**로 숨김 실행합니다. `start-pharos.ps1` 이 저장소 루트를 스스로 찾으므로 경로를 스크립트에 박지 않습니다.

1) 지금 창에 떠 있는 Caddy를 먼저 종료합니다(포트 중복 방지).

```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen | Select-Object OwningProcess
# 그 터미널 창에서 Ctrl+C. 프로세스로 정리할 때는 Caddy인지 확인한 뒤:
# Stop-Process -Id <PID>
```

2) 로그온 시 자동 시작 작업 등록 + 지금 바로 실행

```powershell
$repo   = (git rev-parse --show-toplevel).Trim()
$script = Join-Path $repo 'hosting\local-windows\start-pharos.ps1'
$action = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
schtasks /Create /TN "Pharos Serve" /TR $action /SC ONLOGON /RL LIMITED /F
schtasks /Run /TN "Pharos Serve"
```

3) 확인

```powershell
Start-Sleep 5
Get-NetTCPConnection -LocalPort 8080 -State Listen     # LISTEN 이 보여야 함
Get-Process caddy
```

4) 재부팅 후에도 자동으로 뜨는지 **실제로 재부팅해 확인**하고, 절전으로 죽지 않게 설정합니다.

```powershell
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
```

- 해제: `schtasks /End /TN "Pharos Serve"` / `schtasks /Delete /TN "Pharos Serve" /F`
- (선택) 서비스로 관리하려면 NSSM 사용 — `nssm install PharosServe "C:\Program Files\Caddy\caddy.exe"`, `AppParameters` = `run --config "<repo>\hosting\local-windows\Caddyfile" --adapter caddyfile`, `AppEnvironmentExtra` = `PHAROS_ROOT=<repo>`

### 2-3. 로컬 200 응답 확인

```powershell
curl.exe -s -o NUL -w "root %{http_code}`n" http://localhost:8080/
curl.exe -s -o NUL -w "catalog %{http_code}`n" "http://localhost:8080/?domain=catalog"
curl.exe -s -o NUL -w "notfound %{http_code}`n" http://localhost:8080/없는주소
```

기대: `200`, `200`, `404`(파로스 404 화면). `502`·연결 거부면 Caddy가 안 떠 있는 것이니 2-2부터 다시 확인합니다.

---

## 3. 외부 공개 방식 — 둘 중 하나만

집 PC에서 바깥으로 나가는 길을 여는 방법이 두 가지입니다. **사용자가 어느 쪽인지 아직 정하지 않았으면 A(기본)로 진행하고, B는 실행하지 않습니다.** B는 사용자가 "Cloudflare 안 쓰는 방법"을 보고 고를 수 있도록 정리만 해 둔 것입니다.

### 옵션 A · 기존 `arche-home-api` 터널에 규칙 한 줄 추가 **(현재 기본)**

1) 설정 파일 위치 확인 (`cloudflared` 서비스가 어느 계정으로 도는지에 따라 다름)

```powershell
Get-CimInstance Win32_Service -Filter "Name='cloudflared'" | Select-Object Name,State,StartMode,PathName
# 보통 C:\Windows\System32\config\systemprofile\.cloudflared\config.yml 또는 %USERPROFILE%\.cloudflared\config.yml
```

2) **백업 후** ingress 목록의 `- service: http_status:404` **바로 위**에 두 줄을 추가합니다.

```powershell
Copy-Item <config.yml 경로> "<config.yml 경로>.bak-20261209"
notepad <config.yml 경로>
```

```yaml
  - hostname: pharos-test.akashalibrary.com
    service: http://localhost:8080
```

기존 규칙(`wiki`, `arche-api` 등)의 순서와 내용은 그대로 둡니다. 규칙은 위에서부터 먼저 맞는 것이 쓰이고, `http_status:404` 는 마지막 기본값입니다.

3) 문법 확인 후 서비스 재시작

```powershell
cloudflared tunnel ingress validate --config <config.yml 경로>
Restart-Service cloudflared
Get-Service cloudflared               # Status: Running
```

4) 확인

```powershell
curl.exe -s -o NUL -w "root %{http_code}`n" https://pharos-test.akashalibrary.com/
curl.exe -s -o NUL -w "catalog %{http_code}`n" "https://pharos-test.akashalibrary.com/?domain=catalog"
curl.exe -sI https://pharos-test.akashalibrary.com/ | Select-String "server|cf-ray"
```

기대: `200`, `200`, 헤더에 `server: cloudflare` + `cf-ray`. 첫 화면·포스터·검색이 되는지 브라우저로도 확인하고, 모바일은 와이파이를 끄고(LTE) 열어 봅니다.

5) **`pharos`(본 도메인)는 건드리지 않습니다.** `pharos-test` 가 확인된 뒤 사용자 승인 단계에서 별도로 전환합니다.

### 옵션 B · Cloudflare Tunnel 없이 (공유기 포트포워딩 + Caddy 직접 HTTPS)

전제와 제약을 먼저 확인하고, 하나라도 안 되면 A로 돌아갑니다.

- 공유기에서 외부 **80/443 → 집 PC 내부 IP(고정 할당)** 포트포워딩
- Windows 방화벽 인바운드 TCP **80/443** 허용
- Cloudflare DNS에서 `pharos-test` 를 **프록시 끄기(DNS only)** 로 하고, 대상은 터널 CNAME이 아니라 **집 공인 IP의 A 레코드**로 바꿔야 합니다. 프록시가 켜져 있으면 트래픽이 Cloudflare로 가서 집 PC가 인증서를 받을 수 없습니다
- 통신사가 80/443 인바운드를 막는 경우가 흔하고(공유형 IP·CGNAT 포함), 유동 IP면 DDNS가 필요합니다. **먼저 외부에서 들어오는지 확인**한 뒤 진행합니다
- `Caddyfile` 은 `auto_https off`(로컬 전용)라 그대로 두고, 도메인용 설정을 **별도 파일**로 만듭니다

```caddyfile
# hosting/local-windows/Caddyfile-public
pharos-test.akashalibrary.com {
    root * "D:/<실제 저장소 경로>/pharos"
    encode zstd gzip
    file_server
}
```

```powershell
caddy run --config hosting\local-windows\Caddyfile-public --adapter caddyfile
# 상시 실행은 2-2와 같은 방식으로 작업 스케줄러에 등록
```

- 확인: `curl.exe -I https://pharos-test.akashalibrary.com/` → `200`, Caddy 출력에 인증서 발급 성공 로그
- B를 택하면 Cloudflare의 `pharos-test` CNAME(터널용)은 지워야 합니다 — **DNS 변경은 사용자/네타 확인 후**에 합니다

---

## 4. 완료 보고에 담을 것

- 저장소 경로, `git log -1 --oneline`
- `Pharos Update`: 등록 상태, `logs\update.log` 마지막 3줄
- `Pharos Serve`: 등록 상태, 8080 LISTEN 여부, 재부팅 테스트했는지
- `localhost:8080` 세 주소의 응답 코드
- 선택한 방식(A/B), 고친 설정 파일 경로와 백업 위치, `https://pharos-test.akashalibrary.com/` 응답 코드
- 실패한 단계는 **명령과 오류 원문 그대로**

---

## 5. 자주 막히는 곳

| 증상 | 원인 · 해결 |
| --- | --- |
| `:8080` 이미 사용 중 | 기존 Caddy 창이나 이전 프로세스가 남음. `Get-NetTCPConnection -LocalPort 8080` 으로 확인해 하나만 남김 |
| 로컬은 되는데 공개 주소가 **404** | 터널 ingress 에 `pharos-test` 규칙이 없음(3-A-2). 추가 후 `Restart-Service cloudflared` |
| 공개 주소가 **502**·연결 실패 | Caddy가 꺼졌거나 `localhost:8080` 이 아님. 로컬부터 확인 |
| 업데이트 로그에 `건너뜁니다 (변경 …건)` | 집 PC에서 파일을 직접 고친 상태. `git status` → `git restore .` |
| `caddy` 명령을 못 찾음 | `winget install CaddyServer.Caddy` 후 **새 PowerShell 창**에서 실행 |
| 재부팅 뒤 안 뜸 | 절전·최대 절전, `Pharos Serve` 작업의 실행 계정·로그온 조건 확인 |

---

## 6. 참고

- **정본은 GitHub 입니다.** 집 PC는 받아서 보여 줄 뿐이고, PC가 꺼지면 사이트도 닫힙니다.
- 메모리 사용은 Caddy + cloudflared 합계 **100~200MB** 수준입니다.
- `hosting/`·`docs/` 는 `Caddyfile` 이 404로 막아 두었으므로 **이 문서가 사이트로 공개되지는 않습니다**(저장소 자체는 공개).
- 나중에 분야별 저장소로 나눌 때: `update-pharos.ps1` 의 `$ExtraRepos` 에 한 줄, `Caddyfile` 의 `/data/<분야>/*` 블록 활성화.
