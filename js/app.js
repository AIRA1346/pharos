/**
 * Pharos 웹 v2 — 엔트리·초기화·라우팅·공통 바인딩.
 * 계산은 전부 engine.js(= x-pharos.client 계약)로 넘긴다.
 *
 * 화면 모듈
 *   - state.js      공유 상태·localStorage·테마·언어
 *   - catalog.js    상단·홈·도메인·대분류·비교군·카드·비교
 *   - detail.js     상세 모달(사전·판정·근거)
 *   - lighthouse.js 등대 1화면 추천·시네마틱 연출
 *
 * 데이터
 *   - data/catalog.json          도메인·대분류·비교군 정의(어디에 무엇이 있는가)
 *   - data/search-index.json     통합 검색·홈 리포트용 경량 인덱스(모두의 요약)
 *   - data/{domain}/{arena}.json 비교군 항목 전체 — 목록·상세·비교에서만 지연 로딩
 */

import * as engine from './engine.js?v=4.61';
import { loadCore, loadSearchIndex, loadArchiveIndex, createCatalogView, createArenaStore, searchRecords } from './data.js?v=4.61';
import { t, labeled, initLang, applyStaticI18n } from './i18n.js?v=4.61';
import { $, DEFAULT_DOMAIN, ENC_DEFAULT_SORT, ENC_FILTERS, ENC_PAGE, ENC_SORTS, HOME_GENRE_PAGE, LS, PRESETS, applyDocumentLang, appVersion, contract, criteriaVersion, esc, indexRecords, initTheme, loadPrefs, num, parsePlats, pct, platParamOf, platSupported, presetHintOf, presetLabelOf, recordById, savePrefs, signboardCounts, state, switchLang, togglePlat, toggleTheme, writeStore } from './state.js?v=4.61';
import { computeViews, presetLabel, renderArena, renderArenaResults, renderBreadcrumb, renderCategory, renderCompare, renderCompareBar, renderDatasetChip, renderDomain, renderDomainFilter, renderDomainTabs, renderHome, renderHomeGenres, renderHomeSearch, renderSaved, toggleCompare } from './catalog.js?v=4.61';
import { renderEncyclopedia, renderEncResults, resetEncState, loadMoreEnc } from './encyclopedia.js?v=4.61';
import { stopMore } from './infinite.js?v=4.61';
import { closeDetail, openDetail, showDetail } from './detail.js?v=4.61';
import { ensureLighthouseData, hydrateLighthouseState, lhDraw, lhPick, lhPokeMark, lhToggleAdv, loadLighthouseSummary, openLighthouseDetail, renderLighthouse } from './lighthouse.js?v=4.61';
import { hydrateIcons, setIcon } from './icons.js?v=4.61';
import { FORM_TYPE, formUrl, openFormUrl } from './feedback.js?v=4.61';
import { startViewTransition, viewTransitionsReady } from './vt.js?v=4.61';

document.getElementById('bootNote')?.remove();

/* ------------------------------------------------------- 지연 로딩·스켈레톤
   첫 화면은 카탈로그·스키마·첫 화면 요약(약 250KB)만 받는다. search-index.json(10MB)은
   검색창에 닿거나 도감·비교·?item= 처럼 항목 목록이 필요한 화면에 들어갈 때 한 번만 받는다. */

let indexTask = null;

/** 검색 인덱스 보장 — 이미 받았으면 즉시, 받는 중이면 같은 promise. */
export function ensureIndex() {
  if (!state.core) return Promise.resolve(null);
  if (state.core.index) return Promise.resolve(state.core.index);
  if (!indexTask) {
    indexTask = loadSearchIndex(state.core).catch((err) => {
      indexTask = null;
      throw err;
    });
  }
  return indexTask;
}

/* v4.56 — 음악 아카이브 색인(약 2.2MB) 지연 로딩. 검색 인덱스 다음에 한 번만 받는다. */
let archiveTask = null;

export function ensureArchive() {
  if (!state.core) return Promise.resolve(0);
  if (state.core.archiveLoaded) return Promise.resolve(state.core.archiveCount || 0);
  if (!archiveTask) {
    archiveTask = ensureIndex()
      .then(() => loadArchiveIndex(state.core))
      .catch((err) => {
        archiveTask = null;
        throw err;
      });
  }
  return archiveTask;
}

/** 가벼운 스켈레톤 — 빈 화면 대신 카드 자리와 안내 한 줄을 보여 준다. */
function skeletonHtml(rows = 6, note = '') {
  return `<div class="skeleton" role="status" aria-live="polite">
    <p class="skeleton-note"><span class="skeleton-spin" aria-hidden="true"></span>${esc(note || t('boot.loading'))}<small>${esc(
      t('boot.loadingHint'),
    )}</small></p>
    <div class="skeleton-grid">${Array.from({ length: rows }, () => '<span class="skeleton-card"></span>').join('')}</div>
  </div>`;
}

function showSkeleton(rows, note) {
  const view = $('view');
  if (view) view.innerHTML = skeletonHtml(rows, note);
}

/** 이 화면이 항목 목록(검색 인덱스)을 요구하는가. */
function routeNeedsIndex(route) {
  if (!route) return false;
  if (route.view === 'encyclopedia') return true;
  if (route.view === 'compare') return true;
  if (route.view === 'home' && state.query.trim()) return true;
  if (route.view === 'saved') return true;
  return false;
}

/** 주소만 보고 항목 목록이 필요한지 — ?item=·?compare=·?q=·도감 모드. */
function urlNeedsIndex() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') || params.get('view');
  return Boolean(params.get('item') || params.get('compare') || params.get('q')
    || mode === 'encyclopedia' || mode === 'saved' || params.get('domain') === 'saved');
}

/**
 * v4.56 — 이 화면이 음악 아카이브 색인까지 요구하는가.
 *   · 음악 도감·전체 도감 · 도감 검색어
 *   · 홈·분야 통합 검색(전체 분야에서 찾는다)
 *   · 보관함(저장된 음악 트랙 id 조회)
 * 비음악 도감 탭(게임·영화 등)과 등대·비교군 화면은 아카이브를 받지 않는다.
 */
function routeNeedsArchive(route) {
  if (!route) return false;
  if (route.view === 'encyclopedia') {
    if (state.enc.q.trim()) return true;
    return route.domain === 'music' || route.domain == null;
  }
  if (route.view === 'saved') return true;
  if (!route.arena && state.query.trim()) return true;
  return false;
}

function urlNeedsArchive() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') || params.get('view');
  const domain = params.get('domain');
  if (params.get('q')) return true;
  if ((params.get('item') || '').startsWith('mb-')) return true;
  if (mode === 'encyclopedia' && (domain === 'music' || domain === 'all' || domain === 'catalog')) return true;
  if (mode === 'saved' || domain === 'saved' || params.get('tab') === 'saved' || params.get('items') !== null) return true;
  return false;
}

/* v4.15.1 — 이중 부팅 가드.
   엔트리(index.html)와 모듈 안의 import 가 서로 다른 `?v=` 로 app.js 를 부르면 같은 파일이
   다른 URL 로 두 번 로드되어 이 init() 이 두 번 돌았다(v4.10~v4.15). 그러면 document 클릭
   리스너가 2개 붙어, 장르·플랫폼·등대 선택 같은 '토글' 클릭이 두 번 적용되어 스스로 취소됐다
   (장르 칩을 눌러도 화면만 다시 그려지고 필터가 걸리지 않던 증상).
   데이터도 두 번 받았다. 이제 첫 부팅만 허용하고, 중복 부팅은 경고만 남기고 건너뛴다. */
async function init() {
  if (window.__pharosBooted) {
    console.warn('[pharos] app.js 가 두 번 로드되었습니다 — 중복 부팅을 건너뜁니다.', import.meta.url);
    return;
  }
  window.__pharosBooted = true;
  state.lang = initLang();
  initTheme();
  applyStaticI18n();
  hydrateIcons();
  // v3.69 — 제보·요청 링크의 주소는 js/feedback.js 하나에서 온다(위치를 옮겨도 링크가 따라간다).
  if ($('feedbackBtn')) $('feedbackBtn').href = openFormUrl();
  document.querySelectorAll('[data-feedback]').forEach((el) => {
    el.href = openFormUrl();
  });
  applyDocumentLang();
  bindEvents();
  showSkeleton(6);
  try {
    const core = await loadCore(state.lang);
    state.core = core;
    state.cat = createCatalogView(core.catalog);
    state.store = createArenaStore(core.catalog, core.en);
  } catch (err) {
    renderFatal(err);
    return;
  }
  loadPrefs();
  // v3.80 — 랜딩은 2KB 요약만 받는다. 1.3MB 본 데이터는 `목표 탐색`을 누르거나, 이어 하던
  //   등대 화면(목표 결과)으로 바로 들어올 때만 받는다.
  await loadLighthouseSummary();
  hydrateLighthouseState();
  // 잠긴 목표가 있으면 결과 카드(step 4)로 바로 들어가므로 본 데이터가 필요하다.
  if (state.lh.current) await ensureLighthouseData();
  buildMethodBody();
  renderDatasetChip();
  if (urlNeedsIndex()) {
    try {
      await ensureIndex();
    } catch (err) {
      renderFatal(err);
      return;
    }
  }
  if (urlNeedsArchive()) {
    try {
      await ensureArchive();
    } catch (err) {
      renderFatal(err);
      return;
    }
  }
  await applyUrl();

  window.Pharos = {
    engine,
    state,
    api: {
      navigate: (patch) => navigate(patch),
      openItem: (id) => openDetail(id),
      closeItem: () => closeDetail(),
      setPreset: (id) => applyPreset(id),
      toggleBookmark,
      toggleCompare,
      search: async (q) => {
        if (!state.core.index) await ensureIndex();
        if (String(q || '').trim() && !state.core.archiveLoaded) await ensureArchive();
        return searchRecords(state.core.index, state.cat, q);
      },
      ensureIndex: () => ensureIndex(),
      loadArena: (id) => state.store.load(id),
      currentUrl: () => location.href,
    },
  };
}

/* v31 — 통합 미디어 URL 호환. ?domain=media 와 구 비교군 주소를 새 영화·애니·만화 도메인으로 옮긴다. */
const LEGACY_MEDIA_ARENA = { 'feature-films': 'movie', 'anime-tv': 'anime', 'manga-volumes': 'manga' };

const LEGACY_MEDIA_CATEGORY = { movie: 'movie', anime: 'anime', manga: 'manga' };

/* v4.09 — 게임 비교군에서 플랫폼 접두를 뗐다. 옛 주소(?arena=mobile-gacha-rpg)로 들어와도 새 방으로 보낸다. */
const LEGACY_GAME_ARENA = {
  'mobile-action-arcade': 'casual-arcade-runner',
  'mobile-casual-puzzle': 'match3-casual-puzzle',
  'mobile-gacha-rpg': 'gacha-collect-rpg',
  'mobile-strategy-defense': 'tower-defense',
  'mobile-subculture-idle': 'idle-clicker',
  'mobile-cross-mmorpg': 'mmorpg',
  'pc-mmorpg': 'mmorpg',
};

const arenaIdOf = (value) => (value && LEGACY_GAME_ARENA[value]) || value;

function legacyMediaTarget(params) {
  const oldArena = params.get('arena');
  const oldCategory = params.get('category');
  if (oldArena && LEGACY_MEDIA_ARENA[oldArena]) return LEGACY_MEDIA_ARENA[oldArena];
  if (oldCategory && LEGACY_MEDIA_CATEGORY[oldCategory]) return LEGACY_MEDIA_CATEGORY[oldCategory];
  return 'movie';
}

function parseUrl() {
  const params = new URLSearchParams(location.search);
  const route = { view: 'home', domain: null, category: null, arena: null, item: null, compare: [], items: null };
  const tab = params.get('tab');
  const modeParam = params.get('mode') || params.get('view');
  const domainParam = params.get('domain');
  const legacyMedia = domainParam === 'media';
  const domain = legacyMedia ? legacyMediaTarget(params) : domainParam;
  const wantsEncyclopedia = modeParam === 'encyclopedia';
  // v3.78 — 보관함은 추천 아래가 아니라 독립 모드다. 공유 링크는 ?domain=saved&items=id1,id2 로 연다.
  const wantsSaved = !wantsEncyclopedia && (domain === 'saved' || tab === 'saved' || modeParam === 'saved');
  const wantsLighthouse = !wantsEncyclopedia && !wantsSaved
    && (domain === 'lighthouse' || tab === 'lighthouse' || modeParam === 'lighthouse');
  // `?domain=catalog` · `?domain=all` · `?tab=catalog` 은 '전체' 추천 화면이다.
  const explicitWhole = domain === 'catalog' || domain === 'all' || tab === 'catalog';
  const wantsCatalog = !wantsEncyclopedia && explicitWhole;
  // `?mode=recommend` 만 있으면 분야를 고르지 않은 기본 진입이다 — v3.54 부터 기본 분야(게임).
  const wantsRecommend = !wantsEncyclopedia && !explicitWhole && modeParam === 'recommend';
  resetEncState();
  if (wantsSaved) {
    route.view = 'saved';
    route.domain = null;
    const itemsParam = params.get('items');
    if (itemsParam) {
      const ids = [...new Set(itemsParam.split(',').map((id) => id.trim()).filter(Boolean))].slice(0, 200);
      route.items = ids.length ? ids : null;
    }
  } else if (wantsEncyclopedia) {
    // 📖 도감 — 분야는 필터일 뿐이라 비교군·대분류 없이 인덱스를 본다.
    route.view = 'encyclopedia';
    if (explicitWhole) route.domain = null;
    else if (domain && state.cat.domain(domain)) route.domain = domain;
    else route.domain = state.cat.domain(DEFAULT_DOMAIN) ? DEFAULT_DOMAIN : null;
    state.enc.q = params.get('q') || '';
    const sort = params.get('sort');
    state.enc.sort = ENC_SORTS.includes(sort) ? sort : ENC_DEFAULT_SORT;
    const filters = (params.get('filter') || '')
      .split(',')
      .map((key) => key.trim())
      .filter((key) => ENC_FILTERS.includes(key));
    state.enc.filters = {
      book: filters.includes('book'),
      complete: filters.includes('complete'),
      free: filters.includes('free'),
    };
    // 도감의 2단 칩 — 분야 안의 대분류(장르)와 비교군. 주소에 남겨 새로고침·공유에도 유지한다.
    // v3.90 — 표준 장르 칩(칩 id). 같은 분야의 칩일 때만 받는다.
    const encGenre = params.get('genre');
    state.enc.genre =
      encGenre && route.domain && (state.core?.chips?.domains?.[route.domain]?.chips || []).some((c) => c.id === encGenre)
        ? encGenre
        : null;
    const encCategory = params.get('category');
    state.enc.category =
      encCategory && route.domain && state.cat.category(encCategory)?.domain === route.domain ? encCategory : null;
    // v3.89 — 두 번 눌러 뺀 장르(`exclude`). 같은 분야의 대분류일 때만 받는다.
    const encExclude = params.get('exclude');
    state.enc.exclude =
      !state.enc.category && encExclude && route.domain && state.cat.category(encExclude)?.domain === route.domain
        ? encExclude
        : null;
    const encArena = arenaIdOf(params.get('arena'));
    state.enc.arena =
      encArena && state.enc.category && (state.cat.arenasOf(route.domain, state.enc.category) || []).some((a) => a.id === encArena)
        ? encArena
        : null;
    state.enc.limit = ENC_PAGE;
  } else if (wantsLighthouse) {
    route.view = 'lighthouse';
    const category = params.get('lh_cat');
    if (['game', 'anime', 'movie', 'manga', 'all'].includes(category)) state.lh.filters.category = category;
    const tierParam = params.get('lh_tier');
    if (tierParam === 'all') state.lh.filters.tier = 'all';
    else {
      const tier = Number(tierParam);
      if ([1, 2, 3].includes(tier)) state.lh.filters.tier = tier;
    }
    const price = params.get('lh_price');
    if (price === 'free' || price === 'all') state.lh.filters.price = price;
    const platform = params.get('lh_platform');
    if (platform === 'pc' || platform === 'mobile' || platform === 'console' || platform === 'all') state.lh.filters.platform = platform;
    const difficulty = params.get('lh_diff');
    if (['chill', 'normal', 'hardcore', 'all'].includes(difficulty)) state.lh.filters.difficulty = difficulty;
  } else if (wantsCatalog || wantsRecommend) {
    // 전체 화면은 홈(모든 분야 타입·장르), 기본 진입은 그 분야의 장르 목록.
    route.view = wantsRecommend ? 'browse' : 'home';
    if (wantsRecommend) {
      route.domain = domain && state.cat.domain(domain) ? domain : DEFAULT_DOMAIN;
      if (!state.cat.domain(route.domain)) route.domain = null;
    }
  } else if (domain && state.cat.domain(domain)) {
    route.view = 'browse';
    route.domain = domain;
    const category = legacyMedia ? null : params.get('category');
    if (category && state.cat.category(category) && state.cat.category(category).domain === domain) {
      route.category = category;
    }
    const arena = legacyMedia ? null : arenaIdOf(params.get('arena'));
    if (arena && state.cat.arena(arena) && state.cat.arena(arena).domain === domain) {
      route.arena = arena;
      route.category = state.cat.arena(arena).category;
    }
  } else if (!domain) {
    const arena = arenaIdOf(params.get('arena'));
    const def = arena ? state.cat.arena(arena) : null;
    if (def) {
      route.view = 'browse';
      route.domain = def.domain;
      route.category = def.category;
      route.arena = def.id;
    } else if (arena && LEGACY_MEDIA_ARENA[arena]) {
      // 구 미디어 비교군 주소 — 해당 도메인의 장르별 비교군 목록으로 보낸다.
      route.view = 'browse';
      route.domain = LEGACY_MEDIA_ARENA[arena];
    }
  }
  const compare = params.get('compare');
  if (compare && route.arena) {
    const ids = compare.split(',').map((id) => id.trim()).filter(Boolean);
    const allowed = new Set(indexRecords().filter((rec) => rec.arenas.includes(route.arena)).map((rec) => rec.id));
    route.compare = ids.filter((id) => allowed.has(id)).slice(0, 3);
    if (route.compare.length >= 2) route.view = 'compare';
  }
  const item = params.get('item');
  if (item) {
    const rec = recordById(item);
    if (rec) {
      route.item = item;
      if (route.view !== 'lighthouse' && route.view !== 'encyclopedia' && !route.arena && rec.arenas.length) {
        const arena = state.cat.arena(rec.arenas[0]);
        if (arena) {
          route.view = 'browse';
          route.domain = arena.domain;
          route.category = arena.category;
          route.arena = arena.id;
        }
      }
    } else {
      // v3.75 — 없는 작품 id 로 들어오면 조용히 지우지 않고 안내한다(옛 링크·삭제된 항목).
      route.missingItem = item;
    }
  }

  // 기본 랜딩은 등대 — 주소에 화면·모드·도메인·항목이 없을 때만(?lang·?preset 같은 설정 파라미터는 무시).
  if (!domain && !tab && !modeParam && !route.domain && !route.item) route.view = 'lighthouse';

  const preset = params.get('preset');
  if (preset && PRESETS.some((p) => p.id === preset)) state.preset = preset;
  const weights = params.get('w');
  if (weights && !preset) {
    const parts = weights.split(',').map((v) => Number(v));
    const keys = Object.keys(state.weights);
    if (parts.length === keys.length && parts.every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) {
      keys.forEach((key, i) => {
        state.weights[key] = parts[i];
      });
      state.preset = detectPreset() || 'custom';
    }
  } else if (preset) {
    const chosen = PRESETS.find((p) => p.id === preset);
    state.weights = { ...engine.defaultWeights(contract()), ...chosen.weights };
    if (Array.isArray(chosen.filters)) {
      const known = new Set((contract().hard_filters || []).map((f) => f.key));
      const base = contract().default_enabled_filters || [];
      state.enabledFilters = [...new Set([...base, ...chosen.filters])].filter((key) => known.has(key));
    }
  }
  const filters = params.get('filters');
  if (filters !== null) {
    const known = new Set((contract().hard_filters || []).map((f) => f.key));
    state.enabledFilters = filters.split(',').map((s) => s.trim()).filter((key) => known.has(key));
  }
  const strict = params.get('strict');
  if (strict === '0') state.strict = false;
  if (strict === '1') state.strict = true;
  const strictMonetizationParam = contract().monetization_impact?.strict_toggle?.param || 'strictmon';
  const strictMonetization = params.get(strictMonetizationParam);
  if (strictMonetization === '1') state.strictMonetization = true;
  if (strictMonetization === '0') state.strictMonetization = false;
  // v4.09 — 플랫폼 토글(도감·추천 공통). 분야를 안 뒤에 읽어야 앱·AI 의 '콘솔'을 제외할 수 있다.
  //   주소에 없으면 그 분야의 계열이 전부 켜진 기본값이다.
  state.plat = parsePlats(params.get('plat'), route.domain || 'game');
  return route;
}

async function applyUrl() {
  state.route = parseUrl();
  await render({ replace: true });
}

function urlForRoute() {
  const params = new URLSearchParams();
  const route = state.route;
  params.set('lang', state.lang);
  if (route.view === 'saved') {
    params.set('domain', 'saved');
    // 공유 링크로 연 목록은 주소에 남긴다(새로고침해도 같은 목록). 내 보관함은 주소가 짧다.
    if (Array.isArray(route.items) && route.items.length) params.set('items', route.items.join(','));
  } else if (route.view === 'lighthouse') {
    params.set('domain', 'lighthouse');
    const { tier, price, platform, difficulty, category } = state.lh.filters;
    if (category && category !== 'all') params.set('lh_cat', category);
    if (tier !== 'all') params.set('lh_tier', String(tier));
    if (price !== 'all') params.set('lh_price', price);
    if (platform !== 'all') params.set('lh_platform', platform);
    if (difficulty !== 'all') params.set('lh_diff', difficulty);
  } else if (route.view === 'encyclopedia') {
    params.set('mode', 'encyclopedia');
    // 도감의 '전체'는 domain=all 로 남긴다 — 빈 domain 은 기본 분야(게임)로 돌아오기 때문이다.
    params.set('domain', route.domain || 'all');
    // v4.03 — 플랫폼 필터는 게임·앱·AI 도구에서만 주소에 남긴다(창작물은 칩이 없다).
    if (platSupported(route.domain)) {
      const plats = platParamOf(route.domain);
      if (plats) params.set('plat', plats);
    }
    if (state.enc.q.trim()) params.set('q', state.enc.q.trim());
    if (state.enc.sort !== ENC_DEFAULT_SORT) params.set('sort', state.enc.sort);
    const on = ENC_FILTERS.filter((key) => state.enc.filters[key]);
    if (on.length) params.set('filter', on.join(','));
    if (state.enc.genre) params.set('genre', state.enc.genre);
    if (state.enc.category) params.set('category', state.enc.category);
    if (state.enc.exclude) params.set('exclude', state.enc.exclude);
    if (state.enc.arena) params.set('arena', state.enc.arena);
  } else if (route.view === 'home' && !route.domain) {
    params.set('domain', 'catalog');
  } else if (route.domain) {
    params.set('domain', route.domain);
    // v4.03 — 추천의 분야·비교군 목록도 같은 플랫폼 필터를 주소에 남긴다.
    if (platSupported(route.domain)) {
      const plats = platParamOf(route.domain);
      if (plats) params.set('plat', plats);
    }
    if (route.category && !route.arena) params.set('category', route.category);
    if (route.arena) {
      params.set('arena', route.arena);
      if (route.compare.length >= 2) params.set('compare', route.compare.join(','));
    }
  }
  if (route.item) params.set('item', route.item);
  const presetWeights = PRESETS.find((p) => p.id === state.preset)?.weights;
  if (state.preset && state.preset !== 'balanced' && state.preset !== 'custom') params.set('preset', state.preset);
  if (state.preset === 'custom' || (state.preset === 'balanced' && !isPresetWeights(PRESETS[0].weights))) {
    params.set('w', Object.keys(state.weights).map((key) => state.weights[key]).join(','));
  } else if (presetWeights && !isPresetWeights(presetWeights)) {
    params.set('w', Object.keys(state.weights).map((key) => state.weights[key]).join(','));
  }
  const defaults = (contract().default_enabled_filters || []).join(',');
  const current = [...state.enabledFilters].sort().join(',');
  if (current !== [...defaults.split(',')].filter(Boolean).sort().join(',')) {
    params.set('filters', state.enabledFilters.join(','));
  }
  if (!state.strict) params.set('strict', '0');
  if (state.strictMonetization) params.set(contract().monetization_impact?.strict_toggle?.param || 'strictmon', '1');
  const qs = params.toString();
  return `${location.pathname}${qs ? `?${qs}` : ''}`;
}

export function syncUrl(mode = 'push') {
  const next = urlForRoute();
  const now = `${location.pathname}${location.search}`;
  if (next === now) return;
  try {
    if (mode === 'replace') history.replaceState({ pharos: true }, '', next);
    else history.pushState({ pharos: true }, '', next);
  } catch {
    /* file:// 등에서 실패해도 화면은 유지 */
  }
}

export let renderSeq = 0;

export async function render({ replace = false } = {}) {
  const seq = ++renderSeq;
  // v4.44 — 화면을 갈아끼우기 전에 이전 화면의 스크롤 자동 로딩(IntersectionObserver)을 끊는다.
  stopMore();
  const needIndex = routeNeedsIndex(state.route) && !state.core.index;
  const needArchive = routeNeedsArchive(state.route) && !state.core.archiveLoaded;
  if (needIndex || needArchive) {
    showSkeleton(8, t('search.loading'));
    try {
      await ensureIndex();
      if (needArchive) await ensureArchive();
    } catch (err) {
      renderFatal(err);
      return;
    }
    if (seq !== renderSeq) return;
  }
  // v4.09 — 창작물(영화·애니·만화·음악·드라마·도서)로 옮기면 플랫폼 토글을 기본(셋 다 켜짐)으로 푼다.
  //   숨은 계열이 다음 게임 화면에서 되살아나지 않게 상태도 함께 되돌린다.
  if (state.route.domain && !platSupported(state.route.domain)) state.plat = ['pc', 'mobile', 'console'];
  syncUrl(replace || state.route.item ? 'replace' : 'push');
  renderDomainTabs();
  renderDomainFilter();
  renderBreadcrumb();
  renderCompareBar();
  document.body.classList.toggle('is-home', !state.route.domain
    && state.route.view !== 'lighthouse' && state.route.view !== 'encyclopedia' && state.route.view !== 'saved');
  document.body.classList.toggle('is-lighthouse', state.route.view === 'lighthouse');
  document.body.classList.toggle('is-encyclopedia', state.route.view === 'encyclopedia');
  document.body.classList.toggle('is-saved', state.route.view === 'saved');
  if (state.route.view === 'lighthouse') {
    renderLighthouse();
  } else if (state.route.view === 'encyclopedia') {
    renderEncyclopedia();
  } else if (state.route.view === 'saved') {
    renderSaved();
  } else if (!state.route.domain) {
    renderHome();
  } else if (state.route.view === 'compare' && state.route.compare.length >= 2) {
    await renderCompare(seq);
  } else if (state.route.arena) {
    await renderArena(seq);
  } else if (state.route.category) {
    renderCategory();
  } else {
    renderDomain();
  }
  if (seq !== renderSeq) return;
  if (state.route.item) {
    const rec = recordById(state.route.item);
    const arenaOverride =
      state.route.view === 'lighthouse' || state.route.view === 'encyclopedia' ? rec?.arenas?.[0] : null;
    await showDetail(state.route.item, arenaOverride);
  } else closeDetail({ silent: true });
  if (state.route.missingItem) {
    toast(t('toast.itemMissing', { id: state.route.missingItem }));
    delete state.route.missingItem;
  }
  $('view').focus({ preventScroll: true });
}

export async function navigate(patch, options = {}) {
  const prev = state.route;
  const next = { ...prev, ...patch };
  if (!('item' in patch)) next.item = null;
  if (!('query' in patch)) state.query = '';
  if ('domain' in patch && patch.domain !== prev.domain) {
    next.category = patch.category ?? null;
    next.arena = patch.arena ?? null;
    next.compare = [];
    next.view = patch.domain ? 'browse' : 'home';
  }
  if ('category' in patch && patch.category !== prev.category) {
    next.arena = patch.arena ?? null;
    next.compare = [];
    next.view = 'browse';
  }
  if ('arena' in patch && patch.arena !== prev.arena) {
    next.compare = [];
    next.view = 'browse';
  }
  if (patch.view === 'browse' && !patch.arena && !patch.category) {
    next.arena = null;
    next.category = null;
    next.compare = [];
  }
  if ('view' in patch && patch.view !== 'compare' && patch.view !== 'browse') next.view = patch.view;
  state.route = next;
  await render({ replace: Boolean(options.replace) });
}

/**
 * v3.68 — 3축 탭(등대 ↔ 추천 ↔ 도감) 전환은 루트 크로스페이드로 넘긴다.
 * 검색 인덱스를 아직 받지 않은 화면(도감·비교)은 전환을 걸지 않는다 — 전환 중에는 이전 화면이
 * 그대로 멈춰 보이므로, 데이터를 기다리는 시간이 "멈춘 화면"으로 느껴지기 때문이다.
 */
function renderWithTransition() {
  const waiting = routeNeedsIndex(state.route) && !state.core.index;
  if (waiting || !viewTransitionsReady()) return render();
  return startViewTransition(() => render());
}

function goHome() {
  // '전체' 추천 화면 — 분야를 고르지 않은 홈(모든 분야 타입·장르·갭 리포트·보관함).
  return goRecommend(null);
}

/** 기본 화면인 등대 — 로고·첫 탭이 가리킨다. */
function goLighthouse() {
  state.query = '';
  state.route = { view: 'lighthouse', domain: null, category: null, arena: null, item: null, compare: [], items: null };
  return renderWithTransition();
}

/** v3.78 — 보관함 모드. 추천 탭 아래가 아니라 독립 화면이며, 주소로 공유할 수 있다. */
function goSaved(shared = null) {
  state.query = '';
  state.route = {
    view: 'saved', domain: null, category: null, arena: null, item: null, compare: [],
    items: Array.isArray(shared) && shared.length ? shared : null,
  };
  return renderWithTransition();
}

/**
 * 🧭 추천 모드 — domain 을 넘기지 않으면 기본 분야(게임), null 이면 '전체'(홈), 분야 id 면 그 분야 목록.
 */
function goRecommend(domain) {
  state.query = '';
  const wanted = domain === undefined ? DEFAULT_DOMAIN : domain;
  const valid = wanted && state.cat?.domain(wanted) ? wanted : null;
  // v3.82 — '전체' 홈으로 들어올 때는 장르 목록을 처음 상태(12개)로 되돌린다.
  if (!valid) state.homeGenres = HOME_GENRE_PAGE;
  state.route = {
    view: valid ? 'browse' : 'home',
    domain: valid,
    category: null,
    arena: null,
    item: null,
    compare: [],
    items: null,
  };
  return renderWithTransition();
}

/** 📖 도감 모드 — 분야는 필터로만 쓰고, 같은 분야를 유지한 채 모드를 넘어온다. */
function goEncyclopedia(domain = state.route.domain || DEFAULT_DOMAIN) {
  state.query = '';
  state.enc.limit = ENC_PAGE;
  state.enc.category = null;
  state.enc.exclude = null;
  state.enc.arena = null;
  const valid = domain && state.cat?.domain(domain) ? domain : null;
  state.route = { view: 'encyclopedia', domain: valid, category: null, arena: null, item: null, compare: [], items: null };
  return renderWithTransition();
}

/* ------------------------------------------------------------ 상단·경로 UI */

function domainFilterLabel(def) {
  const dom = state.route.domain ? state.cat.domain(state.route.domain) : null;
  return (dom?.filter_labels || {})[def.key] || labeled('filter', def.key, def.label);
}

function buildTuneBody() {
  const axes = scoringAxes();
  const dom = state.route.domain ? state.cat.domain(state.route.domain) : null;
  const packKey = dom?.filter_pack || 'core';
  const packs = state.cat.catalog.filter_packs || {};
  // v3.59 — 미디어(영화·애니·만화)는 작품 약속만 쓴다. 소프트웨어 필터 팩은 이 분야에 보이지 않는다.
  const mediaDomain = engine.isMediaDomain(dom?.id);
  const orderedPacks = mediaDomain
    ? [packKey]
    : [packKey, ...Object.keys(packs).filter((key) => key !== packKey)];
  const filterDefs = new Map((contract().hard_filters || []).map((def) => [def.key, def]));
  const defaults = new Set(contract().default_enabled_filters || []);

  $('tuneBody').innerHTML = `
    <section class="tune-sec">
      <div class="panel-head"><h3>${esc(t('tune.presets'))}</h3><span class="panel-hint">${esc(t('tune.presetsHint'))}</span></div>
      <div class="preset-row" id="presets">
        ${PRESETS.map(
          (preset) =>
            `<button type="button" class="preset" data-preset="${esc(preset.id)}" aria-pressed="${
              state.preset === preset.id
            }" title="${esc(presetHintOf(preset.id))}">${esc(presetLabelOf(preset.id))}</button>`,
        ).join('')}
      </div>
      <div class="weights" id="weights">
        ${axes
          .map(
            (def, index) => `
          <div class="weight">
            <div class="weight-head">
              <span class="weight-name">${esc(labeled('axis', def.key, def.label))}<small>${esc(t('tune.axisN', { n: index + 1 }))}</small></span>
              <span class="weight-pct" id="pct-${esc(def.key)}">—</span>
            </div>
            <input type="range" id="range-${esc(def.key)}" min="0" max="100" step="5" value="${
              state.weights[def.key] ?? 0
            }" data-axis="${esc(def.key)}" aria-label="${esc(t('tune.axisWeightAria', { axis: labeled('axis', def.key, def.label) }))}" />
            <div class="weight-meta"><span>${esc(t('tune.default', { v: pct(def.default_weight ?? 0) }))}</span><span id="meta-${esc(def.key)}">w = 0.00</span></div>
          </div>`,
          )
          .join('')}
      </div>
      <div class="weight-bar" id="weightBar" aria-hidden="true"></div>
      <p class="hint">${esc(t('tune.presetHint'))}</p>
    </section>

    <section class="tune-sec">
      <div class="panel-head"><h3>${esc(t('tune.hardFilters'))}</h3><span class="panel-hint" id="filterCount">0/0</span></div>
      <p class="hint">${t('tune.hardFiltersHint')}</p>
      ${mediaDomain ? `<p class="hint tune-promise-note">${esc(t('promise.media.tuneNote'))}</p>` : ''}
      ${orderedPacks
        .map((key, index) => {
          const pack = packs[key];
          if (!pack) return '';
          const defs = (pack.filters || []).map((fkey) => filterDefs.get(fkey)).filter(Boolean);
          const extra = index > 0;
          const anyOn = defs.some((def) => state.enabledFilters.includes(def.key));
          return `<details class="filter-pack" ${extra ? '' : 'open'} ${anyOn ? 'data-active="true"' : ''}>
            <summary><b>${esc(pack.label || key)}</b> <span class="muted">${esc(pack.description || '')}</span></summary>
            <div class="filter-list">
              ${defs
                .map(
                  (def) => `
                <label class="filter${defaults.has(def.key) ? ' is-default' : ''}">
                  <input type="checkbox" data-filter="${esc(def.key)}" ${
                    state.enabledFilters.includes(def.key) ? 'checked' : ''
                  } />
                  <span class="filter-text"><span class="filter-name">${esc(domainFilterLabel(def))}</span><span class="filter-meta">${
                    defaults.has(def.key) ? esc(t('tune.isDefault')) : ''
                  }${esc(def.key)}</span></span>
                </label>`,
                )
                .join('')}
            </div>
          </details>`;
        })
        .join('')}
      <button type="button" class="text-btn" data-action="reset-filters">${esc(t('tune.reset'))}</button>
    </section>

    <section class="tune-sec" data-software-only>
      <div class="panel-head"><h3>${esc(t('tune.spendTitle'))}</h3><span class="panel-hint" id="strictMonetizationState">${state.strictMonetization ? 'ON' : 'OFF'}</span></div>
      <label class="switch">
        <input type="checkbox" id="strictMonetizationToggle" ${state.strictMonetization ? 'checked' : ''} />
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        <span class="switch-text">${t('tune.spendToggle')}</span>
      </label>
      <p class="hint" id="strictMonetizationHint">${state.strictMonetization ? esc(t('tune.spendOn')) : esc(t('tune.spendOff'))}</p>
    </section>

    <section class="tune-sec" data-software-only>
      <div class="panel-head"><h3>${esc(t('tune.evidenceMode'))}</h3><span class="panel-hint" id="strictState">${state.strict ? 'ON' : 'OFF'}</span></div>
      <label class="switch">
        <input type="checkbox" id="strictToggle" ${state.strict ? 'checked' : ''} />
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        <span class="switch-text">${t('tune.evidenceToggle')}</span>
      </label>
      <p class="hint" id="strictHint">${state.strict ? t('tune.evidenceOn') : t('tune.evidenceOff')}</p>
    </section>

    <footer class="tune-foot">
      <p class="mini-label">${esc(t('tune.current'))}</p>
      <p id="tuneFootText"></p>
      <button type="button" class="text-btn" data-action="open-method">${esc(t('tune.method'))}</button>
      <button type="button" class="text-btn" data-action="share-state">${esc(t('tune.copy'))}</button>
    </footer>`;

  // v3.59 — 미디어에서는 소프트웨어 약속의 토글(확률형 거름·근거 모드)을 보여 주지 않는다.
  if (mediaDomain) $('tuneBody').querySelectorAll('[data-software-only]').forEach((el) => el.remove());
  const search = $('tuneBody').querySelector('#weights');
  search?.querySelectorAll('input[type="range"]').forEach((input) => {
    input.style.setProperty('--fill', `${Math.min(100, Number(input.value))}%`);
  });
  renderWeights();
  updateTuneMeta();
}

function scoringAxes() {
  return (contract().axes || []).filter((def) => !def.profile_scoped);
}

function detectPreset() {
  const found = PRESETS.find((preset) =>
    Object.entries(preset.weights).every(([key, value]) => Number(state.weights[key]) === value),
  );
  return found?.id || null;
}

function isPresetWeights(weights) {
  return Object.entries(weights).every(([key, value]) => Number(state.weights[key]) === value);
}

function renderWeights() {
  const axes = scoringAxes();
  const normalized = engine.normalizeWeights(state.weights, axes.map((def) => def.key));
  for (const def of axes) {
    const input = $(`range-${def.key}`);
    const raw = Number(state.weights[def.key] ?? 0);
    if (input) {
      input.style.setProperty('--fill', `${Math.min(100, raw)}%`);
      input.value = String(raw);
    }
    const pctEl = $(`pct-${def.key}`);
    if (pctEl) pctEl.textContent = pct(normalized[def.key] ?? 0);
    const meta = $(`meta-${def.key}`);
    if (meta) meta.textContent = `w = ${(normalized[def.key] ?? 0).toFixed(2)}`;
  }
  const bar = $('weightBar');
  if (bar) {
    bar.innerHTML = axes
      .map((def, index) => `<span class="seg-${index}" style="flex-basis:${(normalized[def.key] ?? 0) * 100}%"></span>`)
      .join('');
  }
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.setAttribute('aria-pressed', state.preset === btn.dataset.preset ? 'true' : 'false');
  });
}

function updateTuneMeta() {
  const count = $('filterCount');
  if (count) {
    // v3.59 — 미디어는 작품 약속 팩의 필터만 세고, 소프트웨어 필터는 이 분야에 쓰이지 않는다.
    const dom = state.route.domain ? state.cat.domain(state.route.domain) : null;
    const pack = dom && engine.isMediaDomain(dom.id) ? state.cat.filterPack(dom.filter_pack) : null;
    if (pack?.filters?.length) {
      const on = pack.filters.filter((key) => state.enabledFilters.includes(key)).length;
      count.textContent = `${on}/${pack.filters.length}`;
    } else {
      count.textContent = `${state.enabledFilters.length}/${(contract().hard_filters || []).length}`;
    }
  }
  const strict = $('strictState');
  if (strict) strict.textContent = state.strict ? 'ON' : 'OFF';
  const monetization = $('strictMonetizationState');
  if (monetization) monetization.textContent = state.strictMonetization ? 'ON' : 'OFF';
  const monetizationHint = $('strictMonetizationHint');
  if (monetizationHint) {
    monetizationHint.textContent = state.strictMonetization ? t('tune.spendOn') : t('tune.spendOff');
  }
  const hint = $('strictHint');
  if (hint) {
    hint.innerHTML = state.strict ? t('tune.evidenceOn') : t('tune.evidenceOff');
  }
  const foot = $('tuneFootText');
  if (foot) {
    const weights = scoringAxes().map((def) => `${labeled('axis', def.key, def.label)} ${state.weights[def.key]}%`).join(' · ');
    foot.innerHTML = t('tune.foot', {
      preset: esc(presetLabel()),
      weights: esc(weights),
      n: state.enabledFilters.length,
      mode: state.strict ? esc(t('verdict.modeStrict')) : esc(t('verdict.modeRelaxed')),
      spend: state.strictMonetization ? esc(t('tune.spendFiltered')) : esc(t('tune.spendAllowed')),
    });
  }
  const summary = $('tuneSummary');
  if (summary) summary.textContent = presetLabel();
}

function applyPreset(id) {
  const preset = PRESETS.find((row) => row.id === id);
  if (!preset) return;
  for (const [key, value] of Object.entries(preset.weights)) {
    if (key in state.weights) state.weights[key] = value;
  }
  const known = new Set((contract().hard_filters || []).map((f) => f.key));
  const leaving = PRESETS.find((row) => row.id === state.preset)?.filters || [];
  const adding = preset.filters || [];
  // 프리셋이 켠 필터만 되돌린다 — 사용자가 직접 켜 둔 필터는 건드리지 않는다.
  const kept = state.enabledFilters.filter((key) => !leaving.includes(key));
  state.enabledFilters = [...new Set([...kept, ...adding])].filter((key) => known.has(key));
  state.preset = id;
  savePrefs();
  renderWeights();
  syncFilterInputs();
  updateTuneMeta();
  refreshAfterSettingChange({ filters: true });
}

/** 프리셋이 켠·끈 필터를 드로어 체크박스에 맞춘다(applyPreset 은 드로어를 다시 그리지 않는다). */
function syncFilterInputs() {
  document.querySelectorAll('#tuneBody input[data-filter]').forEach((input) => {
    input.checked = state.enabledFilters.includes(input.dataset.filter);
  });
  renderTunePacksActiveState();
}

function refreshAfterSettingChange({ filters = false } = {}) {
  syncUrl('replace');
  if (state.route.view === 'compare') render();
  else if (state.route.arena) renderArenaResults();
  if (filters) renderTunePacksActiveState();
  if (!$('modalBackdrop')?.hidden && state.route.item) showDetail(state.route.item);
}

function renderTunePacksActiveState() {
  document.querySelectorAll('#tuneBody details.filter-pack').forEach((details) => {
    const anyOn = [...details.querySelectorAll('input[data-filter]')].some((input) => input.checked);
    details.dataset.active = anyOn ? 'true' : 'false';
  });
}

/* ------------------------------------------- `?` 메뉴 (보관함·방법론·미세조정)
   v3.56 — 상단에 따로 서 있던 세 버튼을 언어 전환 오른쪽 `?` 하나로 모았다.
   누르면 버튼 아래로 작은 팝업이 내려오고, 바깥 클릭·Esc 로 닫힌다. */

function openHelpMenu() {
  const pop = $('helpPopover');
  const btn = $('helpBtn');
  if (!pop || !btn || !pop.hidden) return;
  // 모바일은 `?` 아래가 곷 세 축 탭이다 — 팝업이 탭을 덮으면 도감을 누를 때 방법론이 열린다.
  // 그래서 좁은 화면에서는 상단 바(탭 줄) 바로 아래로 내리고, 데스크톱은 버튼 바로 아래에 둔다.
  if (window.matchMedia('(max-width: 720px)').matches) {
    const bar = document.querySelector('.topbar')?.getBoundingClientRect();
    const menu = $('helpMenu')?.getBoundingClientRect();
    if (bar && menu) pop.style.top = `${Math.round(bar.bottom - menu.top + 6)}px`;
  } else {
    pop.style.top = '';
  }
  pop.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('help-open');
}

function closeHelpMenu({ restoreFocus = false } = {}) {
  const pop = $('helpPopover');
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  pop.style.top = '';
  $('helpBtn')?.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('help-open');
  if (restoreFocus) $('helpBtn')?.focus({ preventScroll: true });
}

function toggleHelpMenu() {
  if ($('helpPopover')?.hidden) openHelpMenu();
  else closeHelpMenu({ restoreFocus: true });
}

function openTune() {
  buildTuneBody();
  $('tuneBackdrop').hidden = false;
  $('tuneDrawer').hidden = false;
  $('tuneBtn').setAttribute('aria-expanded', 'true');
  document.body.classList.add('drawer-open');
  $('tuneDrawer').querySelector('button, input')?.focus({ preventScroll: true });
}

function closeTune() {
  $('tuneBackdrop').hidden = true;
  $('tuneDrawer').hidden = true;
  $('tuneBtn').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('drawer-open');
  // 돌아갈 곳은 `?` 메뉴 — 항목(tuneBtn)은 팝업이 닫혀 있으면 화면에 없으므로 `?` 로 돌린다.
  const back = $('tuneBtn');
  if (back && back.offsetParent !== null) back.focus({ preventScroll: true });
  else $('helpBtn')?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------- 방법론 모달 */

function buildMethodBody() {
  const axes = contract().axes || [];
  const media = contract().media_independence || null;
  const domains = state.cat.catalog.domains || [];
  const labelsOf = (promise) => domains.filter((dom) => (dom.promise || 'software') === promise).map((dom) => dom.label).join(' · ');
  const axisWhy = {
    user_rating: t('method.b.user'),
    objective: t('method.b.objective'),
    ai_review: t('method.b.ai'),
    personal_fit: t('method.b.fit'),
  };
  // v3.81 — 첫 화면 상단 알약을 걷어낸 자리의 정보(앱·기준·스키마 버전·수록 수·비교군)를 모달 맨 위에 모은다.
  // v4.56 — 수록 수는 '등급 검수 + 음악 아카이브'로 나눠 적고, 비교군은 아카이브를 뺀 페이지 수와 함께 보여 준다.
  const counts = state.core.summary?.counts || state.core.index?.counts || { items: 0, arenas: 0 };
  const sb = signboardCounts();
  const schemaVer = `v${String(contract().schema_version || '0.4.0').replace(/^v/, '')}`;
  const infoRows = [
    [t('method.info.app'), appVersion()],
    [t('method.info.criteria'), criteriaVersion()],
    [t('method.info.schema'), schemaVer],
    [t('method.info.items'), `${t('method.info.itemsValue', { n: num(counts.items) })} · ${t('method.info.itemsSplit', { graded: num(sb.graded), archive: num(sb.archive) })}`],
    [t('method.info.arenas'), `${t('method.info.arenasValue', { n: num(counts.arenas) })} (${t('method.info.arenasSplit', { c: num(sb.compare), a: num(sb.archiveArenas) })})`],
  ];
  $('methodBody').innerHTML = `
    <div class="method-version method-info">
      ${infoRows
        .map(
          ([label, value]) =>
            `<span class="method-info-cell"><span class="method-info-label">${esc(label)}</span><b>${esc(value)}</b></span>`,
        )
        .join('')}
    </div>
    <p class="method-info-note">${esc(t('method.info.note'))}</p>
    <section class="m-sec m-sec--promise">
      <div class="m-sec-head"><span class="sec-num">A0</span><h3>${esc(t('method.promise.title'))}</h3></div>
      <p class="m-sec-note">${t('method.promise.note')}</p>
      <div class="table-wrap"><table class="data promise-table">
        <thead><tr><th>${esc(t('method.promise.promise'))}</th><th>${esc(t('method.promise.what'))}</th><th>${esc(t('method.promise.domains'))}</th></tr></thead>
        <tbody>
          <tr><td><b>${esc(t('promise.software.label'))}</b><br><span class="muted">${esc(t('promise.software.title'))}</span></td><td>${t('promise.software.body')}</td><td>${esc(labelsOf('software'))}</td></tr>
          <tr><td><b>${esc(t('promise.media.label'))}</b><br><span class="muted">${esc(t('promise.media.title'))}</span></td><td>${t('promise.media.body')}</td><td>${esc(labelsOf('media'))}</td></tr>
        </tbody>
      </table></div>
    </section>
    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">A</span><h3>${esc(t('method.a.title'))}</h3></div>
      <p class="m-sec-note">${t('method.a.note')}</p>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('method.level'))}</th><th>${esc(t('method.role'))}</th><th>${esc(t('method.thisData'))}</th></tr></thead>
        <tbody>
          ${(state.cat.catalog.domains || [])
            .map(
              (dom) =>
                `<tr><td>${esc(t('method.l1'))}</td><td>${esc(dom.label)} — ${esc(dom.description)}</td><td>${state.cat
                  .arenasOf(dom.id)
                  .map((a) => esc(a.label))
                  .join(' · ')}</td></tr>`,
            )
            .join('')}
          <tr><td>${esc(t('method.l2'))}</td><td>${esc(t('method.l2role'))}</td><td>${(state.cat.catalog.categories || [])
            .map((c) => esc(c.label))
            .join(' · ')}</td></tr>
          <tr><td>${esc(t('method.l3'))}</td><td>${esc(t('method.l3role'))}</td><td>${(state.cat.catalog.arenas || []).map((a) => esc(a.label)).join(' · ')}</td></tr>
          <tr><td>${esc(t('method.l4'))}</td><td>${esc(t('method.l4role'))}</td><td>${esc(t('method.l4data'))}</td></tr>
        </tbody>
      </table></div>
    </section>

    <section class="m-sec m-sec--rating">
      <div class="m-sec-head"><span class="sec-num">B0</span><h3>${esc(t('rating.title'))}</h3></div>
      <p class="m-sec-note">${t('rating.intro')}</p>
      <p class="m-sec-note">${t('rating.note.ungraded')}</p>
      <div class="table-wrap"><table class="data rating-table">
        <thead><tr><th>${esc(t('rating.col.grade'))}</th><th>${esc(t('rating.col.means'))}</th></tr></thead>
        <tbody>
          ${engine.RATINGS.map((key) => {
            const meta = engine.RATING_META[key];
            return `<tr><td>${engine.ratingBadgeHtml({ rating: key })}</td><td>${esc(meta.long)}</td></tr>`;
          }).join('')}
        </tbody>
      </table></div>
      <ol class="rules rules--static">
        <li>${t('rating.rule.1')}</li>
        <li>${t('rating.rule.2')}</li>
        <li>${t('rating.rule.3')}</li>
        <li>${t('rating.rule.4')}</li>
        <li>${t('rating.rule.5')}</li>
        <li>${t('rating.rule.6')}</li>
      </ol>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">B</span><h3>${esc(t('method.b.title'))}</h3></div>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('method.b.axis'))}</th><th>${esc(t('method.b.what'))}</th><th>${esc(t('method.b.default'))}</th></tr></thead>
        <tbody>
          ${axes
            .map(
              (axis) =>
                `<tr><td>${esc(labeled('axis', axis.key, axis.label))}${axis.profile_scoped ? ` <span class="muted">${esc(t('method.b.profileOnly'))}</span>` : ''}</td><td>${
                  axisWhy[axis.key] || ''
                }</td><td>${pct(axis.default_weight ?? 0)}</td></tr>`,
            )
            .join('')}
        </tbody>
      </table></div>
      <p class="m-sec-note">${t('method.b.note1')}</p>
      <p class="m-sec-note">${t('method.b.note2')}</p>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">B2</span><h3>${esc(t('method.b2.title'))}</h3></div>
      <p class="m-sec-note">${t('method.b2.note1')}</p>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('method.b2.sample'))}</th><th>${esc(t('method.b2.grade'))}</th><th>${esc(t('method.b2.use'))}</th></tr></thead>
        <tbody>
          <tr><td>${esc(t('method.b2.r1a'))}</td><td>${esc(t('method.b2.r1b'))}</td><td>${esc(t('method.b2.r1c'))}</td></tr>
          <tr><td>${esc(t('method.b2.r2a'))}</td><td>${esc(t('method.b2.r2b'))}</td><td>${esc(t('method.b2.r2c'))}</td></tr>
          <tr><td>${esc(t('method.b2.r3a'))}</td><td>${esc(t('method.b2.r3b'))}</td><td>${esc(t('method.b2.r3c'))}</td></tr>
          <tr><td>${esc(t('method.b2.r4a'))}</td><td>${esc(t('method.b2.r4b'))}</td><td>${esc(t('method.b2.r4c'))}</td></tr>
        </tbody>
      </table></div>
      <p class="m-sec-note">${t('method.b2.note2')}</p>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">C</span><h3>${esc(t('method.c.title'))}</h3></div>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('method.c.grade'))}</th><th>${esc(t('method.c.def'))}</th></tr></thead>
        <tbody>
          <tr><td><span class="chip chip--A">A</span></td><td>${esc(t('method.c.a'))}</td></tr>
          <tr><td><span class="chip chip--B">B</span></td><td>${esc(t('method.c.b'))}</td></tr>
          <tr><td><span class="chip chip--C">C</span></td><td>${esc(t('method.c.c'))}</td></tr>
          <tr><td><span class="chip chip--muted">—</span></td><td>${esc(t('method.c.none'))}</td></tr>
        </tbody>
      </table></div>
      <p class="m-sec-note">${esc(t('method.c.note'))}</p>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">D</span><h3>${esc(t('method.d.title'))}</h3></div>
      <p class="m-sec-note">${t('method.d.note1')}</p>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('method.d.impact'))}</th><th>${esc(t('method.d.means'))}</th><th>${esc(t('method.d.verdict'))}</th></tr></thead>
        <tbody>
          <tr><td><span class="pill pill--ok">none</span></td><td>${esc(t('method.d.none'))}</td><td>${esc(t('method.d.noneV'))}</td></tr>
          <tr><td><span class="pill pill--sea">optional</span></td><td>${esc(t('method.d.optional'))}</td><td>${t('method.d.optionalV')}</td></tr>
          <tr><td><span class="pill pill--bad">core</span></td><td>${esc(t('method.d.core'))}</td><td>${esc(t('method.d.coreV'))}</td></tr>
        </tbody>
      </table></div>
      <p class="m-sec-note">${t('method.d.note2')}</p>
      <p class="m-sec-note method-media-note">${t('media.methodNote')}</p>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">E</span><h3>${esc(t('crit.title'))}</h3></div>
      <p class="m-sec-note">${t('crit.note')}</p>
      <div class="table-wrap"><table class="data crit-table">
        <thead><tr><th>${esc(t('crit.field'))}</th><th>${esc(t('crit.looks'))}</th></tr></thead>
        <tbody>
          <tr><td><b>${esc(t('crit.game.title'))}</b></td><td>${t('crit.game.body')}</td></tr>
          <tr><td><b>${esc(t('crit.media.title'))}</b></td><td>${t('crit.media.body')}</td></tr>
          <tr><td><b>${esc(t('crit.app.title'))}</b></td><td>${t('crit.app.body')}</td></tr>
          <tr><td><b>${esc(t('crit.ai.title'))}</b></td><td>${t('crit.ai.body')}</td></tr>
        </tbody>
      </table></div>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">F</span><h3>${esc(t('method.f.title'))}</h3></div>
      <div class="callout callout--ok">
        ${t('method.f.body')}
      </div>
      <p class="m-sec-note">${t('method.f.links', {
        correction: formUrl({ type: FORM_TYPE.correction }),
        request: formUrl({ type: FORM_TYPE.request }),
        opinion: formUrl({ type: FORM_TYPE.opinion }),
      })}</p>
    </section>

    <section class="m-sec">
      <div class="m-sec-head"><span class="sec-num">G</span><h3>${esc(t('method.g.title'))}</h3></div>
      <dl class="kv kv--glossary">
        <dt>${esc(t('method.g.evidence'))}</dt><dd>${esc(t('method.g.evidenceD'))}</dd>
        <dt>${esc(t('method.g.hard'))}</dt><dd>${esc(t('method.g.hardD'))}</dd>
        <dt>${esc(t('method.g.optional'))}</dt><dd>${esc(t('method.g.optionalD'))}</dd>
        <dt>${esc(t('method.g.core'))}</dt><dd>${esc(t('method.g.coreD'))}</dd>
        <dt>${esc(t('method.g.strictmon'))}</dt><dd>${esc(t('method.g.strictmonD'))}</dd>
        <dt>${esc(t('method.g.strict'))}</dt><dd>${esc(t('method.g.strictD'))}</dd>
        <dt>${esc(t('method.g.exempt'))}</dt><dd>${esc(t('method.g.exemptD'))}</dd>
        <dt>${esc(t('method.g.sample'))}</dt><dd>${esc(t('method.g.sampleD'))}</dd>
        <dt>${esc(t('method.g.privacy'))}</dt><dd>${esc(t('method.g.privacyD'))}</dd>
        <dt>${esc(t('method.g.arena'))}</dt><dd>${esc(t('method.g.arenaD'))}</dd>
        <dt>${esc(t('method.g.unknown'))}</dt><dd>${esc(t('method.g.unknownD'))}</dd>
        <dt>${esc(t('method.g.stale'))}</dt><dd>${esc(t('method.g.staleD', { n: contract().freshness?.review_after_days ?? 180 }))}</dd>
      </dl>
    </section>`;
}

function openMethod() {
  $('methodBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  $('methodModal').focus({ preventScroll: true });
}

function closeMethod() {
  $('methodBackdrop').hidden = true;
  document.body.style.overflow = '';
}

/* ------------------------------------------------------------------ 등대(Lighthouse) v3
   4분야(게임 · 애니 · 영화 · 만화)와 전체 랜덤을 한 등대로 묶는다. 분야마다 흐름이 다르고
   (게임만 플랫폼·가격을 묻는다), 한 번 받은 목표는 분야와 상관없이 딱 하나만 잠긴다. */

function toggleBookmark(id) {
  if (!recordById(id)) return;
  const at = state.bookmarks.indexOf(id);
  if (at >= 0) state.bookmarks.splice(at, 1);
  else state.bookmarks.push(id);
  writeStore(LS.bookmarks, state.bookmarks);
  renderDatasetChip();
  document.querySelectorAll(`[data-bookmark="${id}"]`).forEach((el) => {
    if (el.tagName === 'BUTTON' && el.classList.contains('icon-btn')) {
      const on = state.bookmarks.includes(id);
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
      setIcon(el, on ? 'bookmark-check' : 'bookmark');
    } else if (el.tagName === 'BUTTON') {
      const on = state.bookmarks.includes(id);
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
      el.textContent = on ? t('bookmark.on') : t('bookmark.off');
    }
  });
  // v3.78 — 보관함은 독립 화면이라, 그 화면에 있을 때는 목록·개수를 그 자리에서 다시 그린다.
  if (state.route.view === 'saved') renderSaved();
  toast(state.bookmarks.includes(id) ? t('toast.bookmarkAdd') : t('toast.bookmarkRemove'));
}

async function copyShare(id) {
  const rec = recordById(id);
  if (!rec) return;
  const arenaId = state.route.arena || rec.arenas[0];
  let pool = state.store.get(arenaId);
  if (!pool) pool = await state.store.load(arenaId);
  const item = pool.find((row) => row.id === id);
  if (!item) return;
  const view = computeViews([item])[0];
  // v3.75 — 영문 화면에서 공유한 링크가 한국어로 열리지 않게 `lang` 을 함께 넣는다.
  const langParam = state.lang === 'en' ? '&lang=en' : '';
  const text = engine.summaryText(view.item, view.recordTier, view.recordEval, {
    url: `${location.origin}${location.pathname}?domain=${rec.domain}&arena=${rec.arenas[0]}&item=${rec.id}${langParam}`,
  });
  const ok = await writeClipboard(text);
  toast(ok ? t('toast.shareCopied') : t('toast.shareFail'), ok ? '' : text);
}

/* v3.78 — 보관함 공유 링크. 담은 작품 ID 목록을 주소에 실어 클립보드로 보낸다. */
async function copySavedLink() {
  const shared = Array.isArray(state.route.items) && state.route.items.length ? state.route.items : null;
  const ids = shared || state.bookmarks;
  if (!ids.length) {
    toast(t('saved.shareEmpty'));
    return;
  }
  const langParam = state.lang === 'en' ? '&lang=en' : '';
  const url = `${location.origin}${location.pathname}?domain=saved&items=${ids.join(',')}${langParam}`;
  const ok = await writeClipboard(url);
  toast(ok ? t('toast.savedCopied') : t('toast.copyFail'), ok ? '' : url);
}

/** 공유받은 목록을 내 보관함에 합친다(중복 제외). */
function keepSharedSaved() {
  const shared = Array.isArray(state.route.items) ? state.route.items : [];
  if (!shared.length) return;
  let added = 0;
  for (const id of shared) {
    if (!recordById(id)) continue;
    if (state.bookmarks.includes(id)) continue;
    state.bookmarks.push(id);
    added += 1;
  }
  writeStore(LS.bookmarks, state.bookmarks);
  renderDatasetChip();
  renderSaved();
  toast(added ? t('toast.savedKept', { n: added }) : t('saved.keptNone'));
}

async function copyDeepLink() {
  // 지금 보고 있는 화면의 딥링크를 그대로 복사한다(도메인·비교군·항목·프리셋·필터 포함).
  const url = `${location.origin}${location.pathname}${location.search}`;
  const ok = await writeClipboard(url);
  toast(ok ? t('toast.linkCopied') : t('toast.linkFail'), ok ? '' : url);
}

async function writeClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallthrough */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

let toastTimer = null;

export function toast(message, detail) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message + (detail ? `\n${detail}` : '');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

/* ------------------------------------------------------------------ 이벤트 */

function bindEvents() {
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('input', onInput);
  // 검색창에 닿는 순간 인덱스를 미리 받기 시작한다(타이핑이 끝나기 전에 도착해 결과가 바로 뜬다).
  document.addEventListener('focusin', (event) => {
    const id = event.target?.id;
    if (id === 'homeSearch' || id === 'arenaSearch' || id === 'encSearch') ensureIndex().catch(() => {});
  });
  document.addEventListener('change', onChange);
  $('themeToggle')?.addEventListener('click', toggleTheme);
  $('helpBtn')?.addEventListener('click', () => toggleHelpMenu());
  // v3.69 — 제보·요청은 구글 폼(로그인 불필요)으로 연다. 새 탭이라 팝업은 닫아 둔다.
  $('feedbackBtn')?.addEventListener('click', () => closeHelpMenu());
  $('tuneBtn')?.addEventListener('click', () => {
    closeHelpMenu();
    if ($('tuneDrawer').hidden) openTune();
    else closeTune();
  });
  $('tuneClose')?.addEventListener('click', closeTune);
  $('tuneBackdrop')?.addEventListener('click', closeTune);
  $('methodBtn')?.addEventListener('click', () => {
    closeHelpMenu();
    openMethod();
  });
  // v3.75 — 하단 푸터의 방법론 링크도 같은 모달을 연다.
  $('footerMethodBtn')?.addEventListener('click', () => openMethod());
  $('methodClose')?.addEventListener('click', closeMethod);
  $('methodBackdrop')?.addEventListener('mousedown', (event) => {
    if (event.target === $('methodBackdrop')) closeMethod();
  });
  $('bookmarkBtn')?.addEventListener('click', async () => {
    closeHelpMenu();
    await goSaved();
  });
  // 로고는 언제나 등대(첫 화면)로 돌아온다 — 페이지를 새로 받지 않고 화면만 바꿔 퀘스트 잠금·기록을 그대로 둔다.
  document.querySelector('.brand')?.addEventListener('click', (event) => {
    event.preventDefault();
    goLighthouse();
  });
  $('modalBackdrop')?.addEventListener('mousedown', (event) => {
    if (event.target === $('modalBackdrop')) closeDetail();
  });
  $('compareOpen')?.addEventListener('click', () => {
    if (state.route.compare.length >= 2) navigate({ view: 'compare' });
  });
  $('compareClear')?.addEventListener('click', clearCompare);
  window.addEventListener('popstate', () => {
    const urlLang = new URLSearchParams(location.search).get('lang');
    if ((urlLang === 'en' || urlLang === 'ko') && urlLang !== state.lang) {
      switchLang(urlLang);
      return;
    }
    applyUrl();
  });
  $('langToggle')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-lang]');
    if (btn) switchLang(btn.dataset.lang);
  });
}

async function onClick(event) {
  const target = event.target;

  // `?` 팝업은 바깥을 누르면 닫힌다(팝업 안 항목은 각자 닫고 해당 화면을 연다).
  if (!target.closest?.('#helpMenu')) closeHelpMenu();

  // 등대(v4.46) — 1화면: 분야 칩 · 고급 필터 · 추천 받기 · 다른 추천 · 자세히 보기
  // v3.65 — 등대 그림 10번 클릭 이스터에그(명작 모드 ↔ 대항해 모드)
  const lhMark = target.closest('[data-lh-mark]');
  if (lhMark) {
    event.preventDefault();
    lhPokeMark();
    return;
  }
  const lhCat = target.closest('[data-lh-cat]');
  if (lhCat) {
    lhPick('category', lhCat.dataset.lhCat);
    return;
  }
  const lhAdv = target.closest('[data-lh-adv]');
  if (lhAdv) {
    lhToggleAdv();
    return;
  }
  const lhPickBtn = target.closest('[data-lh-pick]');
  if (lhPickBtn) {
    lhPick(lhPickBtn.dataset.lhPick, lhPickBtn.dataset.lhValue);
    return;
  }
  const lhDrawBtn = target.closest('[data-lh-draw]');
  if (lhDrawBtn) {
    if (!lhDrawBtn.disabled) lhDraw();
    return;
  }
  const lhRerollBtn = target.closest('[data-lh-reroll]');
  if (lhRerollBtn) {
    event.preventDefault();
    lhDraw();
    return;
  }
  const lhDetail = target.closest('[data-lh-detail]');
  if (lhDetail) {
    event.preventDefault();
    openLighthouseDetail(lhDetail.dataset.lhDetail);
    return;
  }

  // 보관함·비교·공유 같은 카드 내부 버튼이 카드 열기를 가로채지 않게 먼저 처리
  const bookmark = target.closest('[data-bookmark]');
  if (bookmark) {
    event.stopPropagation();
    toggleBookmark(bookmark.dataset.bookmark);
    return;
  }
  const compareChip = target.closest('button[data-compare]');
  if (compareChip) {
    event.stopPropagation();
    toggleCompare(compareChip.dataset.compare);
    return;
  }
  const presetBtn = target.closest('[data-preset]');
  if (presetBtn) {
    event.stopPropagation();
    applyPreset(presetBtn.dataset.preset);
    return;
  }
  const share = target.closest('[data-share]');
  if (share) {
    event.preventDefault();
    copyShare(share.dataset.share);
    return;
  }
  const copyLinkBtn = target.closest('[data-copy-link]');
  if (copyLinkBtn) {
    event.preventDefault();
    copyDeepLink();
    return;
  }
  const domainChip = target.closest('[data-action="mode-domain"]');
  if (domainChip) {
    event.preventDefault();
    const domain = domainChip.dataset.domain || null;
    if (state.route.view === 'encyclopedia') {
      if ((state.route.domain || null) === domain) return;
      state.enc.limit = ENC_PAGE;
      state.enc.category = null;
      state.enc.exclude = null;
      state.enc.arena = null;
      state.route = { ...state.route, domain, item: null };
      render({ replace: true });
      return;
    }
    return goRecommend(domain);
  }
  if (target.closest('label.compare-check')) return;

  const action = target.closest('[data-action]');
  if (action) {
    const kind = action.dataset.action;
    if (kind === 'catalog') {
      event.preventDefault();
      return goHome();
    }
    if (kind === 'toggle-cats') {
      // v3.58 — 모바일 추천 첫 화면의 대분류(장르) 칩 접기/펼치기. 화면을 다시 그리지 않는다.
      event.preventDefault();
      const box = action.closest('.level-badges');
      if (!box) return;
      const open = box.dataset.catsOpen === 'true';
      box.dataset.catsOpen = open ? 'false' : 'true';
      action.setAttribute('aria-expanded', String(!open));
      action.textContent = open ? `${action.dataset.more} ▾` : `${action.dataset.less} ▴`;
      return;
    }
    if (kind === 'lighthouse') return goLighthouse();
    if (kind === 'recommend') return goRecommend(state.route.view === 'lighthouse' || state.route.view === 'saved' ? undefined : state.route.domain || undefined);
    if (kind === 'encyclopedia') return goEncyclopedia();
    if (kind === 'saved') return goSaved();
    if (kind === 'share-saved') {
      event.preventDefault();
      return copySavedLink();
    }
    if (kind === 'saved-keep') {
      event.preventDefault();
      return keepSharedSaved();
    }
    if (kind === 'saved-browse') {
      event.preventDefault();
      return goRecommend(null);
    }
    if (kind === 'enc-domain') return goEncyclopedia(action.dataset.domain || null);
    if (kind === 'plat') {
      event.preventDefault();
      if (!togglePlat(action.dataset.plat || '', state.route.domain || 'game')) return;
      state.enc.limit = ENC_PAGE;
      render({ replace: true });
      return;
    }
    if (kind === 'enc-genre') {
      event.preventDefault();
      const next = action.dataset.genre || null;
      state.enc.genre = state.enc.genre === next ? null : next;
      state.enc.limit = ENC_PAGE;
      render({ replace: true });
      return;
    }
    if (kind === 'enc-clear-scope') {
      event.preventDefault();
      state.enc.category = null;
      state.enc.arena = null;
      state.enc.limit = ENC_PAGE;
      render({ replace: true });
      return;
    }
    if (kind === 'enc-category') {
      event.preventDefault();
      const next = action.dataset.category || null;
      // v3.89 — 한 번: 그 장르만 → 두 번: 그 장르만 빼고(제외) → 세 번: 해제(전체).
      //   '전체' 칩은 어느 상태에서도 한 번에 둘 다 푼다.
      // v3.91 — v3.90 부터 장르 막대의 칩은 표준 장르(state.enc.genre)를 고르므로,
      //   '전체' 칩은 장르 선택까지 함께 풀어야 목록이 정말 전체로 돌아온다.
      if (!next) {
        state.enc.category = null;
        state.enc.exclude = null;
        state.enc.genre = null;
      } else if (state.enc.exclude === next) {
        state.enc.exclude = null;
      } else if (state.enc.category === next) {
        state.enc.category = null;
        state.enc.exclude = next;
      } else {
        state.enc.category = next;
        state.enc.exclude = null;
      }
      state.enc.arena = null;
      state.enc.limit = ENC_PAGE;
      render({ replace: true });
      return;
    }
    if (kind === 'enc-arena') {
      event.preventDefault();
      const next = action.dataset.arena || null;
      state.enc.arena = state.enc.arena === next ? null : next;
      state.enc.limit = ENC_PAGE;
      render({ replace: true });
      return;
    }
    if (kind === 'genre-more') {
      // v3.82 — 홈 장르 목록을 한 라운드(12개) 더 그린다. 화면 전체를 다시 그리지 않는다.
      event.preventDefault();
      state.homeGenres += HOME_GENRE_PAGE;
      renderHomeGenres({ focus: true });
      return;
    }
    if (kind === 'enc-more') {
      // v4.44 — 버튼을 눌러도 스크롤 자동 로딩과 같은 함수를 쓴다.
      loadMoreEnc();
      return;
    }
    if (kind === 'enc-clear') {
      event.preventDefault();
      state.enc.q = '';
      const input = $('encSearch');
      if (input) {
        input.value = '';
        input.focus({ preventScroll: true });
      }
      // 툴바는 다시 그리지 않고 결과만 갱신하므로, × 버튼은 여기서 직접 숨긴다.
      const clear = document.querySelector('[data-action="enc-clear"]');
      if (clear) clear.hidden = true;
      state.enc.limit = ENC_PAGE;
      renderEncResults();
      syncUrl('replace');
      return;
    }
    if (kind === 'domain') return navigate({ view: 'browse', domain: action.dataset.domain, category: null });
    if (kind === 'category') return navigate({ domain: action.dataset.domain, category: action.dataset.category });
    if (kind === 'arena')
      return navigate({ domain: action.dataset.domain, arena: action.dataset.arena, view: 'browse' });
    if (kind === 'item') {
      event.preventDefault();
      return openDetail(action.dataset.item, action.closest('[data-item]') || null);
    }
    if (kind === 'open-method') return openMethod();
    if (kind === 'open-tune') return openTune();
    if (kind === 'reset-filters') {
      state.enabledFilters = [...(contract().default_enabled_filters || [])];
      state.preset = 'balanced';
      state.weights = { ...engine.defaultWeights(contract()) };
      state.strictMonetization = contract().monetization_impact?.strict_toggle?.default === true;
      state.strict = contract().evidence_rules?.strict_evidence_default !== false;
      savePrefs();
      buildTuneBody();
      refreshAfterSettingChange({ filters: true });
      return;
    }
    if (kind === 'clear-search') {
      state.query = '';
      const input = $('homeSearch');
      if (input) input.value = '';
      renderHomeSearch();
      return;
    }
    if (kind === 'open-compare') return navigate({ view: 'compare' });
    if (kind === 'clear-compare') return clearCompare();
    if (kind === 'share-state') {
      writeClipboard(location.href).then((ok) => toast(ok ? t('toast.criteriaCopied') : t('toast.copyFail'), location.href));
      return;
    }
    if (kind === 'close-tune') return closeTune();
  }

  const itemEl = target.closest('[data-item]');
  if (itemEl) return openDetail(itemEl.dataset.item, itemEl);

  if (target.closest('#modalClose')) return closeDetail();
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    if (!$('methodBackdrop')?.hidden) return closeMethod();
    if (!$('modalBackdrop')?.hidden) return closeDetail();
    if (!$('tuneDrawer')?.hidden) return closeTune();
    if (!$('helpPopover')?.hidden) return closeHelpMenu({ restoreFocus: true });
    // 기본 지우기 아이콘을 뺀 검색창에서도 Esc 로 검색어를 비울 수 있게 한다.
    if (event.target?.id === 'encSearch' && state.enc.q) {
      event.preventDefault();
      state.enc.q = '';
      event.target.value = '';
      const clear = document.querySelector('[data-action="enc-clear"]');
      if (clear) clear.hidden = true;
      state.enc.limit = ENC_PAGE;
      renderEncResults();
      syncUrl('replace');
      return;
    }
  }
  if (event.key === 'Tab') {
    if (!$('modalBackdrop')?.hidden) return trapFocus(event, $('modal'));
    if (!$('methodBackdrop')?.hidden) return trapFocus(event, $('methodModal'));
  }
  const mark = event.target.closest?.('[data-lh-mark]');
  if (mark && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    lhPokeMark();
    return;
  }
  const card = event.target.closest?.('[data-item]');
  if (card && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    openDetail(card.dataset.item, card);
  }
}

function trapFocus(event, root) {
  const focusables = Array.from(
    root.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * 검색 입력 — 인덱스가 아직 없으면 결과 자리에 '불러오는 중'을 두고, 도착하면 그때 그린다.
 * 입력이 계속되면 state.query 는 최신 값이므로 마지막 입력 결과만 남는다.
 */
async function searchWhenReady(kind) {
  const wrap = kind === 'arena' ? $('arenaResults') : $('homeSearchResults');
  if (wrap) {
    wrap.innerHTML = `<p class="search-loading"><span class="skeleton-spin" aria-hidden="true"></span>${esc(
      t('search.loading'),
    )}</p>`;
    if (kind !== 'arena') wrap.hidden = false;
  }
  try {
    await ensureIndex();
    if (state.query.trim() && !state.core.archiveLoaded) await ensureArchive();
  } catch {
    toast(t('error.data'));
    return;
  }
  if (kind === 'arena') renderArenaResults();
  else renderHomeSearch();
}

function onInput(event) {
  const target = event.target;
  if (target.id === 'homeSearch') {
    state.query = target.value;
    if (!state.query.trim()) renderHomeSearch();
    else if (!state.core.index || !state.core.archiveLoaded) searchWhenReady('home');
    else renderHomeSearch();
  } else if (target.id === 'encSearch') {
    state.enc.q = target.value;
    state.enc.limit = ENC_PAGE;
    // v4.56 — 도감 검색은 전체 분야에서 찾는다. 아카이브 곡도 결과에 들어가게 검색 시 지연 로딩한다.
    if (state.enc.q.trim() && !state.core.archiveLoaded) {
      const q = state.enc.q;
      ensureArchive().then(() => { if (state.enc.q === q) renderEncResults(); }).catch(() => {});
    }
    renderEncResults();
    const clear = document.querySelector('[data-action="enc-clear"]');
    if (clear) clear.hidden = !state.enc.q;
    syncUrl('replace');
  } else if (target.id === 'arenaSearch') {
    state.query = target.value;
    if (state.core.index || !state.query.trim()) renderArenaResults();
    else searchWhenReady('arena');
  } else if (target.matches?.('input[type="range"][data-axis]')) {
    state.weights[target.dataset.axis] = Number(target.value);
    state.preset = detectPreset() || 'custom';
    renderWeights();
    savePrefs();
    refreshAfterSettingChange();
  }
}

function onChange(event) {
  const target = event.target;
  if (target.matches?.('input[data-compare]')) {
    toggleCompare(target.dataset.compare);
    return;
  }
  if (target.matches?.('input[data-filter]')) {
    const key = target.dataset.filter;
    if (target.checked && !state.enabledFilters.includes(key)) state.enabledFilters.push(key);
    if (!target.checked) state.enabledFilters = state.enabledFilters.filter((k) => k !== key);
    savePrefs();
    updateTuneMeta();
    refreshAfterSettingChange({ filters: true });
    return;
  }
  if (target.id === 'strictToggle') {
    state.strict = target.checked;
    savePrefs();
    updateTuneMeta();
    refreshAfterSettingChange();
    return;
  }
  if (target.id === 'strictMonetizationToggle') {
    state.strictMonetization = target.checked;
    savePrefs();
    updateTuneMeta();
    refreshAfterSettingChange();
    return;
  }
  if (target.id === 'sort') {
    state.sort = target.value;
    renderArenaResults();
    return;
  }
  if (target.id === 'encSort') {
    state.enc.sort = target.value;
    state.enc.limit = ENC_PAGE;
    renderEncResults();
    syncUrl('replace');
    return;
  }
  if (target.matches?.('input[data-enc-filter]')) {
    const key = target.dataset.encFilter;
    if (ENC_FILTERS.includes(key)) state.enc.filters[key] = Boolean(target.checked);
    state.enc.limit = ENC_PAGE;
    renderEncResults();
    syncUrl('replace');
    return;
  }
  if (target.id === 'showAvoided') {
    state.showAvoided = target.checked;
    renderArenaResults();
  }
}

function clearCompare() {
  state.route.compare = [];
  const target = state.route.view === 'compare' ? { view: 'browse' } : {};
  state.route = { ...state.route, ...target };
  render({ replace: true });
}

/* ------------------------------------------------------------------ 오류 UI */

function renderFatal(err) {
  $('view').innerHTML = `
    <div class="error-banner">
      <strong>${esc(t('error.data'))}</strong>
      <span>${esc(err?.message || err)}</span>
      <span>${t('error.fileHint')}</span>
    </div>`;
  // v3.81 — 상단 알약(#datasetChip)은 없앴다. 남아 있는 페이지에서만 안내 문구를 맞춘다.
  const chip = $('datasetChip');
  if (chip) chip.textContent = t('dataset.none');
}

init();
