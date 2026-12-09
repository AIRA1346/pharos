# 파로스 집 PC 로컬 호스팅 가이드 (Windows)

> 🤖 **집 PC에서 도는 에이전트용 지시서**: [hosting/local-windows/AGENT_HANDOFF.md](../hosting/local-windows/AGENT_HANDOFF.md) — 현재 상태와 할 일이 정리돼 있습니다. 이 문서는 사람이 읽는 배경 설명입니다.

파로스를 GitHub Pages(1GB 한도)에서 **집 PC(Windows) + Cloudflare Tunnel** 로 옮기기 위한 준비 문서입니다.
집 PC를 서버로 쓰면 페이지당 파일 수·용량 제한이 사라지고, 나중에 분야별 저장소를 나눠도
`pharos.akashalibrary.com` 주소 하나로 계속 서비스할 수 있습니다.

| 항목 | 내용 |
| --- | --- |
| 준비 시간 | 20~30분 (4단계까지) |
| 필요한 것 | Windows 10/11 PC · Git for Windows · PowerShell · 안정된 인터넷 |
| 비용 | 소프트웨어 0원 (Caddy · cloudflared · Cloudflare Tunnel 모두 무료). 24시간 켜 두면 전기세만 듭니다 |
| 포트포워딩 | **필요 없음** — 터널은 집 PC에서 바깥으로 나가는 연결만 씁니다(공인 IP 노출 없음) |

> ⚠️ **무중단 원칙.** 지금 `https://pharos.akashalibrary.com/` 은 GitHub Pages로 정상 서비스 중입니다.
> 집 PC에서 **서버와 터널이 실제로 켜진 것을 확인하기 전에는 DNS(CNAME)를 바꾸지 마세요.**
> DNS 전환은 5단계에서 네타와 함께, 서버가 살아 있는 것을 확인한 뒤에 합니다.

---

## 0. 준비

1. 집 PC에 **Git for Windows** 가 없으면 설치합니다.
   ```
   winget install --id Git.Git -e
   ```
2. PowerShell을 엽니다(시작 메뉴 → "PowerShell").
3. 저장소를 둘 폴더를 정합니다. 아래 예시는 `C:\Pharos` 입니다.

---

## 1단계 · 저장소 받기

```powershell
mkdir C:\Pharos
cd C:\Pharos
git clone https://github.com/AIRA1346/pharos.git
cd pharos
```

이미 받아 둔 폴더가 있으면 그것을 쓰면 됩니다(업데이트는 아래 3단계의 자동 스크립트가 대신 합니다).
저장소가 약 930MB(포스터·아이콘 포함)라 clone 에는 몇 분 걸릴 수 있고, 디스크에 1GB 이상 여유가 필요합니다.
수동으로 최신으로 맞추려면:

```powershell
cd C:\Pharos\pharos
git pull --ff-only
```

받은 폴더 구조가 곧 사이트입니다 — `index.html` · `404.html` · `js/` · `data/` · `assets/` · `item/` · `compare/`.

---

## 2단계 · Caddy 로 사이트 띄우기

**설치**

```powershell
winget install --id CaddyServer.Caddy -e
```

설치 후에는 **새 PowerShell 창**을 엽니다(설치 전에 열어 둔 창은 `caddy` 명령을 못 찾습니다).

**실행** (저장소 루트에서)

```powershell
cd C:\Pharos\pharos
caddy run --config hosting/local-windows/Caddyfile
```

같은 일을 하는 실행 스크립트도 있습니다. 어느 폴더에서 실행해도 저장소 경로를 스스로 찾습니다.

```powershell
powershell -ExecutionPolicy Bypass -File C:\Pharos\pharos\hosting\local-windows\start-pharos.ps1
```

**확인** — 브라우저에서 아래 주소를 열어 봅니다.

| 주소 | 기대 결과 |
| --- | --- |
| `http://localhost:8080/` | 파로스 등대 첫 화면 |
| `http://localhost:8080/?domain=catalog` | 추천(도감) 화면, 포스터가 보임 |
| `http://localhost:8080/item/007-first-light/` | 정적 작품 페이지 |
| `http://localhost:8080/없는주소` | 파로스 404 화면(404 상태) |

첫 화면이 뜨고 포스터·검색이 되면 성공입니다. 창을 닫으면 서버가 멈춥니다.

**포트를 바꾸고 싶으면** `hosting\local-windows\Caddyfile` 의 `:8080` 을 원하는 번호로 고칩니다
(예: `:8090`). 5단계의 터널 대상 주소도 같이 바꿔야 합니다.

**PC를 켤 때마다 자동으로 서버가 뜨게 하려면(선택)** — 관리자 PowerShell에서 한 번만:

```powershell
schtasks /Create /TN "Pharos Serve" /TR 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "C:\Pharos\pharos\hosting\local-windows\start-pharos.ps1"' /SC ONLOGON /RL LIMITED /F
```

지우려면 `schtasks /Delete /TN "Pharos Serve" /F`.

---

## 3단계 · 5분마다 자동으로 최신 코드 받기

집 PC가 GitHub의 `main` 을 주기적으로 당겨 오게 합니다. 한 번만 등록하면 됩니다.

```powershell
powershell -ExecutionPolicy Bypass -File C:\Pharos\pharos\hosting\local-windows\setup-task.ps1
```

- 등록되는 작업 이름: **Pharos Update** · 주기: **5분** · 실행: `update-pharos.ps1`
- 스크립트가 `git pull --ff-only` 만 하므로 **커밋을 만들거나 되돌리지 않습니다.**
- 손으로 고친 파일이 있으면 그 차례는 건너뜁니다(덮어쓰기·충돌 방지).
- 결과는 `C:\Pharos\pharos\hosting\local-windows\logs\update.log` 에 쌓입니다.

**바로 한 번 시험:**

```powershell
schtasks /Run /TN "Pharos Update"
Start-Sleep 10
Get-Content C:\Pharos\pharos\hosting\local-windows\logs\update.log -Tail 5
```

`새 커밋 없음` 또는 `업데이트 ab1234 → cd5678` 이 보이면 정상입니다.
사이트는 git pull 직후 자동 반영됩니다(HTML 은 매번 재검증, 이미지·데이터는 최대 5분 캐시).
JS·CSS 는 배포마다 `index.html`·`js/*.js` 의 `?v=<버전>` 쿼리로 무효화합니다 — 5단계의 캐시 주의를 보세요.

등록 해제:

```powershell
powershell -ExecutionPolicy Bypass -File C:\Pharos\pharos\hosting\local-windows\setup-task.ps1 -Unregister
```

---

## 4단계 · Cloudflare Tunnel 연결

집 PC의 `localhost:8080` 을 인터넷의 `pharos.akashalibrary.com` 으로 안전하게 잇습니다.
`akashalibrary.com` 은 이미 Cloudflare를 쓰고 있어서 추가 도메인 구매나 설정이 필요 없습니다.

**설치**

```powershell
winget install --id Cloudflare.cloudflared -e
```

**터널 만들기** (Cloudflare 대시보드 → Zero Trust → Networks → Tunnels)

1. `Create a tunnel` → **Cloudflared** 선택 → 이름 예: `pharos-home` → Save
2. 화면에 나오는 **토큰**(`eyJ...` 로 시작하는 긴 문자열)을 복사합니다. 이 토큰은 비밀번호와 같으니 남에게 보내지 마세요.
3. `Public Hostname` 탭에서 한 줄 추가
   - Subdomain: `pharos` · Domain: `akashalibrary.com`
   - Service: **HTTP** → `localhost:8080`
   - Save

> 지금 이 단계에서 `pharos` 주소의 DNS 레코드가 터널 쪽으로 바뀔 수 있습니다.
> **무중단으로 넘어가려면** 3번에서 주소를 `pharos` 대신 `pharos-test` 같은 임시 이름으로 먼저 만들어
> 집 PC가 제대로 응답하는지 확인한 뒤, 5단계에서 `pharos` 로 바꾸는 방법을 권합니다.

**먼저 창에서 시험 실행** (관리자 권한 불필요)

```powershell
cloudflared tunnel run --token <복사한 토큰>
```

이 창이 떠 있는 동안 임시 주소(예: `https://pharos-test.akashalibrary.com`)로 접속해
첫 화면·포스터·검색이 되는지 확인합니다. 모바일은 와이파이를 끄고(LTE) 열어 보면 확실합니다.

**상시 실행** — 잘 되면 창을 닫고 Windows 서비스로 등록합니다(관리자 PowerShell).

```powershell
cloudflared service install <복사한 토큰>
```

부팅할 때 자동으로 시작되고, PC가 재부팅돼도 터널이 다시 붙습니다.
상태 확인: `Get-Service cloudflared` · 중지: `Stop-Service cloudflared` · 제거: `cloudflared service uninstall`

토큰 발급과 이 화면 조작은 **네타가 Cloudflare 대시보드에서 함께 도와줄 수 있습니다.**
토큰을 채팅에 붙여 넣기 곤란하면, 3번까지 만들어 두고 5단계에서 네타가 안내하는 순서대로 진행하면 됩니다.

---

## 5단계 · DNS 전환 (집 PC 서버가 켜진 것을 확인한 뒤, 네타와 함께)

여기서부터는 라이브 주소가 집 PC를 가리키게 됩니다. **2~4단계가 모두 끝나고 확인된 뒤에만** 진행합니다.

1. **지금 값을 적어 둡니다** — Cloudflare DNS의 `pharos` 레코드 현재 값(예: `aira1346.github.io`, Proxied 켜짐).
   되돌릴 때 이 값이 필요합니다.
2. `pharos` 레코드의 대상(CNAME)을 터널 주소 `<터널ID>.cfargotunnel.com` 으로 바꿉니다(Proxied 유지).
   4단계에서 3번을 `pharos` 로 만들었다면 이미 바뀌어 있을 수 있으니 값부터 확인합니다.
3. **캐시 정리** — Cloudflare → Caching → Purge Everything. 이후 HTML은 캐시하지 않도록
   Cache Rules 에서 `pharos.akashalibrary.com/*` 의 HTML 을 Bypass 로 두면 배포가 즉시 보입니다.
   **JS·CSS 주의** — Cloudflare 는 캐시되는 확장자(`.js`·`.css`)의 `max-age` 를 존의
   Browser Cache TTL(기본 4시간 = 14400)로 덮어씁니다. 오리진 Caddy 가 `no-cache` 를 줘도
   브라우저에는 4시간이 보입니다(2026-12-09 실측: 오리진이 `no-cache` 인 `.css` 도 `max-age=14400`).
   그래서 배포마다 `index.html` 과 `js/*.js` 의 `?v=` 를 새 버전으로 올립니다:
   ```bash
   sed -i "s/?v=[0-9][0-9.]*/?v=3.84/g" index.html js/*.js   # 버전만 바꿔 실행
   ```
   (`js/app.js` 안의 `import './engine.js?v=3.83'` 같은 내부 지정자까지 같은 값이어야
   모듈 인스턴스가 하나로 유지됩니다. 42곳 전부입니다.)
   이 4시간을 없애려면 Cache Rules 에서 `pharos.akashalibrary.com/*.js`·`*.css` 를 Bypass 로 둡니다.
4. **확인** — `https://pharos.akashalibrary.com/` 이 뜨고, 응답 헤더에 `cf-ray` 가 있으며,
   Caddy 창에 요청 로그가 찍히면 집 PC가 응답하는 것입니다.
5. **GitHub Pages 정리(선택)** — 저장소의 `CNAME` 파일은 **지우지 않습니다.**
   GitHub 쪽 Settings → Pages 의 커스텀 도메인 칸은 그대로 두면 DNS 경고가 뜰 수 있는데,
   기능에는 영향이 없습니다. 경고가 거슬리면 그때 칸만 비웁니다.
6. **되돌리기** — 1번에서 적어 둔 값으로 CNAME을 되돌리면 1~2분 안에 GitHub Pages로 복귀합니다.
   (그래서 GitHub Pages 설정은 전환 후에도 한동안 그대로 두는 편이 안전합니다.)

---

## 잘 되고 있는지 확인하는 체크리스트

| 확인 | 방법 | 정상 |
| --- | --- | --- |
| 서버 | `http://localhost:8080/` | 첫 화면이 뜬다 |
| 자동 업데이트 | `logs\update.log` | 5분 간격으로 새 줄이 쌓인다 |
| 사이트 데이터 | 브라우저에서 검색 | 20,495종이 검색된다 |
| 터널 | `Get-Service cloudflared` | `Running` |
| 공개 주소 | 모바일 LTE로 접속 | 첫 화면·포스터가 뜬다 |
| 재부팅 후 | PC 재부팅 → 5분 뒤 접속 | 저절로 다시 뜬다 (2·4단계의 자동 시작을 등록한 경우) |

## 문제가 생기면

| 증상 | 원인 · 해결 |
| --- | --- |
| `caddy` 를 찾을 수 없음 | 설치 후 **새 PowerShell 창**에서 실행. `winget list caddy` 로 설치 확인 |
| `:8080` 이미 사용 중 | 다른 프로그램이 포트를 씀. Caddyfile 의 `:8080` 을 `:8090` 으로 바꾸고 4단계 서비스 주소도 같이 수정 |
| 404 페이지만 보임 | 저장소 루트가 아닌 폴더에서 실행. `start-pharos.ps1` 을 쓰거나 `cd C:\Pharos\pharos` 후 실행 |
| `git pull` 이 인증을 물음 | 저장소가 공개라 보통 필요 없음. 물으면 Git Credential Manager 창에서 GitHub 로그인 |
| 로그에 `건너뜁니다 (변경 …건)` | 집 PC에서 파일을 직접 고친 상태. `git status` 로 확인 후 `git restore .` 로 되돌리면 다시 자동 업데이트됨 |
| `502 Bad Gateway` (공개 주소) | 집 PC의 Caddy가 꺼졌거나 포트가 다름. `http://localhost:8080` 부터 확인 |
| 밤에 사이트가 죽음 | Windows 절전. 설정 → 시스템 → 전원에서 절전을 '안 함' 으로, 자동 업데이트 재부팅 시간도 확인 |
| 첫 응답이 느림 | 집 PC 회선 업로드 속도 영향. 이미지가 많아 첫 로딩만 느릴 수 있음 |

## 알아 둘 점

- **정본은 여전히 GitHub 입니다.** 집 PC는 GitHub의 파일을 받아 보여 주기만 합니다. PC가 꺼져도 데이터는 그대로입니다.
- **PC가 꺼지면 사이트도 닫힙니다.** 24시간 켜 두거나, 잠깐 내려가는 것을 감수합니다.
- **Caddy 와 터널이 쓰는 메모리는 보통 100~200MB** 수준이라 PC 작업에 거의 영향이 없습니다.
- **3단계(분야 확장)에서 저장소를 나눌 때** — `update-pharos.ps1` 의 `$ExtraRepos` 배열에 한 줄 추가하고,
  Caddyfile 의 `/data/music/*` 블록을 켜면 됩니다. 두 파일에 예시가 주석으로 들어 있습니다.
