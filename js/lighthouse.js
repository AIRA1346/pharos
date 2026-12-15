/**
 * Pharos — 등대(Lighthouse): 랜딩 → 항해 서약 → 분야 → 조건 → 결과 카드, 잠금·리롤(1분 쿨타임).
 *
 * v3.78 — 모의 광고(5초)를 없애고, 목표를 뽑은 시점부터 1분(60초)이 지나야 새로 뽑을 수 있다.
 * 쿨타임의 기준 시각(reroll_ready_at)은 localStorage(pharos_lighthouse_state_v1)에 저장해
 * 새로고침해도 우회되지 않는다. 목표 데이터는 data/lighthouse-quests.json 을 지연 로딩한다.
 */

import * as engine from './engine.js?v=4.15.1';
import { t, getLang } from './i18n.js?v=4.15.1';
import { $, LS, displayName, esc, iconHtml, indexReady, indexRecords, locale, num, readStore, recordById, state, writeStore } from './state.js?v=4.15.1';
import { showDetail } from './detail.js?v=4.15.1';
import { loadSearchIndex } from './data.js?v=4.15.1';
import { syncUrl, toast } from './app.js?v=4.15.1';

const LH_TIERS = [1, 2, 3];

/** 길이 선택지 — 다른 조건 단계와 같이 '상관없이'(all)가 첫 카드다(v3.70). */
const LH_TIER_OPTIONS = ['all', ...LH_TIERS];

const LH_DIFFICULTIES = ['all', 'chill', 'normal', 'hardcore'];

const LH_CATEGORIES = ['game', 'anime', 'movie', 'manga', 'all'];

const LH_MEDIA = ['anime', 'movie', 'manga'];

/** v3.65 — 등대 그림 10번 클릭 이스터에그: 명작 모드 ↔ 대항해 모드(전체 도감 랜덤). */
const LH_EASTER_CLICKS = 10;

/** v3.78 — 새 목표를 뽑을 수 있을 때까지의 쿨타임(60초). 광고를 보는 대신 기다린다. */
export const LH_REROLL_COOLDOWN_MS = 60 * 1000;

const LH_WORK_DOMAINS = ['game', 'anime', 'movie', 'manga'];

/** 인덱스의 게임 플랫폼 표기(PC·모바일·콘솔)를 등대 필터와 같은 이름으로 좁힌다. */
const LH_GAME_PLATFORMS = ['pc', 'mobile', 'console'];
const lhGamePlatforms = (rec) =>
  Array.isArray(rec?.platforms) ? rec.platforms.filter((p) => LH_GAME_PLATFORMS.includes(p)) : [];
/** 플랫폼 값 → 화면 라벨. */
const lhPlatformLabel = (p) => (p === 'pc' ? 'PC' : p === 'console' ? t('lh.opt.console') : t('lh.opt.mobile'));

/** 서약·분야 화면의 단계 표식 — 조건 단계(1~3)와 숫자를 섞지 않으려고 문자열로 둔다. */
export const LH_PLEDGE = 'pledge';

export const LH_CATEGORY = 'category';

const lhText = (row, field) =>
  row?.easter ? lhEasterText(row, field)
    : String((getLang() === 'en' ? row?.[`${field}_en`] : row?.[`${field}_ko`]) ?? '');

/** 대항해 모드에서 만든 목표는 데이터에 문장이 없다 — 화면 언어로 그때그때 만든다. */
function lhEasterText(quest, field) {
  const rec = recordById(quest.entryId);
  const name = rec ? displayName(rec) : quest.entryId;
  const meta = lhTierMeta(quest.tier);
  if (field === 'title') return t('lh.easter.quest.title', { name });
  if (field === 'desc') return t('lh.easter.quest.desc', { name, tier: lhText(meta, 'window') });
  if (field === 'tip') return t('lh.easter.quest.tip');
  if (field === 'est_time') return lhText(meta, 'window');
  return '';
}

const lhCategoryMeta = (id) => (state.lh.data?.categories || []).find((row) => row.id === id) || null;

/** 분야의 진행 흐름 — 게임만 플랫폼·가격을 묻고, 나머지는 분량/시간부터 시작한다. */
function lhFlow() {
  return state.lh.filters.category === 'game' ? ['platform', 'time', 'difficulty'] : ['time', 'difficulty'];
}

const lhStepTotal = () => lhFlow().length;

/** 단계 문구는 분야마다 다르다 — 분야를 고르기 전(전체 랜덤 포함)에는 중립 문구를 쓴다. */
function lhTierMeta(tier) {
  const key = LH_MEDIA.includes(state.lh.filters.category) || state.lh.filters.category === 'game'
    ? state.lh.filters.category
    : 'all';
  const rows = state.lh.data?.tiers?.[key] || state.lh.data?.tiers?.all || [];
  return rows.find((row) => row.tier === Number(tier)) || null;
}

/** 추첨 단위는 작품이 아니라 퀘스트 — 분야별 데이터를 같은 모양으로 편다. */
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
      });
    }
  }
  return out;
}

const lhEntryById = (id) =>
  lhEntries('all').find((entry) => entry.id === id)
  || (state.lh.easter ? lhEasterEntry(recordById(id)) : null);

/**
 * 대항해 모드 — 큐레이션 목록에 없는 작품도 결과 카드와 상세 이동이 되도록 최소 엔트리를 만든다.
 * 카테고리·무료 여부·플랫폼은 검색 인덱스 레코드에서 그대로 읽는다.
 */
function lhEasterEntry(rec) {
  if (!rec || !LH_WORK_DOMAINS.includes(rec.domain)) return null;
  const platforms = lhGamePlatforms(rec);
  return {
    id: rec.id,
    category: rec.domain,
    free_to_play: rec.domain === 'game' ? Boolean(rec.free) : null,
    // v4.03 — 플랫폼을 모르는 작품을 'PC'로 채우지 않는다(콘솔 전용이 PC로 보이던 버그).
    platforms,
    quests: [],
    badge: rec.verdict === 'recommend' ? 'recommend' : 'caution',
    why: '',
    condition: '',
    easter: true,
  };
}

/** 대항해 모드의 목표 — 데이터 문장 대신 화면 언어로 만드는 표식(easter)만 둔다. */
const lhEasterQuest = (entry, tier, difficulty) => ({
  tier: Number(tier),
  difficulty,
  easter: true,
  entryId: entry.id,
});

/** 목표는 (작품, 단계, 난이도)로 특정된다 — 같은 작품이 같은 단계에 다른 난이도의 목표를 가질 수 있다. */
const lhQuestOf = (entry, tier, difficulty) =>
  (entry?.quests || []).find((quest) => quest.tier === Number(tier) && quest.difficulty === difficulty)
  || (entry?.easter ? lhEasterQuest(entry, tier, difficulty) : null);

/** 저장된 길이 값 → 'all' | 1 | 2 | 3 (모르는 값이면 fallback). */
function lhTierValue(value, fallback) {
  if (value === 'all') return 'all';
  if (LH_TIERS.includes(Number(value))) return Number(value);
  return fallback;
}

function lhLoadState() {
  const raw = readStore(LS.lighthouse, null);
  if (!raw || typeof raw !== 'object') return;
  const filters = raw.filters || {};
  if (LH_CATEGORIES.includes(filters.category)) state.lh.filters.category = filters.category;
  if (filters.price === 'free' || filters.price === 'all') state.lh.filters.price = filters.price;
  if (['pc', 'mobile', 'console', 'all'].includes(filters.platform)) state.lh.filters.platform = filters.platform;
  if (filters.tier !== undefined) state.lh.filters.tier = lhTierValue(filters.tier, state.lh.filters.tier);
  if (LH_DIFFICULTIES.includes(filters.difficulty)) state.lh.filters.difficulty = filters.difficulty;
  if (Array.isArray(raw.history)) {
    state.lh.history = raw.history
      .filter((row) => row && typeof (row.item_id || row.game_id) === 'string')
      .map((row) => ({
        item_id: row.item_id || row.game_id,
        category: LH_CATEGORIES.includes(row.category) && row.category !== 'all' ? row.category : 'game',
        tier: Number(row.tier) || null,
        difficulty: LH_DIFFICULTIES.includes(row.difficulty) ? row.difficulty : null,
        title_ko: row.title_ko || '',
        title_en: row.title_en || '',
        completed_at: row.completed_at || null,
      }))
      .slice(-500);
  }
  if (Number.isFinite(Number(raw.skips))) state.lh.skips = Math.max(0, Number(raw.skips));
  // v3.78 — 쿨타임 기준 시각. 저장된 값이 없으면 이번 목표의 발급 시각 + 60초로 계산한다.
  // (옛 저장값에는 이 필드가 없으므로 이어서 쓰는 사용자도 쿨타임이 이어진다.)
  const readyRaw = Number(raw.reroll_ready_at);
  if (Number.isFinite(readyRaw) && readyRaw > 0) state.lh.rerollReadyAt = readyRaw;
  else if (typeof raw.current?.issued_at === 'string') {
    const issued = Date.parse(raw.current.issued_at);
    if (Number.isFinite(issued)) state.lh.rerollReadyAt = issued + LH_REROLL_COOLDOWN_MS;
  }
  // 대항해 모드에서 뽑은 목표가 잠겨 있으면, 새로고침해도 그 모드로 그린다.
  if (raw.current?.mode === 'easter') state.lh.easter = true;
  const last = typeof raw.last_item_id === 'string' ? raw.last_item_id : raw.last_game_id;
  if (typeof last === 'string') state.lh.lastItemId = last;
  const current = raw.current;
  const currentId = typeof current?.item_id === 'string'
    ? current.item_id
    : typeof current?.game_id === 'string'
      ? current.game_id
      : null;
  if (currentId && LH_TIERS.includes(Number(current.tier))) {
    state.lh.current = {
      item_id: currentId,
      category: LH_CATEGORIES.includes(current.category) && current.category !== 'all' ? current.category : 'game',
      tier: Number(current.tier),
      difficulty: LH_DIFFICULTIES.includes(current.difficulty) ? current.difficulty : null,
      mode: current.mode === 'easter' ? 'easter' : undefined,
      issued_at: current.issued_at || null,
      filters: {
        category: LH_CATEGORIES.includes(current.filters?.category) ? current.filters.category : null,
        price: current.filters?.price === 'free' ? 'free' : 'all',
        platform: ['pc', 'mobile', 'console'].includes(current.filters?.platform) ? current.filters.platform : 'all',
        tier: lhTierValue(current.filters?.tier, Number(current.tier)),
        difficulty: LH_DIFFICULTIES.includes(current.filters?.difficulty) ? current.filters.difficulty : 'all',
      },
    };
    state.lh.filters = { ...state.lh.filters, ...state.lh.current.filters };
  }
}

function lhSaveState() {
  writeStore(LS.lighthouse, {
    version: 3,
    filters: state.lh.filters,
    current: state.lh.current,
    history: state.lh.history,
    skips: state.lh.skips,
    last_item_id: state.lh.lastItemId,
    reroll_ready_at: state.lh.rerollReadyAt,
  });
}

/**
 * v3.80 — 랜딩용 요약(2KB). 1.3MB 본 데이터는 사용자가 `목표 탐색`을 누를 때 받는다.
 *   요약은 counts(작품·퀘스트 수)와 예시 목표 4개만 담는다.
 */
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

/** 저장된 등대 상태(이어 하던 목표·이력)만 먼저 읽는다 — 본 데이터 없이도 결과 카드가 필요한지 판단한다. */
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
    lhLoadState();
    if (state.lh.easter) {
      // 대항해 모드로 잠긴 목표는 전체 도감 인덱스가 있어야 그릴 수 있다 — 받은 뒤 다시 확인한다.
      loadSearchIndex(state.core)
        .then(() => {
          lhPruneCurrent();
          if (state.route.view === 'home') renderLighthouse();
        })
        .catch(() => {});
    } else {
      lhPruneCurrent();
    }
  } catch (err) {
    state.lh.data = null;
    state.lh.loadError = err?.message || String(err);
  }
}

/** 저장된 목표가 데이터에서 사라졌으면 잠금을 풀어 준다(데이터 개편 대비). */
function lhPruneCurrent() {
  const current = state.lh.current;
  if (!current) return;
  // 대항해 모드는 인덱스(전체 도감)를 받은 뒤에 확인한다 — 그전에는 지우지 않는다.
  if (current.mode === 'easter' && !indexReady()) return;
  const entry = lhEntryById(current.item_id);
  if (!entry || !lhQuestOf(entry, current.tier, current.difficulty)) {
    state.lh.current = null;
    state.lh.rerollReadyAt = null;
    lhSaveState();
  }
}

/** 위저드 단계 — 진행 중인 목표가 있으면 언제나 4(결과 카드).
 *  0 랜딩 · 'pledge' 항해 서약 · 'category' 분야 선택 · 1~3 조건(분야별 2~3단계) · 4 결과 */
function lhStep() {
  if (state.lh.current) return 4;
  if (state.lh.step === LH_PLEDGE) return LH_PLEDGE;
  if (state.lh.step === LH_CATEGORY) return LH_CATEGORY;
  const step = Number(state.lh.step);
  if (!Number.isInteger(step) || step < 0 || step > lhStepTotal()) return 0;
  if (step >= 1 && !state.lh.filters.category) return LH_CATEGORY;
  return step;
}

/** 현재 조건(분야·플랫폼·가격·단계·난이도)에 맞는 후보 목표. 추첨 단위는 작품이 아니라 퀘스트다. */
function lhPoolQuests() {
  const { category, price, platform, tier, difficulty } = state.lh.filters;
  const pool = [];
  for (const entry of lhEntries(category || 'all')) {
    if (category === 'game') {
      if (price === 'free' && !entry.free_to_play) continue;
      if (platform !== 'all' && !(entry.platforms || []).includes(platform)) continue;
    }
    for (const quest of entry.quests) {
      if (tier !== 'all' && quest.tier !== Number(tier)) continue;
      if (difficulty !== 'all' && quest.difficulty !== difficulty) continue;
      pool.push({ entry, quest });
    }
  }
  return pool;
}

/** 전체 도감 종수 — 대항해 모드 문구·추첨 풀의 크기. */
const lhTotalItems = () => Number(state.core?.summary?.counts?.items || 0);

/** 명작 모드의 큐레이션 작품 수 — 본 데이터가 없으면 요약 파일의 counts 를 쓴다(v3.80). */
const lhCuratedItems = () => Number(state.lh.data?.counts?.items || state.lh.summary?.counts?.items || 0);

/** 대항해 모드 후보 — 전체 도감에서 분야·게임 플랫폼/가격 조건만 거르고, 클리어한 작품은 뒤로 미룬다. */
function lhEasterCandidates() {
  if (!indexReady()) return [];
  const { category, platform, price } = state.lh.filters;
  const domains = category && category !== 'all' ? [category] : LH_WORK_DOMAINS;
  let pool = indexRecords().filter((rec) => rec?.id && domains.includes(rec.domain));
  if (category === 'game') {
    pool = pool.filter((rec) => {
      if (price === 'free' && !rec.free) return false;
      if (platform !== 'all' && !lhGamePlatforms(rec).includes(platform)) return false;
      return true;
    });
  }
  // 1) 이미 완료한 작품(항해 일지)은 재추천에서 제외 — 전부 소진되었을 때만 다시 포함한다.
  const completed = new Set((state.lh.history || []).map((h) => h.item_id).filter(Boolean));
  const uncompleted = pool.filter((rec) => !completed.has(rec.id));
  if (uncompleted.length) pool = uncompleted;
  // 2) 직전에 추천받은 작품 1개 제외
  if (pool.length > 1 && state.lh.lastItemId) {
    const fresh = pool.filter((rec) => rec.id !== state.lh.lastItemId);
    if (fresh.length) pool = fresh;
  }
  return pool;
}

/** 등대 데이터 대신 검색 인덱스(전체 도감)를 한 번 받아 둔다 — 이스터에그를 켤 때만. */
function lhEnsureEasterIndex() {
  if (indexReady()) return;
  loadSearchIndex(state.core)
    .then(() => {
      if (state.route.view === 'home' && state.lh.easter) renderLighthouse();
    })
    .catch(() => {});
}

/**
 * 등대 그림 두드리기 — 10번째 클릭에서 명작 모드 ↔ 대항해 모드를 바꾼다.
 * 3번째부터는 작은 반동(is-poked)으로만 반응하고, 10번에 도달해야 모드가 바뀐다.
 */
export function lhPokeMark() {
  if (state.lh.current) return;
  state.lh.markClicks += 1;
  if (state.lh.markClicks < LH_EASTER_CLICKS) {
    if (state.lh.markClicks >= 3) document.querySelector('.lh-symbol')?.classList.add('is-poked');
    return;
  }
  state.lh.markClicks = 0;
  state.lh.easter = !state.lh.easter;
  if (state.lh.easter) lhEnsureEasterIndex();
  // 화면 전체가 바뀌고 배지·안내가 함께 서므로 토스트는 띄우지 않는다
  // (토스트가 '목표 탐색' 버튼을 가리는 문제 — v3.65 캡처 확인).
  renderLighthouse();
}

export function lhSetStep(step) {
  if (state.lh.current) return;
  if (step === LH_PLEDGE) {
    state.lh.step = LH_PLEDGE;
    // 서약은 매번 새로 — 체크는 저장하지 않고, 화면에 들어올 때 늘 비어 있다.
    state.lh.pledgeAccepted = false;
  } else if (step === LH_CATEGORY) {
    state.lh.step = LH_CATEGORY;
  } else {
    state.lh.step = Math.max(0, Math.min(lhStepTotal(), Number(step) || 0));
  }
  renderLighthouse();
  document.querySelector('.lh-pledge-title, .lh-cat-title, .lh-q')?.focus?.({ preventScroll: true });
}

export function lhPick(group, value) {
  if (state.lh.current) return;
  if (group === 'category') {
    // 분야 카드는 선택만 한다 — 다음 화면으로 넘기는 것은 아래 '다음' 버튼의 몫이다.
    if (!LH_CATEGORIES.includes(value)) return;
    state.lh.filters.category = value;
  } else if (group === 'tier') {
    if (value === 'all') state.lh.filters.tier = 'all';
    else if (LH_TIERS.includes(Number(value))) state.lh.filters.tier = Number(value);
    else return;
  } else if (group === 'platform' && ['all', 'pc', 'mobile', 'console'].includes(value)) {
    state.lh.filters.platform = value;
  } else if (group === 'price' && ['all', 'free'].includes(value)) {
    state.lh.filters.price = value;
  } else if (group === 'difficulty' && LH_DIFFICULTIES.includes(value)) {
    state.lh.filters.difficulty = value;
  } else {
    return;
  }
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
}

export async function lhDraw() {
  if (!state.lh.data) {
    toast(t('lh.toast.noData'));
    return;
  }
  if (state.lh.current) return;
  if (state.lh.easter) return lhDrawEaster();
  let pool = lhPoolQuests();
  if (!pool.length) {
    toast(t('lh.toast.noMatch'));
    return;
  }

  // 1. 이미 완료한 작품(항해 일지)은 재추천에서 제외 (풀이 모두 소진되었을 때만 해제)
  const completedIds = new Set((state.lh.history || []).map((h) => h.item_id).filter(Boolean));
  const uncompleted = pool.filter((row) => !completedIds.has(row.entry.id));
  if (uncompleted.length > 0) pool = uncompleted;

  // 2. 직전에 추천받은 작품 1개 제외
  if (pool.length > 1 && state.lh.lastItemId) {
    const fresh = pool.filter((row) => row.entry.id !== state.lh.lastItemId);
    if (fresh.length) pool = fresh;
  }
  const { entry, quest } = pool[Math.floor(Math.random() * pool.length)];
  state.lh.current = {
    item_id: entry.id,
    category: entry.category,
    tier: quest.tier,
    difficulty: quest.difficulty,
    issued_at: new Date().toISOString(),
    filters: { ...state.lh.filters },
  };
  state.lh.lastItemId = entry.id;
  state.lh.step = lhStepTotal() + 1;
  state.lh.rerollReadyAt = Date.now() + LH_REROLL_COOLDOWN_MS;
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
  toast(t('lh.toast.drawn'), lhText(quest, 'title'));
}

/**
 * 대항해 모드 추첨 — 등대 큐레이션(targets)이 아니라 전체 도감(검색 인덱스)에서 고른다.
 * 게임 조건(플랫폼·가격)은 인덱스에 실린 플랫폼·무료 표기로 거르고, 카드 표시를 위해
 * 그 비교군 파일 하나만 받아 전체 레코드로 보강한다(한 번 받으면 state.store 가 캐시).
 */
async function lhDrawEaster() {
  if (!indexReady()) {
    try {
      await loadSearchIndex(state.core);
    } catch {
      toast(t('lh.toast.noData'));
      return;
    }
    renderLighthouse();
  }
  const pool = lhEasterCandidates();
  if (!pool.length) {
    toast(t('lh.toast.noMatch'));
    return;
  }
  const cand = pool[Math.floor(Math.random() * pool.length)];
  const arenaId = (cand.arenas || [])[0];
  if (arenaId && state.store && !state.store.loaded(arenaId)) {
    try {
      await state.store.load(arenaId);
    } catch {
      /* 비교군 파일을 못 받아도 인덱스 레코드로 계속 그린다. */
    }
  }
  const { tier, difficulty } = state.lh.filters;
  // 길이를 고르지 않았으면 세 단계 중 하나를 뽑아 기록한다 — 결과 카드·항해 일지는 숫자 단계를 쓴다.
  const drawnTier = tier === 'all' ? LH_TIERS[Math.floor(Math.random() * LH_TIERS.length)] : Number(tier);
  state.lh.current = {
    item_id: cand.id,
    category: cand.domain,
    tier: drawnTier,
    difficulty: LH_DIFFICULTIES.includes(difficulty) ? difficulty : 'all',
    issued_at: new Date().toISOString(),
    mode: 'easter',
    filters: { ...state.lh.filters },
  };
  state.lh.lastItemId = cand.id;
  state.lh.step = lhStepTotal() + 1;
  state.lh.rerollReadyAt = Date.now() + LH_REROLL_COOLDOWN_MS;
  lhSaveState();
  syncUrl('replace');
  renderLighthouse();
  toast(t('lh.toast.drawn'), t('lh.easter.badge'));
}

export function lhComplete() {
  const current = state.lh.current;
  if (!current) return;
  const entry = lhEntryById(current.item_id);
  const quest = lhQuestOf(entry, current.tier, current.difficulty);
  if (!entry || !quest) {
    state.lh.current = null;
    lhSaveState();
    renderLighthouse();
    return;
  }
  state.lh.history.push({
    item_id: entry.id,
    category: entry.category,
    tier: current.tier,
    difficulty: quest.difficulty,
    title_ko: quest.easter ? '대항해 · 전체 도감 랜덤' : quest.title_ko,
    title_en: quest.easter ? 'Voyage · all-catalog draw' : quest.title_en,
    completed_at: new Date().toISOString(),
  });
  state.lh.history = state.lh.history.slice(-500);
  state.lh.current = null;
  state.lh.step = 0;
  state.lh.rerollReadyAt = null;
  lhSaveState();
  renderLighthouse();
  toast(t('lh.toast.completed', { name: recordById(entry.id)?.name || entry.id }), lhText(quest, 'title'));
}

/* ---------------------------------------------------------- 리롤 쿨타임(v3.78)
   목표를 뽑은 시각부터 60초 동안은 새 목표를 뽑을 수 없다. 화면에는 남은 초가 보이고,
   60초가 지나면 버튼이 바로 활성화된다. 기준 시각은 저장값(reroll_ready_at)을 쓴다. */

/** 남은 쿨타임(초). 0이면 지금 새로 뽑을 수 있다. */
export function lhRerollRemaining() {
  if (!state.lh.current) return 0;
  let ready = Number(state.lh.rerollReadyAt);
  if (!Number.isFinite(ready) || ready <= 0) {
    const issued = Date.parse(state.lh.current.issued_at || '');
    ready = Number.isFinite(issued) ? issued + LH_REROLL_COOLDOWN_MS : 0;
  }
  return Math.max(0, Math.ceil((ready - Date.now()) / 1000));
}

let lhRerollTimer = null;

function lhRerollButtonText(left) {
  return left > 0 ? t('lh.reroll.wait', { n: left }) : t('lh.reroll.ready');
}

/** 카드의 리롤 버튼만 갱신한다 — 1초마다 화면 전체를 다시 그리지 않는다. */
function lhTickReroll() {
  const btn = document.querySelector('[data-lh-reroll]');
  if (!btn) return;
  const left = lhRerollRemaining();
  btn.disabled = left > 0;
  btn.setAttribute('aria-disabled', String(left > 0));
  btn.textContent = lhRerollButtonText(left);
  if (left > 0) btn.title = t('lh.reroll.title');
  else btn.removeAttribute('title');
}

function lhStartRerollTick() {
  clearInterval(lhRerollTimer);
  lhRerollTimer = null;
  if (!state.lh.current) return;
  lhTickReroll();
  if (lhRerollRemaining() <= 0) return;
  lhRerollTimer = setInterval(() => {
    lhTickReroll();
    if (lhRerollRemaining() <= 0) {
      clearInterval(lhRerollTimer);
      lhRerollTimer = null;
    }
  }, 1000);
}

function lhStopRerollTick() {
  clearInterval(lhRerollTimer);
  lhRerollTimer = null;
}

/** 쿨타임이 끝난 뒤 새 목표를 뽑는다 — 조건(분야·플랫폼·가격·길이·난이도)은 그대로 쓴다. */
export async function lhReroll() {
  if (!state.lh.current) return;
  if (lhRerollRemaining() > 0) return;
  state.lh.skips += 1;
  state.lh.current = null;
  state.lh.step = 0;
  state.lh.rerollReadyAt = null;
  lhSaveState();
  await lhDraw();
}

function lhChoiceButton({ group, value, label, sub, hint, active }) {
  return `<button type="button" class="lh-choice${active ? ' is-on' : ''}" role="radio" aria-checked="${active ? 'true' : 'false'}" data-lh-pick="${group}" data-lh-value="${esc(value)}">
      <span class="lh-choice-label">${esc(label)}</span>
      ${sub ? `<span class="lh-choice-sub">${esc(sub)}</span>` : ''}
      ${hint ? `<span class="lh-choice-hint">${esc(hint)}</span>` : ''}
    </button>`;
}

/** 결과 카드의 분야 배지 — 🎮 게임 / 📺 애니 / 🎬 영화 / 📖 만화 */
function lhCategoryBadge(category) {
  const meta = lhCategoryMeta(category);
  return `<span class="lh-cat-badge lh-cat-badge--${esc(category)}">${esc(lhText(meta, 'badge') || category)}</span>`;
}

/** 미디어 작품의 상태 칩 — 완결작인지 연재·방영 중인지 (게임은 무료/유료 칩을 쓴다). */
function lhMediaStatusChip(rec) {
  const status = rec?.maintenance_status;
  if (status === 'feature_complete') return t('lh.badge.complete');
  if (status === 'active') return t('lh.badge.ongoing');
  return t('lh.badge.unknown');
}

function lhQuestHtml(entry, quest) {
  if (!quest) return '';
  const meta = lhTierMeta(quest.tier);
  return `
    <div class="lh-quest" data-lh-tier-view="${quest.tier}" data-lh-difficulty-view="${esc(quest.difficulty)}">
      <p class="lh-quest-kicker"><span class="lh-tier-badge">${esc(lhText(meta, 'label'))}</span><span>${esc(lhText(meta, 'window'))}</span><span class="lh-diff lh-diff--${esc(quest.difficulty)}">${esc(t(`lh.diff.${quest.difficulty}`))}</span><span>${esc(t('lh.questKicker'))}</span></p>
      <h2 class="lh-quest-title">${esc(lhText(quest, 'title'))}</h2>
      <p class="lh-quest-desc">${esc(lhText(quest, 'desc'))}</p>
      <p class="lh-quest-tip"><b>${esc(t('lh.tipLabel'))}</b> ${esc(lhText(quest, 'tip'))}</p>
      <p class="lh-quest-time"><span aria-hidden="true">⏱</span> ${esc(t('lh.estLabel'))} <b>${esc(lhText(quest, 'est_time'))}</b></p>
    </div>`;
}

function lhStepper(step) {
  const total = lhStepTotal();
  return `
    <div class="lh-stepper">
      <span class="lh-progress" aria-label="${step} / ${total}">
        <span class="lh-progress-text">${step} / ${total}</span>
        <span class="lh-dots" aria-hidden="true">${Array.from({ length: total }, (_v, i) => `<i class="${i + 1 <= step ? 'is-on' : ''}"></i>`).join('')}</span>
      </span>
    </div>`;
}

function lhCatalogBanner() {
  return `
      <a class="lh-catalog-banner" href="?lang=${esc(state.lang)}&domain=catalog" data-action="catalog">
        <span class="lh-catalog-main">
          <span class="lh-catalog-kicker">${esc(t('lh.catalog.kicker'))}</span>
          <strong class="lh-catalog-link">${esc(t('lh.catalog.link', { n: num(state.core.summary?.counts?.items || 0) }))}<span class="lh-catalog-arrow" aria-hidden="true">→</span></strong>
        </span>
        <span class="lh-catalog-sub">${esc(t('lh.catalog.sub'))}</span>
      </a>`;
}

/**
 * 내 항해 일지 — 완료 이력(로컬 저장). 랜딩과 결과 카드 아래에 함께 두어, 목표가 잠긴 동안에도
 * 달성 수와 완료 목록을 볼 수 있다. 이력이 없어도 자리를 비우지 않고 빈 안내를 보인다.
 */
function lhHistoryHtml() {
  const history = state.lh.history || [];
  const rows = [...history].reverse().slice(0, 8);
  return `
    <section class="lh-history" id="lhHistory">
      <div class="section-head">
        <h2>${esc(t('lh.historyTitle'))} <span class="lh-history-total">${esc(t('lh.historyTotal', { n: history.length }))}</span></h2>
        <span class="section-hint">${esc(t('lh.historyCount', { n: history.length, s: state.lh.skips }))}</span>
      </div>
      ${history.length
        ? `<div class="lh-history-list">
        ${rows
          .map((row) => {
            const rec = recordById(row.item_id);
            const date = row.completed_at ? new Date(row.completed_at) : null;
            const dateText = date && !Number.isNaN(date.getTime())
              ? date.toLocaleDateString(locale(), { month: 'short', day: 'numeric' })
              : '';
            const title = getLang() === 'en' ? row.title_en : row.title_ko;
            const diff = LH_DIFFICULTIES.includes(row.difficulty) ? t(`lh.diff.${row.difficulty}`) : '';
            return `<span class="lh-badge" title="${esc(title || '')}">${rec ? iconHtml(rec, 'small') : ''}<span class="lh-badge-text">${esc(rec ? displayName(rec) : row.item_id)}<b>${esc(title || '')}</b></span>${diff ? `<span class="lh-badge-diff">${esc(diff)}</span>` : ''}<span class="lh-badge-date">${esc(dateText)}</span></span>`;
          })
          .join('')}</div>`
        : `<p class="lh-history-empty">${esc(t('lh.historyEmpty'))}</p>`}
    </section>`;
}

/** 랜딩의 예시 목표 — 데이터에서 실제 퀘스트를 골라 '무엇을 받는지' 먼저 보여 준다. */
function lhSampleGoals() {
  // v3.80 — 랜딩은 1.3MB 본 데이터를 받지 않고, 요약 파일이 미리 골라 둔 예시를 그린다.
  if (!state.lh.data && Array.isArray(state.lh.summary?.samples) && state.lh.summary.samples.length) {
    const rows = state.lh.summary.samples
      .map((row) => ({
        rec: recordById(row.item_id),
        title: getLang() === 'en' ? row.title_en : row.title_ko,
        label: getLang() === 'en' ? row.tier_label_en : row.tier_label_ko,
      }))
      .filter((row) => row.rec && row.title);
    if (!rows.length) return '';
    return `
    <div class="lh-samples" aria-label="${esc(t('lh.samples.aria'))}">
      <p class="lh-samples-kicker">${esc(t('lh.samples.kicker'))}</p>
      <ul class="lh-samples-list">
        ${rows
          .map(
            (row) => `<li class="lh-sample">
              ${iconHtml(row.rec, 'small')}
              <span class="lh-sample-text"><b>${esc(row.title)}</b><span>${esc(displayName(row.rec))}${row.label ? ` · ${esc(row.label)}` : ''}</span></span>
            </li>`,
          )
          .join('')}
      </ul>
    </div>`;
  }
  // 본 데이터가 있으면 데이터에서 고른다 — 등대 구성이 바뀌어도 예시가 비지 않는다(v3.63).
  const preferred = ['sekiro', 'parasite', 'frieren', 'hollow-knight'];
  const rows = [];
  const seen = new Set();
  for (const id of preferred) {
    const entry = lhEntryById(id);
    const quest = entry?.quests?.[0] || null;
    const rec = recordById(id);
    if (!entry || !quest || !rec || seen.has(entry.category)) continue;
    seen.add(entry.category);
    rows.push({ entry, quest, rec });
  }
  if (!rows.length) return '';
  return `
    <div class="lh-samples" aria-label="${esc(t('lh.samples.aria'))}">
      <p class="lh-samples-kicker">${esc(t('lh.samples.kicker'))}</p>
      <ul class="lh-samples-list">
        ${rows
          .map(
            (row) => `<li class="lh-sample">
              ${iconHtml(row.rec, 'small')}
              <span class="lh-sample-text"><b>${esc(lhText(row.quest, 'title'))}</b><span>${esc(displayName(row.rec))} · ${esc(lhText(lhTierMeta(row.quest.tier), 'label'))}</span></span>
            </li>`,
          )
          .join('')}
      </ul>
    </div>`;
}

/**
 * 랜딩 첫 화면 — v3.57 에서 순서를 바꿨다: 히어로 → 안내문 → `목표 탐색` → 예시 목표.
 * 예시가 버튼 위에 서면 첫 동작이 스크롤 아래로 밀려서, 버튼을 먼저 두고 예시는
 * '그래서 뭘 받는데'를 바로 아래에서 보여 주는 층으로 내렸다.
 */
function lhLandingHtml() {
  const easter = state.lh.easter;
  return `
    <section class="lh lh--landing${easter ? ' lh--easter' : ''}">
      <div class="lh-landing">
        <picture class="lh-symbol" data-lh-mark role="button" tabindex="0" aria-label="${esc(t('lh.easter.markAria'))}">
          <source srcset="./assets/brand/pharos-lighthouse.webp" type="image/webp" />
          <img src="./assets/brand/pharos-lighthouse.png" alt="" width="406" height="560" aria-hidden="true" decoding="async" fetchpriority="high" />
        </picture>
        ${easter ? `<span class="lh-easter-badge">${esc(t('lh.easter.badge'))}</span>` : ''}
        <p class="lh-landing-kicker">${esc(t('lh.kicker'))}</p>
        <h1 class="lh-landing-title">
          <span>${esc(t(easter ? 'lh.easter.l1' : 'lh.landing.l1'))}</span>
          <span class="hl">${esc(t(easter ? 'lh.easter.l2' : 'lh.landing.l2'))}</span>
        </h1>
        <p class="lh-landing-lede">${t('lh.landing.lede', { m: num(lhCuratedItems()), n: num(lhTotalItems()) })}</p>
        ${easter ? `<p class="lh-easter-note">${esc(t('lh.easter.note', { m: num(lhCuratedItems()), n: num(lhTotalItems()) }))}<br />${esc(t('lh.easter.backNote'))}</p>` : ''}
        <button type="button" class="primary-btn lh-start" data-lh-goto="pledge">${esc(t('lh.start'))}</button>
        ${lhSampleGoals()}
      </div>
      ${lhHistoryHtml()}
      ${lhCatalogBanner()}
    </section>`;
}

/** 약정일 — 서약서 서명줄에 찍을 오늘 날짜(로컬 시간). */
function lhPledgeDate() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
}

/** 항해 서약(Pledge) — 목표 탐색 직후, 분야·조건을 고르기 전에 서는 각서 화면. */
function lhPledgeHtml() {
  const clauses = ['lh.pledge.body1', 'lh.pledge.body2', 'lh.pledge.body3'];
  return `
    <section class="lh lh--pledge${state.lh.pledgeAccepted ? ' is-sworn' : ''}" aria-labelledby="lhPledgeTitle">
      <div class="lh-pledge">
        <div class="lh-pledge-head">
          <picture class="lh-pledge-rune">
            <source srcset="./assets/brand/pharos-rune-96.webp" type="image/webp" />
            <img src="./assets/brand/pharos-rune-96.png" alt="" width="56" height="56" aria-hidden="true" decoding="async" />
          </picture>
          <p class="lh-pledge-kicker">${esc(t('lh.pledge.kicker'))}</p>
          <h1 class="lh-pledge-title" id="lhPledgeTitle" tabindex="-1">${esc(t('lh.pledge.title'))}</h1>
        </div>
        <div class="lh-pledge-rule" aria-hidden="true"><span></span></div>
        <ol class="lh-pledge-clauses">
          ${clauses
            .map(
              (key, i) => `<li><span class="lh-pledge-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><p>${esc(t(key))}</p></li>`,
            )
            .join('')}
        </ol>
        <label class="lh-pledge-check">
          <input type="checkbox" data-lh-oath-check${state.lh.pledgeAccepted ? ' checked' : ''} />
          <span class="lh-pledge-box" aria-hidden="true"></span>
          <span class="lh-pledge-check-text">${esc(t('lh.pledge.check'))}</span>
        </label>
        <div class="lh-pledge-actions">
          <button type="button" class="primary-btn lh-pledge-go" data-lh-oath${state.lh.pledgeAccepted ? '' : ' disabled'}>${esc(t('lh.pledge.accept'))}</button>
          <button type="button" class="text-btn lh-pledge-back" data-lh-goto="0">${esc(t('lh.pledge.back'))}</button>
        </div>
        <p class="lh-pledge-hint">${esc(t('lh.pledge.hint'))}</p>
        <p class="lh-pledge-sign" aria-hidden="true">PHAROS · LIGHTHOUSE · ${esc(lhPledgeDate())}</p>
      </div>
    </section>`;
}

/** 분야 선택 — 🎲 상관없이 · 🎮 게임 · 📺 애니 · 🎬 영화 · 📖 만화 (상관없이가 첫 카드). */
function lhCategoryHtml() {
  const cats = state.lh.data?.categories || [];
  const active = state.lh.filters.category;
  return `
    <section class="lh lh--wizard lh--category">
      <div class="lh-stepper lh-stepper--reserve" aria-hidden="true"></div>
      <div class="lh-panel">
        <h1 class="lh-q lh-cat-title" tabindex="-1">${esc(t('lh.q.category'))}</h1>
        <p class="lh-cat-lede">${esc(t('lh.category.lede'))}</p>
        <div class="lh-cats" role="radiogroup" aria-label="${esc(t('lh.q.category'))}">
          ${cats
            .map(
              (row) => `<button type="button" class="lh-cat${active === row.id ? ' is-on' : ''}" role="radio" aria-checked="${active === row.id ? 'true' : 'false'}" data-lh-cat="${esc(row.id)}">
              <span class="lh-cat-label">${esc(lhText(row, 'label'))}</span>
              <span class="lh-cat-sub">${esc(lhText(row, 'sub'))}</span>
              <span class="lh-cat-hint">${esc(lhText(row, 'hint'))}</span>
            </button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="lh-wizard-nav">
        <button type="button" class="text-btn" data-lh-goto="0">${esc(t('lh.home'))}</button>
        <button type="button" class="primary-btn" data-lh-goto="1"${active ? '' : ' disabled'}>${esc(t('lh.next'))}</button>
      </div>
    </section>`;
}

function lhPlatformPanelHtml() {
  const { platform, price } = state.lh.filters;
  return `
    <h1 class="lh-q" tabindex="-1">${esc(t('lh.q.platform'))}</h1>
    <div class="lh-choices lh-choices--plat" role="radiogroup" aria-label="${esc(t('lh.q.platform'))}">
      ${lhChoiceButton({ group: 'platform', value: 'all', label: t('lh.any.label'), sub: t('lh.opt.allSub'), active: platform === 'all' })}
      ${lhChoiceButton({ group: 'platform', value: 'pc', label: 'PC', sub: t('lh.opt.pcSub'), active: platform === 'pc' })}
      ${lhChoiceButton({ group: 'platform', value: 'mobile', label: t('lh.opt.mobile'), sub: t('lh.opt.mobileSub'), active: platform === 'mobile' })}
      ${lhChoiceButton({ group: 'platform', value: 'console', label: t('lh.opt.console'), sub: t('lh.opt.consoleSub'), active: platform === 'console' })}
    </div>
    <h2 class="lh-q lh-q--sub">${esc(t('lh.q.price'))}</h2>
    <div class="lh-choices lh-choices--seg" role="radiogroup" aria-label="${esc(t('lh.q.price'))}">
      ${lhChoiceButton({ group: 'price', value: 'all', label: t('lh.any.label'), sub: t('lh.opt.priceAllSub'), active: price === 'all' })}
      ${lhChoiceButton({ group: 'price', value: 'free', label: t('lh.price.free'), sub: t('lh.opt.priceFreeSub'), active: price === 'free' })}
    </div>`;
}

function lhTierPanelHtml() {
  const { tier, category } = state.lh.filters;
  const qKey = category === 'game' ? 'lh.q.time' : category === 'manga' ? 'lh.q.read' : category === 'anime' || category === 'movie' ? 'lh.q.watch' : 'lh.q.amount';
  return `
    <h1 class="lh-q" tabindex="-1">${esc(t(qKey))}</h1>
    <div class="lh-choices lh-choices--tiers" role="radiogroup" aria-label="${esc(t(qKey))}">
      ${LH_TIER_OPTIONS.map((option) => {
        if (option === 'all') {
          return lhChoiceButton({
            group: 'tier',
            value: 'all',
            label: t('lh.any.label'),
            sub: t('lh.any.tierSub'),
            hint: t('lh.any.tierHint'),
            active: tier === 'all',
          });
        }
        const meta = lhTierMeta(option);
        return lhChoiceButton({
          group: 'tier',
          value: String(option),
          label: lhText(meta, 'label'),
          sub: lhText(meta, 'window'),
          hint: lhText(meta, 'hint'),
          active: tier === option,
        });
      }).join('')}
    </div>`;
}

function lhDifficultyPanelHtml() {
  const { difficulty, category } = state.lh.filters;
  const isGame = category === 'game';
  const easter = state.lh.easter;
  const ready = !easter || indexReady();
  // 대항해 모드는 전체 도감 후보 수를, 명작 모드는 큐레이션 목표 수를 보여 준다.
  const count = easter ? (ready ? lhEasterCandidates().length : -1) : lhPoolQuests().length;
  const qKey = isGame ? 'lh.q.difficulty' : 'lh.q.mood';
  const subs = isGame
    ? ['lh.opt.diffAllSub', 'lh.opt.diffChillSub', 'lh.opt.diffNormalSub', 'lh.opt.diffHardSub']
    : ['lh.opt.moodAllSub', 'lh.opt.moodChillSub', 'lh.opt.moodNormalSub', 'lh.opt.moodHardSub'];
  const values = ['all', 'chill', 'normal', 'hardcore'];
  return `
    <h1 class="lh-q" tabindex="-1">${esc(t(qKey))}</h1>
    <div class="lh-choices lh-choices--diff" role="radiogroup" aria-label="${esc(t(qKey))}">
      ${values
        .map((value, i) =>
          lhChoiceButton({
            group: 'difficulty',
            value,
            label: value === 'all' ? t('lh.any.label') : t(`lh.diff.${value}`),
            sub: t(subs[i]),
            active: difficulty === value,
          }),
        )
        .join('')}
    </div>
    <p class="lh-count${count === 0 ? ' is-empty' : ''}" aria-live="polite">${esc(count === -1 ? t('lh.easter.loading') : count ? t(easter ? 'lh.easter.count' : 'lh.count', { n: count }) : t('lh.countZero'))}</p>
    <button type="button" class="primary-btn lh-draw" data-lh-draw${count === 0 ? ' disabled' : ''}>${esc(t('lh.draw'))}</button>
    ${count === 0 ? `<p class="lh-hint">${esc(t(isGame ? 'lh.countZeroHint' : 'lh.countZeroHintMedia'))}</p>` : ''}`;
}

function lhSummaryText(index) {
  const { category, platform, price, tier } = state.lh.filters;
  const parts = [];
  if (state.lh.easter) parts.push(t('lh.easter.badge'));
  const catMeta = lhCategoryMeta(category);
  if (catMeta) parts.push(lhText(catMeta, 'label'));
  // 이미 지나온 단계만 덧붙인다 — 아직 묻지 않은 단계가 미리 적히면 앞뒤가 맞지 않는다.
  lhFlow().forEach((kind, i) => {
    if (i + 1 >= index) return;
    if (kind === 'platform') {
      parts.push(platform === 'all' ? t('lh.sum.platformAll') : lhPlatformLabel(platform));
      parts.push(price === 'free' ? t('lh.price.free') : t('lh.sum.priceAll'));
    } else if (kind === 'time') {
      const tierMeta = lhTierMeta(tier);
      parts.push(tier === 'all' ? t('lh.sum.tierAll') : lhText(tierMeta, 'label'));
    }
  });
  return parts.filter(Boolean).join(' · ');
}

/** 조건 화면 — 분야에 따라 1(플랫폼·가격 또는 시간) → 2(시간 또는 난이도) → 3(난이도). */
function lhWizardStepHtml(index) {
  const flow = lhFlow();
  const kind = flow[index - 1];
  const total = flow.length;
  const panel = kind === 'platform' ? lhPlatformPanelHtml() : kind === 'time' ? lhTierPanelHtml() : lhDifficultyPanelHtml();
  const back = index === 1
    ? `<button type="button" class="text-btn" data-lh-goto="category">${esc(t('lh.backCategory'))}</button>`
    : `<button type="button" class="text-btn" data-lh-goto="${index - 1}">${esc(t('lh.prev'))}</button>`;
  const next = index < total
    ? `<button type="button" class="primary-btn" data-lh-goto="${index + 1}">${esc(t('lh.next'))}</button>`
    : '';
  return `
    <section class="lh lh--wizard lh--step${index} lh--flow-${esc(kind)}">
      ${lhStepper(index)}
      <div class="lh-panel"><p class="lh-summary">${esc(lhSummaryText(index))}</p>${panel}</div>
      <div class="lh-wizard-nav">${back}${next}</div>
    </section>`;
}

function lhResultHtml() {
  const current = state.lh.current;
  if (!state.lh.data) {
    return `<section class="lh lh--wizard"><div class="lh-empty"><span class="lh-empty-glyph" aria-hidden="true">🚨</span><h1>${esc(t('lh.toast.noData'))}</h1></div></section>`;
  }
  if (!current) return '';
  const entry = lhEntryById(current.item_id);
  const rec = recordById(current.item_id);
  if ((!entry || !rec) && current.mode === 'easter' && !indexReady()) {
    return `<section class="lh lh--wizard"><div class="lh-empty"><span class="lh-empty-glyph" aria-hidden="true">🌊</span><h1>${esc(t('lh.easter.loading'))}</h1></div></section>`;
  }
  if (!entry || !rec) return '';
  const quest = lhQuestOf(entry, current.tier, current.difficulty);
  if (!quest) return '';
  const isGame = entry.category === 'game';
  const verdict = engine.VERDICT_META[rec.verdict] || engine.VERDICT_META.conditional;
  const pending = engine.isPending(rec);
  // v3.83 — 를에 점수 대신 등급 배지. 거름 판정은 등대에 오지 않는다.
  const ratingChip = pending
    ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : engine.ratingBadgeHtml(rec);
  // 카드의 주인공은 '구매 판정'이 아니라 '검수된 목표' — 추천만 그대로 보이고, 조건이 붙는 작품은
  // 거름/조건부 배지를 그대로 붙이지 않고 '조건 확인'으로 안내한다(상세에 사유가 있다).
  // v3.59 — 미검수 항목은 판정 대신 '미검수'를 붙인다.
  // v3.63 B안 — 카탈로그 판정이 거름·조건부인 작품은 등대 카드에서 '주의' 배지로 보이고,
  // 그 아래에 조건 문장을 항상 붙인다(판정 자체는 도감·검색에서 🔴 그대로).
  const caution = entry.badge === 'caution';
  // v3.65 — 대항해 모드: 큐레이션 밖 작품은 '왜 이 작품인가' 대신 전체 도감 추첨 사실을 밝힌다.
  const easter = Boolean(entry.easter);
  const whyText = easter ? t('lh.easter.why') : entry.why;
  const conditionText = easter ? (caution ? t('lh.easter.condition') : '') : entry.condition;
  const verdictChip = pending
    ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : caution
      ? `<span class="lh-chip lh-chip--caution" title="${esc(easter ? t('lh.easter.condition') : t('lh.caution.title'))}">⚠️ ${esc(t('lh.caution.badge'))}</span>`
      : rec.verdict === 'recommend'
        ? `<span class="verdict verdict--ok"><span class="v-emoji" aria-hidden="true">${verdict.emoji}</span>${esc(verdict.label)}</span>`
        : `<span class="lh-chip lh-chip--check" title="${esc(t('lh.review.condTitle'))}">🟡 ${esc(t('lh.review.check'))}</span>`;
  const statusChip = isGame
    ? (entry.free_to_play ? t('lh.badge.free') : t('lh.badge.paid'))
    : lhMediaStatusChip(rec);
  const platformChip = isGame
    ? `<span class="lh-chip">${esc(entry.platforms.map(lhPlatformLabel).join(' · '))}</span>`
    : '';
  const catLabel = state.cat.categoryLabel(rec.category);
  // v3.75 — 상세에 들어가지 않고도 바로 보관·공유할 수 있게 결과 카드 안에 두 버튼을 둔다.
  const saved = state.bookmarks.includes(entry.id);
  // v3.78 — 모의 광고 대신 1분 쿨타임. 남은 초가 있으면 버튼을 잠근다.
  const rerollLeft = lhRerollRemaining();
  return `
    <section class="lh lh--result">
      ${easter ? `<div class="lh-easter-banner"><span class="lh-easter-chip">${esc(t('lh.easter.badge'))}</span><p>${esc(t('lh.easter.resultNote', { n: num(lhTotalItems()) }))}</p></div>` : ''}
      <p class="lh-result-kicker">${esc(t('lh.inprogress'))}</p>
      <article class="lh-card" data-lh-game="${esc(entry.id)}" data-lh-item="${esc(entry.id)}" data-lh-category-view="${esc(entry.category)}" data-lh-difficulty="${esc(quest.difficulty)}">
        <div class="lh-card-top">
          ${iconHtml(rec, 'detail')}
          <div class="lh-card-id">
            <div class="lh-card-chips">
              ${lhCategoryBadge(entry.category)}
              <span class="lh-chip">${esc(statusChip)}</span>
              ${platformChip}
              <span class="lh-chip lh-chip--review" title="${esc(t('lh.review.chipTitle'))}">🏮 ${esc(t('lh.review.chip'))}</span>
              ${verdictChip}
              ${ratingChip}
            </div>
            <h1 class="lh-game-name">${esc(displayName(rec))}</h1>
            <p class="lh-game-meta">${esc(catLabel)}${rec.developer ? ` · ${esc(rec.developer)}` : ''}</p>
            ${whyText ? `<p class="lh-why"><span>${esc(t('lh.why.label'))}</span> ${esc(engine.plainSignals(whyText))}</p>` : ''}
            ${conditionText ? `<p class="lh-caution${caution ? ' is-on' : ''}"><span>${esc(t('lh.caution.label'))}</span> ${esc(engine.plainSignals(conditionText))}</p>` : ''}
          </div>
        </div>
        ${lhQuestHtml(entry, quest)}
        <div class="lh-actions">
          <button type="button" class="primary-btn" data-lh-complete>${esc(t('lh.complete'))}</button>
          <button type="button" class="ghost-btn lh-reroll" data-lh-reroll${rerollLeft > 0 ? ' disabled aria-disabled="true"' : ''}${rerollLeft > 0 ? ` title="${esc(t('lh.reroll.title'))}"` : ''}>${esc(lhRerollButtonText(rerollLeft))}</button>
          <button type="button" class="ghost-btn lh-save${saved ? ' is-on' : ''}" data-bookmark="${esc(entry.id)}" aria-pressed="${saved}" aria-label="${esc(t(saved ? 'lh.saveRemove' : 'lh.saveAdd', { name: displayName(rec) }))}">${esc(saved ? t('bookmark.on') : t('bookmark.off'))}</button>
          <button type="button" class="text-btn" data-share="${esc(entry.id)}">${esc(t('lh.share'))}</button>
          <button type="button" class="text-btn" data-lh-detail="${esc(entry.id)}">${esc(isGame ? t('lh.detail') : t('lh.detailMedia'))} →</button>
        </div>
        <p class="lh-locked">${esc(t('lh.lockedNote'))}</p>
      </article>
      ${lhHistoryHtml()}
    </section>`;
}

export function renderLighthouse() {
  const wrap = $('view');
  if (!wrap) return;
  // 화면을 다시 그리면 이전 카드의 쿨타임 타이머를 먼저 끊는다.
  lhStopRerollTick();
  const step = lhStep();
  if (!state.lh.data) {
    // 랜딩(step 0)은 요약 파일만으로 그린다. 이미 위저드 안이면(이어 하던 단계·목표) 본 데이터를
    //   받아 오는 동안 잠깐 안내를 보이고, 도착하면 같은 화면을 다시 그린다.
    if (step === 0) {
      wrap.innerHTML = lhLandingHtml();
      return;
    }
    // 서약 화면은 데이터가 필요 없다 — `목표 탐색`을 누르면 바로 서고, 데이터는 뒤에서 도착한다.
    if (step === LH_PLEDGE) {
      wrap.innerHTML = lhPledgeHtml();
      return;
    }
    wrap.innerHTML = `<section class="lh lh--wizard"><div class="lh-empty"><span class="lh-empty-glyph" aria-hidden="true">🚨</span><h1>${esc(t('lh.toast.loading'))}</h1><p>${esc(t('lh.emptyBody'))}</p></div></section>`;
    if (!lhWatch) {
      lhWatch = true;
      ensureLighthouseData().finally(() => {
        lhWatch = false;
        if (state.route.view === 'lighthouse') renderLighthouse();
      });
    }
    return;
  }
  if (step === 0) wrap.innerHTML = lhLandingHtml();
  else if (step === LH_PLEDGE) wrap.innerHTML = lhPledgeHtml();
  else if (step === LH_CATEGORY) wrap.innerHTML = lhCategoryHtml();
  else if (step >= 1 && step <= lhStepTotal()) wrap.innerHTML = lhWizardStepHtml(step);
  else {
    wrap.innerHTML = lhResultHtml();
    if (state.lh.current) lhStartRerollTick();
  }
}

export async function openLighthouseDetail(id) {
  const rec = recordById(id);
  if (!rec) return;
  state.lastFocus = document.activeElement;
  state.route = { ...state.route, item: id };
  syncUrl('replace');
  await showDetail(id, rec.arenas[0]);
}

/* ------------------------------------------------------------- 보관함·공유 */
