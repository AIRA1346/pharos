# 파로스 Pharos — 정적 웹 v4.62 (정적 작품 페이지 10,910개 · 비교군 116개 + 음악 아카이브 12개 · 45,028종 = 등급 검수 23,110종 + 음악 아카이브 20,128곡 · KO/EN · 등급 S·A·B·C·D · 스키마 v0.4.0)

빌드 도구 없이 **순수 HTML/CSS/ES Module** 만으로 동작하는 파로스 프론트엔드입니다.
서버는 파일만 배포하고, 판정·신호는 브라우저에서 `schema/item.schema.json` 의 `x-pharos.client` 계약대로
실시간 재계산합니다. 화면에 보이는 등급(S·A·B·C·D)은 데이터의 `rating` 필드에서 옵니다(`docs/rating-v2.md`).

v2 는 `plan.md` v2.0 의 2단계(사이트 구조 개편·배포) 결과물이고, v3 는 그 위의 **정보 계층 개편**, v3.1 은 **분야 확장**(앱 할 일·비밀번호, AI 도구)입니다.
**도메인 → 대분류 → 비교군 → 항목** 4단 탐색, 비교군별 분할 데이터 지연 로딩,
1:1 비교 표, 미세조정 드로어, 사실/의견 분리, 대체제 연결, URL 딥링크, 북마크, 방법론 모달을 담았습니다.

v3.4 는 **한국어 + 영어(`KO / EN`)** 를 더했습니다. 헤더 오른쪽 토글로 언어를 바꾸고, 해외 방문자는
브라우저 언어만으로 영어 화면을 봅니다(우선순위: URL `?lang=` → `localStorage` → 브라우저 언어).

v3.5 는 **2단계 발행 구조**를 드러냅니다. 항목에는 선택 필드 `review_tier`(`verified` 기본값 | `auto_fact`)가 있고,
`auto_fact`(공개 스토어·저장소 API 로 대량 적재한 1차 판정)는 카드에 점선 **`자동 수집` 배지**,
상세 모달 상단에 "공개 스토어·저장소 API 데이터 기반 1차 판정이며, 세부 약관·과금 함정은 순차 검수 중" 안내가 붙습니다.
확인하지 못한 값은 지어내지 않고 ⚪(`unknown`)로 두며, 배지·안내 문자열은 `js/i18n.js`(`reviewTier.badge`·`reviewTier.notice`)에 있습니다.

## v4.62 — 40회차 정기 검수·추가 (2027-01-02)

- **`drama-anglo` 225종 정기 검수** — 내부 일관성(`check_int.py`) **NO ISSUES**(225종 · 아이콘 22 · active 20). Wikidata CC0 225종 + ko/en 위키백과 444문서 대조(빈 응답 순차 재요청으로 0건 보강): 위키백과 언어판 수 225/225 정합 · Wikidata P166 수상 수 225/225 일치. `compare41.py` flag 13건 전부 benign/기존 관찰(WD 종료일 8종 · WD 시작일 2종 · `wd no end but completed` 3종 · `agents-of-shield`·`knight-rider` 기존 확인). 도입부·화수·시즌 정규식 대조에서 **확정 오류 0 · 방영 상태 전환 0** — active 20종 전부 다음 시즌 근거 확인(`black-mirror` 시즌 8 · `true-detective` 시즌 5 2027 · `the-last-of-us-tv` 시즌 3 2027 · `severance` 시즌 3 · `ted-lasso` 시즌 5 2027 · `house-of-the-dragon` 최종 시즌 4 2028 · `american-horror-story` 시즌 14 · `criminal-minds` 시즌 20 · `greys-anatomy` 시즌 23 · `shogun-2024` 시즌 2 · `the-white-lotus` 시즌 4 · `fallout-2024` 시즌 3 2027 · `slow-horses` 시리즈 7~10 · `abbott-elementary` 시즌 6 · `line-of-duty` 시리즈 7 2027 · `doctor-who` · `ncis` · `big-little-lies` · `its-always-sunny-in-philadelphia` · `fargo-tv`). 완결작의 2026 리뉴얼·리바이벌은 별도 작품·영화로 확인(`scrubs` 2026 리바이벌 시즌 2 2026-09 반영 유지 · `glee` 2027 리바이벌 별도 · `girls-hbo` 2027 리바이벌 별도 · `malcolm-in-the-middle` 2026 리바이벌 별도 · `the-x-files` Coogler 리부트 별도 · `prison-break: black creek` 별도). 외부 사이트링크 변동 3종(`the-wonder-years` 24↔25 · `firefly` 39↔40 · `parks-and-recreation` 39↔40 — +4 구간 동일로 점수 불변)과 Wikidata P166 수상 수 차이 4종(`the-sopranos`·`black-mirror`·`friends`·`the-last-of-us-tv` — 모두 2건 이상 구간으로 점수 불변)은 미수정 기록.
- `the-kominsky-method`·`the-act-hulu`(ott) Wikidata P166·P1411 0건 유지 · `the-mandalorian` active 유지(사용자 판단 대기) — 상태 변경 없이 기록만.
- **신규 드라마 26종** — **korea 13 · ott 13** (korea 220→233 · ott 220→233 · anglo 225 · asia 230). `review_tier=verified`·KO/EN 완비(EN 한글 0)·Wikidata CC0 + 위키백과 대조·문서 N 공정성 규칙 26/26. 등급 신규 **A 1**(`move-to-heaven`) · **B 4**(`see-you-in-my-19th-life`·`a-series-of-unfortunate-events`·`devs`·`extracurricular`) · **C 21**. 판정 추천 18 · 조건부 8(`diary-of-a-night-watchman`·`my-lovely-girl`·`hyde-jekyll-me`·`radio-romance`·`backstreet-rookie`·`fate-the-winx-saga`·`cursed-2020`·`the-witcher-blood-origin`). 포스터 22종 확보(85%, webp, 눈 확인) — 미확보 4종(`goddess-of-fire`·`diary-of-a-night-watchman`은 가로 포스터만, `hsmtmts`·`fate-the-winx-saga`는 로고·타이틀 카드만).
- **등급 재계산** — 드라마 895→**921종** (S6 · A93 · B277 · C545). 기존 이동 8건: C→B 6(korea `the-fiery-priest` · anglo `westworld-series`·`euphoria` · ott `young-royals` · asia `go-ahead`·`yoshitsune-2005`) · B→A 2(anglo `rome-hbo` · asia `all-is-well`).
- **빌드·검증** — `?v=4.61`→`?v=4.62` **50곳**(index.html 4 · js 8파일 46), `45,002`→`45,028` 8곳, `23,084`→`23,110` 9곳, `schema/item.schema.json` app_version v4.62. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 **10,910장** · 비교군 116 + 색인 117 · sitemap **11,028 URL**(lastmod 2027-01-02) · 아이콘 41,230→**41,252**(드라마 432→454) · content_hash `6e433ee1…`.

## v4.61 — 39회차 정기 검수·추가 (2027-01-02)

- **`drama-korea` 217종 정기 검수** — 내부 일관성(`check_int.py`) **NO ISSUES**(217종 · 아이콘 177 · active 3). Wikidata CC0 217종 + ko/en 위키백과 434문서 대조: 위키백과 언어판 수 217/217 정합 · Wikidata P166 수상 수 217/217 일치 · 방영일·화수·시즌 수 대조 **확정 수정 0종 · 방영 상태 전환 0종**. active 3종(`extraordinary-attorney-woo`·`moving-2023`·`reborn-rich`) 전부 다음 시즌 근거 확인. 확정 오류 없음 — Wikidata 날짜·화수 오류(`stove-league` 2019-11-00 · `dae-jang-geum` 2003-10-15 · `the-king-eternal-monarch` 2015년 · `secret-garden-kr` 2010-07-03 · `arthdal-chronicles` 종료 2019-07-07)와 ko/en 위키 날짜 불일치(`descendants-of-the-sun`·`dream-high`·`coffee-prince`·`hospital-playlist`·`mouse-2021`·`hur-jun-2000` 등)는 기록만. 범위 밖 확인: `the-kominsky-method`·`the-act-hulu` Wikidata P166 여전히 0건 → 수정 없음.
- **신규 드라마 26종** — **asia 20 · korea 3 · ott 3** (asia 210→230 · korea 217→220 · ott 217→220 · anglo 225 그대로). `review_tier=verified`·KO/EN 완비·Wikidata CC0 + 위키백과 대조·문서 N 공정성 규칙 26/26. 등급 신규 **A 1**(`asura-2025`) · **B 10** · **C 15**. 판정 추천 22 · 조건부 4(`scholar-walks-the-night`·`agent-from-above-tw`·`the-lost-tomb`·`zero-day-netflix`). 포스터 21종 확보(webp, 눈 확인; 미확보 5종).
- **등급 재계산** — 드라마 869→**895종** (S6 · A90 · B269 · C530). 기존 이동 2건(B→A): anglo `the-night-of`·`the-golden-girls` (A 상한 109→112 증가분).
- **빌드·검증** — `?v=4.60`→`?v=4.61` **50곳**(index.html 4 · js 8파일 46), `44,976`→`45,002` 8곳, `23,058`→`23,084` 9곳, `schema/item.schema.json` app_version v4.61. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 **10,884장** · 비교군 116 + 색인 117 · sitemap **11,002 URL**(lastmod 2027-01-02) · 아이콘 41,209→**41,230** · content_hash `57d52e71…`.

## v4.60 — 38회차 정기 검수·추가 (2027-01-01)

- **`drama-ott` 정기 검수** — 내부 일관성(`check_int.py`) **NO ISSUES**(217종 · 아이콘 99 · active 39). Wikidata CC0 204종 + ko/en 위키백과 392문서 대조: 위키백과 언어판 수 204/204 정합(사이트링크 변동 1종 `the-pitt` 26↔27은 +6 구간 동일 → 점수 영향 0) · Wikidata P166 수상 수 204/204 일치 · 방영일·화수·시즌 수 대조 **확정 수정 0종 · 방영 상태 전환 0종**. 36 active 종 다음 시즌 근거 전부 확인. 보류: `the-orville` 시즌 4 개발 중(2026 현재 미확정) · `the-mandalorian` 극장판 전환 뒤 시리즈 종결 여부는 active 유지(사용자 판단 대기) · `the-politician` 시즌 3 공식 발표 없음.
- **신규 드라마 26종** — **korea 13 · ott 13** (korea 204→217 · ott 204→217). `review_tier=verified`·KO/EN 완비·Wikidata CC0 + 위키백과 대조·문서 N 공정성 규칙 26/26. 등급 신규 **A 2**(`sangdo-drama`·`my-brilliant-friend`) · **B 7** · **C 17**. 판정 추천 24 · 조건부 2(`the-last-empress`·`bel-ami-drama`). 포스터 17종 확보(webp, 눈 확인).
- **등급 재계산** — 드라마 843→**869종** (S6 · A87 · B261 · C515). 기존 이동 1건(C→B): korea `resident-playbook`.
- **빌드·검증** — `?v=4.59`→`?v=4.60` **50곳**(index.html 4 · js 8파일 46), `44,950`→`44,976` 8곳, `23,032`→`23,058` 9곳, `schema/item.schema.json` app_version v4.60. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 **10,858장** · 비교군 116 + 색인 117 · sitemap **10,976 URL**(lastmod 2027-01-01) · 아이콘 41,192→**41,209** · content_hash `1f883b18…`.

## v4.59 — 37회차 정기 검수·추가 (2027-01-01)

- **`drama-anglo` 정기 검수** — 내부 일관성(`check_int.py`) **NO ISSUES**(225종 · 아이콘 22 · active 20). Wikidata CC0 201종 + ko/en 위키백과 402문서 대조: 위키백과 언어판 수 201/201(사이트링크 변동 3종 `the-wonder-years` 24↔25 · `firefly` 39↔40 · `parks-and-recreation` 39↔40은 기존 관찰 유지) · 방영일·화수·시즌 수 정규식 대조 불일치 0 · **확정 수정 0종 · 방영 상태 전환 0종**. 20 active 종의 다음 시즌 근거 전부 확인. 보류: `the-orville` 시즌 4 개발 중(2026 현재 미확정) · `fargo-tv` 공식 리뉴얼 없음 · `doctor-who` 입찰(tender) 대기 · `glee` 2027 리바이벌은 별도 작품.
- **신규 anglo 드라마 24종** — anglo **201→225**. `review_tier=verified`·KO/EN 완비·Wikidata CC0 + 위키백과 대조·문서 N 공정성 규칙 24/24. 등급 신규 **A 3**(`the-twilight-zone`·`fawlty-towers`·`i-claudius`) · **B 2**(`i-love-lucy`·`the-prisoner`) · **C 19**. 판정 추천 18 · 조건부 6. 포스터 4종 확보(`girls-hbo`·`the-strain`·`banshee`·`warehouse-13`, webp, 눈 확인).
- **등급 재계산** — 드라마 819→**843종** (S6 · A85 · B253 · C499). 기존 이동 5건(C→B): korea `divorce-attorney-shin` · anglo `slow-horses` · ott `ahsoka-series`·`star-trek-picard` · asia `bump-off-lover`.
- **빌드·검증** — `?v=4.58`→`?v=4.59` **50곳**(index.html 4 · js 8파일 46), `44,926`→`44,950` 8곳, `23,008`→`23,032` 9곳, `schema/item.schema.json` app_version v4.59. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 **10,832장** · 비교군 116 + 색인 117 · sitemap **10,950 URL**(lastmod 2027-01-01) · 아이콘 41,188→**41,192** · content_hash `660a5aeb…`.

## v4.58 — 36회차 정기 검수·추가 (2026-12-31)

- **`drama-korea` 191종 정기 검수** — 내부 일관성(`check_int.py`) **NO ISSUES**(191종 · 아이콘 153 · active 3) · Wikidata CC0 191종 + ko/en 위키백과 382문서 대조(위키백과 언어판 수 191/191 · Wikidata 수상 수 191/191 일치 · 방영 상태 전환 0). 확정 수정 1종: `love-in-the-moonlight` **20화 → 18화 (+ 스페셜 2화)** — ko/en 위키백과 "18부작·18 episodes"(2016-08-22~10-18, 스페셜 2회) 확인, Wikidata P1113=20 오류. KO/EN 미러 수정.
- **잔존 과제 정리** — `tokyo-love-story-drama` 드라마 전용 QID(Q130345128) 확인 결과 sitelinks 0(위키백과 문서 없음) → 기존 보류 유지 · `work-r46` 사본 `fetch46.py`의 SPARQL zhWiki OPTIONAL 바인딩 누락 수정.
- **신규 드라마 26종** — **korea 13 · ott 13** (korea 191→204 · ott 191→204). `review_tier=verified`·KO/EN 완비·Wikidata CC0 + 위키백과 대조·문서 N 공정성 규칙 26/26. 등급 신규 **B 3 · C 23**, 판정 추천 19 · 조건부 7. 포스터 21종 확보(webp, 눈 확인).
- **등급 재계산** — 드라마 793→**819종** (S6 · A82 · B246 · C485). 기존 이동 9건(korea C→B 4 · anglo C→B 2 · ott `narcos` B→A · `star-trek-strange-new-worlds` C→B · asia `kangxi-dynasty` B→A).
- **빌드·검증** — `?v=4.57`→`?v=4.58` **50곳**(index.html 4 · js 8파일 46), `44,900`→`44,926` 8곳, `22,982`→`23,008` 9곳, `schema/item.schema.json` app_version v4.58. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 **10,808장** · 비교군 116 + 색인 117 · sitemap **10,926 URL** · 아이콘 41,167→**41,188** · content_hash `cebcc450…`.

## v4.57 — 35회차 정기 검수·추가 (2026-12-31)

- **`drama-asia` 186종 정기 검수** — 내부 일관성(`check_int.py`) 이상 0(기존 판단 대기 `tokyo-love-story-drama` 1건 제외) · Wikidata CC0·ko/en/ja/zh 위키백과 대조(위키백과 언어판 수 186/186 · Wikidata 수상 수 186/186 일치). 확정 수정 4종: `wake-up-tw`(시즌 2 《마취풍폭 2》 13화 누락 → 2시즌 19화) · `flourished-peony`(하부 《금수방화》 24화 누락 → 2시즌 56화) · `joy-of-life`(시즌 2 36화 반영, 시즌 3 발표 → `active`·2시즌 82화) · `guardians-of-the-dafeng`(시즌 2 제작 확정 → `active`·1시즌 40화). 판단 보류 8건은 회차 노트에 기록.
- **`key_facts` 라벨 정리** — `방영·출간` 잔존 0: 애니 179종 `방영`(EN `Broadcast` 179) · 영화 182종 `개봉` · 만화 176종 `출간` · 도서 0건.
- **가격 정정** — `volume` 게임(`stealth-tactical`)의 미국 스토어 가격을 Steam 공개 API로 확인해 `$7.99`→`$19.99`(KO/EN 문구 통일, KR ₩21,000은 정가 확인값).
- **신규 asia 드라마 24종** — 일본 11 · 중국 9 · 대만 4. `review_tier=verified`·KO/EN 완비·문서 N 공정성 규칙 준수. 등급 신규 **A 2 · B 17 · C 5**, 판정 추천 24. 포스터 15종 확보.
- **빌드·검증** — `?v=4.56`→`?v=4.57` 전수(48곳+og 2곳), `44,876`→`44,900` 8곳, `22,958`→`22,982` 9곳, `schema/item.schema.json` app_version v4.57. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 10,782장 · 비교군 116장 + 색인 1장 재생성, sitemap 10,900 URL(lastmod 2026-12-31).

## v4.56 — 독립 리뷰 1차 수정 (2026-12-30)

- **간판 수치 정직 분리** — 홈·메타·방법론 정보에서 총 **44,876종 = 등급 검수 22,958종 + 음악 아카이브 20,128곡**을 나눠 적고, 비교군 수를 통일했다: **비교군 116개**(정적 비교군 페이지) + **음악 아카이브 12개** = 아레나 128개. 홈·방법론의 '126' 표기를 없앴다.
- **등대 첫 화면 차별점 한 줄** — v4.50 한 화면 레이아웃 그대로, lede 에 "오늘 볼 작품 하나를 골라 줍니다 — 강제 광고·P2W 벽·계정 강제는 등급과 별개로 거릅니다."를 넣었다.
- **확률형 뽑기 필터 일관성** — `data/game/gacha-collect-rpg.json` 41종 중 `flag=unknown` 5종(Fate/Grand Order · Wuthering Waves · Umamusume · Pokemon GO · Love and Deepspace)을 2026-12-30 Google Play 공개 고지('In-App Purchases (Includes Random Items)')로 확인해 `gacha_random_items=yes · impact=optional · free_play=sufficient`로 채웠다. 판정 기준(본질 경험 `core_experience` — 무과금으로 본장·본질 경험을 즐길 수 있으면 optional, 진행이 막히면 core)을 방법론 모달(i18n)에 명시하고, "기본 필터 적중 없음"이라 적혀 있으면서 확률형이 있다고 한 모순 8종(limbus-company · nikke · blue-archive · starsavior · morimens + 위 3종)의 사유 문구를 "확률형 뽑기 있음 — 선택 과금(impact: optional)"으로 정리했다. 등급 이동 0건(추천 14 · 조건부 5 · 거름 22 유지).
- **표본 사실·템플릿 누수 정정** — 1917(영화): 수상 7→8건 · 위키백과 언어판 61→56 · key_facts 라벨 '방영·출간'→'개봉'. 007-first-light: 스팀 리뷰 21,885→21,691건 · 최근 4,894→4,533건(리뷰 스냅샷과 일치), EN reasons "with Korean support"→"without Korean support". naruto: 언어판 122→107개(사이트링크 122개는 위키인용집 포함으로 병기). the-vegetarian 포함 도서 468종의 '방송·구독/방영·출간' 템플릿 누수(가격 표시·maintenance_note·update_profile·monetization·sources) 정정 + EN 40종의 'broadcast' 문구 정리. okami-hd 등 USD 가격을 ₩로 반올림해 적은 게임 10종의 arena_notes·one_liner 가격 표기 정정. `index.html` bootNote 개발자 안내 → 일반 사용자 안내.
- **og:image** — `assets/brand/og-image.png`(1200×630, HTML+Pretendard 렌더) 신규 제작 — 다크 네이비 + 등대 + '등급 검수 22,958종 · 음악 아카이브 20,128곡' 칩.
- **도감 UX·경량화** — 도감 검색 결과 카드에 분야 배지(KO/EN)를 붙이고, 검색 카운터를 실제 범위("전체 44,876종 중 N건 — 분야 필터와 무관하게 전체 분야에서 찾음")로 맞췄다. `data/music/archive/index.json`(약 2.2MB)은 비음악 도감 탭에서 받지 않고 음악 도감·전체 도감·검색·보관함처럼 필요한 순간에만 받는다(`loadArchiveIndex`/`ensureArchive`). 도감 분야 칩의 음악 20,211·전체 44,876은 요약(arena_stats)으로 미리 보여 준다.
- **빌드·검증** — `?v=4.55`→`?v=4.56` 전수, `schema/item.schema.json` app_version v4.56. validate.py · validate_ensplit · check_module_graph · gen_index --check PASS. 정적 작품 페이지 10,758장 · 비교군 116장 + 색인 1장 재생성, sitemap 10,876 URL(lastmod 2026-12-30).

## v3.83 — 등급 S·A·B·C·D 전환 · 점수 표시 폐지 (2026-12-09)

100점 숫자 점수와 신호등(🟢🟡🔴) 표시를 **폐지**하고 **S · A · B · C · D 5단계 단일 등급**으로 바꿨다.
정의·규칙·분야별 기준은 `docs/rating-v2.md`(기준표 v2.0.0), 계산은 `scripts/grade_map.py` ·
`schema/validate.py` · `js/engine.js` 가 같은 규칙을 쓴다.

1. **계산** — 밴드는 판정 그대로(추천/조건부/거름→D). 같은 비교군 안 서열(초록 축 수 → 가중 점수 →
   표본 규모 → 근거 등급 → 이름)로 추천 상위 10%(비교군마다 최소 1편)=S, 나머지 추천=A,
   조건부 상위 45%=B, 나머지=C. 미검수는 등급 없음. 결과: S 689 · A 5,772 · B 6,047 · C 7,270 · D 717.
2. **데이터** — 20,495종 각 항목에 `rating` 한 줄 추가(기존 필드·서식 그대로, diff는 한 줄씩).
   `search-index.json`·`index-summary.json` 레코드에 `rating`, 비교군 통계에 `arena_stats[].ratings`.
   스키마에 `properties.rating`·`x-pharos.client.ratings`·`criteria_version v2.0.0`.
3. **화면** — 카드·타일·검색·보관함·상세·대안·비교 표·등대 결과의 판정 자리를 등급 배지로 교체.
   비교군 통계는 `S/A/B/C/D` 다섯 칸, 정렬 기본값은 '등급 높은 순'. 상세에는 등급 사다리,
   축은 숫자 대신 `좋음/주의/나쁨/미확인` 단어. 점수 링(`.ring`)·`score-num`·계산 블록은 제거.
4. **방법론** — 제목 `파로스가 등급을 매기는 법`, 새 **B0 등급** 표+규칙, **E 분야별 기준**
   (게임·미디어·앱·AI), 가중 점수 공식·미디어 작품성 공식(B3)은 화면에서 뺐다.
5. **정적 페이지** — 6,741 작품 · 102 비교군 · 사이트맵 6,844 재생성. 배지=등급, 비교군 페이지는
   `S·A / B·C / D` 세 구획. `가중 점수`·신호등 문자열 0건.
6. **검증** — 로컬 Playwright 스모크 26/26 PASS(계약·첫 화면·추천·비교군·상세·비교·방법론·모바일·
   정적 페이지·콘솔 오류 0).

## v3.82 — 추천 홈 장르 '더 보기' · 상세 기본 정보 표 2단 (2026-12-08)

### 1) 추천 '전체' 홈 — 101개 장르를 12개씩

- v3.80 에서 추천 타일 포스터를 키우면서 `?domain=catalog`(전체) 홈의 세로가 **37,072px**(1440px)까지 길어졌다.
  이제 처음에는 **12개 장르**(분야마다 2개)만 그리고, 목록 아래 **`장르 더 보기 12 / 101`** 로 12개씩 늘린다.
  101개를 다 보면 버튼이 사라지고 `장르 101개를 모두 봤습니다` 한 줄이 남는다(새로 열면 다시 12개).
- 장르 순서는 카탈로그의 영화 우선 순서 대신 **분야 라운드 로빈**(게임→영화→애니→만화→앱→AI)이다.
  그대로 12개를 자르면 '전체'가 영화·애니만 있는 화면처럼 보이기 때문이다.
  상단 분야 칩(게임·영화·애니·만화·앱·AI 도구)과 첫 블록의 순서가 같아진다.
- 실측(1440px): 홈 37,072 → **5,511px** · 1280px 37,128 → **5,567px** · 390px 55,102 → **8,228px**.

### 2) 작품 상세 — 기본 정보 표 2단(넓은 화면)

- 모달이 980px 로 서는 1024px 이상에서 `.enc-facts` 를 **2열**로 깐다. 9줄짜리 작품도 표 높이 329 → **191px**,
  프로필 섹션 627 → **450px**. 스크롤 전 화면(모달 864px)에 `파로스 평가` 와 **점수 링**이 들어온다
  (2001: 스페이스 오디세이 88.5 링까지 보임 · Card Shark 는 링 전체).
- 같은 폭에서 `특징` 목록도 2열로 서고, 홀수 개면 마지막 항목이 두 열을 다 쓴다.
- **390px 은 1열 그대로**(표 382px) — 모바일 밀도는 바꾸지 않았다.

### 3) 정적 페이지 버전 도장 · 표기

- 작품 6,741 + 비교군 101 페이지의 `v3.80 · 20,495종` / `파로스 v3.80` 도장을 **v3.82** 로 바꿨다(13,684곳).
  `build_seo_pages.py` 의 `APP_VERSION` 도 v3.82 — 내용(데이터 기준일·수치)은 다시 만들지 않아 그대로다.
- GitHub API 의 boolean 을 그대로 옮겨 적던 출처 메모 `아카이브 아니오` / `archived false` 를
  **`아카이브 아님` / `not archived`** 로 고쳤다(표기 규칙 `js/facts.js` ↔ `scripts/factual_copy.py` 쌍).
  수집기(`auto_collect.py`·`bulk_ingest.py`)도 앞으로 `아카이브 됨/아님` 으로 쓴다.

### 4) 검증

- `schema/validate.py` PASS · `check_en_leaks.py --all` 0건 · 신규 `smoke_v382.py` 30/30.
- 기존: v381 29/29 · v380 43/43 · v52 35/35(홈 장르 12개 기준으로 갱신) · v62~v66 계약 버전 목록에 v3.82 추가.

## v3.81 — 첫 페이지 `명작 추천` · 메타 정보를 `?` 안으로 (2026-12-06)

- **CTA 이름** — 등대 랜딩의 주 버튼이 `목표 탐색` → **`명작 추천`**(EN `Recommend a masterpiece`).
  버튼이 여는 화면(항해 서약 → 분야·조건 → 결과)은 그대로다.
- **상단 알약 제거** — 헤더 우측의 `기준 v1.2.0 · 20,495건 · 비교군 101`(`#datasetChip`)을 없앴다.
  첫 화면에서 버전·건수·비교군 요약이 사라지고, 상단은 테마·언어·`?` 만 남는다(모바일은 원래 숨김이었다).
- **`?` → 방법론 및 정보** — 모달 맨 위에 정보 칸 5개: 앱 버전 **v3.81** · 평가 기준 **v1.2.0** ·
  데이터 스키마 **v0.4.0** · 수록 작품 **20,495종** · 비교군 **101개**. `?` 메뉴 이름도 `방법론` → `방법론 및 정보`.
- **정적 페이지는 그대로** — 이번 변경은 앱 첫 화면만이라 정적 SEO 페이지(작품 6,741 · 비교군 101 · sitemap 6,844 URL)는
  다시 만들지 않았다. 그 페이지의 버전 도장은 실제로 그 페이지를 만든 v3.80 그대로다(다음 재생성 때 v3.81).
- **검증** — `schema/validate.py` PASS · `check_en_leaks.py --all` 0건 · 신규 `smoke_v381.py` 로컬 29/29 ·
  v380 43/43 · v21 121/121 · v22 69/69 · v23 66/66 · v28 101/101 · v52 35/35 · v58 34/34 · v59 54/54 ·
  v60 15/15 · v61 56/56 · v62 25/25 · v63 22/22 · v64 29/29 · v65 39/39 · v66 14/14 · v69 41/41
  (v62~v66의 계약 버전 목록에 v3.81 추가).

## v3.80 — 대표 이미지 크게 · 정적 작품 6,695종 · 상세 머리 판정 칩 (2026-12-06)

### 1) 대표 이미지가 먼저 보인다

- **정적 작품 페이지(`/item/{id}/`)** — 첫 화면이 `[큰 대표 이미지] + [분야·제목·한 줄 요약·판정 칩]`이다.
  이미지는 `icon`(보유한 실제 포스터)을 그대로 쓰고, 없는 극소수만 이름 첫 글자 배지로 대신한다.
- **정적 비교군 페이지(`/compare/{id}/`)** — 카드마다 작은 정사각 아이콘 대신 **대표 포스터를 카드 머리에 크게**
  (`aspect-ratio 4/3`, `object-fit: contain`). 로고·제목이 잘리지 않게 자르지 않고, 뒷면은 중립 그라데이션이다.
- **앱 추천 탭 카드** — 장르 블록의 `pick-tile`도 같은 규칙으로 포스터를 위에 세운다(모바일은 2열).

### 2) 상세 머리 판정 칩

- 드로어 헤더(제목·제작처 아래)에 `🟢 추천 · 96.8/100 · 요금제 · 2024-02-20 출시 · 개발사 · 심층 검수` 한 줄.
  스크롤 전 첫 화면에서 답이 바로 보이고, `사전 우선` 순서는 그대로다.
- 정적 작품 페이지도 같은 칩을 히어로에 두고, 섹션 순서를 앱 v3.79와 통일: **기본 정보(사전) → 파로스 평가 → 근거와 출처**.
- 정적 페이지 버전 도장은 `build_seo_pages.py`의 `APP_VERSION` 한 곳에서 온다(하드코딩 `v3.77` 제거).

### 3) 정적 작품 페이지 480 → 6,741종(사전 수록 6,695 + 예전 인기 보강 46)

- 기준을 '분야당 80종'에서 **사전(encyclopedia)이 있는 작품 전부**로 바꿨다(게임 3,388 · 영화 1,014 · 애니 1,005 · 만화 1,001 · 앱 253 · AI 80 = 6,741종).
  v3.77에 이미 색인된 인기 앱·AI 도구(Chromium·Duolingo·Roblox·YouTube 등 46종)는 사전이 없어도 **주소를 404로 만들지 않으려고** 그대로 남긴다.
- `sitemap.xml` 6,844 URL(루트 1 + 비교군 102 + 작품 6,741, 50,000 한도 내). canonical 이 모두 `/`인
  `?lang=`·`?domain=` 쿼리 주소 19개는 sitemap에서 걷어냈다.

### 4) 초기 로딩·표기 정리

- `lighthouse-quests.json`(1.3MB)을 랜딩에서 받지 않는다. 랜딩은 `data/lighthouse-summary.json`(1.2KB,
  counts + 예시 목표 4개—게임·영화·애니·만화)만 쓰고, 본 데이터는 `목표 탐색`을 누르거나 잠근 목표가 있을 때 받는다.
  (`sync_web_data.py`가 요약을 함께 생성한다.)
- 과금 카드의 `존재 아니오` → `유입 광고 없음`·`인앱 결제 없음`·`P2W 없음`.
- 카드 포스터의 `filter: blur`는 카드 수십 장에서 GPU 메모리를 크게 써서 뺰다(중립 그라데이션 배경).

## v3.79 — 작품 상세 재구성: 기본 정보 → 파로스 평가 → 근거 (2026-12-05)

### 1) 전 모드 통일 — 어느 모드에서 열어도 같은 화면

- `encyclopediaMode` 분기를 없앴다. 등대·추천·도감·보관함 어디서 열어도 상세는 **같은 섹션·같은 순서**로 그린다.
  (도감에서 열면 목록을 그대로 둔 채 모달만 덮는 동작은 그대로다.) - `encmode.detailNote`(`도감 뷰입니다`) 콜아웃과
  `enc.relatedNote`(`누르면 같은 사이트 안에서…`), `enc.fallbackNote`, 각 섹션의 해설용 `m-sec-note`/`table-note` 를 모두 지웠다.

### 2) 세 영역 — 사전이 끝나고, 점수가 오고, 근거가 남는다

| 영역 | 내용 |
| --- | --- |
| ① 기본 정보 (맨 위) | 개요 · **기본 정보 표 하나** · 특징 · 관련작 · 공식 링크 — 작품이 무엇인지 여기서 끝난다 |
| ② 파로스 평가 | 점수 링·판정·한 줄 평 → 평가 이유(판정 이유·AI 검토·잘 맞는 사람) → 대안 → 과금과 광고 → 요금제별 판정(2개 이상일 때) → 업데이트(소프트웨어) → 사용자 평점(최근 표본이 있을 때) |
| ③ 근거와 출처 (맨 아래·작게) | 점수 구성(축 점수·가중 계산·필터·판정 규칙) · 비교군 메모 · 출처 · 확인하지 못한 값 · 원자료(flags) |

- 예전 02 `사실(Fact)` 표를 없애고 **기본 정보 표 하나**로 합쳤다. 사전 `key_facts` 가 있으면 그걸 쓰고, 비어 있는 항목만
  수집된 사실(제작·출시·장르·플랫폼·감상 경로·가격·완결성·감상 조건·최근 업데이트·평점)로 채운다 — 같은 사실이 두 번 나오지 않는다.
  미디어는 완결성·감상 조건·감상 경로까지, 소프트웨어는 개발사·플랫폼·가격·최근 업데이트까지 담는다.
- 머리에서 `근거 B`·`데스크 리서치`·평가일 칩을 없애고, 등급·조사 방식·기준표 버전은 맨 아래 `근거와 출처` 한 줄로 내렸다.
- 값이 없는 블록은 그리지 않는다: 단일 티어면 요금제 표 생략, 미디어에는 과금·업데이트 블록 없음, 최근 평점 표본이 없으면 평점 섹션 없음.
  `과금과 광고` 카드도 확인된 값만 세운다(예전에는 '미확인' 카드 네 장이 화면을 채웠다).

### 3) 단어 — 기계식·번역투 표현 정리 (KO/EN 동시)

`기본 정보 · 사전`→`기본 정보` · `01 판정 요약`→`파로스 평가` · `사실 (Fact)` 삭제 · `의견 (Opinion)`→`평가 이유` ·
`축별 신호와 근거`→`점수 구성` · `객관·신뢰 지표`→`객관 지표` · `가중 점수`→`파로스 점수` · `유입 광고 정직성`→`광고 정직성` ·
`무과금 충분성`→`무료로 즐길 수 있는 범위` · `데스크 리서치`→`공개 자료 조사` · `사전 수록` 배지 삭제 · `결`(유사도) →`유사도`. 
쓰이지 않게 된 문구 86개를 `i18n.js` 에서 지웠다.

### 검증

`validate.py` PASS · `check_en_leaks.py --all` 0건 · **`smoke_v379.py` 25/25**(추천/도감/EN/390px 구조 동일 · 문구 0건) ·
기존 스모크 전부 PASS (v21 122 · v22 69 · v23 66 · v26 20 · v28 101 · v30 42 · v31 69 · v35 46 · v38 89 · v52 35 · v58 34 ·
v59 54 · v60 15 · v61 56 · v62 25 · v63 22 · v64 29 · v65 39 · v66 14 · v69 41 · v72 42 · v375 · v376 · v377 · v378).
스크린샷 `live/live-v379-detail-recommend.png`·`live-v379-detail-encyclopedia.png`·`live-v379-detail-mobile.png`.

## v3.78 — 광고 제거·1분 쿨타임 · 보관함 독립 탭·공유 URL · 검수 표기 일관성 (2026-12-05)

### 1) 등대 리롤 — 모의 광고 제거, 1분 쿨타임

- 5초 모의 광고 모달·타이머·`lh.ad.*` 카피를 **KO/EN 전부 삭제**했다. 보상형 광고 자리는 정식 출시 전에도 쓰지 않는다.
- 목표를 뽑은 시점부터 **60초** 동안 `다음 목표 뽑기까지 {n}초` 로 잠기고, 60초가 지나면 `다른 목표 뽑기` 가 바로 열린다.
  기준 시각은 `pharos_lighthouse_state_v1.reroll_ready_at` 에 저장돼 **새로고침해도 우회되지 않는다**.
- 리롤은 조건(분야·플랫폼·가격·길이·난이도)을 그대로 두고 새 목표를 다시 뽑는다. 완료하면 즉시 새 목표를 뽑을 수 있다.
- 항해 서약 3번째 문장도 `완료하거나, 뽑은 지 1분이 지나면 새로 뽑을 수 있습니다` 로 맞췄다(서약 절차·화면은 그대로).
- 카탈로그/필터의 평가 기준 용어(강제 광고·광고 없음·미끼형 광고)는 **그대로** 둔다 — 등대의 모의 광고 장치만 없앤 것이다.

### 2) 보관함 — 추천 아래에서 독립 모드로

- 상단 모드가 **등대 · 추천 · 도감 · 보관함** 4개가 되고, 보관함은 `?domain=saved` 화면이다. 추천 첫 화면 아래의 보관함 블록은 없앴다.
- `공유 링크 복사` 는 담은 작품 ID 를 `?domain=saved&items=id1,id2,…` 로 직렬화해 클립보드에 넣고 토스트로 알린다.
- 공유 링크를 연 사람은 **공유된 보관함** 화면에서 같은 목록을 보고, `이 목록을 내 보관함에 담기` 로 한 번에 담을 수 있다.
- 빈 상태 안내·목록·개수는 보관함 화면 한곳에 모으고, `?` 메뉴의 `보관함` 도 이 화면으로 이동한다.

### 3) 검수 표기 — verified 의 '검수 전' 을 '공개 자료로 미확인' 으로

- 확인하지 못한 세부 필드(선택 과금 구조·구독 여부·최근 구간 해석 등)가 `검수 전` 으로 보여 "검수 완료 100%" 와 모순처럼 읽히던 문장을
  **`공개 자료로 미확인` / `공개 자료로 확인하지 못했다`** 로 통일했다. 작품 전체가 미검수(`auto_fact`)일 때만 '검수 전'을 쓴다.
- 화면은 `js/facts.js`(로더에서 깊은 문자열 치환), 정적 페이지는 `scripts/factual_copy.py`(같은 목록)가 맡는다. 두 목록이 다르면 검증이 FAIL 한다.
- `schema/validate.py` **[3-2] 표기 일관성 검사** — verified 항목·`i18n.js`·`index.html`·정적 페이지에 `검수 전/미검수/검수 대기/검수 예정`,
  `not reviewed yet/pending review/pre-review` 가 남으면 FAIL. pending 화면 전용 키만 허용하고, 음성 테스트 4종으로 규칙이 도는지 확인한다.
- 정적 페이지 생성기의 `검수 전으로 남은 항목` 문구도 `공개 자료로 확인하지 못한 항목` 으로 바꿨다.

### 검증

`validate.py` PASS([3-2] 포함) · `check_en_leaks.py --all` 0건 · `smoke_v378.py` **36/36**(로컬) · 기존 스모크 21종 전부 PASS
(v21 122 · v28 101 · v38 89 · v31 69 · v59 54 · v61 56 · v375 · v377 등). 스크린샷 `live/live-v378-saved-desktop.png`·
`live-v378-lighthouse-cooldown.png`·`live-v378-saved-mobile.png`·`live-v378-dota2-detail.png`.

## v3.77 — 정적 검색 페이지(비교군 101 · 작품 480) · sitemap 602 URL (2026-12-05)

라이브 첫 HTML 이 13KB SPA 껍데기라 서버 응답 안에 작품명이 0건이었고, sitemap 은 쿼리 주소 20개뿐이라
20,495종이 검색엔진에 한 줄도 노출되지 않았다. 데이터 원본에서 **정적 HTML 을 직접 생성**해 이 구멍을 막았다.
앱(`index.html`)은 건드리지 않았고, 정적 페이지는 앱으로 되돌아가는 진입 링크만 갖는다.

- **생성기** — `scripts/build_seo_pages.py`(재실행 가능). `data/` 원본만 읽어 `web/compare/{arena}/index.html` 101개 ·
  `web/item/{id}/index.html` 480개(6분야 × 80) · `web/compare/index.html`(색인) · `web/sitemap.xml` 을 쓴다.
  생성 목록은 `seo-build/manifest.json` 에 남기고, 사라진 페이지의 폴더만 지운다.
- **비교군 페이지** — `<title>`·`description`·`h1`·canonical·OG/Twitter, 판정 분포(🟢/🟡/🔴/사전 수),
  🟢 우선 추천 카드 10~16종(판정·가중 점수·과금 구조·판정 이유·조건), 🟡 조건부 10종, 🔴 거른 작품과 적중한 거름 조건,
  판정 읽는 법, `/?arena={id}`·`/?domain=catalog` 진입.
- **작품 페이지** — 판정 배지·가중 점수·세 축(사용자·객관·작품성), 요금제·과금 요약·한도, **거름 조건 8**(없음/있음/확인하지 않음/완결 면제),
  유지 상태·최근 갱신·**한국어 지원**, 판정 이유, 주의점, 사전 개요(요약·제원·특징), 출처(근거 등급), 관련 작품·같은 비교군 추천, `/?item={id}`.
- **값의 출처** — 판정·가중 점수는 `schema/validate.py` 의 `compute_verdict`·`weighted_score`·`filter_status` 로 다시 계산하고,
  확인하지 못한 값은 채우지 않고 **'확인하지 않음'** 으로 적는다. 수집·검수 경위 문구(‘원천 대조 완료’ 등)는 사용자용 주의점에서 걸러낸다.
- **작품 480종 선정** — 사전·근거·판정 충실도 + 인기(스토어 평가 수) + 지명도(위키백과 언어판·수상 수) 점수로 분야당 80종.
  사전이 없어도 검색 수요가 큰 앱·게임(WhatsApp·Instagram·Chrome·Roblox 등)은 인기 보강 8종으로 따로 넣었다.
- **디자인** — `web/seo.css`(앱과 같은 색·활자·모서리 토큰, 자체 완결형). 상단 내비(홈/등대/추천/도감/비교군)와
  v3.76 푸터(무쿠키·익명 방문 통계)를 그대로 두고, 에셋·CSS 는 루트 절대 경로(`/seo.css`, `/assets/...`)라 하위 경로에서도 깨지지 않는다.
  Cloudflare Web Analytics 비콘(토큰 `d7334aa93f3f406ba35e14bf22294be4`)도 모든 생성 페이지에 넣었다.
- **sitemap** — 기존 쿼리 20 + 정적 582 = **602 URL**, `xml.etree.ElementTree` 파싱·실파일 대조 0건.

검증: `schema/validate.py` PASS(20,495건) · `check_en_leaks.py` 0건 · `smoke_v377.py` PASS
(대표 6쪽 HTTP 200·canonical·비콘·JSON-LD, 내부 링크 **9,151개 중 깨진 링크 0**, sitemap 602 URL 실파일 일치, 데스크톱·모바일 스크린샷).

## v3.76 — Cloudflare Web Analytics(무쿠키 익명 방문 통계) 적용 (2026-12-05)

공개 후 실제 방문 규모를 익명으로 보기 위해 **Cloudflare Web Analytics**를 붙였다. 쿠키를 쓰지 않고 개인정보를 수집하지 않는 방식이라 기존의 `localStorage` 전용 원칙과 충돌하지 않는다.

- **스크립트** — `index.html`·`404.html` 의 `</body>` 앞에 `beacon.min.js`(`defer`, 토큰 `d7334aa93f3f406ba35e14bf22294be4`)를 넣었다. Cloudflare 대시보드의 JS Snippet 방식이며, 사이트는 `pharos.akashalibrary.com` 단독 호스트명으로 등록돼 있다.
- **푸터 문구 정합(KO/EN)** — 기존 "쿠키·추적 도구·외부 스크립트를 쓰지 않습니다"는 더 이상 사실이 아니므로("외부 스크립트 없음" 부분), **"쿠키 없음 · 개인정보 비수집 — 익명 방문 통계(Cloudflare Web Analytics)만 씁니다"** / **"No cookies · No personal data collected — only anonymous visit stats (Cloudflare Web Analytics)"** 로 바꿨다. `localStorage` 저장·Google Forms 전송 조건 문장은 그대로다.
- **검증** — `scripts/smoke_v376.py`(비콘 태그·실제 요청·푸터 KO/EN·404 비콘) 추가. `smoke_v375.py` 는 로컬 포트에서 비콘 RUM POST가 CORS로 막혀 생기는 콘솔 오류만 로컬 한정으로 걸러내도록 정합했다.

## v3.75 — 공개 전 P1 5건 + 코드로 끝낼 수 있는 P2 (2026-12-04)

독립 검토 리포트(`handoffs/🔍-파로스-공개-전-독립-검토/report.md`)의 P1 5건과, 코드·정적으로 안전하게 닫을 수 있는 P2 항목을 한 번에 반영했다. 판정·점수 계산과 데이터 수치는 바꾸지 않았고, 문장·표기·정렬·안내만 손봤다.

- **도감 정렬 `파로스 평가순` 추가** — 판정(🟢→🟡→🔴, 미검수는 맨 뒤) → 카드에 보이는 점수 → 근거 등급 순. **기본 정렬은 기존 `인기·규모순` 그대로**이고 선택지로만 더했다(`ENC_SORTS`, `js/encyclopedia.js`). KO/EN 라벨 함께 반영.
- **공유 카드·메타 최신화** — `assets/brand/og-image.png`(1200×630)를 **20,495종 · `pharos.akashalibrary.com`** 으로 다시 생성(옛 `14,920종`·`aira1346.github.io/pharos` 제거). `index.html` 의 `og:description`·`twitter:description`·`og:image:alt` 와 `meta.ogDescription` 의 `20,242종`/`3,661종` 표기를 20,495종으로 교체.
- **사전 개요 자동 템플릿 정리 2,714건** — `『이름』은(는) 개발사가 2022에 내놓은 … 제품이다.` → `『이름』 — 2022년 개발사의 … 게임이다.` 로 다시 썼다. 조사·연도 오류와 자리표시자가 0건이고, 개요 뒤에 붙어 있던 **미번역 영문 스토어 카피**는 문장 단위로 걷어냈다(`평가 표본은 …` 같은 한국어 문장은 그대로). 영문판은 `is a Indie` → `is an Indie` 관사 2,008건, `1 DLCs` → `1 DLC` 1,699건을 함께 고쳤다(`scripts/fix_v375_text.py`).
- **한국어 지원 모순 500종·1,704문장 제거** — 기본 정보 표가 `한국어: 미지원/미확인` 인데 판정 이유·AI 검토·산정 메모가 `한국어를 지원하며/하고/하지만/지원이지만/지원에 …` 라고 적던 문장을 사실 표에 맞춰 `한국어는 미지원이고/미지원이지만/미지원, …` 로 바꿨다. 같은 문장이 복제된 영문 요약도 `without Korean support` 로 정리(52줄).
- **개인정보·소개 푸터** — 모든 화면 하단에 최소 푸터를 두고 KO/EN 으로 적었다: 쿠키·추적 도구·외부 스크립트를 쓰지 않고 설정·보관함·등대 진행은 브라우저(`localStorage`)에만 저장되며, 정정 제보를 눌렀을 때만 입력 내용이 Google Forms로 전송된다.

P2 마무리(같은 배포)

- **robots.txt · sitemap.xml** — 커스텀 도메인 기준 20개 화면 주소(등대·추천·도감·6분야 × KO/EN).
- **404.html** — 파로스 다크 톤 + 등대 첫 화면·도감·EN 버튼.
- **등대 결과 카드 보관·공유** — 상세에 들어가지 않고 `보관` · `공유` 를 바로 누른다(`data-bookmark`·`data-share` 재사용).
- **EN 한글 잔존 3곳** — 비교 바 `0개 선택됨`(`compareBar.none`), 광고 스킵 초기 라벨(`lh.ad.wait5`), `<noscript>` 영문 병기.
- **상세 자잘한 표기** — `내 기준 적합 P1 프로필 전용` 띄어쓰기, `가격: 무료 (무료)` 중복 제거, `v0.8.0 산정 메모` → 현재 기준 버전(`criteriaVersion()`).
- **공유 링크 언어** — EN 화면의 `copyShare` 링크에 `&lang=en` 포함.
- **없는 `?item=` 진입** — 조용히 지우지 않고 안내 토스트(`toast.itemMissing`).
- **`theme-color` · KO `<title>`** — 모바일 브라우저 바 색과 KO 타이틀에 앱·AI 도구 포함(EN과 일치).

검증: `schema/validate.py` PASS(아이템 20,495건·web 사본 일치·등대 414종/934퀘스트) · `check_en_leaks.py --all` 0건 · `fix_v375_text.py --check` 사전 템플릿 0·한국어 모순 0·영문 관사 0 · `smoke_v375.py` 20/20 PASS(도감 정렬 실제 순서·EN 라벨·푸터·토스트·등대 카드 버튼·모바일 넘침 0).

## v3.74 — 6개 분야 신규 253종 병합 · 20,242 → 20,495종 (2026-12-04)

**검수 대기 배치(`drafts/v374-batch`)의 신규 253종을 카탈로그에 합쳤다.** 전 항목 `review_tier: verified`,
사전 제원 포함, KO/EN 짝, 아이콘 253장을 갖춘 배치이고, 기존 20,242종과 id·이름(별칭 포함)·스토어 id 중복은 0건이다.

- **증감** — 게임 **+42**(5,113→**5,155**) · 영화 **+48**(4,337→**4,385**) · 애니 **+40**(4,418→**4,458**) ·
  만화 **+41**(4,398→**4,439**) · 앱 **+42**(1,580→**1,622**) · AI 도구 **+40**(396→**436**) · 합계 **+253**(20,242→**20,495**).
- **판정 구성** — 추천 106 · 조건부 143 · 거름 4(NBA 2K27 · Modern Warships · Dragon Traveler · MLB 9이닝스 — 확률형·P2W 확인분).
  만화 41종은 작품성 증거가 얕아 전부 조건부로 두었다 — 모르는 것을 추천으로 올리지 않았다.
- **출처** — 게임은 Steam 상점 API(가격·출시일·리뷰 비율), 영화·애니·만화는 Wikidata(CC0),
  앱·AI는 공식 가격 페이지와 iTunes Search API. AniList·Letterboxd·MAL 문자열 0건을 검증기가 확인한다.
- **영문 오버레이 보강** — 병합 뒤 화면에 한글이 남는 필드(작품명·제작자·유지 문구·플래그 근거·
  티어 하드 필터 근거·가격 표기·데이터 품질 항목)를 253종 전부 영문으로 채웠다. 작품명은 라틴 별칭,
  제작자는 Wikidata ko→en 라벨, 문장은 날짜 템플릿 번역표(`scratch/v374/en_dict.json`)를 썼다.
- **정직한 경계** — 앱·AI 15종은 유료 플랜 금액을 확인하지 못해 `amount: null` 로 두었다(추정 환산 없음).
  생성 배지 59장은 공식 이미지가 없는 작품·도구의 대체 아이콘이다(`assets/icons-manifest.json` 의 `fallback`).
- **함께 고친 것** — 영문 상세 03번의 평가 기준 표기가 `criteria vv1.2.0`으로 겹쳐 나오던 i18n 오타(`js/i18n.js`)를 `criteria v1.2.0`으로 고쳤습니다.
- **검증** — `schema/validate.py` **PASS**(20,495건 스키마 100% · 의미 규칙 위반 0 · 판정 재계산 일치 ·
  아이콘 20,495/20,495 · 영문 20,495/20,495 · web 사본 일치 · 등대 414종/934퀘스트 · 사전 6,695건) ·
  `check_en_leaks.py --all` **0건**.

## v3.73 — 한국 OTT 실명 556종 · 사전 제원 정리 (2026-12-04)

**"어디서 봐?"에 답하지 못하던 감상 경로를 JustWatch 대한민국 데이터로 확인해 채웠다.**
미디어 사전의 감상 경로는 `극장 · 스트리밍` 같은 일반어였고, 실명이 들어간 항목은 1건뿐이었다.

- **확인 방법** — 제목(한국어·영문·별칭)으로 JustWatch KR을 검색해 **연도·제목이 일치하는 작품만** 채택하고,
  작품 페이지의 스트리밍(구독)·대여·구매 제공처를 읽었다. 제목이 로마자로만 표시되는 작품은
  원제 대조, 그래도 모호하면 "한국어 제목으로 찾았을 때 유형·연도가 맞는 후보가 하나뿐"일 때만 채택했다.
  추측으로 이름을 넣은 항목은 없다(도구 `scripts/ott_ko.py` · `scripts/apply_ott_ko.py`).
- **결과** — 영화 **406종** · 애니 **150종** = **556종**에 실명을 넣었다. 새 제원 `감상 경로`를 만든 항목 498종,
  기존 일반어를 바꾼 항목 58종. 제공처별로는 왓챠 275 · 웨이브 137 · 넷플릭스 117 · 티빙 109 · 디즈니+ 100 ·
  크런치롤 53 · 프라임 비디오 14 · 플렉스 6 · 애플 TV 2 · 쿠팡플레이 1(중복 집계). 값마다
  `note` 에 "2026-12-04 JustWatch 대한민국 기준 · 제공처는 바뀔 수 있음"을 남겼다.
- **정직한 경계** — JustWatch KR에 스트리밍이 없는 작품(펄프 픽션 · 시티 오브 갓 · 오펜하이머 등)은
  값을 그대로 두었고, 확인하지 못한 나머지 영화 560종 · 애니 815종 · 만화 960종은 기존 표기를 유지했다.
  같은 이유로 `data_quality.unverified` 의 "한국 시청·열람 가능 플랫폼"과 조건 문장("확인하지 않았다")은
  채운 항목에서만 확인 문장으로 바꿨다.
- **사전 제원 정리** — 앱 사전에 남아 있던 게임 용어 라벨 `플레이 방식` + App Store 카테고리 값 **26건**을
  `용도`(예: Genius Scan → `문서 스캔 · PDF`)로 바꿨다. `플레이 방식: 소프트웨어` 172건은 v3.58에서 이미 정리됐다.
- **문서 정합** — `spec/criteria.md` 머리말이 `v1.0.0`에 멈춰 있던 것을 `v1.2.0`(12절 등대 표시 규칙 포함)으로 맞췄다.
  화면 표기는 계약(`schema/item.schema.json` 의 `criteria_version`)을 읽어 이미 v1.2.0이었다.
- **검증** — `schema/validate.py` PASS(20,242건 · 영문 20,242/20,242 · web 사본 일치 · 등대 414종/934퀘스트 · 사전 6,442건)
  · `check_en_leaks.py --all` 0건 · 스모크 16종 통과.

## v3.72 — 추천 탭 정렬 확정: 점수 하나가 아니라 '판정 → 근거 → 점수' (2026-12-04)

**추천 탭 목록은 점수 하나로만 줄을 세우고 있었다.** 그래서 조건부(🟡) 84.6 이 추천(🟢) 80.0 보다
위에 서고(101개 비교군 중 55곳에서 조건부가 더 높은 순위, 952건), 근거 등급 C 인 항목이 A 와 구분되지 않았다.
표면을 따로 나누는 대신(Phase 3 표면 분리 보류 유지) **2만 종 풀은 그대로 두고 목록 순서만** 바로잡았다.

- **판정 우선** — 비교군 목록 기본 정렬에서 판정(🟢 추천 → 🟡 조건부 → 🔴 거름)이 점수보다 먼저다.
  미검수(자동 수집) 항목은 예전처럼 늘 맨 뒤 섹션에 모인다.
- **근거 등급은 동점에서만** — 같은 판정 안에서는 카드에 보이는 점수(소수 1자리) 내림차순이고,
  **보이는 점수가 같은 항목끼리만** 근거 등급(A > B > C > 미확인)이 순서를 가른다. 점수가 다르면
  근거 등급이 순서를 건드리지 않으므로, 화면의 숫자는 언제나 흘러내린다(같은 점수 346쌍이 등급으로 갈림).
- **라벨** — 기본 정렬 이름을 `점수 높은 순` → **`추천 순`**(EN `Recommended first`)으로 바꿨다.
  정렬 값(`score`)은 그대로라 기존 링크·저장된 상태가 깨지지 않는다. `점수 낮은 순`은 예전처럼 점수만 본다.
- **검색** — 비교군 안에서 검색해도 같은 순서로 줄을 세운다(통합 검색의 대안 질의는 이미 판정 보정을 쓴다).
- **검증** — `schema/validate.py` PASS · `check_en_leaks.py --all` 0건 · 새 `scripts/smoke_v72.py`(정렬 3곳·검색·EN·모바일)
  · `scripts/smoke_v38_three_modes.py` 의 '기본 정렬' 기준을 새 규칙으로 갱신.

## v3.71 — 4개 분야 신규 624종 병합 · 19,618 → 20,242종 (2026-12-03)

**남은 Anthropic 프로모션 크레딧 범위 안에서 영화·애니·만화·게임 신규 작품을 한 번 더 채웠다.**
상한 $3.80(잔여 크레딧 $4.66)을 두고 매 배치마다 누적 비용을 확인했고, 실제 사용은 64회 호출 **$1.90**이었다(크레딧 소진 오류 없음).

- **증감** — 영화 **+175**(4,162→**4,337**) · 애니 **+172**(4,246→**4,418**) · 만화 **+172**(4,226→**4,398**) · 게임 **+105**(5,008→**5,113**) · 합계 **+624**(19,618→**20,242**).
- **미디어(영화·애니·만화)** — v3.65·3.66 풀이 쓰고 남은 Wikidata(CC0) 후보를 이어서 사실화했다(공개일·화수·권수·제작진·수상·문서 수). 성인 장르·제목 규칙으로 걸러내고, 같은 제목은 `(영화)·(애니)·(만화)·연도`로 구분. 한 줄 소개는 사실 목록만으로 Sonnet이 작성(20건 배치)했고, 25~70자 규칙을 벗어난 16건은 다시 써서 0건으로 맞췄다.
- **게임** — 15~18차 Steam 후보 풀을 appid로 합쳐(중복 제거) 남은 후보에서 비교군별로 선발, Steam appdetails(cc=kr)+SteamSpy+공지로 실측했다. SteamSpy 미집계 34종은 후보 풀 스냅샷 긍정률(등급 C)로 기록. 완결작 면제는 12개월 공백+Single-player 단독+유료 조건 그대로.
- **표지** — 신규 624건 전부 `web/assets/icons/{id}.webp`(다운로드 147 · 자체 표지 477, 누락 0). 0바이트 파일 0.
- **검증** — `schema/validate.py` **PASS**(20,242건 스키마 100% · 의미 규칙 위반 0 · 판정 재계산 일치 · 아이콘 20,242/20,242 · 영문 20,242/20,242 · web 사본 일치 · 사전 6,442건) · `check_en_leaks.py --all` **0건** · 기존 UI 스모크 19종 전부 통과(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35 · v58 34/34 · v59 54/54 · v60 15/15 · v61 56/56 · v62 25/25 · v63 22/22 · v64 29/29 · v65 39/39 · v66 14/14).
- **함께 실린 후속** — v3.70 뒤에 올라간 서약 1번 조항 글자색 통일(`604feda`: 1·2·3번 조항을 모두 `var(--ink)`로)과 v3.66 병합에서 0바이트가 된 아이콘 3장 복구(`6dab829`)를 이번 배포에 함께 담았다.

## v3.70 — 등대 위저드 '상관없이'를 모든 단계 맨 앞으로 · 카드 규격·패널 윗선 통일 (2026-12-03)

**분야는 '상관없이'가 맨 뒤에, 길이는 아예 없고, 카드 생김새와 패널 높이가 단계마다 달랐다.**
선택지의 자리와 생김새를 한 규칙으로 맞췄다.

- **① '상관없이'는 언제나 첫 카드** — 길이/분량 단계(`tier`)에 `all` 선택지를 더하고 기본값으로 두었다(전에는 1단계가 기본).
  분야 메타의 순서도 `all · game · anime · movie · manga` 로 바꿔(`data/lighthouse-quests.json` · `scripts/build_lighthouse.py` · `schema/validate.py` 계약) 분야 화면도 '상관없이'가 맨 앞이다.
  플랫폼·가격·난이도의 '전체/상관없이' 카드 문구도 `🎲 상관없이` 하나로 통일했다(`lh.any.label`).
- **② 선택 카드는 한 규격** — `.lh-cat`(분야)과 `.lh-choice`(조건)를 같은 규칙으로 합쳐 좌측 정렬·패딩 `14px 16px`(모바일 `12px 13px`)·라벨 `16px/700` → 요약 `ink-2 600` → 설명 `muted` 의 세 줄 위계로 맞췄다.
  '상관없이' 카드는 어느 단계에서나 **첫 줄 전체 폭**(`.lh-* > :first-child`)이라 조건을 비우는 자리가 같은 위치에 선다. 가격만 두 답의 무게가 같아 한 줄에 나란히 둔다.
- **③ 패널 윗선 고정** — 위저드를 세로 가운데 정렬에서 위 정렬로 바꾸고(`align-content: start`), 진행 표시가 없는 분야 화면에는 같은 높이의 빈 줄(`.lh-stepper--reserve`)을 두었다.
  이제 분야·1·2·3단계의 패널 윗선이 1280·390px 모두에서 같다(전에는 100px 넘게 튀었다). 조건 요약줄은 모든 조건 단계에 서고, 이미 지나온 단계만 담는다(1/3: `🎮 게임` → 3/3: `🎮 게임 · 플랫폼 상관없이 · 가격 상관없이 · 길이 상관없이`).
- **④ 길이 '상관없이'의 동작** — 추첨 풀은 세 단계 목표 전체(게임 263개), 뽑을 때는 결과 카드·항해 일지가 숫자 단계를 쓰므로 1~3 중 하나를 뽑아 기록한다(대항해 모드 포함).
  저장·URL(`lh_tier=all`, 기본값이면 생략)도 `'all'` 과 `1|2|3` 을 모두 읽는다.
- **⑤ 검증** — `schema/validate.py` PASS(등대 414종/934목표 · 음성 테스트 37/37 · web/ 사본 일치) · `check_en_leaks.py --all` 0건 ·
  등대 스모크 `smoke_v21` 120/120 · `smoke_v28` 101/101 · `smoke_v38` 87/87 · `smoke_v64` 29/29 · `smoke_v65` 39/39 · `smoke_v63` 22/22 ·
  나머지 UI 스모크(v22 69/69 · v23 66/66 · v26 20/20 · v30 41/41 · v31 69/69 · v35 46/46 · v52 35/35 · v58 34/34 · v59 54/54 · v60 15/15 · v61 56/56 · v62 25/25 · v66 14/14 · v69 42/42) 통과 ·
  자체 검증 `scratch/uiux-lh-fix/verify_v370.py` 26/26(카드 규격 동일 · 패널 윗선 동일 · 길이 상관없이 추첨 · 360/390 가로 넘침 0 · 콘솔 0).

## v3.69 — 제보·요청 창구를 구글 폼으로 · 공식 주소 pharos.akashalibrary.com 전환 완료 (2026-12-03)

**판정 오류를 알리려면 GitHub 계정과 이슈 작성법이 필요했다. 이제 로그인 없이 열리는 구글 폼 하나로 모으고,
공식 주소를 `pharos.akashalibrary.com` 으로 옮겼다.**

- **① 정정 제보 = 구글 폼(로그인 불필요)** — v3.68 까지 상세 모달의 `정정 제보` 는 `github.com/AIRA1346/pharos` 의 이슈 작성 페이지(`correction.yml`)를 열었다.
  GitHub 계정이 없거나 이슈 양식을 모르는 사람은 그 창구를 쓸 수 없었다. 이제 `js/feedback.js` 가
  게시된 구글 폼(`docs.google.com/forms/d/e/1FAIpQLSfhX0kjzgJsAkPQCtD4ivcZ48zpsrx-aiSFjKC8m8dID7wvpg`)에
  `usp=pp_url` 로 **유형(`entry.693599656`) = 정보/판정 정정 제보** · **작품 이름 · ID(`entry.969410051`) = `{이름} ({id})`** 를 미리 채워 연다.
  폼 설정은 응답자 = 링크가 있는 모든 사용자(이메일 주소 수집 없음, 응답 1회 제한 없음)다.
- **② 일반 의견·작품 추가 요청** — 상세 06 의견 섹션의 정정 안내도 같은 폼을 가리키고,
  `?` 메뉴에 **`제보·요청`** 항목(말풍선 아이콘, 새 탭)을 넣어 유형을 직접 고르는 기본 폼을 연다.
  방법론 F(독립성) 아래에는 **정정 제보 · 작품 추가 요청 · 기능·UI 의견 / 버그 제보** 세 링크를 유형별 프리필로 나란히 두었다.
  폼 자체는 한국어이므로 유형 값은 화면 언어와 무관하게 한국어 옵션 문구 그대로 보낸다(EN 화면에서도 `Report a correction` 라벨 + 같은 프리필).
- **③ `pharos.akashalibrary.com` — DNS 연결 뒤 전환 완료(CNAME 복원 + 메타 URL 4곳 전환)** — Cloudflare DNS 에 `pharos` CNAME → `aira1346.github.io`(DNS only, 프록시 끔)를 넣고 Google Public DNS 에서 `Status: 0` · `data: aira1346.github.io.` 를 확인했다. 그 뒤 **한 커밋으로** `web/CNAME`(`pharos.akashalibrary.com`)을 게시하고 index.html 의 `canonical` · `og:url` · `og:image` · `twitter:image` 네 곳을 `https://pharos.akashalibrary.com/`(이미지는 `…/assets/brand/og-image.png`)로 바꿨다. 보관본 `projects/pharos/CNAME.pending` 은 정리했다.
  공유 복사·딥링크는 원래 `location.origin` 기반이라 손대지 않았고, `data/` 안의 `pharos-record` 출처 URL(자체 기록)도 그대로 둔다.
  경로 — v3.69 본 커밋에서 `CNAME` 만 먼저 넣었더니 **GitHub Pages 가 저장소 파일만 보고 커스텀 도메인을 스스로 켰고**(`cname` = pharos.akashalibrary.com · `https_enforced` true→false),
  그 순간 `aira1346.github.io/pharos/` 가 전 경로 `301 → http://pharos.akashalibrary.com/` 로 넘어가 **DNS 가 아직 파킹(`207.207.210.23/36/50` · 모든 경로 302 → `akashalibrary-com.l.ink`)이던 동안 라이브가 내려갔다**. 그래서 같은 날 후속 커밋에서 `CNAME` 을 빼고 메타 URL 네 곳도 옛 주소로 임시 복구해 두었다.
  전환 뒤 계약 — `https://aira1346.github.io/pharos/` 는 새 공식 주소로 301(Enforce HTTPS 를 켜기 전이라 지금 목적지는 `http://pharos.akashalibrary.com/`), 공식 주소는 HTTPS HTTP 200 · `og-image.png` 200 · Let's Encrypt 인증서 `approved` · 메타 4곳 모두 새 주소. `smoke_v61`(`LIVE`·`base`)과 `smoke_v69`(`SITE`/`LIVE` · `CNAME` 게시 · 옛 주소 0건 단언)를 같은 커밋에서 새 주소 기준으로 바꿨다. `smoke_v69` 에는 `--live` 로 배포본을 직접 검사하는 길을 더했다.
- **④ 검증** — `schema/validate.py` PASS(19,618종 · 음성 테스트 37/37 · web/ 사본 일치) ·
  `smoke_v69` 42/42(프리필 쿼리 · EN · 모바일 · `CNAME` 게시 · 옛 주소 0건) · v61 56/56(og:image·og:url = `https://pharos.akashalibrary.com/`, 도메인 단언을 새 주소로 갱신) · 콘솔 오류 0건.
  전환 전 라이브 `https://aira1346.github.io/pharos/` 는 HTTP 200 · 메타 4곳 모두 임시 주소 · `og-image.png` HTTP 200 `image/png` 125KB · 페이지 안에 `akashalibrary` 0건이었다(같은 날 후속2 커밋 `b5bb611`).
  게시 폼을 실제로 열어 **라디오 `정보/판정 정정 제보` 선택 · `Hollow Knight (hollow-knight)` 입력**을 눈으로 확인했고,
  나머지 두 유형도 각각 선택되는 것을 확인해 스크린샷을 남겼다(`live/v69-form-prefill-correction.png`).
  전환 배포(커밋 `1fae274`, Pages `built`) 뒤 라이브 확인 — `https://pharos.akashalibrary.com/` HTTP 200 · `…/assets/brand/og-image.png` 200 `image/png` · 페이지 메타 4곳 모두 새 주소 · 페이지 안 `aira1346.github.io` 0건 · `https://aira1346.github.io/pharos/` 301(깊은 경로 포함) · `smoke_v69 --live` 41/41 · `live/v69-custom-domain.png`(1280×800) · `live/v69-custom-domain-mobile.png`(390×844) 캡처(`scripts/shot_v69_domain.py`, 19/19).
- **남은 한 항목 — `https_enforced` false** — Pages API `PUT` 가 `403 Resource not accessible by integration`(연결 권한에 Pages 설정 없음)이라 인증서가 `approved` 가 된 뒤에도 자동 전환되지 않았다. 지금은 `aira1346.github.io/pharos/` 의 301 목적지가 `http://pharos.akashalibrary.com/` 이고 http 로도 200 이다. 저장소 Settings → Pages 의 **Enforce HTTPS** 를 켜면 301 목적지가 https 로 바뀌고 평문 접근이 막힌다(사용자 손이 필요한 한 번의 설정).

## v3.68 — UI/UX 2·3단계: View Transitions·한국어 조판·포커스 링 + 등대·도감·상세 여백 (2026-12-03)

**데이터·URL·기능·이스터에그는 그대로 두고, 화면이 바뀌는 방식(2단계)과 화면마다의 간격(3단계)을 정리했다.**
프레임워크·CDN·빌드 단계는 여전히 0이고, 새 의존성도 없다.

### 2단계 — 움직임·조판·포커스 (이번 배포에 함께 실림)

- **① View Transitions(의존성 0)** — `js/vt.js` 래퍼를 두고 세 축 탭 전환은 루트 크로스페이드, 상세 모달은 클릭한 카드의 포스터 → 모달 아이콘으로 이어 붙인다(`pharos-morph`). API 없음·`prefers-reduced-motion: reduce`·연타·예외에서는 전환 없이 즉시 동작(점진적 향상).
- **② 한국어 조판** — `line-break: strict` + 기존 `word-break: keep-all`, 다크 테마 본문 행간 보정(1.55~1.78), 제목 `text-wrap: balance`·본문 `pretty`.
- **③ 포커스 링** — `outline: none` 으로 사라졌던 검색 입력·정렬 select·홈 검색의 `:focus-visible` 링을 `2px solid var(--sea)` 로 복원(`:has` 로 알약 전체에 1회).
- **④ P3 색역** — `@supports (color: color(display-p3 1 1 1))` 안에서만 강조색을 P3 좌표로 덮고 sRGB 폴백 유지(골드 위 대비 10.07:1).

### 3단계 — 화면별 레이아웃·여백

- **① 등대 첫 화면** — 일러스트 위 여백을 30px 줄이고 라벨(`LIGHTHOUSE · 등대`)을 헤드라인에 붙여(22→9px) 이름표로 읽히게 했다. 안내문은 `text-wrap: balance` + 56ch 로 세 줄을 고르게 끊고, 주 행동 앞은 한 칸 띄웠다. 그 결과 1280×800 첫 화면에 **예시 목표가 729px 에서 시작**해 화면 안에 걸친다(전 800px — 접히는 선에 딱 붙어 '아래에 뭐가 있나'가 안 보였다).
- **② 분야 카드** — 라벨 > (무엇을 묻는지) > (설명)의 색 위계가 뒤집혀 있던 것을 바로잡았다(요약 11.5px `--ink-2` 600 · 설명 10.5px `--muted`). 카드 높이 101→93px(데스크톱)·93→88px(모바일).
- **③ 위저드** — 모바일에서 세로 가운데 정렬 때문에 진행바가 탭 아래 100px 넘게 떨어져 있던 것을 위에서 시작하게 고쳤다(241→148px). 난이도 4택이 3+1 로 갈라지던 CSS 순서 문제를 2×2 로 되돌렸다.
- **④ 결과 카드** — 포스터를 세로 가운데에서 **배지 줄 위 정렬**로 바꿔 추천 이유가 길어져도 글 한가운데 뜨지 않게 했다. 카드 안 세 덩어리 간격 14px, 퀘스트 내부 10px 로 통일.
- **⑤ 도감** — 포스터 그리드 행 간격 13→16px(모바일)·16→18px(데스크톱), 카드 안 5→6px. 필터 칩 26→28px·장르 칩 25→27px 로 검색 입력(32px)과 기준선을 맞췄다.
- **⑥ 상세 모달** — 360px 에서 닫기(X) 자리 58px 를 비워 둔 탓에 액션 줄이 넘쳐 북마크만 다음 줄로 떨어지던 것을(실측 액션 줄 86px·머리 299px) 액션 줄만 예약 폭을 되돌려 받게 해 한 줄로 만들었다(40px·머리 253px, 390·360 KO 및 390 EN 한 줄). 6개 사실이 5열에서 5+1 로 떨어지던 메타 카드는 최소 폭 200px 로 4열이 되어 4+2·4+3 으로 떨어진다. 섹션 간격 24/20px, 머리→안내문 10px 로 리듬 통일.
- **⑦ 검증** — `schema/validate.py` PASS · `check_en_leaks.py --all` 한글 잔존 0건 · UI 스모크 19종 전부 통과(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35 · v58 34/34 · v59 54/54 · v60 15/15 · v61 56/56 · v62 25/25 · v63 22/22 · v64 29/29 · v65 39/39 · v66 14/14) · 3단계 자체 검증 65/65 · 1280/390/360px 가로 넘침 0px · 콘솔 오류 0건.

## v3.67 — UI/UX 1단계: 모션 토큰 · 호버 규칙 · Lucide 아이콘 통일 (2026-12-03)

**데이터는 그대로 두고 화면의 움직임·아이콘·포커스만 정리했다.** 프레임워크·CDN·빌드 단계는 여전히 0이다.

- **① 모션 토큰** — `:root` 에 `--ease-out` · `--ease-in-out` · `--ease-drawer` 커브와 `--dur-press`(90ms) · `--dur-hover-in`(150ms) · `--dur-hover-out`(120ms) · `--dur-panel`(200ms) · `--dur-modal`(240ms) · `--dur-slide`(240ms) duration 을 넣고, 브라우저 기본 `ease` 57곳을 전부 토큰으로 치환했다(`ease` 잔존 0).
- **② 호버 미끄러짐 제거** — 카드·타일이 **자기 자신을** `translateY` 로 띄우던 규칙을 없애고 바깥 히트박스를 고정한 채 안쪽 자식만 움직이게 했다. 호버 전후 카드 경계 좌표 변화 0.0px(실측).
- **③ 키프레임 → transition** — 모달·백드롭·도움말 팝업의 `fade`/`rise` 키프레임을 opacity·transform transition 으로 바꿔 닫히는 쪽도 부드럽게 사라진다.
- **④ 감속 경로** — `@media (prefers-reduced-motion: reduce)` 에서 전역 transition·animation 을 1ms 로 줄이고 이동 효과를 끈다.
- **⑤ Lucide 아이콘(ISC) 인라인** — `js/icons.js` 에 24×24 · `stroke-width 1.9` · `stroke="currentColor"` 경로를 담고, 테마 `◐`·보관함 `☆/★`·도움말 `?`·내 기준 `⚙`·닫기 `✕`·검색 `⌕` 와 3축 탭의 이모지를 같은 라인 아이콘 세트로 통일했다(CDN·폰트 아이콘 없음).
- **⑥ 검증** — `schema/validate.py` PASS · UI 스모크 9종 549개 항목 전부 통과 · 390/360/1280px 가로 넘침 0px · 콘솔 오류 0건.

## v3.64 — 결함 마무리 · 사전 1,500종 · 등대 분야 선택 수정 (2026-12-02)

**`v3.63` 에 남은 세 가지 결함을 닫고, 사전을 1,500종 더 채웠다. 등대에서 분야를 눌러도 화면이 저절로 넘어가던 동작도 고쳤다.**

- **① 게임 Steam 오매칭 정정 11건 + 중복 병합 1건** — `crazy-taxi`(2027 예정작 2924540 → 원작 이식 71230), `half-life-2-episode-one`·`two`(사운드트랙 323150·323160 → 본편 380·420),
  `devotion`(사운드트랙 → 2019년 판매 중단 사실 기록), `gothic-2001`(2026 리메이크 1297900 → 2001 원작, Wikidata Q767456),
  `emergency`(미출시 'Emergency Buddies' → 1998 원작 'Emergency: Fighters for Life', Q9253404), `dandara`(동명 공포 게임 2919520 → Trials of Fear Edition 612390),
  `saga-frontier-remastered`·`homefront`(한국 스토어 미제공 — 잘못된 ₩25·₩20 가격 삭제), `soulworker`·`tony-hawk`(AppID 정상 확인, 가격·표기 정리).
  AppID 가 처음부터 맞았던 4건은 축·표본을 그대로 두고 가격·출처만 고쳤다. **`ac-ii` 는 `assassins-creed-2` 와 같은 게임의 중복**이라 병합해 **14,919종**이 됐다.
- **② 한 줄 소개 20건 마무리** — 앱 15·게임 3·AI 2를 담백한 사실 서술로 다시 써 **14,919종 100% 25~70자**를 달성했다.
- **③ 출처 복원 5건 / 유지 16건** — `v3.63` 에서 잘못된 QID를 걷어냈던 21건 중, 엔터티가 같은 작품·매체를 가리키는 5건을 복원하고 판정을 다시 계산했다
  (청의 엑소시스트 1기 Q104785188 · 플라네테스 Q95063 · 블러드 더 라스트 뱀파이어 Q885189 · 타이거 앤 버니 Q111459902 · 모테키 Q671005).
  나머지 16건은 Wikidata 엔터티가 게임·소설·장난감 등 다른 매체이거나 문서 기록이 없어(예: 바케모노가타리 Q124309985 — 위키백과 0개 언어) 자체 기록(등급 C)을 유지했다.
- **④ 사전 1,500종 보강** — 사전이 없던 영화·애니·만화 각 500종(등대·점수 순)에 개요·제원 4행·핵심 3줄·관련작 2개를 한국어·영어로 새로 썼다.
  미디어 사전 1,061 → **2,561종**, 전 도메인 **4,864건**, 관련작 연결 **5,244개**(관련작은 같은 비교군의 실제 카탈로그 id만, 자기참조 0). 생성은 Claude Sonnet 4.6 직접 호출 387회 · **$20.24**(상한 $40).
- **⑤ 등대 분야 선택 수정** — `lhPick('category')` 가 `step = 1` 로 곧바로 넘기던 동작을 없애고, 분야 카드는 **선택 상태(`is-on`·`aria-checked`)만** 바꾼다.
  분야 화면의 `처음으로` 옆에 **`다음 →`** 버튼(`data-lh-goto="1"`, 분야를 고르기 전 `disabled`)을 다른 단계와 같은 스타일·i18n 키로 붙였다.
- **⑥ 검증기 저메모리 로딩** — 100MB `data/en.json` 을 `json.load` 로 통째로 읽으면 1.5GB 머신에서 메모리 한계에 걸려, `scripts/en_bundle.py` 의 줄 단위 로더로 바꿨다(같은 파일·같은 검사, 피크 350MB). 14,920개 항목 전부 원문과 동일하게 파싱되는 것을 확인했다.
- **검증** — `validate.py` PASS(14,919종 스키마 100% · 판정 재계산 일치 · 음성 테스트 37/37 · 등대 221종/359목표 · 사전 4,864건/관련작 5,244개).
  스모크 16종(v21~v63) + 신규 `smoke_v64`(29/29) 통과 — `smoke_v64` 는 분야 클릭 → 화면 유지 → `다음` → 1단계 이동을 KO/EN/모바일에서 확인한다.

## v3.63 — 등대 B안 · 사전 보강 · 오매칭 정정 (2026-12-02)

**등대를 파로스 자체 선정에서 "사람들이 실제로 추천하는 작품"으로 옮기고, 판정이 어긋나는 자리를 숨기지 않는다.**
커뮤니티 근거(Steam 리뷰 수·비율, MyAnimeList 회원 수·평점, IMDb·Letterboxd 순위, 국내 평점·커뮤니티 목록)로 고른
**221종(게임 60 · 영화 59 · 애니 50 · 만화 52) · 목표 359개**로 등대를 다시 세웠다.

- **① B안 — 거름 작품을 지우지 않고 `주의` 배지 + 조건 문장으로 보여 준다.** 원신·붕괴: 스타레일·헌터×헌터(애니·만화)·
  베가본드·나나 6종은 카탈로그 판정이 여전히 **거름(🔴)** 이고 검색·도감도 그대로다. 등대 카드에서만 `⚠️ 주의` 배지와
  "확률형 뽑기(가챠) · 일일 숙제 구조 — …" 같은 조건 문장이 **항상 함께** 뜬다(조건부 24종 포함 주의 31종). 카드에는
  "왜 이 작품인가"(커뮤니티 근거)도 한 줄로 붙는다. 배지·조건 규칙은 `criteria.md v1.2.0` 12절과 `schema/validate.py`가 검사한다.
- **② 새 작품 2종** — **서울의 봄(12.12: The Day)** · **와일드 로봇**을 Wikidata(Q115858816·Q124378349) 근거로
  `movie-drama`·`movie-animated-features`에 정식 수록하고 포스터·영문 오버레이를 붙였다. 서울의 봄은 파로스 눈금에서
  조건부(작품성 60 — 위키백과 14개 언어)로 계산돼 등대에서도 주의 배지로 보인다.
- **③ 목표 344 → 359** — 초안에는 같은 작품이 같은 (단계·난이도) 칸을 두 번 쓰는 경우가 39건이었고, 그대로 넣으면
  검증기가 막는다. 목표의 분량·강도를 읽어 서로 다른 칸으로 재배치했고, 재배치 뒤에도 후보가 0개이던 조합
  (무료·모바일 게임, 영화 2·3단계 편안/매운맛, 애니 1단계 매운맛, 만화 3단계 편안)에 목표 15개를 새로 써서
  **어떤 조건을 골라도 빈 화면이 나오지 않게** 했다. 무료 게임이 9종뿐이라 '무료·모바일' 조합만 후보 1개까지 허용한다.
- **④ 사전 900종 보강** — 그동안 사전이 없던 미디어 대표작(인기·등대·고득점 순) 900종에 **개요·제원 4행·핵심 3줄·
  관련작 2개**를 한국어·영어로 새로 썼다(사전 161 → **1,061종**, 관련작 연결 2,244개). 관련작은 같은 비교군 안의
  실제 카탈로그 id만 쓰고, 검증기가 참조 무결성을 확인한다.
- **⑤ v3.62 결함 정정** — 중복이던 `mpd-psycho` = `multiple-personality-detective-psycho`를 한 항목으로 병합했고,
  Wikidata가 다른 작품/매체를 가리키던 미디어 24건을 원천 대조로 정정했다(3건은 올바른 QID로 교체 — 드리프터즈·이즈모·
  힘내라 고에몽, 21건은 잘못된 QID 출처를 자체 기록(등급 C)으로 바꾸고 작품성 증거를 비워 기저값으로 되돌림).
- **⑥ 한 줄 소개 2,725건 정리** — 25~70자를 벗어나던 기존 검수작(주로 25자 미만, 일부 스토어 광고 복붙)을 담백한
  사실 한 줄로 다시 썼다. 미디어 9,079종 전부 25~70자다(앱·AI·게임 20건은 다음 판에서 마저 정리).
- **검증** — `validate.py` PASS(14,920종 스키마 100% · 판정 재계산 일치 · 음성 테스트 37/37 · 등대 221종/359퀘스트 ·
  사전 3,364건/관련작 2,244개) · 스모크 15종 + 신규 `smoke_v63`(22/22) 통과 · 로컬=라이브 데이터 해시 일치.

## v3.62 — 미검수 3,579건 전수 검수 · verified 100% (2026-12-02)

**도감의 마지막 3,579건이 `미검수(auto_fact)`로 남아 있었다** — 게임 352 · 영화 1,027 · 애니 1,100 · 만화 1,100.
이번 판은 이 전부를 **원천 대조 검수**로 `verified` 로 올려, 14,920종 전부가 검수 완료가 됐다.
`criteria.md v1.1.0` 의 두 약속(소프트웨어=조건 필터 · 미디어=완결성/작품성)은 그대로다.

- **① 방식** — 항목마다 ⑴ 저장된 출처(`sources`)와 `maintenance_status`·`tiers`·`flags` 를 읽고,
  ⑵ **Wikidata 청구**(P577 공개일 · P582 종료일 · P1113 화수 · P1104 권수, 3,156건)와
  **Steam 스토어 API**(가격·출시일·무료 여부·장르·설명, 346건)·**Steam 뉴스 API**(최근 공지일)를 다시 받아 대조한 뒤,
  ⑶ Anthropic **Claude Sonnet 4.6**(직접 호출, 배치 아님)에 항목 묶음(24건·게임 10건)을 주고
  완결성·한 줄 소개·오매칭 의심을 판정하게 했다. 모델은 **주어진 사실 밖의 줄거리를 쓰지 않도록** 제한했고,
  완결성은 **Wikidata 종료일이 있으면 그 날짜를 우선**하고, 없을 때만 모델 지식(신뢰도 high/medium + 연도 규칙)을 썼다.
- **② 완결성 교정 546건** — 영화 `active→feature_complete` 44(개봉일 없는 고전 영화가 '방영 중'으로 남아 있었다),
  애니 `active→complete` 213 · `complete→active` 17, 만화 `active→complete` 237 · `complete→active` 1,
  게임 `stale_unknown→complete` 28 · `complete→active` 5 · `stale_unknown→active` 1.
  바뀐 항목은 `flags.stale_over_12m`·티어 `hard_filters`·`axes.objective`·판정·`update_profile` 을 **같은 규칙으로 다시 계산**해
  `validate.py` 의 완결성 정합 검사를 통과한다(연재·방영 중 감점 −4 유지).
- **③ 한 줄 소개 1,838건 교체** — 25자 미만이거나 영어 문장·광고 문구이던 문장을 v3.60 문체(25~70자·사실만·담백한 서술형)로 다시 썼다.
  1차 결과가 규칙을 못 지킨 955건은 2차 전용 호출로 재작성했고, 그래도 사실이 모자란 68건은 가진 사실만으로 기계적으로 채웠다.
  결과: **검수 대상 3,579건 전부 25~70자**(빈 값 0).
- **④ 검수에서 드러난 것 118건** — Wikidata 항목이 다른 작품을 가리키는 **오매칭 의심 89**(예: `akuma-kun-2` 의 위키 항목이 동명 게임,
  `mogyutto-love-de-sekkinchu` 가 음악 싱글), **한 줄 소개 사실 오류 12**(예: `the-13th-warrior` 의 줄거리가 다른 영화,
  `rocky-iii` 의 상대 선수, `fast-x` 를 완결편으로 쓴 문장), **중복 의심 2**, 날짜 불일치 1.
  오매칭은 데이터를 지우지 않고 `scratch/v62/issues.json` 에 남겼다(후속 사전 보강 대상).
- **⑤ 문구 정리** — `data_quality.limitations` 를 검수 근거로 바꾸고, 판정 `condition_notes`·`update_profile`·축 산정 메모에 남아 있던
  `순차 심층 검수 대상`·`자동 판정` 표현을 사실에 맞게 고쳤다(검수 대상 3,579건 기준). 영화 1,027건의
  `완결 — 공개 종료일 {개봉일}` 처럼 개봉일을 종료일로 읽히게 하던 문구는 `완결 — {개봉일} 개봉, 단일 상영작으로 공개가 끝났다` 로 바꿨다.
  **한 줄 소개·완결성·검수 문구 밖의 기존 검수 품질(v3.59 약속 분리 · v3.60 문장 · v3.61 유사도·`og:image` 디자인)은 건드리지 않았다.**
- **⑥ 계약·검증 도구** — `x-pharos.app_version = v3.62`. 새 스모크 `scripts/smoke_v62.py` 는 verified 100%·auto_fact 0,
  검수 대상 3,579건의 25~70자·검수일 기록·`순차 심층 검수` 잔존 0, 완결성↔stale 정합, 화면(미디어·게임·검색·EN·모바일·06 대안)을 본다.
  `smoke_v59`·`v61` 의 고정 건수(11,341/3,579)는 이 판부터 "verified = 전체" 로, 미검수 UI 검사는 auto_fact 가 0이면 생략하도록 완화했다
  (규칙 자체는 engine 에 그대로 남아 있다).
- **검증(로컬)** — `validate.py` **PASS**(14,920건 스키마 100% · 의미 위반 0 · 음성 테스트 37/37 · 미디어 판정 재계산 9,078티어 일치 ·
  인덱스 최신 · 웹 사본 일치), `check_en_leaks.py --all` 한글 유출 0.
  기존 스모크 14종 PASS — v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 · v31 69/69 · v35 46/46 ·
  v38 87/87 · v52 35/35 · v58 34/34 · v59 54/54 · v60 15/15 · v61 56/56 — 그리고 **v3.62 25/25**(로컬) · **25/25**(라이브).
- **배포** — `AIRA1346/pharos` main(v3.62 데이터 배포 커밋 `db81395`), GitHub Pages `built` 확인. 공유 카드의 검수 칩도 `전수 검수 완료`로 갱신했다(11,341 → 14,920). 라이브 `https://aira1346.github.io/pharos/` 에서
  `app_version v3.62` · 검수 대상 상세의 판정 배지 · 06 대안 유지 · EN·모바일을 확인했다(`live/live-v62-*.png`).
- **검수 비용** — Sonnet 4.6 205회 호출(입력 1,747,436 · 출력 440,023 토큰) + 품질 비교용 Haiku 4.5 파일럿 1회.
  단가 $3/$15(파일럿 $1/$5) per 1M 가정 시 **합계 약 $11.9** — 상한 $45 대비 여유, 남은 크레딧으로 후속 작업 가능.

## v3.61 — 같은 자리의 대안 유사도 정렬 · og:image 공유 카드 (2026-12-02)

**'같은 자리의 대안'이 점수 높은 순서로만 늘어서 있었다.** 비교군은 같지만 결이 다른 항목이 위로 올라왔다 —
할로우 나이트(메트로배니아)의 대안 첫 줄이 <b>A Hat in Time</b>(3D 수집형 플랫포머)인 식이다.
이번 판은 **정렬 기준을 결(유사도)로 바꾸고 점수를 보정으로 내렸으며**, 링크를 공유할 때의 카드(`og:image`)를 새로 만들었다.
데이터(`review_tier`·`verdict`·`tiers`·`one_liner`·`encyclopedia`)와 판정 규칙은 **한 글자도 건드리지 않았다**.

- **① 유사도 엔진(`js/engine.js`)** — `similarityBetween(item, other, space)`가 비교군 안에서 두 항목의 결을 0~1로 계산한다.
  성분과 무게: 도감 관련작(`encyclopedia.related`, 관계별 alternative 1.0·series 0.8·sequel 0.6·adaptation 0.5) **0.24** ·
  장르 겹침 **0.23** · 취향 태그(`taste_tags`) **0.12** · 첫 장르 일치 **0.08** · 과금·가격 구조(`tiers.kind`·가격대·iap/구독/광고 모양) **0.14** ·
  플랫폼 **0.08** · 키워드·별칭 **0.03** · 비교군 중복 **0.03** · 대분류 0.02 · 검수 등급 일치 0.03.
  장르·태그 겹침은 **IDF 가중 Jaccard**다 — 그 비교군에서 흔한 장르('인디'·'어드벤처')가 겹치는 것보다 드문 장르('메트로배니아'·'지식관리')가 겹치는 쪽을 세게 센다.
  장르 문자열은 '(' 괄호를 떼고 공백 단위로 쪼개 `지식 관리` = `지식관리(PKM)`처럼 같은 뜻이 만나게 한다. 플랫폼은 포함도(내가 쓰는 플랫폼을 덮는가) 0.6 + Jaccard 0.4라
  **더 많은 플랫폼을 지원한다고 결이 멀어지지 않는다**.
- **② 정렬식** — `순위 = 유사도 × 0.60 + 판정 점수(0~100) × 0.40`. 결이 먼저고 점수가 보정한다.
  화면 06번 줄에는 각 대안 옆에 **`결 74`** 칩이 붙고, 마우스를 올리면 왜 가까운지(공통 장르·공통 취향 태그·도감 관련작·같은 과금 구조)가 뜬다.
  후보 자격은 그대로다 — 같은 비교군·**검수 완료(verified)만**·추천 판정 티어 보유(v3.59 규칙). 미검수 항목 상세에는 이 섹션 자체가 없다.
- **③ 대표 사례(로컬·라이브 실측)** — `hollow-knight`: Ori and the Will of the Wisps(결 74·89.3) · Celeste(결 65·90.5) · Nine Sols(결 63·90.5) — 점수 91.2로 앞서던 A Hat in Time(3D 수집형 플랫포머)은 목록에서 빠졌다.
  `evernote`: Notion(결 73) · Obsidian(결 62) · 데일리오(결 47) — 도감이 직접 적은 관련작 두 건이 앞에 섰다(이전 1위는 점수 89.0의 컬러노트).
  `stardew-valley`: Space Haven(결 100) · Going Medieval(결 92) · Oxygen Not Included(결 74) — 같은 비교군이 '도시 건설·경영'이라 농장 시뮬레이션 대안 자체가 데이터에 없다(남은 한계).
  `steins-gate`: 비교군 86종이 전부 장르 `어드벤처` 하나뿐이라 어떤 후보든 장르·가격·플랫폼이 같아 결이 100에 붙는다 — 이때는 점수 40%가 순서를 가른다(현재 The Walking Dead 87.8 · 84.8 · Batman 84.4 순).
- **④ 모바일 그리드 수정** — 상세 모달 본문(`.modal-body`)·섹션(`.m-sec`)·대안 목록(`.alt-list`)이 `display: grid`의 한 칸이 내용의 최대 폭까지 늘어나는 구조라,
  결 칩이 붙은 뒤 390px에서 사전·대안 섹션이 415px로 넘쳤다. 세 그리드를 `minmax(0, 1fr)`로 묶어 섹션이 화면 폭에 머물게 했고,
  390px에서는 대안 줄의 티어 이름과 `보기 →`를 숨겼다(이름은 말줄임). KO/EN 390 모두 문서 가로 넘침 0px·줄 넘침 0.
- **⑤ 공유 카드(`og:image`)** — `scripts/make_og_image.py`가 골드 등대 심볼·다크 네이비 톤으로 **1200×630 PNG**(`web/assets/brand/og-image.png`, 123KB)를 만든다.
  워드마크 PHAROS 파로스, 약속 문장, `등대 · 추천 · 도감`·`14,920종 독립 수록`·`검수 11,341종` 칩, 주소를 담았다.
  `index.html`에 `og:title`·`og:description`·`og:image`(절대 URL)·`og:url`·`og:site_name`·`og:locale`·`og:image:width/height/alt`,
  `twitter:card=summary_large_image`·`twitter:title`·`twitter:description`·`twitter:image`·`twitter:image:alt`, `link rel=canonical`을 넣었다.
- **⑥ 공유 요약 복사(v3.59~v3.60 정합)** — `engine.summaryText`가 미검수(`auto_fact`)면 판정 이모지 대신 **`미검수 — 판정 보류`**와 `참고 점수`를 쓰고,
  v3.60에서 한국어로 바뀐 **한 줄 소개**를 요약 두 번째 줄에 넣는다. 검수 완료 항목의 판정 표기는 그대로다.
- **⑦ 계약·검증 도구** — `x-pharos.app_version = v3.61`. 새 스모크 `scripts/smoke_v61.py`는 4개 사례의 06번 정렬·결 칩·
  후보 자격(verified·추천)·미검수 상세 섹션 부재·`og` 메타·이미지 200과 1200×630·공유 요약을 함께 본다(로컬 56/56 · 라이브 57/57).
  `smoke_v60.py`의 앱 버전 고정 검사는 v3.59와 같이 "v3.60 이상"으로 완화해 이후 판에서도 회귀 검사로 남긴다.
- **검증(로컬)** — `validate.py` PASS(14,920건 스키마 100% 충족 · 의미 규칙 위반 0 · 음성 테스트 37/37 · 약속 분리 6도메인/9,078티어 ·
  아이콘 14,920/14,920 · 영문 14,920/14,920 · web/ 사본 일치 · 등대 139종/271퀘스트 · 사전 2,464건/관련작 444개),
  `check_en_leaks.py --all` 한글 유출 0(항목 14,920 · 등대 271), 스모크 12종 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 ·
  v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35 · v58 34/34 · v59 63/63 · v60 15/15), **v3.61 전용 56/56**.
- **검증(라이브)** — `AIRA1346/pharos` main `ed60c20` 푸시 → GitHub Pages `built`. `smoke_v61.py --live` 57/57,
  `https://aira1346.github.io/pharos/assets/brand/og-image.png` HTTP 200 `image/png`, `js/engine.js` 에 `similarityBetween` 서빙 확인.

## v3.60 — 한 줄 소개 한국어 교체 (영어 원문·스토어 복붙 → 사실 한 줄) (2026-12-01)

**목록 카드와 상세 '한 줄 정의'에 스팀·구글플레이 설명문이 그대로 남아 있었다.** 게임·앱·AI 4,038건이
`This is a ... game where you ...` 같은 영어 원문이거나 `지금 바로 시작하세요!`, `세계 최고의 ...` 같은 스토어 홍보 문구였다.
이번 판은 **`one_liner` 한 필드만** 고쳐, 작품·도구가 무엇인지 사실만 담은 한국어 한 줄로 바꾼다.
`review_tier`·`verdict`·`tiers`·축 점수·`encyclopedia`·`method`·`sources`·약속 분리는 **한 글자도 건드리지 않았다**.

- **① 대상 판정** — 전체 14,920건 중 게임·앱·AI의 `one_liner`를 세 갈래로 분류했다: 한글 비율 35% 미만 = 영어 원문 2,303건
  (게임 1,589 · 앱 479 · AI 235), `!`·`?`·`…`·`최고의`·`환영합니다`·`즐겨보세요` 포함 = 스토어 복붙 1,735건,
  그 밖의 사람이 쓴 긴 한 줄(대시 설명 4건 포함)은 그대로 뒀다. 대상 **4,038건**에 편집 4,041회(3건은 오탈자·오배치 재수정),
v3.59 대비 실제로 문장이 달라진 항목 **4,037건**(게임 3,290 · 앱 506 · AI 241 — 1건은 초안이 기존 문장과 같아 변경 없음).
- **② 문체 기준** — 25~70자, 명사·서술형 종결, 광고 수식어 금지, 감탄·말줄임·과장 금지. 사실은 기존 `genres`·`encyclopedia`·
  `sources` 안의 내용만 쓴다(새 사실을 만들지 않았다). 예: `risk-of-rain-2` "몰려오는 괴물을 뚫고 외계 행성에서 탈출하는 3D 로그라이크 슈터 — 아이템을 겹쳐 빌드를 쌓고 혼자 또는 협동으로 버틴다."(v3.59 큐레이션 유지),
  `the-binding-of-isaac-rebirth` "눈물을 쏘며 지하실을 내려가는 로그라이크 슈터. 무작위로 생성되는 방과 아이템 조합으로 매번 다른 판이 만들어진다.",
  `a-hat-in-time` "모자를 쓴 소녀가 시간 조각을 모으는 3D 플랫포머. 자유로운 탐험과 귀여운 연출이 특징이다.", `the-messenger` "닌자가 두루마리를 전하는 횡스크롤 액션. 시간을 넘나드는 반전이 있다."
- **③ 파이프라인** — `scripts/fix_v60_liner.py`(`--extract/--apply/--stats`)로 120건씩 33배치를 뽑고, 배치마다 한국어 초안을 써서
  `--apply`로 해당 파일만 다시 썼다. 적용 뒤 남은 영어·광고 문구를 재스캔해 189건을 추가 배치(95·94건)로 마무리했고,
  최종 잔존 **0건**을 확인했다. `--stats`가 영어 0 · 복붙 0을 보고한다.
- **④ 표시 경로 그대로** — 검색 결과 행(`catalog.js`), 상세 한 줄 정의(`detail.js`), 카드 태그라인 대체 문구가 모두 같은 `one_liner`를 읽으므로
  코드 변경 없이 화면에 반영된다. `data/en.json`(영어 로케일 오버레이)은 영어 화면용이라 영어 문장을 그대로 둔다 — 한국어 화면에는 쓰이지 않는다.
- **⑤ 계약·검증 도구** — `x-pharos.app_version = v3.60`. 새 스모크 `scripts/smoke_v60.py`는 게임·앱·AI 전수에서
  영어 원문 0 · 광고 문구 0 · 빈 값 0을 확인하고, 상세·비교군·EN·모바일·콘솔을 함께 본다(15/15).
  `smoke_v59.py`의 앱 버전 고정 검사는 "v3.59 이상"으로 완화해 이후 판에서도 회귀 검사로 남긴다.
- **검증(로컬)** — `validate.py` PASS(14,920건 · 음성 테스트 37/37 · 인덱스 최신 · 웹 사본 일치),
  `check_en_leaks.py --all` 한글 유출 0, 스모크 12종 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 ·
  v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35 · v58 34/34 · v59 63/63), **v3.60 전용 15/15**.

## v3.59 — 약속 분리(소프트웨어/미디어) & 미검수 판정 딱지 제거 (2026-12-01)

**한 화면이 두 가지 약속을 하고 있었다.** 14,920종 전체에 같은 "판정(🟢/🟡/🔴)"과 "하드 필터(강제 광고·P2W·방치 거르기)"
인상이 걸려 있어, 거름이 0~1%뿐인 미디어(영화·애니·만화)와 아직 사람이 검수하지 않은 `auto_fact` 3,579건이
검수 완료 항목과 같은 무게로 읽혔다. 이번 판은 **표시 경계(UI)와 약속 문구**를 고치고 데이터·판정은 보존한다.

- **① 미검수 3,579건의 판정 딱지 제거** — `review_tier: auto_fact`(영화 1,027 · 애니 1,100 · 만화 1,100 · 게임 352)는
  이제 추천 타일·비교군 카드·검색 결과 행·비교 표·상세 모달 어디에서도 🟢/🟡/🔴 판정 배지를 달지 않는다.
  판정 자리에 **`미검수`(EN: `Unverified`)** 상태가 들어가고, 점수는 `참고 점수`로만 표시한다.
  상세는 `검수 대기` 안내 + "판정 보류 — 검수 전이라 판정 규칙을 적용하지 않습니다" + 축 점수 참고값으로 바뀐다.
  데이터의 `verdict`·`score`·`axes` 필드는 **한 건도 지우지 않았다** — 표시 규칙만 `review_tiers[auto_fact].display_rule` 로 못박았다.
- **② 추천 목록에서 미검수를 분리** — 비교군 화면은 `추천·조건부·거름` 수를 **검수 완료 항목만** 세고 `미검수` 칸을 따로 둔다
  (예: 영화 SF·판타지 314종 = 추천 125 · 조건부 117 · 거름 0 · 미검수 72). 미검수 카드는 선별 결과 그리드가 아니라
  아래 `검수 대기 — 판정 보류` 섹션에 모이고, 첫 화면 추천 타일은 검수 완료 항목을 먼저 고른다(요약 404개 타일 전부 verified).
  검색 인덱스의 비교군 요약에도 `pending` 수를 넣고, 추천·조건부·거름 수는 verified 만 센다.
- **③ 도감·등대·대체제** — 도감 카드에는 포스터 모서리 `미검수` 꼬리표, 등대 결과 카드는 pending 이면 판정 대신 `미검수`,
  미검수 항목의 상세에는 '대체제' 절을 두지 않는다(판정이 없으니 대체를 권하지 않는다).
- **④ 미디어 약속 = 작품 기록·발견** — `catalog.json` 의 영화·애니·만화 설명을 "작품성·완결성을 기록하고, 감상 경로·구독·계정은
  조건으로 적는다"로 바꾸고, 도메인·비교군 머리의 `필터 팩 · 작품 팩` 칩을 **`약속 · 작품 기록·발견`** 으로 바꿨다.
  미디어 필터 팩(`filter_packs.media`)은 **완결성(`stale_over_12m`) 하나만** 남겼다 — 프라이버시 프리셋이 켜는
  `account_required`·`subscription_required` 가 영화·애니·만화를 거름으로 내리던 경로(3,053티어)가 사라진다.
  기본 설정에서는 판정이 1건도 바뀌지 않는다(강제 광고·확률형·P2W 는 미디어에서 전부 `pass`).
- **⑤ 미디어 상세 01·04·08** — `01 판정 요약` 아래 **`작품 기준`** 절(완결성 · 감상 경로 · 감상 조건 · 작품성)을 새로 두고,
  `활성 필터 점검: 강제 전면 광고 통과…` 줄과 하드 필터 계산·판정 규칙 6줄을 미디어에서는 감춘다.
  `04` 는 `티어별 기록`으로 이름을 바꾸고 `걸린 필터` 열을 `작품 기준(완결성)`으로, `08 과금·광고 4분해`는
  **`감상 경로·비용`**(감상 경로 · 구독 · 작품 단위 결제 · 작품 내 광고)으로 바꿨다. 사실 절의 '확률형 아이템 표기'도 완결성으로 대체.
- **⑥ 미세조정 드로어** — 미디어 분야에서는 **작품 약속 팩만** 보이고(필터 수 1/1), 소프트웨어 팩·확률형 거름 토글·근거 모드 토글은
  숨긴다. 미디어 전용 안내("하드 필터는 완결성만 적용하고, 나머지 소프트웨어 필터는 이 분야 판정에 쓰지 않습니다")를 붙였다.
- **⑦ 방법론 A0 두 가지 약속 · 첫 화면** — 방법론 모달 맨 위에 **`A0 약속 — 소프트웨어와 미디어는 다르게 본다`** 표(약속 · 무엇으로 보는가 · 적용 분야)를
  넣고, D·E(강도·판정 규칙)가 소프트웨어에 적용된다는 줄을 붙였다. 첫 화면 히어로에는 두 약속 칩을 나란히 두고 리드 문장을 고쳤다.
- **⑧ 계약·검증** — `x-pharos.client.promise`(도메인 묶음·미디어 필터), `review_tiers[auto_fact].display_rule`,
  `display.pending_review`·`display.promise_split`, `x-pharos.app_version = v3.59`, 기준표 **v1.1.0**(criteria.md §6.1 약속별 적용 범위).
  `validate.py` 는 **미디어 9,078티어의 저장 판정 = 완결성 필터만으로 재계산**을 확인하고, 미디어 팩에 소프트웨어 필터를 넣거나
  도메인 promise 를 지우면 FAIL 한다(음성 테스트 4종 추가). 아이콘 음성 테스트가 매번 14,920건을 deepcopy 하던 것을
  1건만 복사하도록 고쳐 validate 전체 시간을 296초 → 약 150초로 줄였다.
- **검증(로컬)** — `validate.py` PASS(14,920건 · 음성 테스트 37/37 · 약속 분리 6도메인/9,078티어 · 사전 2,464건 · 웹 사본 일치),
  `check_en_leaks.py --all` 14,920건 한글 잔존 0, 스모크 10종 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 ·
  v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35), v3.58 전용 34/34, **v3.59 전용 63/63**(`scripts/smoke_v59.py` —
  미검수 수·타일·카드·검색·비교·상세·미디어 약속·미세조정·방법론·EN·모바일·콘솔).
- **검증(라이브, `https://aira1346.github.io/pharos/`)** — 배포 커밋 `5abe3b6`(Pages 빌드 `built`) 뒤 실측:
  v3.59 전용 **50/50**(데이터 계약 제외) · v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 ·
  v35 46/46(1회차는 아이콘 503 1건으로 45/46 → 재시도 46/46) · v38 87/87(같은 이유로 1회 재시도) · v52 35/35 · v58 28/28.
  **v31 은 3회 시도 모두 GitHub Pages 429**(`/data/*.json` 이 `Rate limit exceeded` HTML, `retry-after: 0`)로 중단되어
  로컬 69/69 로 갈음했다(v3.57·v3.58 과 같은 인프라 현상 — 코드 문제가 아니다). 아이콘 503 은 v59 스모크에서만
  인프라 오류로 분류해 세고 실패로 보지 않는다.
  대표 캡처 — `projects/pharos/live/live-v59-pending-detail.png`(미검수 상세) · `live-v59-arena-pending-section.png`(미검수 72건 섹션) ·
  `live-v59-compare-pending.png`(미검수 2건 비교) · `live-v59-media-detail.png`(작품 기준·감상 경로) · `live-v59-tune-media.png`(작품 약속만) ·
  `live-v59-method.png`(A0 두 가지 약속) · `live-v59-home.png`(약속 칩) · `live-v59-arena-en.png` · `live-v59-pending-detail-en.png` ·
  `live-v59-arena-mobile.png`(390×844) · `live-v59-search-pending.png`.
- **데이터 수량은 그대로** — 14,920종(verified 11,341 · auto_fact 3,579). 판정·점수도 그대로이고, 보이는 방식과 약속 문구만 바뀌었다.

## v3.58 — 1단계 신뢰 정비 & 첫인상 (2026-12-01)

v3.57 독립 재검토(`handoffs/🔭-파로스-v3-57-…/review-v3.57.md`)가 지적한 **1단계 항목 7가지**를 데이터·문구·첫 화면에서 닫았다.
새 기능은 없고, "공개한 기준 = 실제 계산 = 화면에 보이는 값"을 맞추는 작업이다.

- **① 장르 `소프트웨어` 672건 정상 분류** — 앱 573 · 게임 92 · AI 7건이 `genres: ["소프트웨어"]` 하나였고, 카드에
  "Coupang Corp. · 소프트웨어"로 찍혔다. 비교군별 실제 어휘로 바꿨다(쿠팡 → `쇼핑 · 배달`, 8 Ball Pool → `당구 · 스포츠 · PvP`,
  클로드 → `AI 어시스턴트 · 챗봇`). 57개 비교군 매핑은 `scripts/fix_v58_data.py` 의 `GENRE_MAP`(사람 검수 목록)이고,
  영문 번들의 장르도 같은 뜻으로 함께 고쳤다(EN `Software` → `Shopping · Delivery` 등).
- **② 사전 제원** — 앱 사전의 `플레이 방식: 소프트웨어` 155건은 `용도: 노트 · 지식 관리` 로 키·값을 바꿨고,
  게임 17건은 이미 가진 장르(`당구 · 스포츠 · PvP` 등)로 채웠다. 플랫폼 값에 남아 있던 빈 구분자도 정리했다
  (`· Wii U ·` → `Wii U`, 값이 `·` 뿐이던 1건은 줄 자체를 뺐다). 개발사·퍼블리셔가 같은 항목에서
  "Coupang Corp. · Coupang Corp." 로 겹쳐 찍히던 것은 상세 렌더러(`js/detail.js`)가 한 번만 쓰도록 고쳤다.
- **③ 산정 메모 ↔ 표시 점수 동기화 1,574건** — 원인은 `apply_review.py` 가 심층 검수에서 축 점수·요약은 다시 쓰면서
  `score_notes` 는 자동 추정값 그대로 둔 것. 표시 점수와 다른 숫자를 말하는 메모만 고쳤다:
  ⓐ `객관 62 기준: … = 74` 꼴에서 항목 가감을 다시 더해 실제 점수와 맞는 6건은 꼬리만 고쳤고,
  ⓑ ai_review 의 `자동 추정 68.0: …` 1,554건은 "심층 검수 확정 80 — 자동 추정값(68)은 폐기" 문장으로 바꿨으며,
  ⓒ 사용자 축 7건은 지금 표본 계산이 들어 있는 축 요약을 메모로 옮겼다(아스헨 75→65.1, 바나나 "표본 없음"→"78%(21,763건)" 등).
  숫자를 지어내지 않고, 남은 자동 추정은 그대로 두되 축 점수와 일치하는 것만 유지했다.
- **④ 방법론 B3 가 실제 공식을 게시** — 헤더는 `기준 v1.0.0`인데 B3 는 v0.8.0 눈금(기저 62 · 수상 3건+ +14 · 언어판 80개 +12 · 상한 95)을
  그대로 보여 주고 있었다. 계약(`schema/item.schema.json` → `media_independence.merit_formula`)에 실제 계산을 넣고
  화면은 그것을 읽는다: 증거 `3·log2(1+언어판) + 2·log2(1+수상) + 1·log2(1+수상 후보)` → **매체 안 z 표준화** →
  **공통 곡선 `74 + 9 × z`(꼬리 압축 58~95)** → 사람 검수 보정 ±8 → Wikidata 미동정 기저 62, 그리고 객관 축 `78 + 경로 4 − 연재 4 − 휴재 10`.
  `media_independence.version` 도 v1.0.0 으로 올리고 `validate.py` 가 곡선·보정 값이 다르면 FAIL 하게 했다. KO/EN 같은 표.
- **⑤ 상세 03절 버전** — `schemaVersion()`(스키마 0.4.0)을 기준표 자리에 넣어 "기준표 v0.4.0에 따라"로 찍히던 것을
  `criteriaVersion()`(v1.0.0)으로 바꿨다. 이제 상세가 사이트 전체와 같은 기준표를 말한다.
- **⑥ EN `$$` 2,824건 · DLC 건수** — 영문 태그라인이 `One-time $$49.99 — 3 DLCs sold separately` 로 찍히던 이중 통화기호를
  `$49.99` 로 고쳤고(2,824건 · 티어 한 줄 31건), KO 만 있던 DLC 건수를 EN 티어 한 줄에도 넣었다
  (`+ DLC sold separately` → `+ 2 DLCs sold separately`, 2,790건). KO 쪽 `가격: ₩32,000 + DLC 2종` 처럼 가격 줄에만
  있던 건수도 함께 읽어 채웠다.
- **⑦ 검색 결과 행 `자동 수집` 배지** — 비교군 카드·상세에만 있던 `auto_fact` 배지를 검색 결과 행에도 붙였다
  (`js/catalog.js` `search-row`, 3,579건). 이제 검색에서도 미검수 항목이 검수 항목과 구분된다.
- **⑧ 모바일 첫 화면 장르 칩 접기** — 390×844 추천(게임)에서 대분류 칩 32개가 10줄을 차지해 첫 추천 카드를 가리던 문제.
  720px 이하에서는 **앞 4개만** 보이고 `장르 전체 보기 (32) ▾` 를 누르면 펼쳐진다(다시 누르면 접힘). 데스크톱은 그대로 펼침,
  토글도 숨긴다. 첫 추천 타일 상단이 844px 화면 안(574~607px)으로 들어왔다.
- **⑨ 도감 기본 정렬 = 인기·규모순** — `.hack//G.U.` · `(the) Gnorp Apologue` 처럼 알파벳 특수문자로 시작하는 작품이
  첫 9장을 차지하던 기본값(`사전 등재 우선`)을 선택지로 내리고, 기본을 `인기·규모순`(`ENC_DEFAULT_SORT`)으로 바꿨다.
- **검증(로컬)** — `validate.py` PASS(14,920건 · 의미 규칙 0 · 판정 재계산 일치 · 음성 테스트 33/33 · 사전 2,464건 · 웹 사본 일치),
  `check_en_leaks.py --all` 14,920건 한글 잔존 0, 스모크 10종 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 ·
  v28 101/101 · v30 41/41 · v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35), v3.58 전용 34/34(`scripts/smoke_v58.py` —
  장르·사전·산정 메모·B3 공식·03절·배지·모바일 칩·도감 정렬·EN `$$`·콘솔 오류).
- **검증(라이브, `https://aira1346.github.io/pharos/`)** — v58 전용 28/28(데이터 계약 제외) · v21 120/120 · v22 69/69 ·
  v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 · v35 46/46 · v38 87/87 · v52 35/35.
  **v31 라이브는 GitHub Pages 429(같은 IP 반복 요청 제한)로 3회 중단**되어 로컬 69/69 로 갈음했다(v3.57 과 같은 이유,
  429 응답은 문서 자체가 `Rate limit exceeded` 페이지로 와서 카드가 그려지지 않는다).
  대표 캡처 `projects/pharos/live/live-v58-mobile-recommend.png` · `live-v58-encyclopedia.png`
  (모바일 390×844 추천=게임 / 데스크톱 1280 도감 기본 정렬). 덤으로 `-desktop-recommend` · `-mobile-encyclopedia`. 
- **데이터 수량은 그대로** — 14,920종(verified 11,341 · auto_fact 3,579). 분류·문구·정렬만 바뀌었다.

## v3.57 — 등대 첫 화면 순서·여백 (2026-12-01)

**첫 동작이 예시 목표 아래로 밀려 있었다.** 등대 랜딩은 히어로 다음에 예시 목표 3개가 서고
`목표 탐색` 버튼이 맨 끝에 있어서, 390×844 첫 화면에서 버튼이 화면 맨 아래(하단 838px)에
겨우 걸쳐 있었다. 예시 목표를 버튼 아래로 내리고, 히어로 전 구간의 상하 여백을 한 단계씩 벌렸다.

- **순서** — 등대 심볼 → `LIGHTHOUSE · 등대` → 헤드라인 → 안내문 → **`목표 탐색`** → `이런 목표를 비춥니다` + 예시 3개.
  마크업은 `lhLandingHtml()`(`js/lighthouse.js`) 한 줄 순서 교체이고, 예시 목록은 DOM·키보드 순서도
  버튼 뒤로 함께 내려갔다(버튼 → 예시 카드).
- **여백** — `.lh-landing` 그리드 간격을 데스크톱 `clamp(14→16px, 2.4→2.8vh, 24→30px)`,
  모바일 18→22px 로 벌리고, 위·아래 패딩도 `clamp(18,5vh,56)`→`clamp(22,5.4vh,62)` / 모바일 `clamp(18,4.6vh,42)`.
  버튼은 `margin-top`(데스크톱 `clamp(4,1.4vh,12)` · 모바일 8px)로 안내문과 떼고,
  예시 목표는 `margin-top`(데스크톱 `clamp(12,3vh,26)` · 모바일 12px)과 목록 간격(11px)으로 버튼에서 분리했다.
  예시 목표는 이제 '한 걸음 더' 층이라 첫 화면에서 잘려 보이는 게 자연스럽다.
- **첫 화면** — 390×844 에서 버튼 하단 838 → **631px**(화면 안 213px 여유), 이어서 `이런 목표를 비춥니다`와
  예시 카드 2장이 보이고 3장째가 살짝 걸린다. 1280×800 데스크톱은 버튼 하단 754px 로 첫 화면 안에 들어오고
  예시 목록은 화면 아래(800px)에서 시작해 글자가 잘리지 않는다. 라이트/다크·KO/EN 모두 같은 값이다(색은 테마 토큰 그대로).
- **검증** — 스모크 10종 로컬 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 ·
  v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35 — 순서를 단언하던 스모크는 없어 단언 수정 0).
  라이브 PASS: v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 · v35 46/46 ·
  v38 87/87 · v52 35/35. v31 라이브는 GitHub Pages 429(같은 IP 반복 요청 제한)로 중단되어 로컬 69/69 로 갈음했다
  (v3.56 과 같은 이유). 순서·여백 전용 검증 14/14
  (`scripts/shot_v57_live.py` — 순서 · 버튼 첫 화면 안 · 가로 넘침 0 · 콘솔 오류 0, 390 KO/EN·1280).
  버튼 하단(px): 360×640 **584** · 375×667 **593** · 390×844 **631** · 414×896 **638** · 768×1024 **770** ·
  1024×768 **727** · 1280×800 **754** · 1440×1000 **754** — 모두 화면 안이며 가로 넘침 0.
  대표 캡처는 `projects/pharos/live/live-v57-mobile-lighthouse.png` · `live-v57-desktop-lighthouse.png`
  (라이트·EN 본은 같은 폴더의 `-light` · `-en`).
- **데이터는 그대로** — `data/` 무변경(14,920종). 바뀐 것은 `js/lighthouse.js` · `styles.css` · 이 문서다.

## v3.56 — 헤더 `?` 메뉴 통합 · 등대 탭 아이콘 (2026-12-01)

**상단이 다시 두 줄로 줄었다.** 모바일에서 브랜드 줄 아래 보조 칩 한 줄(보관함·방법론·내 기준 미세조정)이
따로 서 있어 상단이 세 줄로 부풀었고, 그 셋이 주인공인 세 축 탭보다 눈에 먼저 들어왔다. 셋을 언어 전환
오른쪽 **`?` 버튼 하나**로 모으고, 누르면 작은 팝업이 내려오게 했다.

- **`?` 버튼 + 팝업** — 순서는 `데스크톱: 기준 칩 · 테마 · KO/EN · ?`, `모바일 1줄: 브랜드 · 테마 · KO/EN · ?`,
  `2줄: 등대 · 추천 · 도감`. 팝업에는 **보관함(담은 개수 배지) · 방법론 · 내 기준 미세조정** 세 항목이 있고,
  각각 누르면 팝업이 닫히며 기존 화면(보관함 섹션 점프 · 방법론 모달 · 미세조정 서랍)이 열린다.
  바깥 클릭·`Esc` 로 닫히고 `Esc` 는 `?` 로 포커스를 돌려준다(`#helpMenu`·`#helpBtn`·`#helpPopover`, `js/app.js`).
- **보관함 알림 점** — 보관함에 1건 이상 담기면 `?` 우상단에 6px 금색 점(`#helpDot`). 숫자 대신 점 하나만 두어
  헤더를 조용하게 유지했다(개수는 팝업 안 배지에 그대로).
- **모바일에서 팝업이 탭을 덮지 않는다** — 390px 에서 `?` 바로 아래는 세 축 탭이다. 그대로 내리면 도감을
  누를 때 방법론이 열리므로, 720px 이하에서는 상단 바(탭 줄) 아래로 내리고 데스크톱은 버튼 바로 아래에 둔다.
  360px 에서도 브랜드·테마·KO/EN·`?` 가 한 줄에 남도록 그 대역에서만 브랜드 폭을 반 칸 줄였다.
- **등대 탭 아이콘** — `🚨` 이모지를 등대 히어로와 같은 결의 **금색 라인 SVG**(`LH_TAB_ICON`, `js/catalog.js`)로 바꿨다.
  색은 `currentColor` 라서 비활성은 뮤트, 활성은 금색으로 따라가고, 크기는 21px(모바일 22px)로 추천·도감 이모지와
  높이를 맞췄다. 라벨은 `🚨 등대` → `등대`(영문 `Lighthouse`)이며 경로·스모크 단언도 함께 고쳤다.
- **검증** — 스모크 10종 로컬 PASS(v21 120/120 · v22 69/69 · v23 66/66 · v26 20/20 · v28 101/101 · v30 41/41 ·
  v31 69/69 · v35 46/46 · v38 87/87 · v52 35/35) · 라이브에서 v38 87/87 · v21 120/120 PASS ·
  v3.56 전용 라이브 검증 27/27(모바일 390·375·360 · 데스크톱 1280 · 다크/라이트 · KO/EN · 가로 넘침 0 · 콘솔 오류 0).
  (v31 라이브 재실행은 GitHub Pages 429 요청 제한으로 막혀 로컬 통과로 갈음했다.)
- **데이터는 그대로** — `data/` 는 건드리지 않았다. 바뀐 것은 `web/index.html` · `web/styles.css` · `web/js/{app,catalog,i18n}.js` ·
  스모크 3종의 라벨 단언 · 이 문서다.

## v3.55 — 6차 통합: 신규 1,242종 · 심층 검수 3,262종 · 중복 3쌍 정리 (2026-12-01)

**도감이 14,920종이 됐고, 그중 76.0%(11,341종)가 심층 검수를 마쳤다.** 밤사이 완료된 20차 수집
(게임 342 · 영화 300 · 애니 300 · 만화 300)과 20~28차 심층 검수 3,262건을 한 번에 병합했다.

- **신규 1,242종** — 게임 342(Steam 실측 336 · Google Play 6, 비교군 31개) · 영화 300 · 애니 300 · 만화 300.
  전부 `auto_fact`(공개 API·Wikidata 1차 판정)로 들어왔고 아이콘·포스터·사전 블록을 함께 가져왔다.
  이름·별칭·스토어 ID 전수 대조에서 충돌 0건. 게임 1종은 별칭의 전각 숫자(２)가 이름 정규화에서 사라져
  《진격의 거인》과 겹쳐서, 별칭을 `진격의 거인 2` 로 적어 구분했다.
- **심층 검수 3,262종** — 게임 513(20차 264 · 21차 249) · 영화 900 · 애니 923 · 만화 926.
  `verified` 8,082 → **11,341**(+3,259, 중복으로 합쳐진 3종 제외). 도메인별 검수율은 앱·AI 100%,
  게임 90.9%, 영화 65.3%, 애니 64.0%, 만화 64.1% 다.
- **중복 3쌍 정리** — 검수가 직접 보고한 같은 작품: `재강`/`Jagaaan`(2017~2021 · 전 14권, Wikidata Q56346320),
  《공의 경계》 극장판 1장(`Overlooking View` = `Chapter 1: Thanatos.`), 7장(`A Study in Murder – Part 2` =
  `Murder Speculation (Part 2)`). QID·근거가 있는 항목으로 합치고 한국어 제목을 대표 이름으로 삼았으며,
  드롭된 항목의 아이콘·포스터 장부·영문 오버레이를 함께 걷어냈다.
- **매체 축은 v3.53 그대로** — 작품성은 매체 안 상대 눈금(74 + 9 × squash(z) + 검수 보정), 객관은
  감상 경로 − 연재·방영 중 4 − 휴재·중단 10. 새 미디어 900종도 같은 눈금으로 계산해 한/영 점수와 판정이 일치한다.
- **문장 하나 정리** — 검수가 `free_play: sufficient` 로 적었지만 가챠가 성장의 중심이라고 기록한
  《NTE(Neverness to Everness)》는 검증기가 모순으로 막아, 근거(확률형 배너 중심)에 맞춰 `constrained` 로 바로잡았다.
- **검증** — `validate.py` PASS(14,920건 · 판정 재계산 일치 · 아이콘·영문 14,920/14,920 · 등대 139/271 ·
  사전 2,464/444) · EN 누출 0 · 스모크 10종 로컬·라이브 PASS.
- **데이터만 바뀌었다** — UI·엔진은 v3.54 와 같고, 바뀐 것은 `data/`·`web/data/`·`web/assets/icons/`(신규 1,242장,
  중복 3장 삭제)·README·문서의 수치다.

## v3.54 — 추천·도감 분야 순서와 기본 분야 게임 (2026-11-30)

**분야 칩을 쓰는 순서로 다시 놓고, 추천·도감을 열면 게임부터 보인다.** 앱·AI 도구가 앞에 서 있어
"앱·게임·영상이 한 화면에 뒤섞인다"는 지적을 정리한 것이다.

- **칩 순서** — 추천·도감 두 모드 모두 **`게임 · 영화 · 애니 · 만화 · 앱 · AI 도구 · 전체`** (영어는 Games · Film ·
  Anime · Manga · Apps · AI Tools · All). `전체`는 맨 뒤로 보내되 눌러서 볼 수 있다. 데이터(`catalog.json`)의
  분야 순서는 그대로 두고 화면에서만 정렬한다(`js/state.js` 의 `DOMAIN_ORDER`·`orderedDomains`).
- **기본 분야 = 게임** — 모드 탭(🧭 추천·📖 도감)으로 들어올 때 분야를 고르지 않았으면 `game` 이 열린다
  (`DEFAULT_DOMAIN`). 주소에 분야가 있으면(`?domain=movie`) 그대로 따르고, `전체`는 `?domain=catalog`(추천 홈)·
  `?domain=all`(도감)로 남는다. 도감의 `전체`는 새로고침·공유에도 유지되도록 `domain=all` 을 주소에 쓴다.
- **상단 통합 검색은 그대로 6개 분야** — 분야 화면(예: 게임)에도 히어로와 같은 검색창을 맨 위에 두고,
  고른 칩과 상관없이 **13,681종 전체**에서 찾는다. 도감 검색도 추천과 **같은 질의 해석**(`searchRecords`)을 써서
  '에버노트 대신' → 노트 앱 대안, '광고 없는 메모앱' → 광고 없는 노트 비교군, '완결된 명작 애니' → 끝난 작품,
  '할로우 나이트 같은 게임' → 메트로배니아 대안이 나온다. 분야 칩을 고른 채 검색하면 카운터가
  `전체 13,681종 중 N건 · 관련도순` 으로 범위를 밝히고, 검색 중에는 기본 정렬(사전 등재 우선) 대신 관련도 순서를 쓴다.
- **데이터는 그대로** — `data/` 는 건드리지 않았다(다른 팀이 `drafts/` 에서 수집·검수 중). 바뀐 것은 `web/js`·`web/styles.css`·
  `web/README.md` 와 스모크(v31·v38·v52)뿐이다.
- **검증** — `validate.py` PASS(13,681건) · EN 누출 0 · 스모크 10종 로컬·라이브 PASS
  (v21 120 · v22 69 · v23 66 · v26 20 · v28 101 · v30 41 · v31 69 · v35 46 · v38 87 · v52 35).

## v3.53 — 매체 판정 축 재보정 · 문장·사실 품질 수정 (2026-11-30)

**영화만 추천으로 몰리던 7배 편향을 매체 안 상대 눈금으로 고쳤다.** 영화 추천 70.5% · 애니 9.4% · 만화 9.9% 의
원인은 판정 규칙이 아니라 **작품성 축의 절대 눈금**이었다 — 위키백과 언어판 문서 수 중앙값이 영화 45 · 애니 6 · 만화 8,
수상 기록이 있는 비율이 영화 40.8% · 애니 2.9% · 만화 2.3% 라, "문서 30개 이상 +9 · 수상 3건 이상 +14" 같은 눈금은
같은 근거로도 영화에만 9~14점을 더 줬다. 객관 축도 90 에서 포화(영화 56%)돼 판별력이 없었다.

| | 전 | 후 |
| :--- | ---: | ---: |
| 영화 추천 | 70.5% | **39.0%** |
| 애니 추천 | 9.4% | **35.5%** |
| 만화 추천 | 9.9% | **26.9%** |
| 작품성 중앙값(영화·애니·만화) | 74 · 65 · 65 | 74 · 74 · 72 |

- **작품성 = 매체 안 표준화 증거.** 증거 `3·log2(1+언어판 문서)+2·log2(1+수상)+log2(1+후보)` 를 그 매체의 중앙값·σ 로
  표준화하고 공통 곡선 **74 + 9 × z**(꼬리 압축 58~95)에 사람이 매긴 검수 보정(±8)을 더한다(`scripts/media_axis.py`).
  등대 수록작의 검수값(`lighthouse_review.ai_score`)은 그대로 살렸다 — 센과 치히로 94 · 기생충 94 · 슬램덩크 92.
- **객관 = 감상 경로·기록 생존.** 기준 78 + 경로 2개 이상 4 − 연재·방영 중 4 − 휴재·중단 10.
  완결/연재가 판정을 뒤집지 않고 조건 문장("연재 중 — 최신화까지")과 12개월 필터가 맡는다.
- **템플릿 한 줄 0건.** `"OO LLC의 OO 항목"`(KO)·`"X — Y entry"`(EN) 로 끝나던 535건을 각 항목의 검수 요약에서
  뽑은 자연스러운 한 줄로 바꿨다.
- **미번역 태그 246종 · 장르 40여 종 한국어화.** 상세의 '이런 결을 원하는 사람' 줄과 카드 장르 칩에 영문이 그대로
  나오지 않는다(`js/i18n.js` 의 `tag.*`).
- **사실 정정·제거.** Roam Research(다른 앱의 스토어 기록이었다) · Tana · Volume 정정, `northgard`·`azul`·`artifact`·
  `codenames`(다른 제품이거나 미출시) 제거(13,685 → **13,681종**), 《샤잠! (2019)》·《혹성탈출 (1968)》 연도 구분.
- **검증** — `validate.py` PASS(13,681건 · 판정 재계산 일치 · 영문 13,681/13,681) · EN 누출 0 · 스모크 10종 PASS
  (v21 120 · v22 69 · v23 66 · v26 20 · v28 101 · v30 41 · v31 69 · v35 46 · v38 76 · v52 35).

## v3.52 — 검색 관련성 · 첫 화면 경량화 (2026-11-30)

**검색이 질의를 이해한다.** v3.51 까지는 토큰별 가산점을 단순 합산하고 설명문 1점만 맞아도 목록에 넣어,
4대 핵심 질의 중 3개가 오답이었다('완결된 명작 애니' → 《애니 홀》·《애니멀 하우스》, '광고 없는 메모앱' → 브라우저 1건,
'에버노트 대신' → 데일리오가 노션보다 위). `js/data.js` 의 검색부를 세 원칙으로 다시 썼다.

- **AND** — 뜻 있는 낱말은 이름 · 별칭 · 키워드 · 장르 · 비교군/대분류 라벨에 **모두** 걸려야 통과한다.
  설명문(`one_liner`) 부분 일치는 순위에 1점만 더하고 통과 조건이 되지 않는다.
- **분야 · 용도 · 조건** — `분야`(애니 → anime, 게임 → game …) · `용도`(메모앱 · 노트 → 노트·지식관리 비교군) ·
  `조건`(광고 없는 → `ads_block` 없음 · 완결된 → `completed`/`feature_complete` · 무료 → `free` · 명작 → 품질 하한)을
  낱말이 아니라 **상태 조건**으로 해석한다. 조건 낱말은 토큰으로 나누기 전에 원문에서 먼저 떼어 낸다('광고'+'없는').
- **의도** — 'X 대신 · X 같은' 은 기준작을 먼저 찾아 결과에서 빼고(모든 낱말이 함께 걸리는 항목만 기준작 후보),
  같은 비교군 안에서 **대체 적합도**로 늘어놓는다: 같은 비교군 +45 · 장르 겹침 +18/개 · 취향 태그 +6/개 ·
  비교군 용도 낱말('노트' · '지식관리') 일치 +10/개 · 판정 가점 + 점수/12.
- **정확한 이름 우선** — 이름 또는 별칭이 질의와 정확히 같으면(《애니 홀》, '다크 소울 3' → Dark Souls III)
  분야 · 조건 해석보다 먼저 살린다(이름 60점 · 별칭 55점).

| 질의 | v3.51 | v3.52 |
| :--- | :--- | :--- |
| `에버노트 대신` | 46건, ColorNote · Obsidian · UpNote … 데일리오가 Notion 위 | **46건 — Obsidian · Notion · Joplin · Simplenote · UpNote · Google Keep**(데일리오 하위) |
| `광고 없는 메모앱` | **1건**(Brave, 브라우저) | **47건 — Obsidian · UpNote · Google Keep · Notion · Samsung Notes · Joplin**(노트·지식관리 비교군 전체) |
| `완결된 명작 애니` | 《Animal Well》·《애니 홀》·《애니멀 하우스》 등 30건 | **애니 259건(완결작 ∩ 품질 80+) — 센과 치히로 · 카우보이 비밥 · 에반게리온 · 모노노케 히메** |
| `할로우 나이트 같은 게임` | Hollow Knight · NYT Games · Shovel Knight … | **게임 146건 — Ori · Nine Sols · Blasphemous · Celeste · 슈퍼 메트로이드**(영화 《게임의 규칙》 제외) |

**첫 화면이 가벼워졌다.** `loadCore()` 가 `search-index.json`(KO 10.12MB · EN 4.19MB)을 무조건 받던 것을 끊었다.

- 새 파일 **`web/data/index-summary.json`(207KB)** = `counts` · `last_assessed` · 비교군별 `arena_stats`(건수 · 판정 수 ·
  추천 타일 4개의 id) · `gap_report` · 그리고 첫 화면이 그리는 **최소 레코드 503건**(추천 타일 404 · 갭 21 · 등대 139,
  이름 · 아이콘 · 판정 · 점수 · 타일 한 줄 · 갭 근거 · 영문 표시 문자열). `schema/validate.py [12]` 가
  인덱스 · 등대 · 원본 영문에서 다시 만들어 해시 · 건수 · 레코드를 비교하고 음성 테스트(변조 · 누락)까지 돈다.
- **`loadSearchIndex()`** — 검색창에 **포커스하거나 입력할 때** · 도감 모드 · 비교 · `?item=` 딥링크에서 한 번만 받고
  promise 를 공유한다(이미 받는 중이면 같은 promise, 실패하면 다음 시도에서 다시). 영어 모드는 `en/index.json` 도 같이 받는다.
- 첫 화면 데이터 JSON **10.4MB → 0.51MB**(KO) · **14.5MB → 0.57MB**(EN) — 95~96%↓(`assets`·`js` 제외). 초기 빈 화면 대신
  스켈레톤(`.skeleton` · `.search-loading`)이 서고, 보관함처럼 요약에 없는 항목은 배경에서 인덱스를 받아 한 번 다시 그린다.
- 도감 카운터(`표시 수 / 전체 수`)는 검색어 · 필터 · 분야가 바뀔 때마다 다시 계산된다(예: 13,685/13,685 → 검색 '인터스텔라' 1/13,685 → 완결작 7,760/13,685).

**검증** — `schema/validate.py` PASS([12] 첫 화면 요약 포함) · `check_en_leaks.py --all` 0건 · 스모크 9종 로컬 전부 통과
(v21 120 · v22 69 · v23 66 · v26 20 · v28 101 · v30 41 · v31 69 · v35 **46**(v3.52 지연 로딩 단언 3개 추가) · v38 76).

## v3.51 — 5차 통합 병합 · 오식별 정정 (2026-11-30)

11~19차 심층 검수 **3,849종**(앱 236 · AI 133 · 게임 1,800 · 미디어 1,680)을 합쳐 `verified` 가
**4,250 → 8,081종**이 됐다(전체 13,685종). 앱 1,580종과 AI 396종은 **100% 검수 완료**, 게임은 3,000종(85.0%),
영화·애니·만화는 각 1,035종(약 37.5%)이다. 판정 분포는 추천 5,337 · 조건부 7,900 · 거름 448.

- **검수 4분기** — 앱은 `flags_patch` 전체(`contains_ads` 포함) · `tiers_patch` 하드필터 · `axes_ai` · `free_play` ·
  `score_notes` · `maintenance_status/note` · `update_profile` 을 옮겼고, 게임·AI 는 `axes_objective`·`axes_ai`·
  `tiers_patch`(kind·price·feature_complete)·비필터 플래그를, 미디어는 `axes_workmanship`→`axes.ai_review` 와
  `verdict` 문장·`data_quality`·`update_profile` 을 반영했다. 패치가 적어 둔 판정은 **3,849건 모두 재계산과 일치**했다.
- **오식별·출처 정정** — 앱 6건(`potplayer`=Windows 전용·`yes24`=Play 링크가 '예스24 티켓'·`hancom-office`=Play 링크가
  열람 전용 뷰어·`qownnotes`=빌드 테스트 저장소·`graphviz`=2018 동결 GitHub → 공식 저장소), AI 3건(`pi-assistant`=Pi
  Network 암호화폐 앱·`jasper`·`copy-ai`=동명 개인 앱 → 공식 서비스), 게임 7건(`tera`=TeraBlaster·`ashen`=Ashen Empires·
  `n-plus-plus`=NBA 2K27·`mega-man-2`·`homeworld-2`=사운드트랙·`street-fighter-v`=사운드트랙·`banana`=Banana Airways·
  `football-manager-26`=에디터 DLC)에서 **잘못된 스토어 출처를 걷어내고 실제 작품 값으로 다시 잡았다**. 잘못된 링크의
  평점 표본은 그 제품의 것이 아니므로 사용자 축을 비웠고, 실제 작품의 표본이 확인된 5건(Ashen 66%·1,672 · N++ 95%·2,361 ·
  Banana 78%·21,763 · Football Manager 26 38%·15,686 · Street Fighter V 65%·20,304)은 v0.6.0 규모 보정을 다시 계산해 넣었다.
- **`access-by-kai`** — 항목 이름이 코레일을 가리켰지만 연결 앱은 인도네시아 KAI 앱이었고 코레일 앱은 `korail-talk` 로
  이미 있어, 이 항목을 실제 앱(Access by KAI, PT Kereta Api Indonesia) 기준으로 바로잡았다.
- **중복 1건 제거(13,686 → 13,685)** — `mechwarrior-online`("MechWarrior Online Solaris 7", appid 829960)은 게임이
  아니라 이미 수록된 `MechWarrior Online™ Legends`(appid 342200)의 유료 DLC(Solaris 7 Hero Pack)였다. 게임 도감에
  DLC 를 남기지 않기 위해 항목을 빼고, 남은 아이콘 파일은 미참조 경고로만 남겼다.
- **검증** — `validate.py` PASS(13,685건 스키마 100% · 판정 재계산 일치 · 음성 테스트 33/33 · 완결작 면제 9/9 ·
  강도 3단계 10/10 · 아이콘·영문 13,685/13,685 · web/ 사본 일치 · 등대 139종/271퀘스트 · 사전 2,124건/관련작 444) ·
  `check_en_leaks.py --all` **0건** · `sync_web_data.py` PASS(검색 인덱스 13,685건 · 10.12MB · 21 gap) ·
  스모크 9종 로컬·라이브 PASS.
- **영문 오버레이** — 바뀐 축·판정·플래그·티어·출처·`monetization.free_play` 를 모두 영문으로 다시 썼고, 검수 메모에
  섞여 들어온 한글 문장은 영문 필드에서 덜어냈다(`data_quality.conflicts` 의 필드 이름도 영문으로 옮겼다).

## v3.50 — 모바일 위계·여백 개편 (2026-11-30)

390×844 실측에서 **주인공인 세 축(🚨 등대 · 🧭 추천 · 📖 도감)보다 보조 도구가 위에, 더 크게** 보였다.
보관함·방법론·내 기준 미세조정·테마가 둘째 줄을 다 차지하고 세 축 탭은 셋째 줄에 12.5px·47px 폭으로
쪼그라들었고, `내 기준 미세조정` 만 금색 테두리라 가장 중요한 기능처럼 읽혔다. 데이터는 건드리지 않았다.

- **상단을 세 줄 위계로 재배치** — ① 브랜드 + 테마·KO/EN(오른쪽 끝) ② **세 축 탭(폭 전체·48px 높이·14.5px 굵게)**
  ③ 보관함·방법론·미세조정은 11.5px·32px 높이의 낮은 대비 칩으로 탭 아래. 세 축 탭만 금색이 남고
  `#tuneBtn` 의 금색 테두리는 모바일에서 뺐다(아이콘만 금색 유지).
- **EN 라벨 처리** — `Recommendations`(15자)가 115px 칸을 넘어 `Encyclopedia` 를 덮었다.
  `html[lang="en"]` 에서만 글자 11.5px·열 비율 `0.9 : 1.2 : 1` 로 세 칸에 한 줄로 담는다(360px 확인).
- **글 → 버튼 여백** — 실측으로 가장 좁던 곳(추천 히어로 지표 아래 `점수 매기는 법` 4px, 장르 카드 머리 → 첫 타일 9px)을
  포함해 히어로·장르 카드·섹션 머리·도감 머리·상세 모달·등대 랜딩/서약/위저드/결과·미세조정 서랍의
  `gap`·`margin` 을 8~22px 로 벌렸다. 390px 재측정에서 '글 → 액션' 간격 14px 미만 0곳(최소 12px).
- **모달 닫기 겹침 수리** — 모바일 `.modal-head` 의 오른쪽 여백(56px)이 새 여백 규칙에 덮여
  칩 줄이 ✕ 아래로 들어가던 것을 되돌렸다.
- **검증** — `validate.py` PASS(13,686건) · `check_en_leaks.py --all` 0건 · 스모크 9종 **606/606** 로컬·라이브 PASS.
- **v3.50.1 — 721~900px 대역 겹침 수리** — 768px 에서 데이터 칩(`기준 v0.9.0 · 13,686건 · 비교군 101`)이
  `PHAROS` 워드마크 위로 올라타 글자가 뭉개졌다(720px 이하에서만 숨기던 칩). 900px 까지 숨기고 보조 줄의 줄바꿈을 허용했다.

## v3.49 — 4차 통합 병합 13,686종 (2026-11-30)

18·19차 추가 수집 2,918종(18차 1,354 · 19차 1,564)과 6~10차 심층 검수 1,763종을 합쳐
**10,768 → 13,686종**이 됐다(앱 1,580 · 게임 3,529 · AI 396 · 영화 2,662 · 애니 2,758 · 만화 2,761,
`verified` 4,250 · 사전 2,124종).

- **중복 0건 확인** — 18차와 19차를 18차 → 19차 순서로 넣으며 id · 정규화 이름 · 별칭 · 스토어 ID
  (Steam appid·Play 패키지·GitHub repo·Wikidata QID)를 기존 10,768종과 매 단계 대조했다. 서로 다른 팀이 만든
  두 묶음에서 이름이 겹친 2종(영화 《캣츠》 ↔ 게임 Cats, 영화 《Remember Me》 ↔ 게임 Remember Me)은
  다른 작품이므로 게임 쪽 id·이름에 연도를 붙여(`cats-2024-game` · `remember-me-2013-game`) 함께 넣었다.
- **검수 1,763종** — 6차 게임·AI 150 · 6차 미디어 150 · 7차 앱 150 · 7차 게임 150 · 7차 미디어 150 ·
  8차 앱 150 · 8차 게임 150 · 8차 미디어 150 · 9차 앱 113 · 9차 게임 150 · 9차 미디어 150 · 10차 게임 150.
  기존 앱 1,344종은 **100% 검수 완료**가 됐고(9차 잔여 113종 포함), 신규로 들어온 앱 236종은 `auto_fact` 1차 판정이다.
- **검수 분기 보완** — 앱은 `free_play` · `score_notes` · `maintenance_status/note` · `update_profile` ·
  `field_fixes`(spendee·guilded 의 잘못된 스토어 출처 제거)를 옮기고, 게임은 `flags_patch` 의 비필터 플래그
  (`contains_ads` 의 `unknown` 포함, `compat_risk`)를 보존하며 `feature_complete` 를 `stale_over_12m=yes` 와
  함께 넣어 완결작 면제를 유지했다. 미디어는 Wikidata(CC0)만 출처로 두는 규칙을 그대로 지켰다.
- **이름 정정** — `the-breaker` → **CØDE:BREAKER**(위키데이터 Q182476 이 가리키는 실제 작품, 옛 이름은 별칭),
  `space-dandy` → **스페이스☆댄디**, `battlefleet-gothic-armada` → **Battlefleet Gothic: Armada 2**,
  `flo-period-tracker` → **MyFLO**, `hwmonitor` → **System Status: hw monitor**, `revolt` → **Stoat**.
- **장르 사전** — 18·19차 빌드의 미반영 번역 43쌍을 더했다(354개).
- **등대 랜딩** — 부제에 남아 있던 구 수치(`7,302종`)를 현재 규모(`13,686종`)로 고쳤다.
- **검증** — `sync_web_data.py` PASS(13,686건 · 아이콘·영문 13,686/13,686 · 사전 2,124건) ·
  `validate.py` PASS · `check_en_leaks.py --all` 0건.

## v3.48.1 — 도감 검색창 × 버튼 (2026-11-29)

도감 검색창에 한 글자만 쳐도 `검색 지우기` 텍스트 버튼이 입력칸과 나란히 flex 로 붙어
입력칸 폭을 거의 다 먹었고(390px 에서 입력칸 40px, 글자가 보이지 않음), 지운 뒤에도 버튼이 남아 있었다.

- **지우기를 입력칸 안쪽 우측의 22px × 로** — 감싸던 `<label>` 을 `<div>` 로 바꿔 버튼이 입력칸 폭을
  잡아먹지 않게 하고 `position: absolute; right: 5px` 로 얹었다. `aria-label`·`title` 은 `encmode.searchClear` 그대로.
- **브라우저 기본 지우기 아이콘 제거** — `input[type=search]` 의 `::-webkit-search-cancel-button` 을 숨겨
  × 하나만 남기고, 입력칸 우측 `padding` 을 32px 로 올려 글자가 × 와 겹치지 않게 했다.
- **숨김 동기화** — `enc-clear` 클릭 핸들러가 `hidden = true` 를 빠뜨려 지운 뒤에도 버튼이 남던 버그를 고쳤다.
  Esc 로도 검색어가 비워진다.
- **검색 문자열 캐시** — 13,686종을 키 입력마다 훑는 `haystack()` 결과를 `WeakMap` 에 담아 항목당 한 번만 만든다.
- 홈 검색·비교군 검색은 390px 에서도 입력칸 폭이 유지되어 레이아웃을 그대로 두었다.

## v3.48 — 3차 통합 병합 10,768종 (2026-11-29)

17차 추가 수집 1,200종(영화·애니·만화 730 · 게임·앱·AI 470)과 4·5·6차 심층 검수 790종을 합쳐
**9,568 → 10,768종**이 됐다(앱 1,344 · 게임 2,880 · AI 304 · 영화 1,973 · 애니 2,170 · 만화 2,097,
`verified` 2,487).

- **중복 0건 확인** — 신규 1,200종은 id · 정규화 이름 · 별칭 · 스토어 ID(Steam appid·Play 패키지·GitHub repo·Wikidata QID)
  로 기존 9,568종과 전수 대조한 뒤 아이콘 · 포스터 · 영문 오버레이와 함께 넣었다.
- **검수 790종** — 4차 미디어 150 · 5차 앱 156 · 5차 게임·AI 189 · 5차 미디어 150 · 6차 앱 145.
  출처 · 플래그 · 티어 · AI 검토를 반영하고 판정을 검증기 규칙으로 다시 계산해 `verified` 1,710 → **2,487**.
- **인계 정정** — `idrive` 의 원본 출처가 다른 앱(i-Drive, id937054894)을 가리켜 출처와 릴리스 이력을 바로잡았고,
  `focalboard` 는 README 의 유지보수 중단 선언과 마지막 릴리스(2024-06-13)를 반영해 `abandoned` 로 두었다.
  `maintenance_status=active` 인데 객관 축이 "12개월 넘게 업데이트 없음(−14)"으로 남아 있던 8종
  (`torchlight-infinite` · `blackbox-ai` 외 6종)은 최신 상태를 넣어 다시 계산했다.
- **미디어 독립 유지** — 미디어 `sources` 는 Wikidata(CC0)와 파로스 자체 기록만 두고, 검수 팀의 `cross_checks`
  같은 스키마 밖 항목은 넣지 않았다. 4·5차 미디어 검수의 충돌 24건은 값·해결 문장까지 영어로 옮겼다.
- **장르 사전** — 신규 번역 49쌍을 기존 키를 덮어쓰지 않고 더했다(311개).
- **검증** — `sync_web_data.py` PASS(10,768건 · 아이콘·영문 10,768/10,768) · `validate.py` PASS · `check_en_leaks.py --all` 0건.

## v3.46–v3.47 — 2차 통합 병합 9,568종 (2026-11-29)

16차 추가 수집 1,136종과 2·3·4차 심층 검수 1,071종을 합쳐 8,432 → **9,568종**(`verified` 1,710)이 됐다.
미디어 카드의 태그라인(형식·가격 한 줄)을 판정 문장과 분리해 유지했고(v3.46.1), `inkscape` 유지보수 교정에 맞춰
객관 축을 다시 계산했다(v3.47.1).

## v3.45 — 독립 리뷰 Phase 1+2 (2026-11-29)

독립 리뷰(제3자 실사용자 시각)가 짚은 **신뢰를 깎는 버그**와 **등대 첫인상의 모순**을 한 번에 고쳤다.

- **KO/EN 판정 일치** — 영어 화면에서 `Amie`·`Taiga` 가 한국어(거름)와 달리 조건부로 나오던 원인은 영문 오버레이가 `tiers` 배열을 통째로 바꿔 필터 상태(`status`)·근거 등급이 사라진 것이었다. `web/js/data.js` 의 병합을 **키(tier_id·id)별 병합 + 판정 입력은 원본에서 되돌리는 `restoreJudgment`** 로 바꿔, 영문은 문장만 가져오고 판정은 한국어 데이터로 계산한다. 표본 22종(자동 수집·검수 혼합)에서 KO/EN 점수·판정 불일치 0건.
- **검색 의도** — `"에버노트 대신 뭐 쓰지?"` 가 설명문의 '대신' 때문에 Firefox·뮬란을 1위로 올리던 문제를 고쳤다. 불용어(대신·뭐·instead of…)·조사를 떼고, 이름·별칭·키워드 일치를 설명문보다 크게 보며, 대안 질의는 **같은 비교군의 대안**을 판정 순으로 보여 준다(예: Evernote → Bear·Obsidian·Supernotes). 플레이스홀더도 실제 동작과 맞췄다.
- **EN 레이아웃** — 상단바를 3열 그리드로 바꿔 1,439px 이하에서는 모드 탭이 자기 줄에 놓이고, 넘치면 줄바꿈 대신 가로 스크롤한다(EN 라벨이 길어져 분야 바와 겹치던 문제). 390px 은 기존 4×2 격자 유지.
- **데이터 오기** — `Height` 로 잘못 적재된 키 측정 앱(`Hi Height`, 개발사 `军 戴`)을 제거했다(할 일·일정 비교군에 들어와 있던 오매칭, 7,303 → 7,302종).
- **버전 표기 통일** — 헤더·홈·방법론이 '기준 v0.9.0'(criteria.md) 하나를 가리키고, 스키마 0.4.0 은 툴팁·방법론에서 역할을 밝혀 표기한다. 방법론 모달에 **B3 미디어 작품성 축**(사용자 축을 비우고 수상·후보·교차 검증 폭으로 채점, 실효 배분 객관 50:작품성 50)을 넣었다.
- **등대 첫 화면** — 시적 톤은 유지하고, 제목 아래에 "검증한 명작 139종 / 7,302종 비교·도감"을 10초 안에 읽히는 부제와 **예시 목표 3개**를 넣었다.
- **항해 서약** — "돌아가도 좋습니다" 같은 방어적 문구를 걷어내고, 가치(무엇을 받는지)와 잠금 규칙(완료 또는 5초 광고 뒤 재추첨)을 담은 문장으로 다시 썼다. 체크 게이트와 '오늘의 목표 잠금' 정체성은 유지.
- **항해 일지** — 완료 이력(localStorage)을 랜딩과 목표 카드 아래에 항상 보여 준다(달성 수·완료 목록·빈 안내). 목표가 잠긴 동안에도 볼 수 있다.
- **등대 수록작 검수** — 등대 139종을 `verified` 로 승격하고 작품성 축을 '등대 검수' 값으로 다시 매겼다(`scripts/lighthouse_review.py` + `drafts/lighthouse/review-2026-11-29/`). Cuphead·Stardew Valley 는 Steam 상점 분류로 완결작 확인. 등대 판정 **추천 84 → 120 · 조건부 47 → 13 · 거름 8 → 6**(남은 것은 연재 중·확률형 뽑기·미완결). 목표 카드는 구매 판정 대신 **🏮 등대 검수작** 배지를 앞세우고, 조건이 붙는 작품은 `조건 확인`으로 안내한다.

## v3.44 — 14차 대량 적재 7,303종 (2026-11-29)

`movie +245 · anime +242 · manga +256 · game +213 · app +65 · ai +28 = +1,050종`을 더해 6,253종에서
**7,303종**(앱 998 · 게임 2,072 · AI 186 · 영화 1,196 · 애니 1,457 · 만화 1,394)이 됐다.
미디어 743종은 `media_ingest.py` v2.0 과 Wikidata(CC0)만으로 적재했고, 포스터는 위키백과 대표이미지 →
Wikidata P18/P154 → 공식 사이트 순서로 받아 320×320 WebP 로 정규화했다(신규 미디어 743종 전부 포스터 확보).
게임 213종은 Steam 실측이며, Steam 검색이 긴 정식 제목을 0건으로 돌려주는 경우를 위해 `bulk_ingest.py`
검색어를 단계적으로 넓히는 보완(상표기호 제거 → 구획 앞부분 → 에디션 수식어 제거)을 넣었다.
앱 65종은 App Store Search API 가 403 으로 막혀 Google Play 패키지로 적재했고, 유사명 앱이 섞이는 문제 때문에
패키지·개발자·제목을 확인한 공식 앱만 넣었다. AI 28종은 공개 GitHub 저장소 실측이다.
신규 게임 중 Steam 상점 분류가 `Single-player` 단독인 66종은 `feature_complete`(등급 A)로 면제했다.
사전은 대표작 18종(《줄루》·《쉘로우 그레이브》·《패터슨》·《오아시스》·《사도》·《실미도》·《키리쿠와 마녀》·
《뱀파이어에 관한 아주 특별한 다큐멘터리》·《데카당스》·《전뇌 코일》·《간츠: 오》·《해수의 아이》·NewPipe·
Kotatsu·Seal·AutoGPT·MetaGPT·HunyuanVideo)을 KO/EN 으로 직접 썼다(542종·관련작 444개).
장르는 새로 등장한 위키데이터 영문 라벨 165종을 `scripts/genre_ko.json` 으로 한국어 표기와 맞췄다.

## v43.1 — 영문 장르 번역 · 중복 3쌍 정리 · 게임 원작 출시일 교정 (2026-11-29)

첫 배포 뒤 남아 있던 정리 항목을 한 번에 처리했습니다.

- **장르 번역** — 영화·애니·만화 3,303종에 원시 위키데이터 영문 라벨(`school anime and manga`, `romance film` …)이 그대로 보이던 것을 224개 라벨 → 자연스러운 한국어 장르로 옮겼습니다(`school anime and manga` → `학원`, `romance film` → `로맨스`, `fantasy anime and manga` → `판타지`). 영문 화면은 장르 사전(`en.json → genres`)으로 같은 값을 영어로 보여줍니다. 게임의 Steam 카테고리 18개(`Action`, `Strategy` …)도 함께 번역했고 `RPG`·`FPS`·`SF`·`MMORPG` 같은 관용 약어는 그대로 뒀습니다. 검증기는 미디어 항목에 영문 장르 라벨이 다시 들어오면 배포 전에 차단합니다.
- **중복 3쌍 정리** — 6,256종 → **6,253종**. ⑴ 《문라이트》는 Wikidata 근거·수상 9건·위키백과 60개 언어 문서가 있는 레코드를 `moonlight-2016` 으로 남기고(상영시간 111분으로 정정) 자체 기록뿐이던 쌍둥이를 지웠습니다. ⑵ 《푸른 상자》는 완결일(2026-07-13)·28권이 맞는 `blue-box-manga`, ⑶ 《니세코이》는 애니 항목의 관련작이 가리키는 `nisekoi` 를 남기고 연재 시작(2011-11-07)·종료(2016-08-01)·25권을 합쳤습니다. 관련작 연결(444개)과 아이콘·포스터 장부도 함께 정리했습니다.
- **게임 원작 출시일 교정** — Steam 상점 등록일이 원작 출시일로 들어가 있던 **38종**을 바로잡았습니다. `Counter-Strike 2` 2012 → 2023-09-27, `Battlefield 3/4/1` 2020 → 2011/2013/2016, `Mass Effect 2` 2023 → 2010-01-26, 2020년 EA 게임의 Steam 복귀일, `The Sims 3`, `SimCity 4`, `Alpha Centauri`, `Resident Evil 4`, `Grand Theft Auto V`, `Quake`(2007년 Steam 등록일 → 1996) 등입니다. 근거는 Wikidata P577 · 위키백과 인포박스이고 항목마다 출처를 남겼으며, 스토어 출처에는 `Steam 등록 2020-06-11(원작 출시 2011-10-25)` 처럼 둘을 함께 적었습니다. 객관 축의 '출시 N년'과 그에 따른 점수·신호도 다시 계산했습니다(객관 점수 5종 변경, 판정 변경 0).
- **문서·검증 정합** — `Clash of Clans`·`붕괴: 스타레일`의 `data_quality.limitations` 가 v42.1 출처 교체 뒤에도 커뮤니티 자료만 쓴 것처럼 남아 있던 문장을 공식 문서 근거로 고쳤습니다. 참조되지 않던 아이콘 3장(`macross-frontier-2`, `postal`, `the-mummy-2`)을 지웠고, `vision.md` 수치와 `criteria.md` 머리말 판본(v0.8.0)을 맞췄습니다. 검증기 금지 호스트에 `myanimelist.net` 을 더했습니다.
- **공개 저장소 spec 정리** — 옛 스크래핑 구현(AniList GraphQL · Letterboxd JSON-LD)이 들어 있던 `spec/tools/` 를 공개 저장소에서 제거하고, `spec/` 은 현행 `vision.md`·`criteria.md`·`plan.md`·`pilot-test.md` 로 교체했습니다.
- **검증** — `sync_web_data.py` PASS(6,253건 · 계층 6/70/101 · 아이콘·영문 6,253/6,253 · web 사본 일치) · `check_en_leaks.py --all` 0건 · 스모크 9종 597검사 PASS.

## v43 — 자체 표지 1,664장을 실제 포스터로 교체 (2026-11-29)

영화·애니·만화 3,306종 가운데 파로스가 직접 그리던 생성 표지(청록·남보라·자주 바탕 + 동심원 +
`PHAROS`/`파로스 기록`) **1,664장**을 실제 포스터·대표 이미지로 바꿨다. 나머지 1,642장은 이미
실제 포스터였고 손대지 않았다.

- **수집 순서** — ① 작품 Wikidata QID 와 연결된 한국어/영어/일본어 위키백과 문서의 대표 이미지
  (`pageimages`, `pilicense=any` — 인포박스 포스터는 대개 비자유라 기본값 `free` 로는 나오지 않는다)
  ② Wikidata `P18`(대표 이미지) → `P154`(공식 로고) ③ 공식 사이트 `og:image`. AniList·Letterboxd·
  MyAnimeList·불법 스캔/스트리밍 사이트는 쓰지 않았다.
- **결과** — 위키백과 대표 이미지 1,633 · 공식 사이트 4 · **자체 표지 27**(1.6%). 남은 27종은 위키백과
  문서에 대표 이미지가 아예 없거나 80px 미만 로고뿐인 1970~90년대 애니(겐지 이야기 천년기,
  톤데부링, 마하 고고고, 쌍둥이 대소동 등)와 일부 구작 영화다.
- **고르는 규칙** — 같은 작품 문서인지(검색으로 찾은 문서는 위키베이스 항목 = QID) 확인하고, 파일명·
  비율로 포스터다운지 점수를 매긴다(`poster`·`cover`·`표지` 가점, `photo`·`screenshot`·`logo`·`statue` 감점,
  세로 포스터 가점). 한국어판이 배우 사진·지도·조형물 같은 대표 이미지를 쓰면 영어·일본어판 포스터를 고른다.
- **규격** — 320×320 정사각 WebP(q88). 세로 포스터는 위쪽 35% 지점에서 정사각으로 잘라 그림·제목을
  살리고(아래 크레딧만 덜어낸다), 가로로 긴 로고는 흐린 배경 위에 fit 해 문자를 자르지 않는다.
  출처는 `assets/icons/media-posters.json` 에 id 별 문서·파일·URL·원본 크기로 남겼다(장부는 공개 배포본에서 제외 — Caddy 404).
- **파이프라인** — `scripts/media_posters.py` 신설. `media_ingest.py` 가 새 작품을 기록할 때 같은 순서로
  포스터를 자동 수집하고(못 구하면 자체 표지), 배치 스크립트도 같은 모듈을 부른다.
- **검증** — `sync_web_data.py`·`schema/validate.py` PASS(아이콘 6,256/6,256) · `check_en_leaks.py --all` 0건 ·
  스모크 8종 477항목(v22 69 · v23 61 · v26 20 · v28 101 · v30 41 · v31 69 · v35 40 · v38 76) 전부 통과 ·
  깨진 이미지 0 · 라이브 도감 스크린샷 `live/live-v43-posters-desktop.png`·`live-v43-posters-mobile.png`.

## v42 — 13차 대량 적재: 5,301 → 6,256종 (+955) (2026-11-29)

영화 +212 · 애니 +210 · 만화 +202 · 게임 +246 · 앱 +60 · AI +25. 계층은 6도메인 · 70대분류 · 101비교군 그대로이고
기존 5,301종은 전 필드 비교로 변경 0건이다(`repo-pharos` 기준선 대조 — 데이터·영문 오버레이 모두).

- **미디어 624종은 Wikidata(CC0) 전용** — `media_ingest.py` v2.0 에 새 후보 풀(`pool13.py`, sitelinks 구간별 질의)로
  영화 212 · 애니 210 · 만화 202종을 넣었다. AniList·Letterboxd 호출 0건, 확인된 QID 만 적재했고
  표지는 `generate_icons.py` 가 그린 320×320 WebP 624장이다. 영문 제목이 비어 있던 영화 53종은
  공식 영문 제목을 스펙에 적어 채웠다(숫자만 남은 id 0건).
- **게임 246종은 Steam 실측** — SteamSpy 상위 후보에서 고른 281종 중 246종이 적재됐고(중복·검색 미확정 35종 제외),
  `PHAROS_STEAM_PACE=0.8` 로 `429` 없이 완료했다. Steam 상점 분류를 123건 확인해 **싱글플레이 전용 66종을
  `feature_complete`(근거 등급 A)로 면제**했고, 신규 게임 판정은 거름 124 → 58로 줄었다.
- **앱 60종 · AI 25종** — 앱은 App Store 검색과 Google Play 패키지 사실만 사용(Viki·Emby·Total Commander·MEGA·
  Webull·Venmo·Taobao·Hoopla 등). iTunes 가 시간당 한도에 걸린 뒤에는 Play 패키지로 확정되는 것만 넣었다.
  AI 는 GitHub 저장소 실측(LLaMA-Factory·SGLang·LiteLLM·MLX·LlamaIndex·Qdrant·Milvus·Langfuse·SillyTavern 등).
- **사전 16종 직접 작성** — 《가여운 것들》·《컨버세이션》·《대탈주》·《카비리아의 밤》·《칼리가리 박사의 밀실》·
  《어 퓨 굿 맨》·Blame!·《고지라 S.P》·《종말 트레인은 어디로 향하나?》·《Saint Young Men》·《Hirayasumi》·
  《바닷마을 다이어리》·《Stray》·《Vampyr》·《DARK SOULS II》·《Moovit》 (KO/EN 개요·제원·특징·관련작).
  이번 배치가 자동 조립한 사전 블록 304종은 지워 품질을 지켰다 — 사전 259 → 274종, 관련작 444개.
- **중복 정리** — 《POSTAL》(1997)이 Steam 검색에서 《POSTAL 2》로 확정돼 스토어 ID 가 겹친 1건,
  기존 《마크로스 프론티어》와 같은 작품이 접미사로 한 번 더 들어온 1건을 적재 후 제거했다.
- **검증** — `validate.py` PASS(6,256건 · 아이콘 6,256 · 영문 6,256 · 사전 274 · 등대 139종/271퀘스트) ·
  `check_en_leaks.py --all` 0건 · 스모크 9종 PASS(v21 120 · v22 69 · v23 61 · v26 20 · v28 101 · v30 41 · v31 69 · v35 40 · v38 76).

## v41 — 12차 대량 적재: 4,436 → 5,301종 (+865) (2026-11-29)

영화 +171 · 애니 +203 · 만화 +199 · 게임 +201 · 앱 +60 · AI +31. 계층은 6도메인 · 70대분류 · 101비교군 그대로이고
기존 4,436종은 전 필드 비교로 변경 0건이다(`repo-pharos` 기준선 대조).

- **미디어 571종은 Wikidata(CC0) 전용** — `media_ingest.py` v2.0 스펙을 풀 인덱스로 조립했다(영화 172 · 애니 205 · 만화 199 후보).
  AniList·Letterboxd 호출은 0건이고, 확인된 QID 만 적재했다. 같은 작품 중복 2건(같은 QID)과 기존 《던커크》와 겹친 1건은
  적재 후 중복 검사에서 걸러 냈다. 표지는 `generate_icons.py` 가 그린 320×320 WebP(574장)다.
- **id 정리** — 한국어 제목에서 slug 를 만들 수 없던 17종(`2`·`007`·`4-0` …)을 읽을 수 있는 id 로 바꾸고
  (`madagascar-2`·`the-world-is-not-enough`·`live-free-or-die-hard` …), 영문 이름이 비어 있던 72종에 영문 제목을 채웠다.
- **게임 201종은 Steam 실측** — SteamSpy 상위 후보에서 고른 190종 + 보충 2차분. `PHAROS_STEAM_PACE=0.8` 로 `429` 없이 완료했고,
  같은 앱이 이미 있는 40여 종은 중복 가드가 수집 전에 걸렀다. 완결작 면제는 11차 규칙 그대로다.
- **앱 60종** — App Store 검색과 Google Play 패키지 사실만 사용(Google Calendar·Dropbox·1Password·Strava·PayPal·Uber·
  Wavve·Coupang·Karrot 등). iTunes 검색이 시간당 한도에 걸린 뒤에는 Play 패키지로 확정되는 것만 넣었다.
- **AI 31종** — GitHub 저장소 실측(LibreChat·OpenHands·Aider·vLLM·llama.cpp·ComfyUI Manager·Whisper·Demucs 등). 라이선스·스타·최근 푸시가 근거다.
- **사전 16종 직접 작성** — 《스타워즈: 깨어난 포스》·《쥬라기 월드》·《크리스마스 악몽》·《옛날 옛적 서부에서》·《노예 12년》·
  《메이의 새빨간 비밀》·《리코리스 리코일》·《알프스 소녀 하이디》·《빨강머리 앤》·《팬티 앤드 스타킹》·《케로로 중사》·
  《일하는 세포》·《호리 양과 미야무라 군》·《신부 이야기》·Doki Doki Literature Club!·The Stanley Parable (KO/EN 개요·제원·특징·관련작).
  엔진이 자동 조립한 사전 블록 258종은 지워 품질을 지켰다 — 사전 243 → 259종, 관련작 429개.
- **스모크 v35 기준 조정** — 항목이 5,000을 넘어 가장 큰 영문 비교군 청크가 1.47MB 가 됐다. 지연 로딩 단위라 첫 화면 로드와 무관하므로
  상한을 1MB → 2MB 로 올렸다(첫 화면 core+index 비율·청크 구성 검사는 그대로).
- **검증** — `validate.py` PASS(5,301건 · 아이콘 5,301 · 영문 5,301 · 사전 259 · 등대 139종/271퀘스트) ·
  `check_en_leaks.py --all` 0건 · 스모크 9종 PASS(v21 120 · v22 69 · v23 61 · v26 20 · v28 101 · v30 41 · v31 69 · v35 40 · v38 76).

## v40 — 도감 포스터 그리드 & 전체 UI 밀도 정돈 (2026-11-28)

도감이 '사전을 옮겨 적은 목록'처럼 보이던 것을 **표지(포스터)와 제목이 먼저 보이는 카드 그리드**로 바꿨다.
이미 도감에 들어온 화면에서 항목마다 `📖 사전` 꼬리표와 한 줄 개요를 다시 붙이는 건 정보가 아니라 잡음이라는 판단이다.
데이터는 한 건도 바뀌지 않았다(4,436종 · 사전 243종 · 비교군 101 · 등대 139종/271목표).

- **카드에 남긴 것 4가지** — ① 정사각 포스터(1:1, 카드 폭 전체를 차지하는 주인공) ② 제목(두 줄까지 자름)
  ③ 보조 한 줄(장르 1~2개, 없으면 출시연도) ④ 완결된 작품에만 포스터 좌상단의 아주 작은 `완결` 칩.
  **뺀 것** — `📖 사전` 배지, 한 줄 개요, 제작사·출시연도·대분류 텍스트 줄, 장르 태그 줄(보조 한 줄로 합침).
  포스터가 없거나 깨진 항목은 이름 첫 글자 배지가 그 자리를 지킨다(레이아웃이 흔들리지 않는다).
- **고밀도 그리드** — `repeat(auto-fill, minmax(168px, 1fr))` 로 1280px 화면에서 **6열**, 900px 4열,
  390px 모바일은 **3열 고정**(`repeat(3, minmax(0, 1fr))`). 390×844 첫 화면에 카드 **9장**이 들어온다(이전 1열 3장).
- **머리말·필터 정돈** — 도감 히어로는 `ENCYCLOPEDIA · 도감` + 제목 + 한 줄 메타(4,436종 · 사전 243종 · 비교군 101 ·
  마지막 수록일)로 줄이고 긴 설명 문단을 없앴다. 검색 · 정렬 · 필터 3종(사전 수록만 · 완결작 · 무료로 시작) · 개수는
  한 줄 툴바에 모으고(모바일 2줄), 도감에서는 히어로와 겹치는 경로 줄(`.crumb-bar`)을 감춘다.
  `사전 수록만`은 필터 옵션으로만 남고 카드 꼬리표로는 붙지 않는다.
- **장르 · 비교군 2단 칩 바** — 분야를 고르면 그 분야의 대분류(장르) 칩이, 대분류를 고르면 그 안의 비교군 칩이 이어져
  한 번 더 좁힐 수 있다(전체 · 장르 n · 비교군 n). 선택은 URL `&category=` · `&arena=` 로 남아 공유·새로고침에도 유지된다.
- **상단 밀도** — 헤더 세로 여백·모드 바·분야 바 패딩을 줄여 콘텐츠가 먼저 보이게 했다(브랜드 룬은 46px 그대로).
  모바일 헤더는 2줄(브랜드 + `KO/EN` / 보관함·방법론·미세조정·테마)로 접고, 데이터 칩과 분야별 수치는 모바일에서 감춘다 —
  덕분에 분야 바가 2줄에서 1줄이 됐다. 추천 모드 카드 여백과 상세 모달 상단 배지 줄(작게·조용하게, 아이콘과 윗선 정렬)도 다듬었다.
- **i18n** — `encmode.badge.complete` · `genreAll` · `genreAria` · `arenaAria` · `titleShort` 를 KO/EN 으로 추가.
- **검증** — `validate.py` PASS(4,436건) · `check_en_leaks.py --all` 0건 · 스모크 9종 PASS
  (v21 120 · v22 69 · v23 61 · v26 20 · v28 101 · v30 41 · v31 69 · v35 40 · **v38 76**).
  v38 은 카드에 꼬리표·개요가 없음, 포스터 150px 이상 정사각, 데스크톱 5열 이상, 390px 3열·첫 화면 9장,
  장르 칩 → 비교군 칩 2단 좁히기를 새로 확인한다.

## v39 — 11차 대량 적재: 3,661 → 4,436종 (+776) (2026-11-28)

영화 +158 · 애니 +157 · 만화 +152 · 게임 +211 · 앱 +75 · AI +22. 계층은 6도메인 · 70대분류 · 101비교군 그대로이고
기존 3,661종은 전 필드 비교로 변경 0건이다.

- **미디어 467종은 Wikidata(CC0)만 쓴다** — AniList·Letterboxd 점수·링크·수집 코드는 여전히 0건이다. 후보는 위키백과
  언어판 문서 수 순으로 받아 풀을 만들고(영화 175 · 애니 984 · 만화 362), 고른 작품의 QID 를 미리 확정해 적재했다.
  표지는 Wikidata P18 이 거의 없어 파로스가 그린 표지(320×320 WebP)를 쓴다 — 남의 이미지를 가져오지 않는다.
- **media_ingest v2.0 보수 4건** — 객관 축을 새 사실에서 재계산(전에는 틀 항목의 점수를 물려받았다), 영화는 개봉 시점
  완결 처리, 만화 접근 경로 print+web, 연 단위 날짜는 날짜 필드에 쓰지 않음.
- **게임 완결작 면제** — Steam 상점 분류 592종 확인, Single-player 단독 391종을 근거(등급 A)로 `feature_complete` 처리
  (신규 게임 거름 105 → 41).
- **사전 17종 직접 작성** — 《백설 공주》·《밤비》·《석양의 무법자》·《브이 포 벤데타》·《콰이강의 다리》·《소녀혁명 우테나》·
  《나디아》·《미래소년 코난》·《천사의 알》·《울프스 레인》·《러브히나》·《츠바사》·《사자에상》·《여기는 잘나가는 파출소》·
  《테르마이 로마이》·Recettear·Moonlighter (KO/EN 개요·제원·특징·관련작). 자동 조립 사전 블록은 지웠다.
- **검증** — `validate.py` PASS(4,436건 · 아이콘 4,436/4,436 · 영문 4,436/4,436 · 사전 243/398 · 등대 139/271) ·
  `check_en_leaks --all` 0건 · 스모크 9종 전부 PASS.

## v38 — 상단 3축 모드: 🚨 등대 · 🧭 추천 · 📖 도감 (2026-11-28)

상단의 8개 탭(등대 · 전체 탐색 · 앱 · 게임 · AI 도구 · 영화 · 애니 · 만화)을 **3개의 굵직한 모드**로 다시 묶고,
분야(전체 · 앱 · 게임 · AI 도구 · 영화 · 애니 · 만화)는 그 아래 **2차 분야 바**(`#domainFilter`)로 내렸다.
데이터는 한 건도 바뀌지 않았다(3,661종 · 사전 226종/관련작 361개 · 등대 139종/271목표).

- **🚨 등대** — 첫 화면이자 메인 기능. 항해 서약 → 분야 → 조건 → 목표 하나 잠금의 흐름은 그대로다.
- **🧭 추천** — 기존 4단 탐색(도메인 → 대분류 → 비교군 → 항목)이 통째로 이 모드에 들어왔다.
  분야를 고르면 그 분야의 장르(비교군)별 추천 타일이, 비교군을 열면 점수 높은 순 목록·판정·'내 기준 미세조정'·
  2~3개 나란히 비교가 그대로 동작한다. 분야를 고르지 않은 첫 화면은 101개 비교군의 장르별 추천이다.
  2차 분야 바는 이 화면들을 오가는 길잡이이고, 홈 안에 따로 있던 도메인 칩은 그 바와 겹쳐 없앴다.
- **📖 도감** — 점수로 줄을 세우지 않고 3,661종을 사전처럼 찾아보는 전용 모드(`?mode=encyclopedia`).
  분야 필터 · 제목/제작사/장르/키워드 검색 · 정렬 4종(사전 등재 우선 기본 · 이름순 · 최신 출시순 · 인기·규모순) ·
  필터 3종(사전 수록만 · 완결작 · 무료로 시작)을 두고, 카드에는 **아이콘 · 제목 · 제작 · 출시연도 · 장르 · 한 줄 개요 ·
  `📖 사전` 배지**만 실었다(가중 점수·거름/조건부 판정·비교 체크박스 없음). 120장씩 그리고 '더 보기'로 이어 붙인다.
  → v40 에서 이 카드는 **포스터 · 제목 · 보조 한 줄**만 남기고 다시 짰다(아래 v40 참고).
  카드를 열면 상세 모달이 **사전 → 사실 → 출처 → 판정 → 의견 → 티어/축 → 대체제 → 과금 → 업데이트** 순서로 펼쳐져
  사전 정보가 먼저 보이고, 목록은 그대로 남는다(모드를 옮기지 않는다).
- **도감용 인덱스 필드** — 경량 인덱스(`data/search-index.json`)에 `release_date` · `enc`(사전 등재) ·
  `free`(무료/프리미엄 티어 보유) · `scale`(가장 큰 표본 수)를 더했다. 모두 이미 수집된 사실에서만 계산하며
  (`schema/validate.py` 의 `build_search_index`), 화면은 비교군 파일을 받지 않고 이 네 값으로 정렬·필터한다.
- **URL 호환** — `?domain=game` · `?domain=anime` · `?domain=media` · `?arena=…` · `?item=…` · `?view=lighthouse` ·
  `?domain=catalog` 는 예전 그대로 해당 모드(추천/등대)로 매핑된다. 도감은 `?mode=encyclopedia` 에
  `&domain=` · `&q=` · `&sort=` · `&filter=` 를 붙여 공유할 수 있다.
- **검증** — `validate.py` PASS · `check_en_leaks.py --all` 0건 · 스모크 v21 120/120 · v22 69/69 · v23 61/61 ·
  v26 20/20 · v28 101/101 · v30 41/41 · v31 69/69 · v35 40/40 · **신규 v38 66/66**(로컬·라이브 동일).
  v38 은 모드 3개·2차 분야 바·도감 정렬/필터/검색/더 보기·도감 상세 순서·호환 URL·KO/EN 한글 0건·390px 를 확인한다.

## v37 — 미디어 독립: 외부 평점 없는 3축 (2026-11-28)

영화 410 · 애니 645 · 만화 587 = 1,642종에서 **외부 평점 서비스(점수·유저 수·출처 URL)를 0건으로 걷어냈다**
(기준표 v0.8.0). 화면에서 달라진 것:

- **축 카드 3장은 그대로** — 사용자 축은 `—` · ⚪로 비고, 그 자리에 "외부 사용자 평점을 수집하지 않는다 —
  판정은 객관 축과 파로스 작품성 축으로 한다"는 문장이 붙는다(`axes.mediaNote`). 객관 축(완결성·접근 경로·작품 수명)과
  **작품성 축**(수상·수상 후보·위키백과 언어판 문서 수)이 판정을 나눠 맡는다.
- **리뷰 섹션(07)은 미디어에서 사라진다** — `review_snapshot` 이 없으면 섹션 자체를 그리지 않는다(빈 표를 만들지 않는다).
- **1:1 비교 표** — 미디어만 비교할 때는 '누적 별점·평점'·'최근 리뷰' 줄을 빼고, 사용자 평가 축은 ⚪로 보인다.
- **출처 칩** — Wikidata 항목(`Q…`) 또는 파로스 자체 기록으로 연결된다. `PLATFORM_LABEL` 에서 외부 평점 서비스 이름을 지웠다.
- **산정 메모** — `axes.objective.summary`(사실 계산)와 `axes.ai_review.summary`(작품성 구성)가 그대로 보이고,
  섹션 05 아래에 작품성 기록이 자동값이라는 안내가 붙는다(`axes.mediaCraftNote`).

검증: `schema/validate.py` `[7-2]` 가 미디어 항목의 `review_snapshot`·사용자 축 점수·비허용 출처 호스트·금지 문자열을
차단하고, `scripts/smoke_v31_split_media.py` 69항목이 상세·비교·EN 화면에서 그 흔적이 0건임을 확인한다.

## v36 — 자바스크립트 모듈 분리 · 저장소 대청소 (2026-11-28)

3,904줄 단일 `js/app.js` 를 역할별 ES 모듈로 나눴습니다. **화면과 동작은 그대로**이고, 다음 확장이
파일 크기 때문에 막히지 않게 하는 바닥 공사입니다. 데이터 3,661종·사전 226종·등대 139종/271목표는 한 건도 바뀌지 않았습니다.

| 파일 | 역할 |
| :--- | :--- |
| `js/app.js` | 엔트리 — 초기화·라우팅(URL 딥링크)·미세조정 드로어·방법론 모달·보관함·공유·이벤트·오류 UI (`init()` 호출) |
| `js/state.js` | 공유 상태·`localStorage`·테마·언어·가중치 프리셋·공용 포매터(`$`·`esc`·`iconHtml` …) |
| `js/catalog.js` | 상단 탭·경로, 홈(전체 탐색)·도메인·대분류·비교군 목록, 카드, 비교 바·비교 표 |
| `js/detail.js` | 상세 모달 — 판정 요약·사실·의견·축별 점수·사전(제원표·관련작)·과금·업데이트·근거 |
| `js/lighthouse.js` | 등대 — 랜딩·항해 서약·분야·조건 위저드·결과 카드·잠금·리롤(1분 쿨타임) |
| `js/encyclopedia.js` | 도감(v40) — 4,436종 포스터 그리드·검색·정렬 4종·필터 3종·장르/비교군 2단 칩·'더 보기'(120장씩) |

- 분리 직후 회귀 1건을 잡았습니다 — 원본 마지막 줄 `init();` 가 청크에 함께 실려 **초기화가 두 번 실행**되고,
  `bindEvents` 가 2중 등록되어 ‘내 기준 미세조정’ 드로어가 열리자마자 닫히던 문제입니다. 중복 호출을 제거해
  v35 와 같은 동작으로 되돌린 뒤 8종 스모크를 로컬·라이브에서 다시 전부 통과시켰습니다.
- `index.html` 은 지금처럼 `js/app.js` 하나만 부르고, 나머지는 그 안에서 import 합니다. 데이터 경로·`data.js`·`engine.js`·
  `i18n.js` 계약은 그대로입니다.
- **저장소 정리** — `scripts/archive/` 에 구형 `live_check*` 14개·`smoke_v12`~`v20` 9개·일회성 캡처 5개를 옮기고
  `scripts/README.md` 를 현행 파이프라인(운영 스크립트 + 스모크 8종) 기준으로 다시 썼습니다.
  구형 `web/tests/verify_ui.py` 는 삭제했고, 완료된 배치의 API 캐시(`drafts/*/cache/`)와 지난 버전 라이브 캡처를 정리했습니다.
- **검증** — `validate.py` PASS(3,661종 · 계층 6/70/101 · 등대 139종/271 · 사전 226건/관련작 361) ·
  `check_en_leaks.py --all` 0건 · `smoke_v21` 120/120 · `v22` 69/69 · `v23` 61/61 · `v26` 20/20 · `v28` 101/101 ·
  `v30` 41/41 · `v31` 67/67 · `v35` 40/40 (로컬·라이브 동일).

## v35 — 영문 번들 분할·지연 로딩 (2026-11-28)

첫 화면 로딩을 데이터 크기에서 떼어냈습니다. 영문 번들이 32.33MB 한 파일이라 영어 모드 첫 화면이 그 전부를 받던 것을, 공통부·항목 요약·비교군 청크로 나눠 필요한 것만 받게 했습니다. 3,661종·사전 226종·등대 139종/271목표는 한 건도 바뀌지 않았습니다.

- **분할 구조** — 원본은 계속 `projects/pharos/data/en.json` 하나(수집·백필 스크립트가 여기에 쓴다). `sync_web_data.py` 가 배포용 사본만 `data/en/core.json`(53.7KB) · `data/en/index.json`(1.17MB) · `data/en/{domain}/{arena}.json` 101개(중앙 164KB · 최대 773KB) · `manifest.json`(파일별 sha256·건수)으로 만든다. 구 단일 사본 `data/en.json` 은 없앴다.
- **첫 화면** — 영어 모드 초기 JSON **37.62MB → 4.45MB (88.2%↓, gzip 2.55MB → 0.93MB)**. 영문 항목 텍스트는 비교군을 열 때 그 청크 하나만 추가로 받는다.
- **앱** — `data.js` 가 `loadCore` 에서 core·index 만 받아 카탈로그 라벨·검색·홈 타일을 그리고, `createArenaStore` 가 비교군 파일과 그 영문 청크를 병렬로 받아 항목별 오버레이를 합친다(청크가 없거나 실패하면 한국어로 폴백). 관련작 이동·`?item=` 딥링크도 그 비교군 청크를 새로 받아 연다.
- **검색 인덱스 경량화** — 들여쓰기 없는 압축 JSON으로 쓰고, 홈 갭 리포트에서만 쓰는 `drivers`·`store_stars` 를 gap 15건에만 실어 **4.92MB → 2.85MB (42.2%↓, gzip 631KB → 550KB)**. `content_hash`·검색 결과는 그대로다. 첫 화면 통합 검색이 전 도메인을 즉시 훑어야 해서 인덱스는 도메인별로 쪼개지 않았다.
- **검증** — `validate.py` [10-0] 이 원본에서 분할을 다시 만들어 `data/en/` 의 해시·건수·항목 집합을 비교하고 변조·누락 음성 테스트 2종을 돈다. `validate.py` PASS(3,661종 · 영문 3,661/3,661 · 사전 226건/관련작 361개 · 등대 139종/271퀘스트) · `check_en_leaks.py --all` 0건 · 스모크 `smoke_v21` 120/120 · `v22` 69/69 · `v23` 61/61 · `v26` 20/20 · `v28` 101/101 · `v30` 41/41 · `v31` 67/67 · 신규 `smoke_v35` 40/40 (로컬·라이브). 커밋 `3b48467`.

## v34 — 10차 대량 적재: 3,026 → 3,661종 (2026-11-28)

**+635종**을 더해 **3,661종**이 됐습니다. 게임·애니·만화에 집중한 배치이고, 기존 3,026종의 필드는 한 건도 바뀌지 않았습니다(항목 단위·영문 번들 비교로 확인).

- **도메인별 순증** — 게임 +210(991 → 1,201) · 애니 +223(422 → 645) · 만화 +202(385 → 587). 영화·앱·AI는 이번 배치에서 늘리지 않았습니다.
- **애니 223종** — AniList 인기·평점 상위 풀(애니 678후보)에서 이미 적재된 id를 뺀 뒤 **id를 먼저 확정**하고 그 id로 적재했습니다. 7개 장르 비교군에 `arena`를 명시 배정(액션 42 · 드라마 38 · 판타지 31 · 극장 33 · SF·메카 25 · 일상 25 · 스포츠·음악 29). 포스터는 320×320 WebP.
- **만화 202종** — 같은 방식(만화 813후보). 액션 40 · SF·공포 35 · 판타지 32 · 로맨스 32 · 드라마 30 · 스포츠 22 · 일상 11. 한국 웹툰(《더 복서》·《역대급 영지 설계사》·《나노 마신》·《수평선》·《약한영웅》 등)과 일본 만화 원작을 함께 넣었습니다.
- **게임 210종** — Steam(이름→AppID·한국어/영어 appdetails·상점 평가·ISteamNews·SteamSpy)과 Google Play(JSON-LD)로 수집했습니다. 35개 비교군에 고르게 배분했고, Steam이 IP 기준 요청 제한(429)에 걸려 요청 간격을 두고 청크로 나눠 재시도했습니다. 스토어에서 내려간 작품(Forza Horizon 4·DiRT 4·NBA 2K24·EA SPORTS FC 24·WWE 2K23 등)은 넣지 않았습니다.
- **완결형 패키지 게임 면제** — 신규 게임 129종이 "12개월 새 소식 없음"만으로 거름이 되던 것을, Steam 상점 분류가 Single-player 단독인 작품(등급 A)과 본편이 완결된 1회 구매작(온라인은 별도·선택 모드, 등급 B)에 `maintenance_status=feature_complete`를 적용해 조건부로 올렸습니다. 신규 게임 210종 판정은 **추천 33 · 조건부 167 · 거름 10**입니다(남은 거름은 격투·파티 협동 중심이거나 점수가 낮은 작품).
- **사전(encyclopedia)** — 대표작 **18종**을 KO/EN으로 직접 써서 사전 208 → **226종 · 관련작 361개**가 됐습니다 (《체인소 맨: 레제 편》·《암살교실》·《청춘 돼지는 꿈꾸는 소녀의 꿈을 꾸지 않는다》·《서머타임 레인더링》·《도로헤도로》·《더 복서》·《역대급 영지 설계사》·《나노 마신》·《수평선》·《고고한 사람》·Wolfenstein: The New Order·Darksiders·Watch Dogs·F.E.A.R.·Persona 5 Strikers·DRAGON QUEST BUILDERS 2·《샹그리라 프론티어》·《가치아쿠타》). 나머지 신규분은 자동 조립 사전 블록을 넣지 않고 기본 제원 폴백 뷰를 씁니다.
- **중복·이름 가드** — id · AniList id · Steam AppID · Play 패키지 · 정규화 이름 기준 중복 0건. 같은 작품이 다른 매체에 이미 있는 경우 `(애니메이션)`·`(만화)` 접미사로 구분했습니다(49건). 접미사 앞 이중 공백 87건도 정리했습니다.
- **검증** — `validate.py` PASS(3,661종 · 계층 6/70/101 · 아이콘 3,661/3,661 · 영문 3,661/3,661 · 사전 226건/관련작 361개 · 등대 139종/271퀘스트) · `check_en_leaks.py --all` 한글 0경로 · 스모크 `smoke_v21` 120/120 · `smoke_v22` 69/69 · `smoke_v23` 61/61 · `smoke_v26` 20/20 · `smoke_v28` 101/101 · `smoke_v30` 41/41 · `smoke_v31` 67/67 (로컬·라이브).

## v33 — 9차 대량 적재: 2,439 → 3,026종 (2026-11-28)

**+587종**을 더해 **3,026종**이 됐습니다. 이번 배치의 600개 신규 항목은 모두 같은 검증기·같은 판정 계산을 통과했고, 기존 2,439종의 필드는 한 건도 바뀌지 않았습니다(항목 단위 비교로 확인).

- **도메인별 순증** — 영화 +141(269 → 410) · 애니 +160(262 → 422) · 만화 +128(257 → 385) · 게임 +99(892 → 991) · 앱 +43(695 → 738) · AI +16(64 → 80).
- **작품 3도메인** — AniList GraphQL(평균 점수·채점 분포·상태·화수/권수·스튜디오/작가)과 Letterboxd JSON-LD(평점·평가 수·감독·장르·개봉일·포스터)만으로 430종(영화 141 · 애니 161 · 만화 128)을 채웠습니다. 포스터는 320×320 WebP 정사각 아이콘으로 만들어 카드에 붙였습니다.
- **비교군 배정은 사람이 정했습니다** — 장르 태그만 따르면 작품이 다른 비교군으로 가는 문제가 있어, 스펙의 `arena`를 우선하는 규칙(`media_ingest.py` v1.3)으로 430종의 자리를 하나씩 지정했습니다. 결과는 영화 7비교군 18~26종 · 애니 7비교군 17~28종 · 만화 7비교군 11~22종입니다.
- **게임·앱·AI 170종** — Steam(이름→AppID·한국어/영어 appdetails·상점 평가·ISteamNews·SteamSpy), App Store, Google Play(JSON-LD), GitHub 저장소로 수집했습니다. Steam은 IP 기준 요청 제한(429)에 걸려 요청 간격을 두고 재시도했고, 스토어에서 내려간 작품(Project CARS 2·3, F1 23, Vampire: The Masquerade - Bloodlines 등)은 넣지 않았습니다.
- **사전(encyclopedia)** — 이번 배치에서 **20종**을 새로 수록해 사전 188 → **208종 · 관련작 310개**가 됐습니다 (《매드맥스 2》·《스피드》·《제3의 사나이》·《페르소나》·《가라, 보고 와라》·《뮬란》·《알라딘》·《해리가 샐리를 만났을 때》·《죠죠의 기묘한 모험: 스타더스트 크루세이더즈》·《불멸을 사는 자에게》·《NHK에 어서오세요!》·《헤이케 이야기》·《책벌레의 하극상》·《자토이치》·《골고 13》·《이누야시키》·《핑퐁》·《위처》·《드래곤 에이지: 오리진》·《스텔라 블레이드》). 나머지 신규 항목은 상세 모달의 기본 제원 폴백 뷰를 씁니다(자동 조립 사전 블록은 문장이 기계적이어서 넣지 않았습니다).
- **완결형 패키지 게임의 거름 해소** — 신규 게임 54종이 "12개월 새 소식 없음"만으로 거름이 되던 것을, Steam 상점 분류가 Single-player 단독인 39종(등급 A)과 본편이 끝난 1회 구매작(온라인은 별도·선택 모드) 15종(등급 B)에 `maintenance_status=feature_complete`를 적용해 조건부로 올렸습니다. 신규 600종 판정은 **추천 166 · 조건부 427 · 거름 7**입니다.
- **중복·품질 가드** — id · AniList id · Letterboxd 슬러그 · Steam AppID · App Store trackId · Play 패키지 · GitHub 저장소 · 정규화 이름 기준 중복 0건. 같은 작품이 이미 있는 항목(케이쿠라·샤먼 킹 만화 등)은 접미사(`(애니메이션)`·`(만화)`·`(극장판)`)로 구분하거나 넣지 않았습니다.
- **검증** — `validate.py` PASS(3,026종 · 계층 6/70/101 · 아이콘 3,026/3,026 · 영문 3,026/3,026 · 사전 208건/관련작 310개 · 등대 139종/271퀘스트) · `check_en_leaks.py --all` 한글 0경로 · 스모크 `smoke_v21` 120/120 · `smoke_v22` 69/69 · `smoke_v23` 61/61 · `smoke_v26` 20/20 · `smoke_v28` 101/101 · `smoke_v30` 41/41 · `smoke_v31` 67/67.

## v32 — 8차 대량 적재: 2,072 → 2,439종 (2026-11-28)

v31 의 6도메인 구조와 사전(`encyclopedia`) 스키마가 적용된 뒤의 첫 대량 배치입니다.
**+367종**을 더해 **2,439종**이 됐고, 이번에 들어온 367종은 전부 같은 검증기·같은 판정 계산을 통과했습니다.

- **도메인별 순증** — 영화 +94(175 → 269) · 애니 +87(175 → 262) · 만화 +82(175 → 257) ·
  게임 +57(835 → 892) · 앱 +31(664 → 695) · AI +16(48 → 64).
- **작품 3도메인** — AniList GraphQL(평균 점수·채점 분포·상태·화수/권수·스튜디오/작가)과
  Letterboxd JSON-LD(평점·평가 수·감독·장르·개봉일·포스터)만으로 수치를 채웠습니다. 포스터는 320×320 WebP 정사각 아이콘
  367개(작품 263 + 게임·앱·AI 104)로 만들어 카드에 붙였습니다.
- **비교군 배정은 사람이 정했습니다** — 장르 태그만으로는 코미디 태그가 붙은 소년 액션(《나루토 질풍전》·《드래곤볼》)이
  '일상·청춘'으로, 전쟁 태그가 붙은 로맨스 드라마(《카사블랑카》)가 '액션·스릴러'로 가는 문제가 있어,
  `media_ingest.py` v1.3 에 스펙의 `arena` 를 우선하는 규칙을 넣고 263종의 자리를 하나씩 지정했습니다.
  결과는 영화 7비교군 20~59종 · 애니 7비교군 17~69종 · 만화 7비교군 25~58종입니다.
- **게임·앱·AI** — Steam(이름→AppID·한국어/영어 appdetails·상점 평가·ISteamNews·SteamSpy), App Store, Google Play(JSON-LD),
  GitHub 저장소로 수집했습니다. Steam 검색이 다른 작품을 집거나(예: 'Life is Strange' → 2편) 스토어에서 내려간 작품
  (Forza Horizon 4 · Rocket League · Tony Hawk's Pro Skater 1+2 · 2XKO)은 넣지 않고 대체작으로 바꿨습니다.
  실패 19건 · 중복 스킵 4건은 스토어 레코드를 다시 확인해 대체·정정했습니다(최종 실패 0).
- **사전(encyclopedia)** — 이번 배치에서 **20종**을 새로 수록해 사전 168 → **188종 · 관련작 256개**가 됐습니다
  (《대부 3》·《히트》·《카사블랑카》·《시민 케인》·《스파이더맨: 노 웨이 홈》·《페르세폴리스》·《나루토 질풍전》·
  《블리치 천년혈전편》·《극장판 주술회전 0》·《신 에반게리온 극장판》·《스트레인저 무황인담》·《우주보다 먼 곳》·
  《죠죠의 기묘한 모험: 팬텀 블러드》·《스틸 볼 런》·《아리스 인 보더랜드》·《붓다》·《Half-Life》·《Half-Life: Alyx》·
  《Civilization V》·《Claude Code》). 개요·제원·특징·관련작을 한국어·영어로 직접 썼고, 나머지 신규 항목은
  상세 모달의 기본 제원 폴백 뷰를 씁니다(자동 조립 사전 블록은 문장이 기계적이어서 넣지 않았습니다).
  기존 168종 사전은 그대로입니다.
- **중복·품질 가드** — id · AniList id · Letterboxd 슬러그 · Steam AppID · App Store trackId · Play 패키지 · GitHub 저장소 ·
  정규화 이름 기준 중복 0건. 기존 2,072종의 비구조 필드는 손대지 않았습니다(검증기가 항목별 재계산 일치를 확인).
- **검증** — `validate.py` PASS(2,439종 · 계층 6/70/101 · 아이콘 2,439/2,439 · 영문 2,439/2,439 · 사전 188건/관련작 256개 ·
  등대 139종/271퀘스트) · `check_en_leaks.py --all` 한글 0경로 · 스모크 로컬·라이브
  `smoke_v21` 120/120 · `smoke_v22` 69/69 · `smoke_v23` 61/61 · `smoke_v26` 20/20 · `smoke_v28` 101/101 ·
  `smoke_v30` 41/41 · `smoke_v31` 67/67.

## v31 — 영화 · 애니 · 만화 도메인 분리 (2026-11-28)

통합 `영화 · 애니 · 만화` 탭을 **영화** · **애니** · **만화** 3개 탭으로 나눴습니다. 상단 탭은
`🚨 등대` · `🧭 전체 탐색` · `앱` · `게임` · `AI 도구` · `영화` · `애니` · `만화` 8개이고, 도메인은 6개입니다.

- **데이터 계층** — 작품 525종(영화 175 · 애니 175 · 만화 175)을 `data/{movie|anime|manga}/{arena}.json` 로
  나누고, 도메인마다 대분류 2개·장르 비교군 7개(총 21비교군)를 뒀습니다. 영화는 실사 6개( SF·판타지 33 ·
  액션·스릴러 25 · 범죄·느와르 32 · 드라마 37 · 공포·미스터리 22 · 로맨스·코미디·음악 14)와 극장 애니메이션 12,
  애니는 TV 6개(액션·소년 35 · 판타지·이세계 18 · SF·메카 24 · 드라마·로맨스 22 · 일상·청춘 12 · 스포츠·음악 15)와
  극장 애니메이션 49, 만화는 이야기 4개(액션·소년 37 · 판타지·모험 22 · 청년 드라마 12 · SF·미스터리·공포 32)와
  청춘·생활 3개(스포츠·청춘 23 · 로맨스·러브코미디 26 · 일상·코미디·음식 23)입니다.
- **기존 데이터 100% 보존** — 총 2,072종(게임 835 · 앱 664 · AI 48 · 영화 175 · 애니 175 · 만화 175),
  사전 168종 · 관련작 233개, 등대 139종 · 271목표가 그대로입니다. 점수·티어·판정은 항목마다 손대지 않았습니다.
- **구 URL 호환** — `?domain=media` 는 영화 도메인으로, `?arena=feature-films` · `?arena=anime-tv` ·
  `?arena=manga-volumes` 는 각각 영화·애니·만화 도메인으로 매핑되고 주소가 새 형식으로 정리됩니다.
  `?domain=media&item=interstellar` 같은 딥링크도 그대로 열립니다.
- **상단 탭 배치** — 넓은 화면은 한 줄, 1440px 미만은 브랜드·도구 아래 탭 전용 줄, 390px 모바일은 4×2 격자로
  접어 가로 스크롤·넘침 없이 8개가 모두 보입니다.
- **검증** — `validate.py` PASS(2,072종) · `check_en_leaks.py --all` 0건 · `smoke_v31_split_media.py` 67/67 ·
  `smoke_v26_media.py`(구 URL 호환) 20/20 · `smoke_v21` 120/120 · `smoke_v22` 69/69 · `smoke_v23` 61/61 ·
  `smoke_v28` 101/101 · `smoke_v30` 41/41 (로컬·라이브).

v3 의 원칙 — **"처음엔 장르와 그 장르의 추천, 들어가면 자세한 내용"**:

1. **홈·도메인(앱/게임/AI 도구)** — 장르(비교군) 이름과 함께 그 장르의 추천 항목 3~4개가
   공식 아이콘(44px) · 이름 · 판정 배지(🟢 추천 / 🟡 조건부) · 가중 점수 타일로 바로 보입니다.
   타일을 누르면 상세 모달, 장르 헤더나 `전체 N종 비교 →` 를 누르면 비교군 화면으로 갑니다.
2. **비교군 목록 카드** — 아이콘 · 이름 · 개발사/장르 · 판정 · 가중 점수, 한 줄 요약, 핵심 태그 최대 2개
   (`선택 과금 · 무과금 가능`, `핵심 과금 · 성장 벽`, `완결작` 등)만 남겼습니다.
3. **상세 모달** — 3축 점수·축별 근거·티어별 가격/필터 통과 목록·사실(Fact)/의견(Opinion)은 여기에만 둡니다.

## v28 — 등대 v3: 게임 · 애니 · 영화 · 만화 + 전체 랜덤 (2026-11-27)

등대를 게임 전용에서 **4분야 통합 추첨**으로 넓혔습니다. 작품 **139종 · 목표 271개** — 기존 게임 64종/125목표는
그대로 두고, 카탈로그에 이미 적재된 검증된 명작 중 **애니 25종/51목표 · 영화 25종/51목표 · 만화 25종/44목표**를 더했습니다.

- **분야 선택** — 서약 뒤 `🎮 게임` · `📺 애니` · `🎬 영화` · `📖 만화` · `🎲 상관없이(전체 랜덤)` 다섯 카드.
  카드를 고르면 바로 첫 조건 화면으로 들어갑니다.
- **분야별 흐름** — 게임만 `1/3 플랫폼·가격 → 2/3 소요 시간 → 3/3 난이도` 로 묻고,
  애니·영화·만화·전체 랜덤은 플랫폼·가격을 건너뛰고 `1/2 분량·시간 → 2/2 무게감(상관없이·편안·보통·매운맛)` 입니다.
  단계 문구도 분야마다 다릅니다 — 게임 `1~5시간 / 엔딩까지 / 수십 시간`, 애니 `한 편 / 한 시즌 / 정주행`,
  영화 `한 편 / 두 편 / 마라톤`, 만화 `단편 / 한 아크 / 완독`, 전체 랜덤은 중립 문구.
- **목표는 분야의 작품 안에서 하나** — 예: 《슈타인즈 게이트》 12화의 벽을 넘어 24화 트루 엔딩까지,
  《슬램덩크》 산왕전 마지막 1분까지 31권 완독, 《반지의 제왕》 확장판 3편 12시간 마라톤,
  《베르세르크》 황금시대 1~13권 일식까지. 전부 KO/EN 두 벌이고 EN 한글 0건입니다.
- **리롤 잠금은 등대 전체에서 하나** — `localStorage`(`pharos_lighthouse_state_v1`, version 3)의 `current` 는 분야와 무관하게
  단 하나이고, `(item_id, tier, difficulty)` 로 저장합니다. 새로고침·로고 복귀·분야 이동에도 같은 목표가 유지되며,
  잠긴 동안에는 목표 탐색·분야 선택으로 돌아갈 수 없습니다. 이전 v2 저장값(`game_id`)은 그대로 읽어 옵니다.
- **결과 카드** — 분야 배지(`🎮 게임`/`📺 애니`/`🎬 영화`/`📖 만화`), 무료·유료(게임) 또는 완결·연재 중(미디어) 칩,
  판정·파로스 점수, 목표 문구·소요 시간·난이도 배지, `작품 상세 보기`(기존 상세 모달), 완료·5초 광고 건너뛰기.
  완료 기록은 분야와 상관없이 한 목록에 쌓입니다.
- **딥링크** — `?domain=lighthouse&lh_cat=anime&lh_tier=2&lh_diff=normal` 처럼 분야도 주소에 실립니다(기존 `lh_tier`·`lh_price`·`lh_platform`·`lh_diff` 유지).
- **검증** — `build_lighthouse.py`(v3 규칙: 4분야·분야별 25종/40목표 이상·단계×난이도 9조합 후보 2개 이상) ·
  `validate.py` [11](음성 테스트 10종) · `check_en_leaks.py --all` 한글 0경로 ·
  `smoke_v28_lighthouse_v3.py` **101/101** · `smoke_v21` 120/120 · `smoke_v22` 69/69 · `smoke_v23` 61/61 · `smoke_v26_media` 31/31 (로컬·라이브).
  스크린샷 `live-v28-lighthouse-v3-category.png` · `live-v28-lighthouse-v3-media-quest.png`.

## v25 — 등대 목표 전면 리뉴얼: 상징 목표 125개 · 퀘스트별 난이도 (2026-11-27)

등대의 목표를 "튜토리얼 진행"에서 **한 줄만 읽어도 도전해 보고 싶은 상징적 목표**로 전부 바꿨습니다.
명작 64종(무료 18종) · 목표 125개, 전부 한국어·영어 두 벌입니다.

- **난이도가 게임에서 목표로 이동** — 데이터 스키마 v2.0.0. 이제 같은 게임이 같은 단계에서 서로 다른 난이도의
  목표를 가질 수 있습니다. 지오메트리 대시 `4단계(Dry Out)`=편안 / `Clubstep`=매운맛, 언더테일 `불살`=2단계·편안 /
  `샌즈`=1단계·매운맛처럼, 한 게임 안에서도 도전의 결이 다르면 다른 카드가 됩니다.
- **위저드 단위가 목표로** — 후보 수·추첨·결과 카드·완료 기록이 모두 `(게임, 단계, 난이도)` 목표 하나를 가리킵니다.
  Step 3 의 후보 수는 `조건에 맞는 목표 N개` 로 바뀌었고, 결과 카드의 난이도 배지는 고른 목표의 것입니다.
- **모든 필터 조합에 후보 2개 이상** — 플랫폼(PC·모바일) × 가격(전체·무료) × 단계(1~3) × 난이도(상관없이·편안·보통·매운맛)
  전 조합에서 2개 이상이 뜹니다. 무료 대표작(명일방주 · 명조 · 원신 · 붕괴: 스타레일 · 에이펙스 · 발로란트 · 카스2 ·
  패스 오브 엑자일)도 튜토리얼이 아닌 상징 목표로 들어갔습니다.
- **진행 상태** — `localStorage` 에 `(game_id, tier, difficulty)` 로 저장하고, 데이터에서 사라진 목표는 잠금을 풀어 줍니다.
- **검증** — `build_lighthouse.py`(v2 규칙) · `validate.py` [11](음성 테스트 6종) · `smoke_v21` 108/108 ·
  `smoke_v22` 68/68 · `smoke_v23` 56/56 (로컬·라이브) · EN 누출 0.
  스크린샷 `live-v25-lighthouse-quests-desktop.png` · `live-v25-lighthouse-quests-mobile.png`.

## v24 — 등대 Step 2: 시간 카드를 눌러도 넘어가지 않고 선택만 (2026-11-27)

`2 / 3` 소요 시간 화면에서 1·2·3단계 카드를 누르면 곧바로 Step 3(난이도)로 튀어나가던 동작을 걷어냈습니다.
Step 1 과 같은 방식으로, 카드는 **그 값만 선택(활성 하이라이트)** 하고 화면은 그대로 두며,
하단 `← 이전` / `다음 →` 으로 Step 3 으로 넘어갑니다.

- **이유** — 카드를 눌러 보려던 사람이 조건을 확인할 틈 없이 다음 단계로 밀려났고, 세 단계 중 시간 단계만 유일하게
  버튼 없이 넘어가 흐름이 어긋났습니다. 이제 Step 1·2 모두 `이전`/`다음` 으로만 움직입니다.
- **동작** — 클릭하면 `.is-on` · `aria-checked="true"` 만 갱신되고 `?lh_tier=` 딥링크도 함께 갱신됩니다.
  기본값 `1단계` 가 늘 선택되어 있어 고르지 않고 `다음` 을 눌러도 넘어갑니다(선택 후 `다음` 도 동일).
- **검증** — `smoke_v21.py`: 카드 클릭 뒤에도 `2 / 3` 유지·2단계 활성 하이라이트 → `다음` 클릭으로 `3 / 3` 진입.
  `smoke_v21 104/104 · smoke_v22 68/68 · smoke_v23 56/56`(로컬·`--live`) · `validate.py PASS` · EN 누출 0 ·
  스크린샷 `live-v24-step2-next.png`.

## v23 — 항해 서약(PLEDGE): 목표 탐색 직후의 각서 단계 (2026-11-27)

`목표 탐색`을 누르면 곧바로 조건 화면으로 가지 않고, **한 번 서약하는 각서 화면**을 먼저 지납니다.
등대를 “룰렛”이 아니라 “비춘 목표를 끝까지 걸어가는 사람의 자리”로 다시 못 박는 단계입니다.

- **흐름** — Step 0(랜딩) → **서약(Pledge)** → Step 1(플랫폼·가격) → 2(소요 시간) → 3(난이도) → 결과 카드.
  서약은 조건 단계가 아니라 관문이라, 진행 표시(`1/3`·`2/3`·`3/3`)는 Step 1 부터 그대로 셋입니다.
  `localStorage` 에 잠긴 퀘스트가 있으면 예전처럼 곧바로 결과 카드로 가고 서약을 거치지 않습니다.
- **문구(확정)** — 키커 `LIGHTHOUSE PLEDGE · 항해 서약` / 제목 `시작 전 각오`.
  ① 아무거나 대충 구경만 할 거면 지금 돌아가도 좋습니다.
  ② 등대는 룰렛을 돌리는 곳이 아니라, 한 번 비춘 목표를 끝까지 걸어가는 사람을 위한 곳입니다.
  ③ 오늘 받는 좌표는 변명 없이, 다시 뽑을 수 없습니다.
  영문은 같은 도발·각오 톤으로: `If you are only here to look around, turn back now.` /
  `The lighthouse is no roulette wheel — it is for people who walk the path to the end once a goal is lit.` /
  `The coordinates you receive today cannot be drawn again. No excuses.`
- **게이트** — 체크박스(`오늘 받는 목표를 끝까지 완수할 각오가 되어 있습니다.` / `I accept these terms and will not turn back.`)를
  켜야 `서약하고 나아가기`(`Take the Oath`)가 열립니다(비활성 상태에서는 안내 문구 표시). 옆의 `돌아가기`(`Turn Back`)는
  언제나 Step 0 으로 돌아가고, 다시 `목표 탐색`을 누르면 체크는 비어 있습니다(서약은 저장하지 않고 매번 새로).
- **연출** — 상단에 파로스 룬, 안쪽에 한 겹 더 그은 가는 테두리(계약서 내지), 다이아몬드 구분선, 조문화된 01·02·03,
  하단 `PHAROS · LIGHTHOUSE · 약정일` 서명줄. 다크·라이트 테마 모두 룬 주변에 검은 사각 배경이 비치지 않습니다.
- **검증** — `python3 projects/pharos/scripts/smoke_v23_pledge.py` (로컬·`--live` 둘 다): 서약 문구 일치·게이트(마우스/키보드)·
  돌아가기·재진입 초기화·잠긴 퀘스트 우회·KO/EN 한글 0건·390px 넘침 0·오류 0 · 스크린샷 `live-v23-pledge-desktop.png`·`-mobile.png`.

## v22 — 브랜드 심볼: 파로스 룬 · 등대 (2026-11-27)

브랜드 심볼 두 개를 확정해 저장소에 넣고 화면에 붙였습니다. 사파이어 나침반 **룬**은 이름 앞의 마크, 골드 모노라인
**등대**는 첫 화면(Step 0) 뽑기 버튼 위 중앙의 주인공입니다.

- **에셋** — `assets/brand/` (원본 승인본은 `assets/brand/source/` 에 그대로 보관, 덮어쓰지 않음)
  - `pharos-rune.png`/`.webp` 512×512 · `pharos-rune-96.*`(헤더 2x) · `pharos-rune-1024.png`(마스터)
  - `pharos-lighthouse.png`/`.webp` 406×560 · `pharos-lighthouse-1024.png`(마스터)
  - `favicon-16/32/48.png` · `favicon.ico` · `apple-touch-icon.png`
  - 검정(룬)·딥 네이비 `#0D131D`(등대) 배경은 알파로 분리하고, 경계 픽셀을 배경색으로 un-premultiply 해
    검은 테두리·프린징 없이 부드럽게 페더링했습니다. 여백은 타이트하게 트리밍.
  - 재생성: `python3 projects/pharos/scripts/make_brand_assets.py --preview`
- **헤더** — `PHAROS` 앞 기존 SVG 등대 마크를 룬 이미지(46px, 모바일 34px)로 교체. 탭 파비콘도 룬(.ico·32·48·apple-touch).
- **Step 0** — 뽑기 CTA 위 중앙에 등대 심볼(데스크톱 126~180px · 모바일 104~140px)과 은은한 앰버 글로우.
  라이트 테마에서는 금색 얇은 선이 묻히지 않도록 어두운 드롭섀도우를 겹쳤습니다. 중복되던 `🚨` 이모지는
  첫 화면 키커·CTA 와 `목표 받기` 버튼에서 걷어냈습니다(탭 라벨 `🚨 등대` 는 유지).
- **검증** — `python3 projects/pharos/scripts/smoke_v22_brand.py` (68/68): 에셋 알파·HTTP 200, 헤더·파비콘 연결,
  데스크톱/모바일 크기·중앙 정렬, 라이트 테마 모서리 픽셀(사각 배경 비침 없음), KO/EN, 390px 넘침 0.

## v21 — 등대 위저드 · 명작 50종 재선정 · 퀘스트 150개 전면 재작성 (2026-11-27)

등대를 **한 번에 한 가지만 고르는 4단계 위저드**로 바꿨습니다. 첫 화면은 카피 한 줄과 `🚨 목표 탐색` 버튼 하나뿐이고,
플랫폼·가격(1/3) → 소요 시간(2/3) → 난이도(3/3) → 목표 카드 순서로 넘어갑니다. 히어로·4칸 통계·3축 필터·빈 점선 박스는 없앴습니다.
(v22 에서 등대 심볼과 룬 마크를 더해 `🚨` 이모지는 첫 화면에서 걷어냈습니다.)

- **Step 0** — `지금 해볼 만한 명작 / 목표 하나를 비춥니다` + `🚨 목표 탐색`. 완료 기록은 1건 이상일 때만 하단에,
  `1,467개 앱·게임·AI 도구 직접 비교해 보기 →` 배너는 그대로 유지. `localStorage` 에 진행 중인 목표가 있으면 곧바로 Step 4.
- **Step 1** — `어디서 플레이하나요?`(전체·PC·모바일) + `가격 조건`(전체·무료만), 진행 표시 `1 / 3`, `← 처음으로` / `다음 →`.
- **Step 2** — `얼마나 몰입할까요?` 1단계·짧게(1~5시간) / 2단계·제대로(엔딩까지) / 3단계·길게(마스터·심화).
  카드를 누르면 그 값만 선택되고(활성 하이라이트) 화면은 그대로 — `← 이전` / `다음 →` 으로 Step 3(v24 에서 이렇게 바뀌었습니다).
- **Step 3** — `원하는 난이도는요?`(상관없이·편안·보통·매운맛) + 고른 조건 요약 + `조건에 맞는 명작 N종` 실시간 후보 수 + `🚨 목표 받기`.
  플랫폼 3 × 가격 2 × 난이도 4 = **24개 조합 모두 후보 1종 이상**이고, 0종이면 버튼을 비활성화하고 이유를 안내합니다.
- **Step 4** — 명작 아이콘·이름·난이도 배지·플랫폼/가격 태그·목표 1줄·핵심 팁·상세 링크. `✅ 완료했어요`,
  `📺 광고 보고 다른 목표 받기`(5초 카운트다운), 잠금은 새로고침에도 유지되고 완료·건너뛰기 뒤 랜딩으로 돌아갑니다.

**명작 50종 재선정** — `brawl-stars`·`clash-of-clans`·`marvel-snap`·`overwatch-2`·`the-finals` 같은 가벼운 라이브 게임을 빼고
`the-witcher-3`·`skyrim-special-edition`·`elden-ring`·`sekiro`·`baldurs-gate-3`·`disco-elysium`·`portal-2`·`outer-wilds`·
`hollow-knight`·`celeste`·`hades`·`slay-the-spire`·`balatro`·`darkest-dungeon`·`xcom-2`·`baba-is-you`·`monument-valley`·
`return-of-the-obra-dinn`·`factorio`·`rimworld`·`oxygen-not-included`·`terraria`·`stardew-valley`·`subnautica`·`valheim`·
`dave-the-diver`·`risk-of-rain-2`·`devil-may-cry-5`·`phoenix-wright-ace-attorney-trilogy`·`persona-5-royal`·
`red-dead-redemption-2`·`euro-truck-simulator-2` 같은 완성작 위주로 다시 짰습니다. 무료는 핵심만 남겼습니다 —
`path-of-exile`·`warframe`·`dota-2`·`counter-strike-2`·`pubg-battlegrounds`·`limbus-company`·`arknights`·
`wuthering-waves`·`genshin-impact`·`honkai-star-rail`(10종). 게임마다 **난이도 `chill`(13) / `normal`(21) / `hardcore`(16)** 를 붙였습니다.

**퀘스트 150개 전면 재작성** — "메인 스토리 1장" 같은 건조한 문구를 버리고, 각 게임의 진가가 드러나는 보스·기믹·선택·엔딩을
KO/EN 으로 다시 썼습니다(예: `백오차드의 그리핀을 사냥해 첫 위쳐 계약을 완수`, `사마귀 군주 3연전을 이기고 심연의 문 열기`,
`라다곤과 엘덴 비스트를 꺾고 엘덴의 왕이 되기`). 데이터는 `data/lighthouse-quests.json`(schema 1.1.0)에 게임별
`difficulty` + 퀘스트 8필드로 두고, `scripts/build_lighthouse.py` 가 24개 조합 후보 0종 여부까지 검사합니다.

- **검증** — `validate.py` PASS(등대 50종/150 · 잘못된 난이도 음성 테스트 포함) · `check_en_leaks.py --all` 한글 0경로 ·
  `smoke_v21.py` 로컬·라이브 **88/88**(Step 0~4 흐름 · 난이도 3종 · 잠금 · 5초 광고 · 기록 누적 · EN · 390px · 딥링크 회귀).

## v20 — 등대가 메인 화면 (2026-11-27)

기본 랜딩(`/`)을 **🚨 등대 퀘스트 화면**으로 올렸습니다. 주소에 화면·도메인·항목 파라미터가 없으면 등대가 열리고
(로고 클릭도 등대로 복귀), `?domain=lighthouse` · `?tab=lighthouse` 딥링크는 그대로 동작합니다.
상단 탭은 **`🚨 등대`(기본 활성) · `🧭 전체 탐색` · `앱` · `게임` · `AI 도구`** 순서입니다.
기존 카탈로그 홈(통합 검색 · 도메인 필터 · 장르별 추천 · 갭 리포트)은 **`🧭 전체 탐색`** 탭이 맡고
`?domain=catalog` · `?domain=all` · `?tab=catalog` 로 열립니다. `?arena=…` · `?item=…` · `?compare=…` 딥링크는
그대로 살아 있습니다(도메인 없는 `?item=` 은 예전처럼 해당 비교군 화면 + 상세 모달).

- **히어로** — "별점 사이트가 아니라, 지금 도전할 목표를 비춥니다" + ① 조건 고르기 → ② 명작 한 편 → ③ 목표 하나 완료 안내,
  오른쪽에 명작·퀘스트·무료·내 완료 4칸 통계 패널. 등대 화면에서는 경로 막대를 숨겨 히어로가 첫 화면이 됩니다.
- **카탈로그 배너** — 완료 기록 아래 `1,467개 앱·게임·AI 도구 직접 비교해 보기 →` 배너(`?domain=catalog`).
- **경로** — 도메인·비교군 화면의 경로는 `🚨 등대 / 🧭 전체 탐색 / 게임 / … / 비교군` 으로 바뀌었습니다.
- **KO/EN** — `nav.catalog`·`lh.step1~3`·`lh.stat.*`·`lh.catalog.*` 등 새 키를 두 언어로 추가하고
  메타 제목·설명·OG 도 등대 중심으로 고쳤습니다. 390×844에서 탭 5개가 한 줄에 들어갑니다(EN 은 라벨을 `Explore` 로 줄임).
- **검증** — `python3 projects/pharos/scripts/smoke_v20.py` 로컬·라이브 **78/78**.

## v19 — 🚨 등대(Lighthouse) 퀘스트 (2026-11-27)

상단 내비게이션에 **`🚨 등대`** 탭을 더했습니다(`?domain=lighthouse` · `?tab=lighthouse` 딥링크).
가격(전체·무료만) · 플랫폼(전체·PC·모바일) · 난이도(1·2·3단계)를 고르고 **`이 조건으로 등대 비추기`** 를 누르면
파로스가 검증한 명작 **50종** 중 하나를 추첨해 그 게임의 **실제 목표 하나**를 비춥니다 —
퀘스트는 **150개(50×3)** 이고 무료 게임 **18종**이 들어 있어 `무료만` 필터에서도 장르가 다양합니다
(모바일 가챠·타워디펜스·카드, PC FPS·MOBA·ARPG·루터슈터, 프리미엄 로그라이크·메트로배니아·오토메이션·CRPG 등).

- **잠금** — 한 번 받은 퀘스트는 `localStorage(pharos_lighthouse_state_v1)` 에 저장돼 새로고침·재방문해도 같은 게임·같은 퀘스트가 유지되고, 그동안 조건 버튼과 재뽑기는 비활성화됩니다.
- **완료** — `✅ 퀘스트 완료` 는 완료 기록을 쌓고(누적 카운트 + 최근 배지 목록) 새 퀘스트 뽑기를 해금합니다.
- **광고 슬롯** — `🎬 광고 보고 건너뛰기` 는 보상형 동영상 광고 자리 안내 모달과 **5초 테스트 카운트다운** 뒤 건너뛰기를 열어 줍니다(정식 출시 전 자리 표시).
- **상세** — 카드의 `게임 상세 보기` 는 기존 파로스 상세 모달을 등대 화면 위에서 그대로 엽니다(`?domain=lighthouse&item=…`).

데이터는 `data/lighthouse-quests.json`(+`web/data/` 사본)에 게임별 `free_to_play` · `platforms` ·
퀘스트 8필드(`title`·`desc`·`tip`·`est_time` × KO/EN)로 두고, `scripts/build_lighthouse.py` 가 10종씩 나눈 편집 원본을
합쳐 생성하며 50종·150개·무료 15종 이상·game_id 실재·EN 한글 0을 검사합니다.
`validate.py` [11]과 `check_en_leaks.py` 가 같은 규칙을 다시 확인합니다.
검증: `validate.py` PASS · `check_en_leaks.py --all` 한글 0경로 · `smoke_v19.py` 로컬·라이브 **49/49** · `smoke_v18.py` **29/29**.

## 실행

```bash
cd projects/pharos/web          # 배포 폴더 그대로
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 접속
```

- `file://` 로 `index.html` 을 직접 열면 `fetch` 가 차단되어 안내 문구가 뜹니다. 반드시 HTTP 로 열어 주세요.
- **이 폴더 하나가 배포 단위입니다.** GitHub Pages 루트에 `web/` 의 내용을 그대로 올리면
  `index.html` → `./js/app.js` → `./data/catalog.json` · `./data/search-index.json` · `./schema/item.schema.json`
  로 모두 해결됩니다. 상위 폴더(`../data`)를 참조하지 않습니다.

## 4단 탐색과 데이터 로딩

| 단계 | 화면 | 데이터 |
| :--- | :--- | :--- |
| 홈 | 컴팩트 히어로 + 검색 · **장르별 추천 타일** · '별점은 높은데 거름 판정' 리포트 · 보관함 | `catalog.json` + `search-index.json` (경량) |
| 1 도메인 | 홈 / 앱 / 게임 / AI 도구 전환 — 도메인 화면도 **장르별 추천 타일**로 시작 | `catalog.domains` |
| 2 대분류 | 생산성·지식관리, 보안·유틸리티, 전략·카드, RPG·수집, 액션·인디, RPG·MMORPG, 모바일 전략·디펜스, 개발·코딩 (칩으로 이동) | `catalog.categories` |
| 3 비교군 | 노트·지식관리, 할 일·일정 관리, 비밀번호 관리, 덱빌딩 게임, 모바일 수집형 RPG, 액션 로그라이크, PC MMORPG, 모바일 전략·디펜스, AI 코딩 에디터·에이전트 — 핵심만 남긴 카드 목록 | `catalog.arenas[].data_file` |
| 4 항목·티어 | 1:1 비교 · 상세 모달(3축·티어·필터·Fact/Opinion) | `data/{domain}/{arena}.json` (그 비교군만 지연 로딩) |

- 홈은 비교군 파일을 **내려받지 않습니다.** 통합 검색·홈 리포트는 경량 인덱스만 읽고,
  비교군을 열 때 해당 `data_file` 하나만 `fetch` 해 캐시합니다.
- 점수 평균·순위·요약은 **오직 같은 비교군 안에서만** 계산합니다. 도메인이나 분야가 다른 항목의 평균을 섞지 않습니다.
- 홈·도메인의 장르 추천 타일(판정·점수)은 `search-index.json` 의 **균형 기본 가중치·기본 필터** 값입니다.
  내 가중치로 바꾸면 비교군·비교·상세 화면이 그 기준으로 즉시 다시 계산됩니다(타일은 기본 기준을 보여 주고, 상세에서 내 기준 판정을 봅니다).
- 타일 한 줄 소개는 `search-index.json` 의 `tagline`(대표 티어의 한 줄)을 씁니다. 타일 이름은 좁은 폭에서
  영어 원어 괄호를 떼고 보여 주며, 전체 이름은 title·상세에 남습니다.

## 파일

```
web/
  index.html            화면 골격 (도메인 탭 · 경로 · 홈/탐색/비교 뷰 · 상세·방법론 모달 · 드로어 · KO|EN 토글)
  styles.css            등대 테마 (다크 기본 / 라이트 토글), 반응형
  js/i18n.js            UI 문자열 사전 KO/EN · 언어 감지·저장 · 숫자·일수 표기 · 정적 마크업 번역
  js/data.js            카탈로그·인덱스·영문 요약 로드, en 청크 오버레이 병합, 비교군 파일 지연 로딩/캐시, 통합 검색
  js/engine.js          계산 엔진 — x-pharos.client 계약 (DOM 비의존 순수 함수, 신선도·대체제·완결작 면제)
  js/app.js             엔트리 — 초기화·라우팅(URL 딥링크)·드로어·방법론·보관함·이벤트
  js/state.js           공유 상태·localStorage·테마·언어·프리셋·공용 포매터
  js/catalog.js         상단 탭·경로·홈·도메인·대분류·비교군·카드·비교
  js/detail.js          상세 모달(판정·사실·의견·축·사전·근거)
  js/lighthouse.js      등대(랜딩·서약·위저드·결과·잠금·리롤)
  data/catalog.json     도메인·대분류·비교군 정의 + 필터 팩 + 홈 리포트 규칙
  data/search-index.json 경량 인덱스 (자동 생성 — 통합 검색·홈 리포트)
  data/en/core.json     영문 공통부 — 카탈로그 라벨·필터 팩·장르 사전·홈 문구(영어 모드에서만)
  data/en/index.json    영문 항목 요약 — 이름·한 줄·대표 티어 한 줄·장르·개발사(검색·목록 카드용)
  data/en/{domain}/{arena}.json  비교군별 영문 오버레이 — 그 비교군을 열 때만 지연 로딩
  data/en/manifest.json 영문 분할 파일 해시·건수(원본 data/en.json 과의 일치 검증용)
  data/app/pkm-notes.json              노트·지식관리 5건
  data/app/task-managers.json          할 일·일정 관리 5건
  data/app/password-managers.json      비밀번호 관리 4건
  data/app/web-browsers.json           웹 브라우저 5건
  data/app/cloud-storage.json          클라우드 스토리지 5건
  data/game/roguelike-deckbuilder.json 덱빌딩 게임 4건
  data/game/mobile-gacha-rpg.json      모바일 수집형 RPG 6건
  data/game/action-roguelike.json      액션 로그라이크 4건
  data/game/pc-mmorpg.json             PC MMORPG 4건
  data/game/mobile-strategy-defense.json 모바일 전략·디펜스 6건
  data/ai/ai-assistants.json           AI 어시스턴트·검색 5건
  data/ai/ai-coding-tools.json         AI 코딩 에디터·에이전트 4건
  assets/icons/        20,498장 아이콘·포스터 webp(192×192 또는 320×320)
  schema/item.schema.json  배포용 스키마 사본 (v0.4.0)
```

원본은 `../data`·`../schema` 이고 `web/data`·`web/schema` 는 배포용 사본입니다(아래 동기화 참고).

공개 배포본에서 뺀 파일이 둘 있습니다 — 옛 화면 캡처 `preview-v2/v3-*.png`(19장·15.6MB)와
아이콘·표지 출처 장부 `assets/icons/media-posters.json`·`assets/icons/manifest.json`(5.7MB).
장부 원본은 워크스페이스(`projects/pharos/web/assets/icons/`)에만 두고, 배포본과 `hosting/local-windows/Caddyfile`
양쪽에서 공개 경로로 내보내지 않습니다(404). 다시 배포할 때도 이 세 묶음은 빼고 올립니다.

## 데이터 동기화 (단일 소스)

```bash
python3 projects/pharos/scripts/sync_web_data.py          # 인덱스 재생성 + 원본 → web/ 복사 + 전체 검증
python3 projects/pharos/scripts/sync_web_data.py --check  # 쓰지 않고 최신 여부만 확인(다르면 종료 코드 1)
```

- `data/search-index.json` 은 **분할 데이터에서 자동 생성**됩니다. 손으로 고치지 않습니다.
- `sync_web_data.py` 는 마지막에 `schema/validate.py` 전체 검증(스키마·카탈로그·의미 규칙·판정 재계산·인덱스 신선도·웹 사본 해시)을 실행합니다.

## URL 딥링크

| 파라미터 | 뜻 | 예 |
| :--- | :--- | :--- |
| `domain` | 도메인 id | `?domain=app` |
| `category` | 대분류 id | `?domain=game&category=strategy-card` |
| `arena` | 비교군 id | `?domain=game&arena=roguelike-deckbuilder` |
| `item` | 항목 id (상세 모달) | `?domain=app&arena=pkm-notes&item=evernote` |
| `compare` | 같은 비교군 2~3개 | `?arena=pkm-notes&compare=joplin,obsidian` |
| `preset` | 가중치 프리셋 | `?preset=ai` |
| `w` | 직접 설정한 가중치(쉼표) | `?w=60,25,15` |
| `filters` | 켠 하드 필터(쉼표) | `?filters=forced_ads,p2w` |
| `strict` | 엄격 모드 끄기 | `?strict=0` |
| `strictmon` | 선택 과금(impact: optional)도 거름 | `?strictmon=1` |
| `lang` | 화면 언어 | `?lang=en` (미지정 시 저장값 → 브라우저 언어) |

`arena` 만 있어도 카탈로그에서 도메인·대분류를 찾아 해석합니다.

## 기능 요약

- **홈 요약 뷰**: 비교군 바로가기 카드(건수·평균·1위), `별점은 높은데 거름 판정` 리포트
  (예: Hero Wars 4.6★ vs 34.6점 — 스토어 별점과 걸린 필터 공개), 통합 검색(이름·별칭·키워드·비교군 라벨),
  보관함(localStorage).
- **첫 화면 경량화**: 기본 `균형 기본` 프리셋. 가중치 슬라이더·하드 필터·엄격 모드는 `내 기준 미세조정` 드로어 안.
  선택한 도메인의 필터 팩(게임 팩 / 앱 팩 / AI 도구 팩)을 먼저 펼칩니다. AI 도구 팩은 같은 9개 필터를
  도메인 문법으로 다시 부르며(`catalog.domains[].filter_labels` — 예: `iap_required_to_progress` → 「불투명 크레딧·한도 함정 제외」),
  스키마·엔진은 그대로 둡니다.
- **1:1 비교**: 같은 비교군 2~3개를 체크 → 점수·축·걸린 필터·스토어 별점·최근 리뷰·수명 단계·신선도를 한 표에.
- **선택 과금 배지(v0.4.0 · v0.4.1)**: 확률형·P2W 상품이 있어도 무과금으로 본편을 즐길 수 있으면(`impact: optional`)
  카드·상세에 「선택 과금 · 무과금 가능」 배지를 붙이고 거르지 않습니다. optional 인지는 **본질 경험 기준**
  (`core_experience`, 기준표 5.2)으로 판단합니다 — 최상위 경쟁·풀돌파가 아니라 그 게임의 본질(예: 니케=스토리)이
  무과금으로 열려 있는지를 봅니다. 상세 08번에 무과금 충분성(`monetization.free_play`)과 근거 등급을 함께 보여 주며,
  미세조정의 `strict_monetization` 을 켜면 상품 존재만으로 거릅니다.
- **상세**: 신선도(`assessed_at` +180일 → `재검토 필요`), **사실(Fact)과 의견(Opinion) 분리**,
  거름·조건부 항목의 **같은 비교군 상위 추천 대체제**, **공유용 요약 복사**, **정정 제보**(GitHub Issue
  `correction.yml`), 보관함 담기.
- **방법론 모달**: 4단 구조·4축·A/B/C 등급·판정 규칙·독립성(어필리에이트·유료 광고 배제) 선언·용어 도움말.
- **공식 아이콘(v2.1)**: 57종 모두 `assets/icons/{id}.webp`(192×192) 공식 아이콘을 가집니다 — 카드 46px,
  상세 모달 54px, 1:1 비교표 32px, 홈 검색·갭 리포트·보관함 26px. 파일은 `scripts/fetch_icons.py` 가
  App Store 아트워크 → 공식 사이트 아이콘/파비콘 → 공식 브랜드 마크 순으로 내려받아 정규화하며,
  출처는 `assets/icons/manifest.json` 에 남깁니다(장부는 공개 배포본에서 제외 — Caddy 404). 파일이 없거나 로드에 실패하면 img 가 숨고
  같은 자리에 이름 첫 글자 이니셜 배지가 남습니다(깨진 이미지 없음).

## 계약 ↔ 구현 대응

| 스키마 `x-pharos.client` | 구현 |
| :--- | :--- |
| `catalog.file` · `search_index` | `data.js` 가 `./data/catalog.json`·`./data/search-index.json` 로드, 비교군 `data_file` 만 지연 로딩 |
| `navigation.levels` | 홈 → 도메인 → 대분류 → 비교군 → 항목 라우터(`app.js`) |
| `freshness.review_after_days` (180) | `engine.freshness` — `재검토 필요` 배지·상세 경고 |
| `axes[]` (라벨·기본 가중치) | 슬라이더·프리셋을 스키마에서 생성(기본 0.50/0.25/0.25 — v0.5.0) |
| `hard_filters[]` + `default_enabled_filters` | 도메인 필터 팩 우선 노출, 켜진 필터 `fail` → 거름, `unknown` ⚪ 주의, `exempt` 면제. `impact: optional` 은 배지로만 |
| `monetization_impact` (levels·inference·strict_toggle·badge) | `engine.tierImpact`·`evaluateTier` 의 optionalFails, 미세조정 `strict_monetization` 토글(기본 OFF), 배지 문구 |
| `verdict_rules` 1~7 | `evaluateTier` — 순서대로 먼저 맞는 규칙, 적용 규칙을 상세에 표시 |
| `score_formula` · `signal_thresholds` | `Σ(w·s)/Σw`(점수 없는 축 제외), 🟢≥75 · 🟡≥50 · 🔴<50 |
| `stale_exemption` · `maintenance_statuses` | 완결작은 `stale_over_12m` → `exempt`, `compat_risk` 시 조건부 경고 |
| `display.alternatives` · `fact_vs_opinion` | 상세 06번 대체제, 02 Fact / 03 Opinion 섹션 |
| `evidence_rules.sample_downgrade` | 최근 표본 < 100 이면 하향 필요 표시 |

### 완결작 면제 규칙

- 원자료 `flags.stale_over_12m` 은 "12개월 넘게 업데이트 없음"이라는 **사실**이고, 필터 **판정**에서만 면제합니다.
- `maintenance_status == "feature_complete"` → `hard_filters.stale_over_12m.status` 를 `exempt` 로 계산·기록하고
  카드에 '완결작' 배지와 '면제 · 완결작' 사유 칩을 보입니다(점수는 바꾸지 않음 — v0.5.0 기준 Inscryption 84.25).
- `abandoned`·`stale_unknown`, 서비스형 앱·라이브 게임의 12개월 이상 중단은 그대로 `fail`(거름)입니다.
- `flags.compat_risk.value == "yes"` 면 추천 대신 **조건부 경고**(규칙 ⑦)입니다.


## v0.5.0 — 평가 배분·표본 규모 검증 (2026-11-25)

- **기본 배분 50/25/25**: 사용자 평가 50% · 객관 25% · AI 25%. 프리셋은 `균형 기본`·`대중 평가 중심`(65/20/15)·
  `쾌적성·노과금 중심`(20/60/20)·**`프라이버시·로컬 중시`**(25/55/20 + `account_required`·`data_collection` 자동)·
  `AI 완성도 중심`(20/25/55) 다섯 가지입니다.
- **표본 규모 검증**: 스키마 계약 `x-pharos.client.sample_scale`. 최근 구간이 등급 C·1,000건 미만인데 스토어 누적이
  등급 A/B·1만 건 이상·최근의 100배 이상·4.4★ 이상이면 최근 값은 방향 신호로만 쓰고 (누적+최근)÷2 로 둡니다(Notion 64→82, Obsidian 82→85).
  과금·약관 변경이 급락과 겹치면(risky_terms) 완화하지 않습니다(Evernote 30 유지). 규칙 대상 항목은
  `score_notes.user_rating` 에 계산 근거를 남기고, 검증기가 메모 없는 항목을 차단합니다.
- **객관 축 비편향**: 클라우드·비공개 소스라는 이유의 감점을 없앴습니다. 객관은 기능 완성도·생태계/연동성·안정성·보안·
  정책/과금 투명성으로 매기고, 로컬·계정·데이터 수집은 `flags` 사실과 필터·프리셋으로만 가릅니다. 같은 사실을
  객관·AI 두 축에서 두 번 깎지 않습니다(Drive AI 72→80, OneDrive 70→77).
- **가중치 0 축은 판정에 세지 않음**: 프로필 전용 `personal_fit` 은 기본 가중치 0이므로 🔴·🟡 개수에 포함하지 않습니다.
  그래서 P1(local-first) 프로필이 기본 화면의 판정을 몰래 끌어내리지 않습니다(Obsidian·Limbus Company 🟢 전환).
- **갭 리포트는 거름(avoid)만**: 제목('별점은 높은데 거름 판정')과 내용을 맞췄습니다. v0.5.0에서 조건부로 올라온
  Gemini·Notion·Drive 는 홈 리포트가 아니라 상세의 조건·한도에 남습니다.

### 확률형·P2W 강도 3단계 (v0.4.0)

- `hard_filters.gacha_random_items`·`p2w` 에 `impact`(`none`/`optional`/`core`)를 적습니다. 값이 없으면 상태에서
  추론합니다(pass→none, fail→core — 보수적 기본값).
- `optional` 은 필터 상태를 `fail` 로 **남긴 채**(상품이 있다는 사실 유지) 거름으로 잡지 않고, 카드·상세에
  「선택 과금 · 무과금 가능」 배지를 답니다. 점수·신호 규칙으로 추천/조건부가 갈립니다(v0.5.0 기준 검은사막 79.5 🟡 · Bloons TD 6 84.5 🟢).
- `optional` 의 근거로 `monetization.free_play.value == "sufficient"`(무과금 충분성)를 요구하고, 검증기가
  `optional` ↔ `sufficient`, `core` ↔ `constrained`·`blocked` 의 일관성을 검사합니다.
- `strict_monetization`(기본 OFF)을 켜면 `optional` 도 상품 존재만으로 거름 — v0.3.1 과 같은 동작입니다.
- **본질 경험 기준(v0.4.1)**: `optional`/`core` 를 가르는 것은 "최상위 경쟁·풀돌파까지 무과금으로 가는가"가 아니라
  "그 게임의 본질적 재미를 무과금으로 온전히 누릴 수 있는가"입니다(기준표 5.2 `core_experience`).
  엔드 경쟁 구간의 돌파 벽·아레나 순위·스킨 가격은 `limits`·`condition_notes` 에 **사실 그대로** 남기고 판정만 본질로 합니다.
  승리의 여신: 니케를 이 기준으로 다시 채점했습니다 — 69.65 🔴 → **81.2 🟢**(사용자 86·객관 68·AI 92, 160벽·아레나 사실 유지).

### 등급 C 필터의 완화 모드

- **엄격 모드(기본)**: 켜진 필터의 `fail` 은 등급과 무관하게 거름 → Evernote 무료 = 🔴.
- **완화 모드(OFF)**: `fail` 근거가 등급 C(또는 미확인)뿐이면 '근거 약함' **조건부 경고**로 내립니다.
  등급 A/B 근거의 `fail` 은 완화 모드에서도 거름입니다 → Hero Wars 는 두 모드 모두 🔴.

## v3.3 — 화면·UX·모바일 마감 (2026-11-25)

첫인상과 탐색 피로, 비교 화면의 가독성, 390px 모바일을 한 번에 다듬었습니다.

- **홈 도메인 필터(점프 바)**: `장르별 추천` 위에 `전체 12 · 앱 5 · 게임 5 · AI 도구 2` 칩을 두고,
  누른 도메인의 장르 블록만 남깁니다. 바는 스크롤해도 상단에 붙어 있어 목록 어디서든 도메인을 바꿀 수 있고,
  뒤로 지나가는 카드는 배경 띠가 가립니다. 홈에서는 의미 없던 `홈` 빵가루 한 글자도 감췄습니다.
- **플로팅 비교 바**: 비교군에서 항목을 체크하면 스크롤 위치와 무관하게 하단에 `N개 선택됨 · 나란히 비교하기 → · 선택 초기화`
  바가 뜨고, 바가 떠 있는 동안 본문 아래 여백과 토스트 위치가 함께 밀립니다. 모바일에서는 2행 그리드(라벨/칩 · 버튼)로 접힙니다.
- **비교 표 가독성**: 첫 열(기준)을 가로 스크롤에도 고정하고, 행마다 우세한 값을 `최고` 배지와 초록 셀로, 점수 차이는 `−2.3`처럼
  표시합니다. 표 위에는 `최고/최저/차이` 한 줄 요약과 모바일용 `↔ 옆으로 밀어 보기` 안내가 붙습니다.
- **🔗 링크 복사**: 비교군 헤더·비교 화면·상세 모달에서 현재 딥링크를 복사하고 `링크를 복사했어요` 토스트로 알립니다.
  (상세 모달은 링크 복사·공유 요약 복사·정정 제보·☆ 보관·닫기 순으로 정리하고, 닫기는 머리 오른쪽 위에 고정했습니다.)
- **모바일 390×844**: 상세·방법론 모달이 화면 폭을 넘지 않도록 backdrop 여백을 없애고, 헤더·도메인 탭·필터 바·
  카드 비교 체크·비교 바 버튼의 터치 영역을 34~40px로 올렸으며, 장르 블록 머리(제목 + 전체 링크 / 건수)의 줄바꿈을 정리했습니다.
- **라이트 테마 대비**: 강조색(빔·바다·초록·노랑·빨강·회색)을 라이트 배경에서 4.2:1 이상으로 다시 잡고,
  기본 버튼은 흰 글자 + 진한 호박색으로, 패널·보더는 조금 진하게 조정했습니다.
- **거름 0건 정리**: 지금 설정에서 거름 항목이 없으면 빨간 점이 붙은 빈 섹션을 숨깁니다(요약 칩의 `거름 0`으로 충분).

## v3.4 — KO / EN 다국어 (2026-11-25)

- **헤더 토글 `KO | EN`**: 테마 토글 옆 세그먼트. 390px에서도 한 줄에 들어가고(가로 넘침 0), 버튼 터치 영역은 34~38px.
- **언어 결정 순서**: ① URL `?lang=ko|en` ② `localStorage`(`pharos-lang`) ③ `navigator.language` — `ko`로 시작하면 한국어, 그 외 모든 해외 브라우저는 영어.
- **전환 시 함께 바뀌는 것**: `<html lang>`, `<title>`, 메타 설명·OG, URL의 `lang`, 🔗 링크 복사 딥링크. 도메인·비교군·비교·프리셋·필터 등 화면 상태는 URL로 유지된 채 다시 열린다.
- **UI 사전 `js/i18n.js`**: 헤더·히어로·검색·도메인/대분류/비교군·필터 칩·미세조정 드로어(프리셋·가중치·하드 필터·용어 도움말)·판정 배지(`Recommended`/`Conditional`/`Filtered`)·3축(`User Rating`/`Objective Trust`/`AI Review`)·상세 모달(`Facts`/`Opinion`/`Verdict by tier`/`Signals`/`Alternatives`/`Reviews`/`Monetization`/`Updates`/`Sources`)·비교 표(`Best` 배지·`Basis` 열)·방법론 모달·토스트·오류 화면·푸터까지 100% 영문.
- **영문 데이터 `data/en/` (v35 분할)**: 예전 단일 `data/en.json`(3,661종 32.33MB)을 첫 화면에서 받지 않도록 나눴다 — `core.json`(53.7KB: 카탈로그 라벨·필터 팩·장르·홈 문구) + `index.json`(1.17MB: 항목 요약 — 이름·한 줄·대표 티어 한 줄·장르·개발사)을 먼저 받고, 상세 문장은 비교군 청크 `data/en/{domain}/{arena}.json`(101개 · 중앙 164KB · 최대 773KB)으로 그 비교군을 열 때만 받는다. 원본은 계속 `projects/pharos/data/en.json` 하나이고 `sync_web_data.py` 가 사본만 나눈다. 오버레이 내용은 그대로다: 카탈로그 + 항목의 `one_liner`·`tagline`·`verdict.one_liner/reasons/condition_notes`·`arena_notes`·3축 서술·티어 라벨·가격 표기·`limits`·`notes`·`facts`·리뷰 서술·과금·업데이트·한계·`score_notes`·출처·flags 메모. 영어 모드에서만 받고, `data.js` 가 원본 항목에 오버레이로 병합한다(원본 한국어 데이터는 그대로 단일 소스).
- **카드·타일 헤드라인은 직접 쓴 영어**: 대표 티어 한 줄과 판정 한 줄은 기계 번역이 아니라 문맥을 살려 다시 썼다(`Start free and the files stay yours`, `High stars, filtered out` 등).
- **검증**: `validate.py` 가 67/67·14/14·10/10·3/3 커버리지와 한글 잔존 0을 검사(누락 시 FAIL). EN 화면의 한글 잔존은 지금 `smoke_v21`·`smoke_v26`·`smoke_v28`·`smoke_v31`·`smoke_v35` 가 화면별로 확인합니다.

## 검증

```bash
python3 projects/pharos/schema/validate.py                    # 데이터 전량(3,661종) — 배포 전 필수
python3 projects/pharos/scripts/check_en_leaks.py --all       # 영문 화면 한글 누출 0건
python3 projects/pharos/scripts/smoke_v21.py                  # 로컬 web/ (임의 포트로 서버를 띄운다)
# … smoke_v22_brand · v23_pledge · v26_media · v28_lighthouse_v3 · v30_encyclopedia · v31_split_media · v35_split_data
python3 projects/pharos/scripts/smoke_v35_split_data.py --live   # 같은 항목을 라이브에서
```

- 8종 스모크는 `web/` 폴더를 임시 HTTP 서버 루트로 띄워(포트 자동 할당) **web/ 단독 배포 조건** 그대로 검증하고,
  `--live` 로 `https://aira1346.github.io/pharos/` 를 같은 항목으로 검사합니다. 건수 단언은 카탈로그·인덱스에서
  계산하므로 데이터를 늘려도 테스트가 낡지 않습니다.
- 각 스모크가 보는 범위는 `../scripts/README.md` 5절 표에 있습니다. 회귀 검증의 정본은 이 8종이며,
  구형 `tests/verify_ui.py` 는 v36 에서 삭제했습니다.
- 데이터 쪽은 `python3 projects/pharos/schema/validate.py` 로 별도 검증합니다
  (스키마·카탈로그 계층·의미 규칙·판정 재계산·인덱스 신선도·음성 테스트·완결작 면제·impact 3단계·아이콘·**영문 3,661/3,661**·웹 사본 일치·등대·사전).

## 계산 외 원칙

- 카드/모달의 수치는 모두 분할 데이터와 현재 설정에서 계산됩니다. 점수·판정 하드코딩 없음.
- 확인하지 못한 값은 ⚪/'미확인'으로 표시하고 추정으로 채우지 않습니다.
- 화면은 데이터의 `verdict`(기록값)와 현재 설정 재계산값을 나란히 보여 줍니다. 다르면 설정 때문이며,
  상세의 '계산 과정'에서 어느 규칙이 적용됐는지 확인할 수 있습니다.
- 파로스는 어필리에이트·유료 광고·협찬 배치를 쓰지 않습니다. 이의제기·정정은 GitHub Issue 로 받습니다.
