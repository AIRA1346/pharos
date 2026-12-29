/**
 * Pharos — 등대(Lighthouse) v4.50: 등대를 화면의 주인공으로 복원한 리듬 재배치 + 시네마틱 뽑기 연출.
 *
 * 바뀐 점 (v4.50)
 *  - v4.49 에서 22px 인라인 아이콘으로 줄었던 등대를 다시 화면의 주인공으로 되돌렸다.
 *    · 초기: 가운데 정렬 큰 등대(모바일 72px · 데스크톱 88~96px) + 앰버 후광 + `LIGHTHOUSE · 등대` 킥커
 *      + 짧은 헤드라인 + 한 줄 설명. 터치 영역 80×80(모바일) · 104×104(데스크톱).
 *    · 결과: 히어로 바 — 등대(모바일 58px · 데스크톱 64px) + 킥커. 터치 영역 66×66(모바일) · 72×72(데스크톱).
 *      결과를 보는 중에도 등대를 누를 수 있고, 10번째 클릭에 대항해 모드가 전환된다.
 *    · 등대를 누를 때마다 is-tap 빛 파동/펄스 피드백이 돈다(10클릭 대항해 모드의 손맛).
 *  - 결과 카드: 포스터 확대(모바일 92px 폭) · 소개 최대 4줄 · 추천 이유 최대 4줄 · 주의 조건 최대 3줄,
 *    버튼 46~48px. 잘리지 않고 다 읽힌다(극단적으로 긴 EN 문장만 안전장치 clamp).
 *  - 초기 화면은 뷰포트 안 세로 가운데 정렬, 결과 화면은 390×844 카탈로그 배너까지 한 화면,
 *    360×740 은 버튼 bottom ≤ 740 보장(짧은 화면 미디어 쿼리로 등대·패딩 축소).
 *  - 숫자 제거 원칙(작품 수 숫자 없음) · 시네마틱 연출(약 1.8초) 유지.
 *
 * v4.49 바뀐 점
 *  - 상단 설명에서 작품 수 숫자(414종 · 44,748종)를 없애고 짧은 한 줄 설명만 둔다.
 *  - 모바일 한 화면 완결을 위해 상단을 컴팩트 모드로 접고 카드 문장을 2줄 clamp 로 고정했다(이번에 다시 푼다).
 *
 * v4.46 바뀐 점
 *  - 항해 서약 · 단계별 위저드 · 퀘스트(목표 문구/완료) · 잠금 · 1분 리롤 쿨타임을 모두 걷어 냈다.
 *  - 한 화면에서 분야 칩(전체·게임·애니·영화·만화)을 고르고 `추천 받기` 한 번으로 엄선 414종 중
 *    한 작품을 비춘다. 세부 조건(플랫폼·가격·분량·분위기)은 접힌 `고급 필터` 안에 있다.
 *  - 결과 카드는 포스터·제목·등급 칩·최소 메타와 스포 없는 한 줄 소개(+추천 이유)만 보여 주고,
 *    버튼은 `다른 추천` · `자세히 보기` 둘이다.
 *  - 뽑기 연출(약 1.8초)은 CSS 키프레임 + 최소한의 JS 타이머로 돈다: 빔 스캔 → 후보 셔플·충전 →
 *    플레어·링 웨이브·카드 언베일. S·A 는 골드/앰버 오라 + 쉬머, B·C 는 차분한 아이스블루 빔.
 *    prefers-reduced-motion 이면 연출 없이 부드러운 페이드만 한다.
 *
 * 데이터: 엄선 414종은 data/lighthouse-quests.json(스키마 v3.0.0 그대로, 읽기만),
 *        한 줄 소개는 js/lighthouse-lines.js(카탈로그 one_liner 추출) 에서 읽는다.
 *        대항해 모드(등대 그림 10클릭)는 전체 도감(검색 인덱스)에서 뽑는다.
 */

import * as engine from './engine.js?v=4.53';
import { t, getLang } from './i18n.js?v=4.53';
import { $, LS, displayName, displayTagline, esc, iconHtml, indexReady, indexRecords, readStore, recordById, state, writeStore } from './state.js?v=4.53';
import { showDetail } from './detail.js?v=4.53';
import { loadSearchIndex } from './data.js?v=4.53';
import { syncUrl, toast } from './app.js?v=4.53';
import { LH_LINES } from './lighthouse-lines.js?v=4.53';

/** 분야 칩 — 전체 · 게임 · 애니 · 영화 · 만화 */
const LH_CATEGORY_IDS = ['all', 'game', 'anime', 'movie', 'manga'];

/** 게임 플랫폼·가격 — 고급 필터에서만 쓴다. */
const LH_PLATFORMS = ['all', 'pc', 'mobile', 'console'];
const LH_PRICES = ['all', 'free'];

/** 분량/기간 단계(1~3)와 분위기·난이도(chill/normal/hardcore). */
const LH_TIERS = [1, 2, 3];
const LH_DIFFS = ['all', 'chill', 'normal', 'hardcore'];

const LH_MEDIA = ['anime', 'movie', 'manga'];
const LH_WORK_DOMAINS = ['game', 'anime', 'movie', 'manga'];

/** v3.65 — 등대 그림 10번 클릭 이스터에그: 명작 모드 ↔ 대항해 모드(전체 도감 랜덤). */
const LH_EASTER_CLICKS = 10;

/** 게임 플랫폼 표기를 등대 필터 이름으로 좁힌다. */
const LH_GAME_PLATFORMS = ['pc', 'mobile', 'console'];
const lhGamePlatforms = (rec) =>
  Array.isArray(rec?.platforms) ? rec.platforms.filter((p) => LH_GAME_PLATFORMS.includes(p)) : [];

/* ------------------------------------------------------------ 연출 타이밍
   CSS 키프레임의 지연 값과 맞춰 둔다(styles.css · v4.46 등대 연출 블록).
     0~600ms   빔 스캔 · 비네트 · 파문
     500~1200  후보 포스터 셔플 + 중앙 글로우 충전
     1180~     플레어 · 링 웨이브 · 카드 언베일, 1800 에 정리
   prefers-reduced-motion 이면 연출을 건너뛴다. */
const LH_REVEAL_AT = 1180;
const LH_REVEAL_END = 1800;

const lhReveal = { token: 0, timers: [] };

function lhReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function lhCancelReveal() {
  lhReveal.token += 1;
  for (const id of lhReveal.timers) clearTimeout(id);
  lhReveal.timers = [];
}

/* --------------------------------------------------------------- 읽기 도우미 */

const lhText = (row, field) =>
  String((getLang() === 'en' ? row?.[`${field}_en`] : row?.[`${field}_ko`]) ?? '').trim();

const lhCategoryMeta = (id) => (state.lh.data?.categories || []).find((row) => row.id === id) || null;

/** 분량·기간 단계 문구 — 분야마다 다르고, 분야를 정하기 전에는 '전체' 기준을 쓴다. */
function lhTierMeta(tier) {
  const cat = state.lh.filters.category;
  const key = cat === 'game' || LH_MEDIA.includes(cat) ? cat : 'all';
  const rows = state.lh.data?.tiers?.[key] || state.lh.data?.tiers?.all || [];
  return rows.find((row) => row.tier === Number(tier)) || null;
}

/** 엄선 414종을 같은 모양(entry)으로 편다. */
function lhEntries(category = 'all') {
  const data = state.lh.data;
  if (!data) return [];
  const out = [];
  if (category === 'all' || category === 'game') {
    for (const game of data.games || []) {
      out.push({
        id: game.game_id,
        category: 'game',
        free_to_play: !!game.free_to_play,
        platforms: game.platforms || [],
        quests: game.quests || [],
        badge: game.lighthouse_badge || 'recommend',
        why: lhText(game, 'why'),
        condition: lhText(game, 'condition'),
        easter: false,
      });
    }
  }
  for (const key of LH_MEDIA) {
    if (category !== 'all' && category !== key) continue;
    for (const row of data.media?.[key] || []) {
      out.push({
        id: row.item_id,
        category: key,
        free_to_play: null,
        platforms: [],
        quests: row.quests || [],
        badge: row.lighthouse_badge || 'recommend',
        why: lhText(row, 'why'),
        condition: lhText(row, 'condition'),
        easter: false,
      });
    }
  }
  return out;
}

/** 대항해 모드 — 큐레이션 밖 작품도 같은 모양으로 쓰도록 최소 엔트리를 만든다. */
function lhEasterEntry(rec) {
  if (!rec || !LH_WORK_DOMAINS.includes(rec.domain)) return null;
  return {
    id: rec.id,
    category: rec.domain,
    free_to_play: rec.domain === 'game' ? Boolean(rec.free) : null,
    platforms: lhGamePlatforms(rec),
    quests: [],
    badge: rec.verdict === 'recommend' ? 'recommend' : 'caution',
    why: '',
    condition: '',
    easter: true,
  };
}

const lhEntryById = (id) =>
  lhEntries('all').find((entry) => entry.id === id)
  || (state.lh.easter ? lhEasterEntry(recordById(id)) : null);

/* ------------------------------------------------------------ 저장(localStorage)

   v4.46 — 저장 모양을 단순화했다(version 4): { filters, current, last_item_id }.
   v3 이하의 옛 저장값(서약 · history · skips · reroll_ready_at · 퀘스트 tier/difficulty)은
   오류 없이 읽어서 쓸 수 있는 것(분야·세부 조건·마지막 추천 작품)만 남기고 버린다. */

const lhTierValue = (value, fallback) => {
  if (value === 'all') return 'all';
  if (LH_TIERS.includes(Number(value))) return Number(value);
  return fallback;
};

function lhLoadState() {
  const raw = readStore(LS.lighthouse, null);
  if (!raw || typeof raw !== 'object') return;
  const filters = raw.filters || {};
  if (LH_CATEGORY_IDS.includes(filters.category)) state.lh.filters.category = filters.category;
  else state.lh.filters.category = 'all';
  if (LH_PRICES.includes(filters.price)) state.lh.filters.price = filters.price;
  if (LH_PLATFORMS.includes(filters.platform)) state.lh.filters.platform = filters.platform;
  if (filters.tier !== undefined) state.lh.filters.tier = lhTierValue(filters.tier, state.lh.filters.tier);
  if (LH_DIFFS.includes(filters.difficulty)) state.lh.filters.difficulty = filters.difficulty;
  const last = typeof raw.last_item_id === 'string' ? raw.last_item_id : raw.last_game_id;
  if (typeof last === 'string') state.lh.lastItemId = last;
  const current = raw.current;
  const currentId = typeof current?.item_id === 'string'
    ? current.item_id
    : typeof current?.game_id === 'string'
      ? current.game_id
      : null;
  if (currentId) {
    const easter = current.mode === 'easter';
    state.lh.current = {
      item_id: currentId,
      category: LH_WORK_DOMAINS.includes(current.category) ? current.category : (easter ? 'game' : 'game'),
      mode: easter ? 'easter' : undefined,
      drawn_at: typeof current.issued_at === 'string' ? current.issued_at : null,
      filters: { ...state.lh.filters },
    };
    if (easter) state.lh.easter = true;
  }
}

function lhSaveState() {
  writeStore(LS.lighthouse, {
    version: 4,
    filters: state.lh.filters,
    current: state.lh.current,
    last_item_id: state.lh.lastItemId,
  });
}

/* ---------------------------------------------------------------- 데이터 로드 */

/** 랜딩용 요약(2KB) — 엄선 작품 수. 본 데이터(1.3MB)는 등대 화면이 열릴 때 받는다. */
export async function loadLighthouseSummary() {
  try {
    const res = await fetch('./data/lighthouse-summary.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    if (!data || typeof data !== 'object') throw new Error('empty');
    state.lh.summary = data;
  } catch {
    state.lh.summary = null;
  }
}

let lhPending = null;
let lhWatch = false;

/** 본 데이터가 아직 없으면 받는다 — 여러 번 불러도 한 번만 요청한다. */
export function ensureLighthouseData() {
  if (state.lh.data) return Promise.resolve(state.lh.data);
  if (!lhPending) {
    lhPending = loadLighthouse().finally(() => {
      lhPending = null;
    });
  }
  return lhPending.then(() => state.lh.data);
}

/** 저장된 등대 상태만 먼저 읽는다 — 본 데이터 없이도 카드를 그릴지 판단한다. */
export function hydrateLighthouseState() {
  lhLoadState();
}

export async function loadLighthouse() {
  try {
    const res = await fetch('./data/lighthouse-quests.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    if (!Array.isArray(data.games) || !data.games.length) throw new Error('empty');
    state.lh.data = data;
    lhPruneCurrent();
  } catch (err) {
    state.lh.data = null;
    state.lh.loadError = err?.message || String(err);
  }
}

/** 저장된 추천 작품이 목록에서 사라졌으면 비운다(데이터 개편 대비). */
function lhPruneCurrent() {
  const current = state.lh.current;
  if (!current) return;
  if (current.mode === 'easter' && !indexReady()) return;
  const entry = lhEntryById(current.item_id);
  if (!entry) {
    state.lh.current = null;
    lhSaveState();
  }
}

/* ------------------------------------------------------------------ 추첨 풀 */

/** 엄선 414종에서 지금 조건에 맞는 작품 목록. */
function lhPoolEntries() {
  if (!state.lh.data) return [];
  const { category, price, platform, tier, difficulty } = state.lh.filters;
  const cat = LH_CATEGORY_IDS.includes(category) ? category : 'all';
  const out = [];
  for (const entry of lhEntries(cat)) {
    if (entry.category === 'game') {
      if (price === 'free' && !entry.free_to_play) continue;
      if (platform !== 'all' && !(entry.platforms || []).includes(platform)) continue;
    }
    if (tier !== 'all' || difficulty !== 'all') {
      const ok = (entry.quests || []).some(
        (quest) => (tier === 'all' || quest.tier === Number(tier)) && (difficulty === 'all' || quest.difficulty === difficulty),
      );
      if (!ok) continue;
    }
    out.push(entry);
  }
  return out;
}

/** 대항해 모드 후보 — 전체 도감에서 분야·게임 플랫폼/가격 조건만 거른다. */
function lhEasterCandidates() {
  if (!indexReady()) return [];
  const { category, platform, price } = state.lh.filters;
  const domains = LH_CATEGORY_IDS.includes(category) && category !== 'all' ? [category] : LH_WORK_DOMAINS;
  const pool = indexRecords().filter((rec) => {
    if (!rec?.id || !domains.includes(rec.domain)) return false;
    if (rec.domain !== 'game') return true;
    if (price === 'free' && !rec.free) return false;
    if (platform !== 'all' && !lhGamePlatforms(rec).includes(platform)) return false;
    return true;
  });
  return pool;
}

/** 직전 추천 1개를 빼서 같은 작품이 연달아 나오지 않게 한다. */
function lhWithoutLast(pool) {
  if (pool.length > 1 && state.lh.lastItemId) {
    const fresh = pool.filter((row) => row.id !== state.lh.lastItemId);
    if (fresh.length) return fresh;
  }
  return pool;
}

const lhPickRandom = (pool) => pool[Math.floor(Math.random() * pool.length)];

/** 등대 데이터 대신 검색 인덱스(전체 도감)를 한 번 받아 둔다 — 대항해 모드일 때만. */
function lhEnsureEasterIndex() {
  if (indexReady()) return;
  loadSearchIndex(state.core)
    .then(() => {
      if (state.route.view === 'lighthouse') renderLighthouse();
    })
    .catch(() => {});
}

/* ------------------------------------------------------------------- 동작 */

/**
 * 등대 그림 두드리기 — 클릭할 때마다 빛 파동(is-tap)이 돌고, 10번째 클릭에서 명작 모드 ↔ 대항해 모드를 바꾼다.
 * v4.50 — 결과를 보고 있을 때도(히어로 바의 등대) 똑같이 동작한다.
 */
export function lhPokeMark() {
  state.lh.markClicks += 1;
  const mark = document.querySelector('.lh-symbol');
  if (mark) {
    mark.classList.remove('is-tap');
    void mark.offsetWidth; // 애니메이션 재시작
    mark.classList.add('is-tap');
  }
  if (state.lh.markClicks < LH_EASTER_CLICKS) return;
  state.lh.markClicks = 0;
  state.lh.easter = !state.lh.easter;
  // 대항해 모드에서 빠져나올 때, 대항해 전용으로 뽑은 카드면 비운다(큐레이션에 있는 작품이면 일반 카드로 이어 간다).
  const cur = state.lh.current;
  if (!state.lh.easter && cur?.mode === 'easter') {
    const curated = lhEntryById(cur.item_id);
    if (curated) {
      state.lh.current = { item_id: curated.id, category: curated.category, drawn_at: cur.drawn_at, filters: { ...state.lh.filters } };
    } else {
      state.lh.current = null;
    }
    lhSaveState();
  }
  if (state.lh.easter) lhEnsureEasterIndex();
  renderLighthouse();
}

/** 분야 칩 · 고급 필터 선택. */
export function lhPick(group, value) {
  const f = state.lh.filters;
  if (group === 'category') {
    if (!LH_CATEGORY_IDS.includes(value)) return;
    f.category = value;
  } else if (group === 'platform') {
    if (!LH_PLATFORMS.includes(value)) return;
    f.platform = value;
  } else if (group === 'price') {
    if (!LH_PRICES.includes(value)) return;
    f.price = value;
  } else if (group === 'tier') {
    if (value === 'all') f.tier = 'all';
    else if (LH_TIERS.includes(Number(value))) f.tier = Number(value);
    else return;
  } else if (group === 'difficulty') {
    if (!LH_DIFFS.includes(value)) return;
    f.difficulty = value;
  } else {
    return;
  }
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
  const sel = group === 'category'
    ? `[data-lh-cat="${value}"]`
    : `[data-lh-pick="${group}"][data-lh-value="${esc(value)}"]`;
  document.querySelector(sel)?.focus?.({ preventScroll: true });
}

/** 고급 필터 펼침/접힘 — 화면을 다시 그리지 않고 패널만 여닫는다(카드·연출을 건드리지 않음). */
export function lhToggleAdv(force) {
  const open = typeof force === 'boolean' ? force : !state.lh.advOpen;
  state.lh.advOpen = open;
  const panel = document.getElementById('lhAdv');
  const btn = document.querySelector('[data-lh-adv]');
  if (panel) panel.hidden = !open;
  if (btn) btn.setAttribute('aria-expanded', String(open));
}

/** 추천 뽑기 — 엄선 414종(또는 대항해 모드 전체 도감)에서 한 작품을 고르고 연출을 재시작한다. */
export async function lhDraw() {
  lhCancelReveal();
  if (state.lh.easter) return lhDrawEaster();
  if (!state.lh.data) {
    try {
      await ensureLighthouseData();
    } catch {
      /* 아래에서 안내 */
    }
    if (!state.lh.data) {
      toast(t('lh.toast.noData'));
      return;
    }
  }
  const pool = lhPoolEntries();
  if (!pool.length) {
    toast(t('lh.toast.noMatch'));
    return;
  }
  const entry = lhPickRandom(lhWithoutLast(pool));
  state.lh.current = {
    item_id: entry.id,
    category: entry.category,
    drawn_at: new Date().toISOString(),
    filters: { ...state.lh.filters },
  };
  state.lh.lastItemId = entry.id;
  lhNextThumbs = lhRevealThumbs(pool, entry.id);
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
  lhStartReveal();
}

async function lhDrawEaster() {
  if (!indexReady()) {
    try {
      await loadSearchIndex(state.core);
    } catch {
      toast(t('lh.toast.noData'));
      return;
    }
  }
  const pool = lhEasterCandidates();
  if (!pool.length) {
    toast(t('lh.toast.noMatch'));
    return;
  }
  const cand = lhPickRandom(lhWithoutLast(pool));
  state.lh.current = {
    item_id: cand.id,
    category: cand.domain,
    drawn_at: new Date().toISOString(),
    mode: 'easter',
    filters: { ...state.lh.filters },
  };
  state.lh.lastItemId = cand.id;
  lhNextThumbs = lhRevealThumbs(pool, cand.id);
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
  lhStartReveal();
}

/* ------------------------------------------------------------------ 연출 */

let lhNextThumbs = null;

/** 셔플에 쓸 후보 포스터 — 현재 풀에서 8장을 뽑고 마지막에 선택된 작품을 둔다. */
function lhRevealThumbs(pool, selectedId) {
  const ids = pool.map((row) => row.id).filter((id) => id !== selectedId);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const out = [];
  for (const id of ids.slice(0, 8)) {
    const rec = recordById(id);
    if (rec?.icon) out.push(rec);
  }
  const sel = recordById(selectedId);
  if (sel) out.push(sel);
  return out;
}

function lhStartReveal() {
  lhNextThumbs = null;
  const stage = document.querySelector('[data-lh-stage]');
  if (!stage) return;
  const reduced = lhReducedMotion();
  // 카드가 화면 아래에 걸쳐 있으면 연출이 보이도록 최소한만 스크롤한다.
  const rect = stage.getBoundingClientRect();
  if (rect.top > window.innerHeight - 140 || rect.bottom > window.innerHeight + 24) {
    stage.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }
  if (reduced) {
    stage.classList.add('is-soft');
    return;
  }
  const token = (lhReveal.token += 1);
  stage.classList.add('is-playing');
  const onReveal = () => {
    if (token !== lhReveal.token || !stage.isConnected) return;
    stage.classList.add('is-revealed');
  };
  const onDone = () => {
    if (token !== lhReveal.token || !stage.isConnected) return;
    stage.classList.remove('is-playing');
    stage.classList.add('is-done');
    stage.querySelector('[data-lh-card]')?.focus?.({ preventScroll: true });
  };
  lhReveal.timers.push(setTimeout(onReveal, LH_REVEAL_AT));
  lhReveal.timers.push(setTimeout(onDone, LH_REVEAL_END));
}

/* ------------------------------------------------------------------ 화면 */

/** 분야 배지 — 🎮 게임 / 📺 애니 / 🎬 영화 / 📖 만화 */
function lhCategoryBadge(category) {
  const meta = lhCategoryMeta(category);
  return `<span class="lh-cat-badge lh-cat-badge--${esc(category)}">${esc(lhText(meta, 'badge') || category)}</span>`;
}

/** 결과 카드의 한 줄 소개 — 카탈로그 one_liner(js/lighthouse-lines.js), 없으면 추천 이유. */
function lhIntroText(entry, rec) {
  if (entry.easter) return String(rec?.one_liner || '').trim() || t('lh.easter.why');
  const direct = String(rec?.one_liner || '').trim();
  if (direct && !(getLang() === 'en' && direct.includes('…'))) return direct;
  const row = LH_LINES[entry.id] || LH_LINES[rec?.id] || null;
  const line = row ? String(getLang() === 'en' ? row.en : row.ko).trim() : '';
  return line || entry.why || '';
}

/** 추천 이유 — 한 줄 소개와 겹치지 않을 때만 따로 보여 준다. */
function lhReasonText(entry, intro) {
  if (entry.easter) return '';
  const why = String(entry.why || '').trim();
  return why && why !== intro ? why : '';
}

function lhAdvActiveCount() {
  const { price, platform, tier, difficulty } = state.lh.filters;
  let n = 0;
  if (state.lh.filters.category === 'game' || state.lh.filters.category === 'all') {
    if (platform !== 'all') n += 1;
    if (price !== 'all') n += 1;
  }
  if (!state.lh.easter) {
    if (tier !== 'all') n += 1;
    if (difficulty !== 'all') n += 1;
  }
  return n;
}

function lhOptButton(group, value, label, sub, active) {
  return `<button type="button" class="lh-opt${active ? ' is-on' : ''}" role="radio" aria-checked="${active ? 'true' : 'false'}" data-lh-pick="${group}" data-lh-value="${esc(value)}"${sub ? ` title="${esc(sub)}"` : ''}>${esc(label)}</button>`;
}

function lhAdvRow(label, group, options) {
  return `
      <div class="lh-adv-row">
        <span class="lh-adv-label">${esc(label)}</span>
        <div class="lh-adv-opts" role="radiogroup" aria-label="${esc(label)}">${options}</div>
      </div>`;
}

function lhAdvPanelHtml() {
  const { category, price, platform, tier, difficulty } = state.lh.filters;
  const cat = LH_CATEGORY_IDS.includes(category) ? category : 'all';
  const easter = state.lh.easter;
  const showGame = cat === 'game' || cat === 'all';
  const any = t('lh.adv.any');
  const rows = [];
  if (showGame) {
    rows.push(
      lhAdvRow(
        t('lh.adv.platform'),
        'platform',
        LH_PLATFORMS.map((v) =>
          lhOptButton('platform', v, v === 'all' ? any : v === 'pc' ? 'PC' : v === 'mobile' ? t('lh.opt.mobile') : t('lh.opt.console'), '', platform === v),
        ).join(''),
      ),
    );
    rows.push(
      lhAdvRow(
        t('lh.adv.price'),
        'price',
        LH_PRICES.map((v) => lhOptButton('price', v, v === 'all' ? any : t('lh.adv.free'), '', price === v)).join(''),
      ),
    );
  }
  if (!easter) {
    const tierOptions = [`<button type="button" class="lh-opt${tier === 'all' ? ' is-on' : ''}" role="radio" aria-checked="${tier === 'all' ? 'true' : 'false'}" data-lh-pick="tier" data-lh-value="all">${esc(any)}</button>`];
    for (const n of LH_TIERS) {
      const meta = lhTierMeta(n);
      tierOptions.push(lhOptButton('tier', String(n), lhText(meta, 'label') || `${n}`, lhText(meta, 'window'), tier === n));
    }
    rows.push(lhAdvRow(t('lh.adv.tier'), 'tier', tierOptions.join('')));
    const mood = cat === 'game' ? t('lh.adv.difficulty') : t('lh.adv.mood');
    const diffOptions = LH_DIFFS.map((v) =>
      lhOptButton('difficulty', v, v === 'all' ? any : t(`lh.adv.${v === 'hardcore' ? 'deep' : v}`), '', difficulty === v),
    ).join('');
    rows.push(lhAdvRow(mood, 'difficulty', diffOptions));
  }
  let poolLine;
  if (easter) {
    // v4.49 — 작품 수 숫자는 노출하지 않는다. 조건에 맞는 작품이 있는지만 알린다.
    const n = indexReady() ? lhEasterCandidates().length : -1;
    poolLine = n < 0
      ? esc(t('lh.easter.loading'))
      : n
        ? esc(t('lh.easter.count'))
        : `${esc(t('lh.adv.zero'))} ${esc(t('lh.adv.zeroHint'))}`;
  } else if (!state.lh.data) {
    poolLine = esc(t('lh.toast.loading'));
  } else {
    const n = lhPoolEntries().length;
    poolLine = n ? esc(t('lh.adv.count')) : `${esc(t('lh.adv.zero'))} ${esc(t('lh.adv.zeroHint'))}`;
  }
  return `
    <div class="lh-adv" id="lhAdv"${state.lh.advOpen ? '' : ' hidden'}>
      ${rows.join('')}
      <p class="lh-pool" data-lh-pool>${poolLine}</p>
    </div>`;
}

function lhHubHtml(compact = false) {
  const cat = LH_CATEGORY_IDS.includes(state.lh.filters.category) ? state.lh.filters.category : 'all';
  const advOn = lhAdvActiveCount();
  const open = Boolean(state.lh.advOpen);
  // v4.49 — 결과가 떠 있는 컴팩트 모드에서는 큰 `추천 받기` 버튼을 숨긴다(카드 안 `다른 추천`이 같은 역할).
  return `
    <div class="lh-hub${compact ? ' lh-hub--compact' : ''}">
      <div class="lh-fields" role="radiogroup" aria-label="${esc(t('lh.fields.aria'))}">
        ${LH_CATEGORY_IDS.map((id) => `<button type="button" class="lh-field${cat === id ? ' is-on' : ''}" role="radio" aria-checked="${cat === id ? 'true' : 'false'}" data-lh-cat="${id}">${esc(t(`lh.cat.${id}`))}</button>`).join('')}
      </div>
      ${compact ? '' : `<button type="button" class="primary-btn lh-go" data-lh-draw>${esc(t('lh.draw'))}</button>`}
      <button type="button" class="lh-adv-btn" data-lh-adv aria-expanded="${open ? 'true' : 'false'}" aria-controls="lhAdv">${esc(t('lh.adv.toggle'))}${advOn ? `<span class="lh-adv-badge" aria-hidden="true">${advOn}</span>` : ''}<span class="lh-adv-caret" aria-hidden="true">▾</span></button>
      ${lhAdvPanelHtml()}
    </div>`;
}

function lhCineHtml(thumbs) {
  const rows = Array.isArray(thumbs) ? thumbs : [];
  return `
      <div class="lh-cine" aria-hidden="true" data-lh-cine>
        <div class="lh-cine-bg"></div>
        <span class="lh-cine-ripple"></span>
        <span class="lh-cine-ripple lh-cine-ripple--2"></span>
        <span class="lh-cine-beam lh-cine-beam--a"></span>
        <span class="lh-cine-beam lh-cine-beam--b"></span>
        <div class="lh-cine-slot">
          ${rows.map((rec, i) => `<span class="lh-cine-thumb" style="--i:${i};--rot:${(i % 2 ? 1 : -1) * (2 + (i % 3))}deg">${iconHtml(rec, 'detail')}</span>`).join('')}
        </div>
        <span class="lh-cine-core"></span>
        <span class="lh-cine-ring"></span>
        <span class="lh-cine-flare"></span>
        <span class="lh-cine-shimmer"></span>
      </div>`;
}

/** 지금 결과 카드를 실제로 그릴 수 있는 상태인가(데이터·인덱스 준비 포함). */
function lhHasCard(current) {
  if (!current) return false;
  if (current.mode === 'easter') {
    if (!indexReady()) return false;
  } else if (!state.lh.data) {
    return false;
  }
  return Boolean(lhEntryById(current.item_id) && recordById(current.item_id));
}

function lhResultStageHtml(current) {
  // v4.49 — 추천 전에는 빈 무대 안내 상자를 그리지 않는다(한 줄 설명이 같은 안내를 한다).
  if (!current) return '';
  const entry = lhEntryById(current.item_id);
  const rec = recordById(current.item_id);
  if (!state.lh.data && current.mode !== 'easter') {
    return `<div class="lh-stage" data-lh-stage><div class="lh-empty"><span class="lh-empty-glyph" aria-hidden="true">🚨</span><h1>${esc(t('lh.toast.loading'))}</h1><p>${esc(t('lh.idleHint'))}</p></div></div>`;
  }
  if ((!entry || !rec) && current.mode === 'easter' && !indexReady()) {
    return `<div class="lh-stage" data-lh-stage><div class="lh-empty"><span class="lh-empty-glyph" aria-hidden="true">🌊</span><h1>${esc(t('lh.easter.loading'))}</h1></div></div>`;
  }
  if (!entry || !rec) return '';
  const grade = String(rec.rating || '').toUpperCase();
  const hi = grade === 'S' || grade === 'A';
  const easter = Boolean(entry.easter);
  const pending = engine.isPending(rec);
  const ratingChip = pending
    ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : engine.ratingBadgeHtml(rec);
  const caution = entry.badge === 'caution';
  const cautionChip = caution
    ? `<span class="lh-chip lh-chip--caution" title="${esc(t('lh.caution.title'))}">⚠️ ${esc(t('lh.caution.badge'))}</span>`
    : '';
  const intro = lhIntroText(entry, rec);
  const reason = lhReasonText(entry, intro);
  const condition = entry.condition || (easter && caution ? t('lh.easter.condition') : '');
  const genreMap = getLang() === 'en' ? (state.core?.en?.core?.genres || {}) : null;
  const metaLine = [
    state.cat.categoryLabel(rec.category),
    ...(rec.genres || []).slice(0, 3).map((g) => (genreMap && genreMap[g]) || g),
  ]
    .filter(Boolean)
    .join(' · ');
  const tagline = String(displayTagline(rec) || '').trim();
  return `
    <div class="lh-stage${hi ? ' is-hi' : ' is-lo'}" data-lh-stage data-lh-grade="${esc(grade)}">
      ${easter ? `<div class="lh-easter-banner"><span class="lh-easter-chip">${esc(t('lh.easter.badge'))}</span><p>${esc(t('lh.easter.resultNote'))}</p></div>` : ''}
      <article class="lh-rec${hi ? ' is-hi' : ' is-lo'}" tabindex="-1" data-lh-card data-lh-item="${esc(entry.id)}" data-lh-category-view="${esc(entry.category)}" data-lh-grade="${esc(grade)}">
        <div class="lh-rec-head">
          <div class="lh-rec-poster">${iconHtml(rec, 'detail')}</div>
          <div class="lh-rec-id">
            <div class="lh-rec-chips">
              ${lhCategoryBadge(entry.category)}
              ${ratingChip}
              ${cautionChip}
            </div>
            <h2 class="lh-rec-title">${esc(displayName(rec))}</h2>
            ${metaLine ? `<p class="lh-rec-meta">${esc(metaLine)}</p>` : ''}
          </div>
        </div>
        ${tagline ? `<p class="lh-rec-tag">${esc(tagline)}</p>` : ''}
        ${intro ? `<p class="lh-rec-line">${esc(intro)}</p>` : ''}
        ${reason ? `<p class="lh-rec-why"><b>${esc(t('lh.why.label'))}</b> ${esc(reason)}</p>` : ''}
        ${condition ? `<p class="lh-rec-cond"><b>${esc(t('lh.caution.label'))}</b> ${esc(condition)}</p>` : ''}
        <div class="lh-rec-actions">
          <button type="button" class="primary-btn lh-reroll" data-lh-reroll>${esc(t('lh.reroll'))}</button>
          <button type="button" class="ghost-btn lh-detail-btn" data-lh-detail="${esc(entry.id)}">${esc(t('lh.detail'))} →</button>
        </div>
      </article>
      ${lhCineHtml(lhNextThumbs)}
    </div>`;
}

function lhCatalogBanner() {
  return `
      <a class="lh-catalog-banner" href="?lang=${esc(state.lang)}&domain=catalog" data-action="catalog">
        <span class="lh-catalog-main">
          <span class="lh-catalog-kicker">${esc(t('lh.catalog.kicker'))}</span>
          <strong class="lh-catalog-link">${esc(t('lh.catalog.link'))}<span class="lh-catalog-arrow" aria-hidden="true">→</span></strong>
        </span>
        <span class="lh-catalog-sub">${esc(t('lh.catalog.sub'))}</span>
      </a>`;
}

function lhScreenHtml() {
  const easter = state.lh.easter;
  const current = state.lh.current;
  // 결과 카드가 떠 있으면 `is-result` — 위쪽 제어 영역을 컴팩트하게 접는다.
  const compact = lhHasCard(current);
  const title1 = t(easter ? 'lh.easter.l1' : 'lh.landing.l1');
  const title2 = t(easter ? 'lh.easter.l2' : 'lh.landing.l2');
  return `
    <section class="lh lh--v450${compact ? ' is-result' : ''}${easter ? ' lh--easter' : ''}">
      <header class="lh-masthead">
        <picture class="lh-symbol" data-lh-mark role="button" tabindex="0" aria-label="${esc(t('lh.easter.markAria'))}">
          <source srcset="./assets/brand/pharos-lighthouse.webp" type="image/webp" />
          <img src="./assets/brand/pharos-lighthouse.png" alt="" width="406" height="560" aria-hidden="true" decoding="async" fetchpriority="high" />
        </picture>
        <div class="lh-masthead-meta">
          <p class="lh-landing-kicker">${esc(t('lh.kicker'))}</p>
          ${easter ? `<span class="lh-easter-badge">${esc(t('lh.easter.badge'))}</span>` : ''}
        </div>
        ${compact
    ? `<h1 class="sr-only">${esc(title1)} ${esc(title2)}</h1>`
    : `<h1 class="lh-landing-title">
          <span>${esc(title1)}</span>
          <span class="hl">${esc(title2)}</span>
        </h1>
        <p class="lh-landing-lede">${esc(t(easter ? 'lh.easter.lede' : 'lh.landing.lede'))}</p>
        ${easter ? `<p class="lh-easter-note">${esc(t('lh.easter.note'))}<br />${esc(t('lh.easter.backNote'))}</p>` : ''}`}
      </header>
      ${lhHubHtml(compact)}
      ${lhResultStageHtml(current)}
      ${lhCatalogBanner()}
    </section>`;
}

export function renderLighthouse() {
  const wrap = $('view');
  if (!wrap) return;
  lhCancelReveal();
  wrap.innerHTML = lhScreenHtml();
  // 본 데이터(엄선 414종)는 등대 화면이 열리면 뒤에서 받는다 — 도착하면 같은 화면을 다시 그린다.
  if (!state.lh.data && !lhWatch) {
    lhWatch = true;
    ensureLighthouseData().finally(() => {
      lhWatch = false;
      if (state.route.view === 'lighthouse') renderLighthouse();
    });
  }
  if (state.lh.easter && !indexReady()) lhEnsureEasterIndex();
}

export async function openLighthouseDetail(id) {
  const rec = recordById(id);
  if (!rec) return;
  state.lastFocus = document.activeElement;
  state.route = { ...state.route, item: id };
  syncUrl('replace');
  await showDetail(id, rec.arenas[0]);
}
