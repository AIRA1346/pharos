/**
 * Pharos — 공유 상태·저장소·테마·언어 (app.js 에서 분리).
 *
 * 이 모듈은 화면을 그리지 않는다. localStorage 래퍼, 테마·언어 설정, 가중치 프리셋,
 * 공용 포매터($·esc·iconHtml … ) 처럼 여러 화면이 함께 쓰는 것만 모은다.
 */

import * as engine from './engine.js?v=4.59';
import { t, labeled, nfmt, setLang, getLang } from './i18n.js?v=4.59';

export const LS = {
  theme: 'pharos-theme',
  prefs: 'pharos-prefs',
  bookmarks: 'pharos-bookmarks',
  lighthouse: 'pharos_lighthouse_state_v1',
};

export const PRESETS = [
  { id: 'balanced', weights: { user_rating: 50, objective: 25, ai_review: 25 } },
  { id: 'popular', weights: { user_rating: 65, objective: 20, ai_review: 15 } },
  { id: 'comfort', weights: { user_rating: 20, objective: 60, ai_review: 20 } },
  {
    id: 'privacy',
    weights: { user_rating: 25, objective: 55, ai_review: 20 },
    filters: ['account_required', 'data_collection'],
  },
  { id: 'ai', weights: { user_rating: 20, objective: 25, ai_review: 55 } },
];

export const presetLabelOf = (id) => t(`preset.${id}`);

export const presetHintOf = (id) => t(`preset.${id}.hint`);

/* v31 — 영화·애니·만화는 제작진·감상 경로를 쓰는 '작품' 도메인이다. */
const WORK_DOMAINS = new Set(['movie', 'anime', 'manga', 'music']);

export const isWorkDomain = (domain) => WORK_DOMAINS.has(domain);

/* v3.54 — 추천·도감 분야 칩은 데이터(catalog.json) 순서와 상관없이 이 순서로 보여 준다.
   게임을 맨 앞에 두고 앱·AI 도구를 뒤로 보내며, '전체'는 화면에서 맨 뒤에 붙인다.
   순서만 화면에서 바꾸는 것이라 data/ 파일은 건드리지 않는다. */
// v3.90 — 창작물 7 + 도구 2. 드라마는 영화 뒤, 도서는 음악 뒤에 둔다(사용자 확정 순서).
export const DOMAIN_ORDER = ['game', 'movie', 'drama', 'anime', 'manga', 'music', 'book', 'app', 'ai'];

/** 분야를 고르지 않은 채 추천·도감에 들어올 때 기본으로 열리는 분야. */
export const DEFAULT_DOMAIN = 'game';

/** 카탈로그 분야 목록을 화면 순서(DOMAIN_ORDER)로 정렬한다. 모르는 분야는 뒤에 둔다. */
export const orderedDomains = (domains = []) => {
  const rank = new Map(DOMAIN_ORDER.map((id, i) => [id, i]));
  return [...domains].sort(
    (a, b) => (rank.get(a.id) ?? DOMAIN_ORDER.length) - (rank.get(b.id) ?? DOMAIN_ORDER.length),
  );
};

export const SORT_KEYS = ['score', 'score-asc', 'risk', 'name'];

/* v38 — 📖 도감 모드의 정렬·필터. 점수 순서가 아니라 사전처럼 찾아보는 축이다. */
// v3.75 — `pharos`(파로스 평가순): 판정(🟢→🟡→🔴) → 표시 점수 → 근거 등급 순.
//   기본값은 그대로 `scale`(인기·규모순)이고, 선택지로만 더한다.
export const ENC_SORTS = ['scale', 'pharos', 'book', 'name', 'newest'];

/* v4.09 — 플랫폼 필터(도감·추천 공통)는 단일 선택이 아니라 '계열을 켜고 끄는' 토글이다(사용자 지시).
   기본은 PC·모바일·콘솔 셋 다 켜짐(= 전체)이고, 끈 계열만 빼고 보여 준다.
     · 모바일을 끄면 PC·콘솔만  = 모바일 제외
     · PC·모바일을 끄면 콘솔만
     · 마지막 남은 하나를 끄려 하면 셋 다 켜짐(전체)으로 돌아간다 — 빈 화면을 만들지 않는다.
   앱·AI 에는 콘솔 판본이 없으므로 콘솔 칩을 숨기고 PC·모바일 둘만 쓴다. */
export const PLAT_FAMILIES = ['pc', 'mobile', 'console'];
/** 플랫폼 필터를 쓰는 분야 — 창작물은 감상 경로가 플랫폼이 아니라 칩을 숨긴다. */
export const PLAT_DOMAINS = ['game', 'app', 'ai'];
export const platSupported = (domain) => PLAT_DOMAINS.includes(domain);
/** 그 분야에서 의미 있는 플랫폼 칩 — 게임만 콘솔까지 셋. */
export const platKeysFor = (domain) => (domain === 'game' ? PLAT_FAMILIES : PLAT_FAMILIES.filter((key) => key !== 'console'));
export const platLabel = (key) => t(`plat.${key}`);
/** 그 분야에서 지금 켜져 있는 계열 — 상태에 아무것도 없으면(숨은 계열) 분야 기본값으로 본다. */
export function platsOn(domain) {
  const keys = platKeysFor(domain || 'game');
  const on = keys.filter((key) => state.plat.includes(key));
  return on.length ? on : keys.slice();
}
/** 분야의 계열이 전부 켜져 있는가 = 플랫폼으로 좁히지 않은 상태. */
export const platsAllOn = (domain) => {
  const keys = platKeysFor(domain || 'game');
  return keys.every((key) => state.plat.includes(key));
};
/** 주소에 남길 plat 값 — 전부 켜짐이면 빈 문자열(기본값은 주소에 쓰지 않는다). */
export const platParamOf = (domain) => (platsAllOn(domain) ? '' : platsOn(domain).join(','));
/** 주소의 plat — v4.09 `pc,console`(켜진 계열). 옛 단일 선택 값(all·pc·mobile·console·nomobile)도 받는다. */
export function parsePlats(raw, domain) {
  const keys = platKeysFor(domain || 'game');
  const value = String(raw || '').trim().toLowerCase();
  if (!value || value === 'all') return keys.slice();
  if (value === 'nomobile') return keys.filter((key) => key !== 'mobile');
  const picked = value.split(',').map((part) => part.trim()).filter((key) => keys.includes(key));
  return picked.length ? keys.filter((key) => picked.includes(key)) : keys.slice();
}
/** 칩 하나를 켜고 끈다. 마지막 하나를 끄려 하면 전체로 돌아간다. */
export function togglePlat(key, domain) {
  const keys = platKeysFor(domain || 'game');
  if (!keys.includes(key)) return false;
  const on = platsOn(domain);
  if (on.includes(key)) state.plat = on.length <= 1 ? keys.slice() : on.filter((item) => item !== key);
  else state.plat = keys.filter((item) => item === key || on.includes(item));
  return true;
}

/**
 * 레코드가 플랫폼 계열에 맞는가. 저장 platforms 는 계열 표기(pc·mobile·console)이고,
 * 비교군 상세 항목은 원본 표기(steam·android·console …)다 — 둘 다 받는다.
 * plats 는 켜진 계열 배열(또는 옛 단일 값 문자열).
 */
export const platMatches = (item, plats = state.plat) => {
  const domain = item?.domain;
  if (domain && !platSupported(domain)) return true;
  const keys = platKeysFor(domain || 'game');
  let on;
  if (Array.isArray(plats)) on = keys.filter((key) => plats.includes(key));
  else if (!plats || plats === 'all') on = keys.slice();
  else if (plats === 'nomobile') on = keys.filter((key) => key !== 'mobile');
  else on = keys.filter((key) => key === plats);
  if (!on.length || on.length === keys.length) return true;
  const families = platformFamiliesOf(item);
  if (!families.length) return false;
  return on.some((key) => families.includes(key));
};

/** 원본 platforms → 계열. 인덱스 레코드는 이미 계열이지만 원본 값도 같은 함수로 받는다. */
export function platformFamiliesOf(item) {
  const stored = Array.isArray(item?.platforms) ? item.platforms : [];
  const low = stored.map((p) => String(p).toLowerCase());
  const out = [];
  const pcKeys = ['pc', 'steam', 'windows', 'macos', 'linux'];
  // 앱·AI 의 GitHub 발 `other`(데스크톱·셀프호스트)와 `web`(브라우저)은 PC 계열로 본다(v4.03).
  const extra = item?.domain === 'app' || item?.domain === 'ai' ? ['other', 'web'] : [];
  if (low.some((p) => pcKeys.includes(p) || extra.includes(p))) out.push('pc');
  if (low.some((p) => p === 'mobile' || p === 'android' || p === 'ios')) out.push('mobile');
  if (low.includes('console')) out.push('console');
  return out;
}
// v3.58 — 도감 기본 정렬은 '인기·규모순'. '사전 등재 우선' 은 알파벳 특수문자 작품(.hack//G.U. …)을
// 맨 앞에 세워 첫 화면이 "꼬마 작품" 으로 보이던 문제가 있어 선택지로만 남긴다.
export const ENC_DEFAULT_SORT = 'scale';
export const ENC_FILTERS = ['book', 'complete', 'free'];
export const ENC_PAGE = 120;

/** v3.82 — 추천 '전체' 홈이 처음에 그리는 장르 수와 '더 보기' 한 번에 더하는 수.
 *  101개 장르 × 4타일을 한 번에 그리면 데스크톱 세로가 3만 7천 px가 됐다. 라운드마다 분야를
 *  번갈아 세우므로(6분야 × 2) 12개면 모든 분야가 두 장르씩 보인다. */
export const HOME_GENRE_PAGE = 12;

export const sortLabel = (key) => t(`sort.${key === 'score-asc' ? 'scoreAsc' : key}`);

/* 도메인·플랫폼·필터·축 라벨은 i18n.js 의 사전에서 온다. 데이터 라벨(비교군·대분류)은
   data/catalog.json 과 data/en/core.json 이 맡는다. */

export const RULE_INDEX = { 1: 0, '1w': 0, '1c': 6, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 };

export const L = {
  flag: (key) => labeled('flag', key, key),
  verification: (key) => labeled('verification', key, key),
  export: (key) => labeled('export', key, key),
  freePlay: (key) => labeled('freePlay', key, key),
  method: (key) => labeled('method', key, key),
  tag: (key) => labeled('tag', key, key),
};

export const state = {
  core: null,
  cat: null,
  store: null,
  route: { view: 'home', domain: null, category: null, arena: null, item: null, compare: [], items: null },
  query: '',
  sort: 'score',
  /** v4.09 — 플랫폼 토글(켜진 계열 배열). 도감과 추천이 같은 값을 쓴다. 기본은 셋 다 켜짐. */
  plat: ['pc', 'mobile', 'console'],
  showAvoided: true,
  /** 📖 도감 모드 — 검색어·정렬·필터·대분류/비교군·지금까지 그린 장수(더 보기). */
  enc: {
    q: '',
    sort: 'book',
    filters: { book: false, complete: false, free: false },
    category: null,
    /** v3.90 — 9분야 표준 장르 칩의 선택 상태(칩 id). 대분류 대신 이 칩으로 거른다. */
    genre: null,
    /** v3.89 — 장르 칩을 두 번 누른 '제외' 상태(그 장르만 빼고 분야 전체를 본다). */
    exclude: null,
    arena: null,
    limit: ENC_PAGE,
  },
  weights: {},
  enabledFilters: [],
  /** v3.82 — 홈 장르 목록에서 지금까지 그린 수(더 보기). 화면 상태라 저장하지 않는다. */
  homeGenres: HOME_GENRE_PAGE,
  strict: true,
  strictMonetization: false,
  preset: 'balanced',
  bookmarks: [],
  theme: 'dark',
  lang: 'ko',
  lastFocus: null,
  lh: {
    data: null,
    /** v4.46 — 랜딩 숫자(엄선 작품 수)용 2KB 요약. 본 데이터는 등대 화면이 열릴 때 받는다. */
    summary: null,
    /** v4.46 — 1화면 등대: 분야 칩(기본 전체)과 접힌 고급 필터 조건. */
    filters: { category: 'all', price: 'all', platform: 'all', tier: 'all', difficulty: 'all' },
    /** 지금 비추고 있는 작품 { item_id, category, mode?, drawn_at, filters }. */
    current: null,
    lastItemId: null,
    /** 고급 필터 펼침 여부(기본 접힘 · 세션 메모리). */
    advOpen: false,
    /** v3.65 — 등대 10클릭 이스터에그. true 면 명작 큐레이션 대신 전체 도감에서 뽑는다(세션 메모리). */
    easter: false,
    markClicks: 0,
  },
};

export const $ = (id) => document.getElementById(id);

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export const safeUrl = (url) => (/^https?:\/\//i.test(String(url || '')) ? url : null);

export const pct = (num) => `${Math.round(num * 100)}%`;

/** 헤더·경로 표시용 한 줄 설명 — 줄표(—) 뒤 부연을 잘라 한 줄로 만든다. */
export const shortText = (value, limit = 76) => {
  const raw = String(value ?? '').split(' — ')[0].trim();
  return raw.length > limit ? `${raw.slice(0, limit).trim()}…` : raw;
};

export const num = (value) => nfmt(value ?? 0);

export const locale = () => (getLang() === 'en' ? 'en-US' : 'ko-KR');

export const contract = () => state.core?.contract || {};

/* 공식 아이콘 — data 의 icon 경로(assets/icons/{id}.webp)를 그대로 쓴다.
   파일이 없거나 깨져 있으면 img 가 숨겨지고 CSS 가 이름 첫 글자 이니셜 배지를 보여준다. */

const iconSrc = (icon) => {
  const raw = String(icon || '').trim().replace(/^\.?\//, '');
  return raw ? `./${raw}` : null;
};

const initialOf = (name) => String(name || '?').trim().slice(0, 1).toUpperCase();

export function iconHtml(item, size = 'card') {
  const src = iconSrc(item?.icon);
  const initial = initialOf(item?.name);
  return `<span class="item-icon item-icon--${size}" data-initial="${esc(initial)}" aria-hidden="true">${
    src ? `<img src="${esc(src)}" alt="" decoding="async" />` : ''
  }</span>`;
}
document.addEventListener(
  'error',
  (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.closest('.item-icon')) img.hidden = true;
  },
  true,
);

export const schemaVersion = () => state.core?.schema?.['x-pharos']?.schema_version || contract().schema_version || '0.4.0';

/** 지금 배포된 앱 버전(x-pharos.app_version) — 방법론 및 정보 모달이 보여 준다(v3.82). */
export const appVersion = () => state.core?.schema?.['x-pharos']?.app_version || 'v3.82';

/** 지금 화면이 따르는 평가 기준표의 버전(criteria.md) — 규칙 문구가 아니라 '현재 기준' 하나로 보여 준다. */
export const criteriaVersion = () => {
  const raw = state.core?.schema?.['x-pharos']?.criteria_version || 'v0.8.0';
  return raw.startsWith('v') ? raw : `v${raw}`;
};

export const indexRecords = () => state.core?.index?.items || [];

/** 검색 인덱스가 도착했는가 — 도감·검색은 이것이 참일 때만 전체 목록을 훑을 수 있다. */
export const indexReady = () => Boolean(state.core?.index);

/**
 * v4.56 — 음악 아카이브(20,128곡)가 아직 지연 로딩 전일 때, 요약의 아카이브 비교군 건수 합.
 * 도감 분야 칩·카운터가 아카이브를 받기 전에도 음악 전체 건수를 보여 주게 한다.
 */
export function archiveSummaryCount() {
  const stats = state.core?.summary?.arena_stats || {};
  const arenas = state.cat?.catalog?.arenas || state.core?.catalog?.arenas || [];
  let n = 0;
  for (const arena of arenas) if (arena.category === 'music-archive') n += stats[arena.id]?.count || 0;
  return n;
}

/**
 * v4.56 — 간판 수치를 정직하게 나눈 값. 모두 첫 화면 요약(arena_stats)만으로 센다.
 *   total   = 전체 수록(등급 검수 + 미검수 + 음악 아카이브)
 *   graded  = 등급 검수 — 음악을 뺀 비교군의 (건수 − 미검수)
 *   archive = 음악 아카이브(등급 없는 자동 수록 트랙)
 *   compare = 음악 아카이브를 뺀 비교군 수(정적 비교군 페이지와 같은 정의)
 */
export function signboardCounts() {
  const stats = state.core?.summary?.arena_stats || {};
  const arenas = state.cat?.catalog?.arenas || state.core?.catalog?.arenas || [];
  let graded = 0;
  let archive = 0;
  let compare = 0;
  let archiveArenas = 0;
  for (const arena of arenas) {
    const stat = stats[arena.id] || {};
    const count = stat.count || 0;
    if (arena.category === 'music-archive') {
      archive += count;
      archiveArenas += 1;
      continue;
    }
    compare += 1;
    if (arena.domain !== 'music') graded += Math.max(0, count - (stat.pending || 0));
  }
  const total = state.core?.summary?.counts?.items ?? graded + archive;
  return { total, graded, archive, compare, archiveArenas };
}

/** 첫 화면 요약의 최소 레코드(추천 타일·갭 리포트·등대 작품) — 인덱스 없이도 이름·아이콘·판정이 있다. */
export const summaryRecords = () => state.core?.summary?.records || [];
export const summaryRecord = (id) => state.core?.summaryMap?.get(id) || null;

/** 항목 조회 — 전체 인덱스가 있으면 그것을, 없으면 첫 화면 요약 레코드를 쓴다. */
export const recordById = (id) => {
  const items = state.core?.index?.items;
  if (items) {
    const hit = items.find((rec) => rec.id === id);
    if (hit) return hit;
  }
  // 지금 열어 둔 비교군의 전체 항목(비교·상세가 쓰는 실제 레코드) — 인덱스 전에도 있다.
  const pool = state.arenaItems;
  if (pool) {
    const hit = pool.find((rec) => rec.id === id);
    if (hit) return hit;
  }
  return summaryRecord(id);
};

/** 표시 이름·한 줄 — 영어 모드에서는 요약 레코드의 name_en·tagline_en 을 먼저 쓴다. */
export const displayName = (rec) => ((state.lang === 'en' && rec?.name_en) || rec?.name || '');
export const displayTagline = (rec) =>
  (state.lang === 'en' && rec?.tagline_en) || rec?.tagline || rec?.one_liner || '';

export const settings = () => ({
  contract: contract(),
  weights: state.weights,
  enabledFilters: state.enabledFilters,
  strict: state.strict,
  strictMonetization: state.strictMonetization,
});

/**
 * v3.59 — 분야의 약속에 맞는 하드 필터만 쓴다.
 * 미디어(영화·애니·만화)는 완결성(stale_over_12m)만 적용하고, 강제 광고·과금·구독 필터는 쓰지 않는다.
 * 소프트웨어(앱·게임·AI)는 사용자가 켜 둔 필터를 그대로 쓴다.
 */
export function enabledFiltersFor(domainId) {
  if (!engine.isMediaDomain(domainId)) return state.enabledFilters;
  const dom = state.cat?.domain ? state.cat.domain(domainId) : null;
  const allowed = dom ? state.cat.filterPack(dom.filter_pack)?.filters : null;
  if (!Array.isArray(allowed)) return state.enabledFilters;
  return state.enabledFilters.filter((key) => allowed.includes(key));
}

/** 아이템 1건의 평가 설정 — 미디어면 약속 필터로 좁힌다. */
export function settingsFor(item) {
  const base = settings();
  if (!engine.isMediaDomain(item?.domain)) return base;
  const enabled = enabledFiltersFor(item.domain);
  if (enabled.length === base.enabledFilters.length) return base;
  return { ...base, enabledFilters: enabled };
}

/* ------------------------------------------------------------------ 초기화 */

export function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 실패는 무시 */
  }
}

export function initTheme() {
  let stored = null;
  try {
    stored = localStorage.getItem(LS.theme);
  } catch {
    stored = null;
  }
  state.theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
  applyTheme();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const toggle = $('themeToggle');
  if (!toggle) return;
  toggle.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
  const label = $('themeLabel');
  if (label) label.textContent = state.theme === 'dark' ? t('nav.theme.dark') : t('nav.theme.light');
}

export function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(LS.theme, state.theme);
  } catch {
    /* 무시 */
  }
  applyTheme();
}

export function loadPrefs() {
  const defaults = engine.defaultWeights(contract());
  const prefs = readStore(LS.prefs, null);
  state.weights = { ...defaults };
  state.enabledFilters = [...(contract().default_enabled_filters || [])];
  state.strict = contract().evidence_rules?.strict_evidence_default !== false;
  state.strictMonetization = contract().monetization_impact?.strict_toggle?.default === true;
  state.preset = 'balanced';
  if (prefs && typeof prefs === 'object') {
    if (prefs.weights && typeof prefs.weights === 'object') {
      for (const key of Object.keys(defaults)) {
        const value = Number(prefs.weights[key]);
        if (Number.isFinite(value) && value >= 0 && value <= 100) state.weights[key] = value;
      }
    }
    if (Array.isArray(prefs.filters)) {
      const known = new Set((contract().hard_filters || []).map((f) => f.key));
      state.enabledFilters = prefs.filters.filter((key) => known.has(key));
    }
    if (typeof prefs.strict === 'boolean') state.strict = prefs.strict;
    if (typeof prefs.strictMonetization === 'boolean') state.strictMonetization = prefs.strictMonetization;
    if (typeof prefs.preset === 'string' && PRESETS.some((p) => p.id === prefs.preset)) state.preset = prefs.preset;
  }
  state.bookmarks = (readStore(LS.bookmarks, []) || []).filter((id) => typeof id === 'string');
}

export function savePrefs() {
  writeStore(LS.prefs, {
    weights: state.weights,
    filters: state.enabledFilters,
    strict: state.strict,
    strictMonetization: state.strictMonetization,
    preset: state.preset,
  });
}

/** <html lang>·<title>·메타 설명·OG 를 현재 언어로 맞춘다. */
export function applyDocumentLang() {
  document.documentElement.lang = state.lang;
  document.title = t('meta.title');
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.description'));
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', t('meta.ogTitle'));
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute('content', t('meta.ogDescription'));
  renderLangToggle();
}

function renderLangToggle() {
  const wrap = $('langToggle');
  if (!wrap) return;
  wrap.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.lang === state.lang ? 'true' : 'false');
  });
}

/** 언어 전환 — 저장하고 URL 에 lang 을 박은 뒤 같은 화면을 그 언어로 다시 연다. */
export function switchLang(lang) {
  if (!lang || lang === state.lang) return;
  setLang(lang);
  state.lang = lang;
  const params = new URLSearchParams(location.search);
  params.set('lang', lang);
  location.href = `${location.pathname}?${params.toString()}`;
}

/* --------------------------------------------------------------- 라우팅 */
