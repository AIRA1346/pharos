/**
 * Pharos — 카탈로그 화면: 상단 탭·경로, 홈(전체 탐색), 도메인·대분류·비교군 목록,
 * 카드, 비교 바·비교 표.
 *
 * 비교군 항목 로딩(lazy)과 판정 계산은 data.js·engine.js 가 맡고, 이 모듈은 그 결과를
 * DOM 으로 조립한다. 상세 모달은 detail.js 가 연다.
 */

import * as engine from './engine.js?v=4.57';
import { searchIntent, searchRecords } from './data.js?v=4.57';
import { t, labeled, days } from './i18n.js?v=4.57';
import { $, HOME_GENRE_PAGE, platKeysFor, PRESETS, SORT_KEYS, archiveSummaryCount, contract, criteriaVersion, displayName, displayTagline, esc, iconHtml, indexReady, indexRecords, locale, num, orderedDomains, platLabel, platMatches, platsAllOn, platsOn, platSupported, platformFamiliesOf, presetLabelOf, recordById, settingsFor, shortText, signboardCounts, sortLabel, state } from './state.js?v=4.57';
import { ensureArchive, ensureIndex } from './app.js?v=4.57';
import { icon } from './icons.js?v=4.57';
import { openDetail } from './detail.js?v=4.57';
import { navigate, render, renderSeq, syncUrl, toast } from './app.js?v=4.57';
import { observeMore } from './infinite.js?v=4.57';

/* v3.56 — 등대 탭 아이콘. v3.67 부터 세 축(등대·추천·도감)의 아이콘을 js/icons.js 한 곳에서
   같은 규격(24×24 · stroke 1.9 · currentColor)으로 관리한다. */
const LH_TAB_ICON = icon('lighthouse', 'mode-ico');

export function renderDomainTabs() {
  const wrap = $('domainTabs');
  if (!wrap) return;
  const view = state.route.view;
  const active = view === 'lighthouse' ? 'lighthouse'
    : view === 'encyclopedia' ? 'encyclopedia'
      : view === 'saved' ? 'saved' : 'recommend';
  const modes = [
    { key: 'lighthouse', label: t('nav.lighthouse'), action: 'lighthouse', icon: LH_TAB_ICON },
    { key: 'recommend', label: t('nav.recommend'), action: 'recommend', icon: icon('compass', 'mode-ico') },
    { key: 'encyclopedia', label: t('nav.encyclopedia'), action: 'encyclopedia', icon: icon('book-open', 'mode-ico') },
    // v3.78 — 보관함은 추천 아래가 아니라 네 번째 모드다.
    { key: 'saved', label: t('nav.bookmarks'), action: 'saved', icon: icon('bookmark', 'mode-ico') },
  ];
  wrap.innerHTML = modes
    .map(
      (mode) =>
        `<button type="button" role="tab" data-action="${mode.action}" aria-selected="${
          active === mode.key ? 'true' : 'false'
        }">${mode.icon || ''}<span class="mode-label">${esc(mode.label)}</span></button>`,
    )
    .join('');
}

/**
 * 2차 분야 바 — 추천·도감 두 모드가 함께 쓴다.
 * 추천은 분야의 장르(비교군)로, 도감은 분야의 작품 목록으로 들어간다.
 * 등대(첫 화면)에서는 숨긴다 — 등대는 분야를 위저드 안에서 묻는다.
 */
export function renderDomainFilter() {
  const wrap = $('domainFilter');
  if (!wrap) return;
  const view = state.route.view;
  if (view === 'lighthouse' || view === 'saved' || !state.cat) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    return;
  }
  const encyclopedia = view === 'encyclopedia';
  const counts = encyclopedia ? encDomainCounts() : null;
  // v3.54 — 칩 순서는 게임·영화·애니·만화·앱·AI 도구, '전체'는 맨 뒤(누르면 전체 목록).
  const domains = orderedDomains(state.cat.catalog.domains || []);
  const total = encyclopedia
    ? domains.reduce((sum, dom) => sum + (counts[dom.id] || 0), 0)
    : state.cat.arenasOf().length;
  const rows = [
    ...domains.map((dom) => ({
      id: dom.id,
      label: dom.label,
      count: encyclopedia ? counts[dom.id] || 0 : state.cat.arenasOf(dom.id).length,
    })),
    { id: 'all', label: t('home.domainAll'), count: total },
  ];
  wrap.hidden = false;
  wrap.dataset.mode = encyclopedia ? 'encyclopedia' : 'recommend';
  wrap.innerHTML = rows
    .map((row) => {
      const on = row.id === 'all' ? !state.route.domain : state.route.domain === row.id;
      return `<button type="button" class="domain-chip" data-action="mode-domain" data-domain="${
        row.id === 'all' ? '' : esc(row.id)
      }" aria-pressed="${on ? 'true' : 'false'}"><span>${esc(row.label)}</span><b>${num(row.count)}</b></button>`;
    })
    .join('');
}

let encCountCache = null;
let encCountCacheKey = '';

/** 도감 모드의 분야별 수록 수 — 인덱스와 아카이브 로딩 상태가 바뀌면 다시 센다(v4.56). */
function encDomainCounts() {
  const key = `${indexReady() ? indexRecords().length : 0}:${state.core?.archiveLoaded ? 1 : 0}`;
  if (encCountCache && encCountCacheKey === key) return encCountCache;
  const counts = {};
  for (const rec of indexRecords()) counts[rec.domain] = (counts[rec.domain] || 0) + 1;
  if (indexReady() && !state.core?.archiveLoaded) {
    const extra = archiveSummaryCount();
    if (extra) counts.music = (counts.music || 0) + extra;
  }
  encCountCache = counts;
  encCountCacheKey = key;
  return counts;
}

export function renderBreadcrumb() {
  const wrap = $('breadcrumb');
  const note = $('crumbNote');
  if (!wrap) return;
  const route = state.route;
  const crumbs = [];
  if (route.view === 'lighthouse') {
    /* 등대는 첫 화면 — 경로 대신 화면 아래 안내를 쓴다. */
    crumbs.push({ label: t('nav.lighthouse') });
  } else if (route.view === 'saved') {
    crumbs.push({ label: t(route.items?.length ? 'saved.sharedCrumb' : 'nav.bookmarks') });
  } else if (route.view === 'encyclopedia') {
    crumbs.push({ label: t('nav.encyclopedia'), action: 'encyclopedia' });
    if (route.domain) {
      crumbs.push({ label: state.cat.domainLabel(route.domain), action: 'enc-domain', domain: route.domain });
    }
  } else {
    crumbs.push({ label: t('nav.recommend'), action: 'recommend' });
    if (route.domain) {
      const dom = state.cat.domain(route.domain);
      crumbs.push({ label: dom?.label || route.domain, action: 'domain', domain: route.domain });
      if (route.category && !route.arena) {
        crumbs.push({ label: state.cat.categoryLabel(route.category) });
      }
      if (route.arena) {
        const cat = state.cat.category(state.cat.arena(route.arena)?.category);
        crumbs.push({ label: cat?.label || '', action: 'category', domain: route.domain, category: cat?.id });
        crumbs.push({ label: state.cat.arenaLabel(route.arena) });
      }
      if (route.view === 'compare') crumbs.push({ label: t('crumb.compare') });
    }
  }
  wrap.innerHTML = crumbs
    .map((crumb, i) => {
      const last = i === crumbs.length - 1;
      const label = esc(crumb.label);
      if (last || !crumb.action) return `<li${last ? ' aria-current="page"' : ''}>${label}</li>`;
      const attrs = [`data-action="${crumb.action}"`];
      if (crumb.domain) attrs.push(`data-domain="${esc(crumb.domain)}"`);
      if (crumb.category) attrs.push(`data-category="${esc(crumb.category)}"`);
      return `<li><button type="button" ${attrs.join(' ')}>${label}</button></li>`;
    })
    .join('<li class="crumb-sep" aria-hidden="true">/</li>');
  if (note) {
    const arena = route.arena ? state.cat.arena(route.arena) : null;
    note.textContent =
      route.view === 'lighthouse'
        ? t('lh.crumbNote')
        : route.view === 'saved'
          ? t(route.items?.length ? 'saved.sharedCrumbNote' : 'saved.crumbNote')
          : route.view === 'encyclopedia'
          ? t('encmode.crumbNote')
          : arena
            ? `${shortText(arena.description, 64)}`
            : route.domain
              ? `${state.cat.domain(route.domain)?.description || ''}`
              : t('crumb.homeNote');
  }
}

export function renderDatasetChip() {
  // v3.81 — 상단 알약(#datasetChip)은 없앴다. 버전·건수·비교군 정보는 방법론 및 정보 모달이 보여 준다.
  //   남은 일은 보관함 개수 배지와 `?` 우상단 점을 맞추는 것뿐이다.
  const count = $('bookmarkCount');
  if (count) count.textContent = String(state.bookmarks.length);
  // v3.56 — `?` 버튼 우상단의 작은 점: 보관함에 하나라도 담겼을 때만.
  const dot = $('helpDot');
  if (dot) dot.hidden = state.bookmarks.length === 0;
}

/* ------------------------------------------------------------------ 홈 화면 */

/**
 * 통합 검색창 — 고른 분야 칩과 상관없이 6개 분야(전체 항목)에서 찾는다.
 * 홈(추천 첫 화면)과 분야 화면이 같은 id(#homeSearchForm·#homeSearch·#homeSearchResults)를 쓴다.
 */
function unifiedSearchFormHtml(extraClass = '') {
  return `<form class="home-search${extraClass}" id="homeSearchForm" role="search" autocomplete="off">
        <span class="search-ico" aria-hidden="true">${icon('search')}</span>
        <input type="search" id="homeSearch" placeholder="${esc(t('home.search.placeholder'))}"
               aria-label="${esc(t('home.search.aria'))}" value="${esc(state.query)}" />
        <button type="submit" class="primary-btn">${esc(t('home.search.btn'))}</button>
      </form>`;
}

/** 검색창을 이벤트에 묶는다 — 화면을 새로 그린 뒤마다 부른다. */
function wireUnifiedSearch() {
  const input = $('homeSearch');
  if (input && input.value !== state.query) input.value = state.query;
  const form = $('homeSearchForm');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!indexReady()) await ensureIndex();
    if (state.query.trim() && !state.core.archiveLoaded) await ensureArchive();
    const rows = searchRecords(state.core.index, state.cat, state.query);
    if (rows.length === 1) openDetail(rows[0].record.id);
  });
  renderHomeSearch();
}

/**
 * 홈(추천 '전체')에 세울 비교군 목록.
 * v3.82 — 카탈로그의 featured_arenas 순서는 영화가 앞에 몰려 있어, 그대로 12개만 자르면
 *   '전체'가 영화·애니만 있는 화면처럼 보인다. 분야를 번갈아(게임→영화→애니→만화→앱→AI)
 *   한 라운드씩 세워 처음 몇 개가 어느 한 분야에 쏠리지 않게 한다.
 */
function homeArenas() {
  const featured = (state.cat.catalog.home?.featured_arenas || []).map((id) => state.cat.arena(id)).filter(Boolean);
  const arenas = featured.length ? featured : state.cat.arenasOf();
  const groups = new Map();
  for (const arena of arenas) {
    if (!groups.has(arena.domain)) groups.set(arena.domain, []);
    groups.get(arena.domain).push(arena);
  }
  const order = orderedDomains(state.cat.catalog.domains || [])
    .map((dom) => dom.id)
    .filter((id) => groups.has(id));
  for (const id of groups.keys()) if (!order.includes(id)) order.push(id);
  const out = [];
  for (let round = 0; out.length < arenas.length; round += 1) {
    let added = false;
    for (const id of order) {
      const row = groups.get(id)[round];
      if (row) {
        out.push(row);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}

/** 홈 장르 목록 — 처음에는 HOME_GENRE_PAGE 개만, '더 보기'로 한 라운드씩 늘린다. */
function homeGenreListHtml(arenas) {
  return arenas
    .slice(0, Math.min(state.homeGenres, arenas.length))
    .map((arena) => genreBlockHtml(arena, { kicker: true }))
    .join('');
}

/** '더 보기' 줄 — 남은 장르가 있으면 버튼, 다 보였으면 한 줄 안내. */
function homeGenreMoreHtml(total) {
  const shown = Math.min(state.homeGenres, total);
  const done = shown >= total;
  return `<button type="button" class="ghost-btn genre-more-btn" id="genreMore" data-action="genre-more" ${done ? 'hidden' : ''}>${
    esc(t('home.genreMore'))
  }<span class="genre-more-count" id="genreMoreCount">${num(shown)} / ${num(total)}</span></button>
    <p class="genre-more-done" id="genreDone" ${done ? '' : 'hidden'}>${esc(t('home.genreAllShown', { n: num(total) }))}</p>`;
}

/** v4.44 — '더 보기' 버튼을 눌렀을 때와 같은 동작(홈 장르 목록을 한 라운드 12개 더 그리기). 스크롤 자동 로딩도 이걸 부른다. */
function loadMoreGenres() {
  state.homeGenres += HOME_GENRE_PAGE;
  renderHomeGenres({ focus: false });
}

/** '더 보기'를 눌렀을 때 — 목록만 다시 그리고 버튼의 숫자를 고친다(스크롤·포커스 유지). */
export function renderHomeGenres({ focus = false } = {}) {
  const list = $('genreList');
  if (!list) return;
  const arenas = homeArenas();
  const total = arenas.length;
  const shown = Math.min(state.homeGenres, total);
  list.innerHTML = homeGenreListHtml(arenas);
  const count = $('genreMoreCount');
  if (count) count.textContent = `${num(shown)} / ${num(total)}`;
  const more = $('genreMore');
  const done = $('genreDone');
  if (more) more.hidden = shown >= total;
  if (done) done.hidden = shown < total;
  if (focus && more && !more.hidden) more.focus({ preventScroll: true });
  // v4.44 — 스크롤이 '더 보기' 버튼(화면 아래 200px 안)에 닿으면 다음 라운드를 자동으로 불러온다.
  observeMore(more, loadMoreGenres);
}

export function renderHome() {
  const summary = state.core.summary;
  const arenas = homeArenas();
  const gapLimit = state.cat.catalog.home?.gap_report?.limit ?? 4;
  const gapItems = (summary.gap_report.items || []).slice(0, gapLimit).map(recordById).filter(Boolean);
  const lastAssessed = summary.last_assessed;
  const counts = summary.counts;
  const sb = signboardCounts();

  $('view').innerHTML = `
  <section class="home">
    <div class="hero hero--compact">
      <div class="hero-lead">
        <p class="eyebrow">${esc(t('home.eyebrow'))}</p>
        <h1>${t('home.title.before')}<span class="hl">${t('home.title.hl')}</span>${t('home.title.after')}</h1>
        <p class="lede">${t('home.lede')}</p>
        <p class="promise-strip" aria-label="${esc(t('promise.splitTitle'))}">
          <span class="promise-chip promise-chip--software" title="${esc(t('promise.software.body').replace(/<[^>]+>/g, ''))}"><b>${esc(t('promise.software.label'))}</b> · ${esc(t('promise.software.title'))}</span>
          <span class="promise-chip promise-chip--media" title="${esc(t('promise.media.body').replace(/<[^>]+>/g, ''))}"><b>${esc(t('promise.media.label'))}</b> · ${esc(t('promise.media.title'))}</span>
        </p>
      </div>
      ${unifiedSearchFormHtml()}
      <div class="hero-meta">
        <span>${t('home.meta.breakdown', { total: num(sb.total), graded: num(sb.graded), archive: num(sb.archive) })}</span>
        <span>${t('home.meta.domains', { n: counts.domains })}</span>
        <span>${t('home.meta.arenasSplit', { n: num(sb.compare), a: num(sb.archiveArenas) })}</span>
        <span>${esc(t('home.meta.schema', { v: criteriaVersion() }))}</span>
        ${lastAssessed ? `<span>${esc(t('home.meta.lastAssessed', { date: lastAssessed }))}</span>` : ''}
        <span class="hero-meta-actions">
          <button type="button" class="text-btn" data-action="open-method">${esc(t('home.meta.method'))}</button>
          <button type="button" class="text-btn" data-action="open-tune">${icon('sliders-horizontal')} ${esc(t('home.meta.tune', { preset: presetLabel() }))}</button>
        </span>
      </div>
    </div>

    <div id="homeSearchResults" class="home-search-results" ${state.query ? '' : 'hidden'}></div>

    <section class="home-block genre-showcase" id="genreShowcase">
      <div class="section-head">
        <h2>${esc(t('home.genreTitle'))}</h2>
        <span class="section-hint" id="genreHint">${esc(homeGenreHint(arenas))}</span>
      </div>
      <div class="genre-list" id="genreList">${homeGenreListHtml(arenas)}</div>
      <div class="genre-more-row">${homeGenreMoreHtml(arenas.length)}</div>
      <p class="empty" id="genreEmpty" hidden>${esc(t('home.genreEmpty'))}</p>
    </section>

    <section class="home-block" id="gapReport">
      <div class="section-head">
        <h2><span class="verdict-dot verdict-dot--bad"></span>${esc(
          state.cat.catalog.home?.gap_report?.title || t('home.gapTitle'),
        )}</h2>
        <span class="section-hint">${esc(t('home.gapHint', { n: (state.cat.catalog.home?.gap_report?.min_store_stars ?? 4).toFixed(1) }))}</span>
      </div>
      <p class="section-sub">${esc(
        state.cat.catalog.home?.gap_report?.note || '',
      )}</p>
      <div class="gap-list">
        ${gapItems.length ? gapItems.map(gapRowHtml).join('') : `<p class="empty">${esc(t('home.gapEmpty'))}</p>`}
      </div>
    </section>

  </section>`;

  wireUnifiedSearch();
  // v4.44 — 홈을 처음 그린 뒤에도 장르 목록의 '더 보기' 자동 로딩을 연결한다.
  observeMore($('genreMore'), loadMoreGenres);
}

/**
 * v3.78 — 보관함 화면(독립 모드). 내 보관함과 공유받은 목록(?domain=saved&items=…)을 같은 모양으로 그린다.
 * 목록에 있는데 이름을 모르는 항목은 검색 인덱스가 필요하므로, 배경에서 한 번 받아 다시 그린다.
 */
export function renderSaved() {
  const shared = Array.isArray(state.route.items) && state.route.items.length ? state.route.items : null;
  const ids = shared || state.bookmarks;
  const rows = ids.map((id) => recordById(id));
  const missing = rows.filter((rec) => !rec).length;
  if (missing && !indexReady()) {
    ensureIndex()
      .then(() => {
        if (state.route.view === 'saved') renderSaved();
      })
      .catch(() => {});
  }
  const known = rows.filter(Boolean);
  const listHtml = known.length
    ? known.map((rec) => bookmarkRowHtml(rec, { removable: !shared })).join('')
    : `<div class="saved-empty">
        <span class="saved-empty-ico" aria-hidden="true">${icon('bookmark')}</span>
        <p>${esc(shared ? t('saved.sharedEmpty') : t('saved.empty'))}</p>
        <button type="button" class="primary-btn" data-action="saved-browse">${esc(t('saved.browse'))}</button>
      </div>`;
  const waiting = missing && !indexReady()
    ? `<p class="search-loading"><span class="skeleton-spin" aria-hidden="true"></span>${esc(t('boot.loading'))}</p>`
    : '';
  const title = shared ? t('saved.sharedTitle') : t('saved.title');
  const lede = shared ? t('saved.sharedLede', { n: ids.length }) : t('saved.lede');
  const hint = shared ? t('saved.sharedHint', { n: ids.length }) : t('saved.hint', { n: ids.length });
  $('view').innerHTML = `
  <section class="saved-screen">
    <header class="saved-head">
      <p class="eyebrow">${icon('bookmark')} ${esc(shared ? t('saved.sharedEyebrow') : t('saved.eyebrow'))}</p>
      <h1>${esc(title)}</h1>
      <p class="lede">${esc(lede)}</p>
      <div class="saved-actions">
        <button type="button" class="primary-btn" data-action="share-saved"${ids.length ? '' : ' disabled'}>${icon('share')} ${esc(t('saved.share'))}</button>
        ${shared ? `<button type="button" class="ghost-btn" data-action="saved-keep">${esc(t('saved.keep'))}</button>` : ''}
        <button type="button" class="text-btn" data-action="saved-browse">${esc(t('saved.browse'))}</button>
      </div>
      <p class="saved-hint">${esc(hint)}</p>
    </header>
    <div class="bookmark-list" id="savedList">${listHtml}${waiting}</div>
  </section>`;
}

/**
 * 홈(추천 모드 첫 화면)의 장르 쇼케이스 — 비교군 12개의 추천 타일을 한눈에.
 * 분야(앱·게임·…)는 상단 2차 분야 바가 맡는다 — 예전의 홈 내부 도메인 칩은 그 바와 겹쳐서 없앴다.
 */

function homeGenreHint(arenas) {
  const scope = t('home.genreHint.all', { n: arenas.length });
  return t(state.preset === 'balanced' ? 'home.genreHint.one' : 'home.genreHint.mine', { scope });
}

/**
 * 장르(비교군) 추천 목록 — 경량 인덱스만으로 그린다(비교군 파일은 내려받지 않는다).
 * v3.83 — 등급( S → A → B → C ) 먼저, 같으면 근거 등급·이름. 거름(D)은 쇼케이스에서 뺀다.
 */

function arenaPickRecords(arenaId, limit = 4) {
  // 추천 타일은 첫 화면 요약이 정한 그대로 쓴다 — 인덱스가 도착해도 순서가 바뀌지 않고(같은 화면이 두 번 그려져도 같다),
  // 비교군을 그릴 때마다 14,920건을 다시 훑지 않아도 된다. 요약에 없는 비교군만 아래에서 인덱스로 고른다.
  const stat = state.core.summary?.arena_stats?.[arenaId];
  if (stat?.picks?.length) return stat.picks.map((id) => recordById(id)).filter(Boolean).slice(0, limit);
  if (!indexReady()) return [];
  const recs = indexRecords().filter((rec) => (rec.arenas || []).includes(arenaId));
  // v3.59 — 추천 타일은 검수 완료(verified) 항목을 먼저 쓰고, 미검수(auto_fact)는 그 뒤에만 온다.
  const sorted = [...recs].sort(
    (a, b) =>
      (engine.isPending(a) ? 1 : 0) - (engine.isPending(b) ? 1 : 0) ||
      engine.ratingRankOf(a) - engine.ratingRankOf(b) ||
      a.name.localeCompare(b.name, locale()),
  );
  const picks = sorted.filter((rec) => rec.rating !== 'D');
  return (picks.length ? picks : sorted).slice(0, limit);
}

/** 장르 쇼케이스 타일 — 공식 아이콘 + 이름 + 등급 배지. 누르면 상세 모달이 열린다. */
function pickTileHtml(rec) {
  const pending = engine.isPending(rec);
  const rating = engine.ratingOf(rec);
  const meta = engine.ratingMetaOf(rec);
  const tagline = displayTagline(rec);
  const name = displayName(rec);
  // 타일에는 한글 이름만 — 영어 원어가 괄호로 붙은 이름은 좁은 폭에서 먼저 잘린다(전체 이름은 상세·title).
  const shortName = String(name || '').replace(/\s*[(\(][^)\)]*[)\)]\s*$/, '').trim() || name;
  const aria = pending
    ? t('pending.aria', { name })
    : t('rating.aria', { grade: rating, summary: meta.summary });
  // v3.80 — 추천 타일도 작은 정사각 아이콘 대신 대표 포스터를 위에 크게 둔다(정적 비교군 페이지와 같다).
  const posterSrc = String(rec.icon || '').trim().replace(/^\.?\//, '') || null;
  return `
  <button type="button" class="pick-tile pick-tile--${pending ? 'pending' : meta.tone}" data-action="item" data-item="${esc(rec.id)}"
          data-rating="${esc(pending ? 'pending' : rating)}"
          title="${esc(name)}"
          aria-label="${esc(`${name} — ${aria}`)}">
    <span class="card-poster pick-poster"${posterSrc ? ` style="--poster:url('${esc(posterSrc)}')"` : ''}>${iconHtml(rec, 'poster')}</span>
    <span class="pick-body">
      <span class="pick-text">
        <span class="pick-name">${esc(shortName)}</span>
        <span class="pick-tagline">${esc(tagline)}</span>
      </span>
      <span class="pick-meta">
        ${engine.ratingBadgeHtml(rec)}
      </span>
    </span>
  </button>`;
}

/** 장르 한 블록 — 장르 이름(헤더 클릭 = 비교군 이동)과 추천 타일 줄. */
function genreBlockHtml(arena, options = {}) {
  const stat = (state.core.index?.arena_stats || state.core.summary?.arena_stats || {})[arena.id];
  // v4.03 — 플랫폼 칩이 켜져 있으면 대표 타일도 그 계열 작품만 남기고, 건수도 그 계열로 센다.
  const plat = Array.isArray(options.plat) && options.plat.length ? options.plat : null;
  const picks = arenaPickRecords(arena.id, options.limit ?? 4).filter((rec) => !plat || platMatches(rec, plat));
  const count = stat ? arenaPlatCount(stat, plat) : picks.length;
  if (!picks.length) {
    // v3.92 — 음악 사전(music-archive)처럼 등급 없이 자동 수록한 서가는 추천 타일이 없다.
    //   그냥 빈 칸으로 사라지면 추천 화면에서 그 서가가 없는 것처럼 보이므로,
    //   "몇 곡이 있는지 + 도감으로 가는 길" 한 줄만 그린다.
    if (!count) return '';
    const cat = state.cat.category(arena.category);
    const kicker = options.kicker
      ? `${state.cat.domainLabel(arena.domain)} · ${cat?.label || arena.category}`
      : cat?.label || arena.category;
    const href = `?mode=encyclopedia&domain=${encodeURIComponent(arena.domain)}&category=${encodeURIComponent(arena.category)}&lang=${state.lang}`;
    return `
  <article class="genre-block genre-block--archive" data-arena="${esc(arena.id)}">
    <header class="genre-head">
      <span class="genre-title">
        <span class="genre-kicker">${esc(kicker)}</span>
        <span class="genre-name">${esc(arena.label)}</span>
      </span>
      <span class="genre-stat">${esc(t('genre.entries', { n: count }))} · <span class="muted">${esc(t('genre.pending', { n: count }))}</span></span>
      <a class="genre-more" href="${esc(href)}">${esc(t('genre.archiveMore', { n: count }))}</a>
    </header>
    <p class="panel-hint">${esc(t('genre.archiveNote'))}</p>
  </article>`;
  }
  const cat = state.cat.category(arena.category);
  const kicker = options.kicker
    ? `${state.cat.domainLabel(arena.domain)} · ${cat?.label || arena.category}`
    : cat?.label || arena.category;
  const go = `data-action="arena" data-domain="${esc(arena.domain)}" data-arena="${esc(arena.id)}"`;
  return `
  <article class="genre-block" data-arena="${esc(arena.id)}">
    <header class="genre-head">
      <button type="button" class="genre-title" ${go}>
        <span class="genre-kicker">${esc(kicker)}</span>
        <span class="genre-name">${esc(arena.label)}</span>
      </button>
      <span class="genre-stat">${esc(t('genre.entries', { n: count }))}${
        stat ? ` · <span class="ok">${esc(t('genre.recommended', { n: stat.verdicts.recommend }))}</span>` : ''
      }${stat?.pending ? ` · <span class="muted">${esc(t('genre.pending', { n: stat.pending }))}</span>` : ''}
      </span>
      <button type="button" class="genre-more" ${go}>${esc(t('genre.more', { n: count }))}</button>
    </header>
    <div class="pick-row">${picks.map(pickTileHtml).join('')}</div>
  </article>`;
}

function gapRowHtml(rec) {
  const pending = engine.isPending(rec);
  const verdict = engine.VERDICT_META[rec.verdict];
  const statusHtml = pending
    ? `<span class="chip chip--pending">${esc(t('pending.short'))}</span>`
    : `${engine.ratingBadgeHtml(rec)}`;
  const stars = rec.gap?.stars ?? rec.store_stars?.value;
  const count = rec.store_stars?.count;
  const name = displayName(rec);
  const drivers = (rec.drivers || [])
    .slice(0, 3)
    .map((driver) => {
      const tone = driver.tone || 'warn';
      const label = driver.ko ? (state.lang === 'en' && driver.en ? driver.en : driver.ko) : driver.label || '';
      return `<span class="reason-chip reason-chip--${esc(tone)}">${esc(label)}</span>`;
    })
    .join('');
  return `
  <article class="gap-row" data-item="${esc(rec.id)}" role="button" tabindex="0">
    <div class="gap-title">
      ${iconHtml(rec, 'small')}
      <strong>${esc(name)}</strong>
      <span class="chips">
        <span class="chip chip--cat">${esc(state.cat.domainLabel(rec.domain))}</span>
        <span class="chip chip--arena">${esc(state.cat.arenaLabel(rec.arenas[0]))}</span>
      </span>
    </div>
    <div class="gap-scale">
      <span class="gap-stars"><b>★ ${Number(stars || 0).toFixed(1)}</b><small>${count ? esc(t('home.gapCount', { n: num(count), platform: rec.store_stars?.platform || '' })) : esc(t('home.gapStoreTotal'))}</small></span>
      <span class="gap-vs">${esc(t('home.gapStars'))}</span>
      <span class="gap-grade">${pending ? `<span class="chip chip--pending">${esc(t('pending.short'))}</span>` : engine.ratingBadgeHtml(rec, 'grade--lg')}</span>
      ${statusHtml}
    </div>
    <p class="gap-drivers">${drivers || `<span class="reason-chip">${esc(t('home.gapSignal'))}</span>`}</p>
    <span class="gap-more">${esc(t('home.gapMore'))}</span>
  </article>`;
}

export function bookmarkRowHtml(rec, { removable = true } = {}) {
  const pending = engine.isPending(rec);
  const verdict = engine.VERDICT_META[rec.verdict];
  const name = displayName(rec);
  const statusHtml = pending
    ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : engine.ratingBadgeHtml(rec);
  return `
  <article class="bookmark-row" data-item="${esc(rec.id)}" role="button" tabindex="0">
    <span class="bookmark-name">${iconHtml(rec, 'small')}<span class="search-row-text">${esc(name)}</span></span>
    <span class="chip chip--arena">${esc(state.cat.arenaLabel(rec.arenas[0]))}</span>
    ${statusHtml}
    ${removable ? `<button type="button" class="text-btn" data-bookmark="${esc(rec.id)}" aria-label="${esc(t('card.bookmarkRemove', { name }))}">${esc(t('bookmark.remove'))}</button>` : ''}
  </article>`;
}

export function renderHomeSearch() {
  const wrap = $('homeSearchResults');
  if (!wrap) return;
  const q = state.query.trim();
  if (!q) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    return;
  }
  if (!indexReady()) {
    wrap.hidden = false;
    wrap.innerHTML = `<p class="search-loading"><span class="skeleton-spin" aria-hidden="true"></span>${esc(
      t('search.loading'),
    )}</p>`;
    return;
  }
  // v4.56 — 통합 검색은 전체 분야(음악 아카이브 포함)에서 찾는다. 아직 아카이브가 없으면 받아서 다시 그린다.
  if (!state.core.archiveLoaded) {
    ensureArchive().then(() => { if (state.query.trim()) renderHomeSearch(); }).catch(() => {});
  }
  const rows = searchRecords(state.core.index, state.cat, q);
  const intent = searchIntent(state.core.index, state.cat, q);
  wrap.hidden = false;
  const head = intent
    ? `<span class="mini-label">${esc(t('search.intentHead'))}</span>
       <strong>${esc(displayName(intent.subject))}</strong>
       ${intent.arenaLabels.length ? `<span class="chip chip--arena">${esc(intent.arenaLabels.join(' · '))}</span>` : ''}
       <span class="muted">${esc(t('search.intentCount', { n: rows.length }))}</span>
       <button type="button" class="text-btn" data-action="clear-search">${esc(t('search.clear'))}</button>`
    : `<span class="mini-label">${esc(t('search.head'))}</span>
       <strong>‘${esc(q)}’</strong>
       <span class="muted">${esc(t('search.count', { n: rows.length }))}</span>
       <button type="button" class="text-btn" data-action="clear-search">${esc(t('search.clear'))}</button>`;
  wrap.innerHTML = `
    <div class="search-result-head">${head}</div>
    <div class="search-rows">
      ${
        rows.length
          ? rows
              .slice(0, 8)
              .map(({ record }) => {
                const pending = engine.isPending(record);
                const statusHtml = pending
                  ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
                  : engine.ratingBadgeHtml(record);
                return `<button type="button" class="search-row" data-action="item" data-item="${esc(record.id)}">
                  <span class="search-row-name">${iconHtml(record, 'small')}<span class="search-row-text">${esc(
                    displayName(record),
                  )}</span></span>
                  <span class="chip chip--arena">${esc(state.cat.arenaLabel(record.arenas[0]))}</span>
                  <span class="search-row-desc">${esc(record.one_liner || '')}</span>
                  ${statusHtml}
                </button>`;
              })
              .join('')
          : `<p class="empty">${esc(t('search.empty'))}</p>`
      }
    </div>`;
}

/* ------------------------------------------------------- 도메인·대분류·비교군 */

/* v4.09 — 추천 화면의 플랫폼 토글. 도감과 같은 상태(state.plat)를 쓰고 같은 규격(.enc-*)을 입는다. */
function platChipsHtml(counts, extraClass = '', domain = 'game') {
  const on = platsOn(domain);
  return `<div class="enc-bar${extraClass ? ` ${extraClass}` : ''}"><div class="enc-plats" role="group" aria-label="${esc(t('plat.aria'))}">${
    platKeysFor(domain).map((key) => {
      const active = on.includes(key);
      return `<button type="button" class="enc-plat-chip${active ? ' is-on' : ''}" data-action="plat" data-plat="${key}"
        aria-pressed="${active}" title="${esc(t('plat.hint'))}"><span>${esc(platLabel(key))}</span><b>${num(counts?.[key] || 0)}</b></button>`;
    }).join('')
  }</div></div>`;
}

/** 계열 여럿을 켠 상태의 건수 키 — 인덱스의 platform_sets 와 같은 순서(사전순 + '+' 연결). */
const platSetKey = (plats) => [...plats].sort().join('+');

/**
 * 비교군 통계(검색 인덱스·첫 화면 요약)의 계열별 건수를 더해 분야 전체 수를 만든다.
 * 칩 하나의 숫자는 그 계열만 켰을 때의 수, 여럿을 켠 수는 비교군마다 미리 센 platform_sets 를 더한다.
 */
function domainPlatCounts(domain) {
  const stats = state.core.index?.arena_stats || state.core.summary?.arena_stats || {};
  const counts = { pc: 0, mobile: 0, console: 0 };
  for (const arena of state.cat.arenasOf(domain)) {
    const stat = stats[arena.id];
    if (!stat) continue;
    for (const key of Object.keys(counts)) counts[key] += arenaPlatCount(stat, [key]);
  }
  return counts;
}

/** 지금 켜진 계열 조합에 맞는 건수 — 비교군 통계 platform_sets 에서 그 조합을 꺼낸다. */
const arenaPlatCount = (stat, plats) => {
  if (!stat) return 0;
  if (!Array.isArray(plats) || !plats.length) return stat.count || 0;
  const keys = platKeysFor(stat.domain || 'game');
  const on = keys.filter((key) => plats.includes(key));
  if (!on.length || on.length === keys.length) return stat.count || 0;
  const sets = stat.platform_sets || {};
  if (on.length === 1) return (stat.platforms || {})[on[0]] ?? sets[platSetKey(on)] ?? 0;
  return sets[platSetKey(on)] ?? 0;
};

export function renderDomain() {
  const dom = state.cat.domain(state.route.domain);
  const categories = state.cat.categoriesOf(dom.id);
  const arenas = state.cat.arenasOf(dom.id);
  const pack = state.cat.filterPack(dom.filter_pack);
  const stats = state.core.index?.arena_stats || state.core.summary?.arena_stats || {};
  const total = arenas.reduce((sum, arena) => sum + (stats[arena.id]?.count || 0), 0);
  // v4.03 — 플랫폼 칩(게임·앱·AI). 고른 계열로 낼 수 없는 장르는 숨기고, 장르 통계·타일도 그 계열로 센다.
  const platPlaced = platSupported(dom.id) && !platsAllOn(dom.id);
  const plats = platPlaced ? platsOn(dom.id) : null;
  const shownArenas = plats
    ? arenas.filter((arena) => arenaPlatCount(stats[arena.id], plats) > 0)
    : arenas;
  const platCounts = platSupported(dom.id) ? domainPlatCounts(dom.id) : null;
  $('view').innerHTML = `
  <section class="level">
    ${unifiedSearchFormHtml(' home-search--slim')}
    <div id="homeSearchResults" class="home-search-results" ${state.query ? '' : 'hidden'}></div>
    <header class="level-head level-head--compact">
      <p class="eyebrow">${esc(dom.label)}</p>
      <h1>${esc(t('domain.heading', { label: dom.label, g: arenas.length, n: total }))}</h1>
      <p class="lede lede--line">${esc(dom.description)}</p>
      <div class="level-badges" data-cats-open="false">
        <span class="cat-chips">${categories
          .map((cat) => {
            const members = state.cat.arenasOf(dom.id, cat.id);
            return `<button type="button" class="chip chip--link" data-action="category" data-domain="${esc(dom.id)}" data-category="${esc(cat.id)}">${esc(
              cat.label,
            )} <b>${members.length}</b></button>`;
          })
          .join('')}</span>
        ${
          categories.length > 4
            ? `<button type="button" class="chip chip--link chip--cats-toggle" data-action="toggle-cats" aria-expanded="false"
                 data-more="${esc(t('domain.moreCats', { n: categories.length }))}" data-less="${esc(t('domain.lessCats'))}">${esc(
                 t('domain.moreCats', { n: categories.length }),
               )} ▾</button>`
            : ''
        }
        ${dom.promise === 'media'
          ? `<span class="chip chip--promise" title="${esc(t('promise.media.chipTitle'))}">${esc(t('promise.media.chip'))}</span>`
          : `<span class="chip chip--muted" title="${esc(t('promise.software.chipTitle'))}">${esc(t('domain.filterPack', { pack: pack?.label || dom.filter_pack }))}</span>`}
      </div>
    </header>
    ${platCounts ? platChipsHtml(platCounts, '', dom.id) : ''}
    <div class="genre-list">${shownArenas.map((arena) => genreBlockHtml(arena, { plat: plats })).join('')}</div>
  </section>`;
  wireUnifiedSearch();
}

export function renderCategory() {
  const dom = state.cat.domain(state.route.domain);
  const cat = state.cat.category(state.route.category);
  const arenas = state.cat.arenasOf(dom.id, cat.id);
  $('view').innerHTML = `
  <section class="level">
    <header class="level-head level-head--compact">
      <p class="eyebrow">${esc(t('category.eyebrow', { domain: dom.label }))}</p>
      <h1>${esc(cat.label)}</h1>
      <p class="lede lede--line">${esc(cat.description)}</p>
    </header>
    <div class="genre-list">${arenas.map((arena) => genreBlockHtml(arena)).join('')}</div>
  </section>`;
}

/* ------------------------------------------------------------- 비교군 목록 */

export async function renderArena(seq) {
  const arena = state.cat.arena(state.route.arena);
  if (!arena) return;
  let items;
  try {
    items = await state.store.load(arena.id);
  } catch (err) {
    $('view').innerHTML = `<div class="error-banner"><strong>${esc(t('arena.error'))}</strong><span>${esc(
      err?.message || err,
    )}</span></div>`;
    return;
  }
  if (seq !== renderSeq) return;
  state.arenaItems = items;
  const cat = state.cat.category(arena.category);
  const pack = state.cat.filterPack(state.cat.domain(arena.domain)?.filter_pack);
  const promiseMedia = engine.isMediaDomain(arena.domain);
  // v4.03 — 게임·앱·AI 비교군 목록의 플랫폼 칩(도감과 같은 상태를 쓴다).
  const platCounts = platSupported(arena.domain) ? arenaPlatCounts(items) : null;
  $('view').innerHTML = `
  <section class="level">
    <header class="level-head level-head--arena">
      <p class="eyebrow">${esc(state.cat.domainLabel(arena.domain))} · ${esc(cat?.label || arena.category)}</p>
      <h1>${esc(arena.label)}</h1>
      <p class="lede lede--line">${esc(shortText(arena.description))}</p>
      <div class="level-badges">
        <span class="chip">${esc(t('arena.entries', { n: items.length }))}</span>
        ${promiseMedia
          ? `<span class="chip chip--promise" title="${esc(t('promise.media.chipTitle'))}">${esc(t('promise.media.chip'))}</span>`
          : `<span class="chip chip--muted">${esc(pack?.label ? t('arena.filterPack', { pack: pack.label }) : t('arena.filterPackCore'))}</span>`}
        <button type="button" class="ghost-btn ghost-btn--tune" data-action="open-tune">${icon('sliders-horizontal')} ${esc(t('arena.tuneLead'))} <b id="tuneSummary">${esc(presetLabel())}</b></button>
        <button type="button" class="ghost-btn ghost-btn--copy" data-copy-link title="${esc(t('arena.copyLinkTitle'))}">${esc(t('arena.copyLink'))}</button>
      </div>
    </header>
    <div class="toolbar">
      <label class="search toolbar-search">
        <span class="search-ico" aria-hidden="true">${icon('search')}</span>
        <input type="search" id="arenaSearch" placeholder="${esc(t('arena.searchPlaceholder'))}" autocomplete="off" value="${esc(state.query)}" aria-label="${esc(t('arena.searchAria'))}" />
      </label>
      <div class="select-row">
        <label class="select-label" for="sort">${esc(t('arena.sort'))}</label>
        <select id="sort">${SORT_KEYS
          .map((key) => `<option value="${key}" ${state.sort === key ? 'selected' : ''}>${esc(sortLabel(key))}</option>`)
          .join('')}</select>
      </div>
      <label class="check-row"><input type="checkbox" id="showAvoided" ${state.showAvoided ? 'checked' : ''} /><span>${esc(t('arena.showAvoided'))}</span></label>
      <span class="panel-hint" id="listCount">${esc(t('arena.listCount'))}</span>
      ${platCounts ? platChipsHtml(platCounts, 'enc-bar--arena', arena.domain) : ''}
    </div>
    <div id="arenaResults"></div>
  </section>`;
  const search = $('arenaSearch');
  search?.addEventListener('input', () => {
    state.query = search.value;
    renderArenaResults();
  });
  $('sort')?.addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderArenaResults();
  });
  $('showAvoided')?.addEventListener('change', (event) => {
    state.showAvoided = event.target.checked;
    renderArenaResults();
  });
  renderArenaResults();
}

function arenaPlatCounts(items) {
  const counts = { pc: 0, mobile: 0, console: 0 };
  for (const item of items) {
    const families = platformFamiliesOf(item);
    for (const key of Object.keys(counts)) if (families.includes(key)) counts[key] += 1;
  }
  return counts;
}

function arenaPool() {
  const items = (state.arenaItems || []).filter((item) => platMatches(item, state.plat));
  if (!state.query.trim() || !indexReady()) return items;
  const rows = searchRecords(state.core.index, state.cat, state.query, { intent: false }).map((row) => row.record.id);
  const allowed = new Set(rows.filter((id) => recordById(id)?.arenas.includes(state.route.arena)));
  return items.filter((item) => allowed.has(item.id));
}

export function computeViews(items) {
  return items.map((item) => {
    const cfg = settingsFor(item);
    const recordTier = engine.tierById(item, item.verdict?.tier_of_record);
    const tierEvals = (item.tiers || []).map((tier) => ({ tier, evaluation: engine.evaluateTier(item, tier, cfg) }));
    const recordEval =
      tierEvals.find((row) => row.tier.tier_id === recordTier?.tier_id)?.evaluation ||
      engine.evaluateTier(item, recordTier, cfg);
    return {
      item,
      recordTier,
      recordEval,
      tierEvals,
      rating: engine.ratingOf(item),
      /** v3.59 — 검수 완료(verified)만 판정을 보여 준다. auto_fact 는 '미검수'. */
      pending: engine.isPending(item),
      cheapest: engine.recommendedTier(item),
      fresh: engine.freshness(item, cfg.contract),
      worstGap: worstGap(item),
    };
  });
}

function worstGap(item) {
  const gaps = (item.review_snapshot?.platforms || [])
    .map((row) => engine.reviewGap(row).gap)
    .filter((gap) => typeof gap === 'number');
  return gaps.length ? Math.min(...gaps) : 0;
}

/* v3.83 — 추천 목록 순서.
   화면의 판정 자리가 등급(S·A·B·C·D)으로 바뀌었으니 정렬도 등급이 먼저다.
   등급이 같으면 근거 등급(A→B→C)이 강한 쪽, 그다음 이름. 미검수는 항상 맨 뒤.
   ('등급 낮은 순'·'이름순'·'위험 순'은 그대로) */
const EVIDENCE_RANK = { A: 0, B: 1, C: 2, unknown: 3 };

function ratingRankOf(view) {
  return engine.ratingRankOf(view.item);
}

function evidenceRankOf(view) {
  return EVIDENCE_RANK[engine.weakestGradeOf(view.item)] ?? EVIDENCE_RANK.unknown;
}

function sortViews(views) {
  const byName = (a, b) => a.item.name.localeCompare(b.item.name, locale());
  const byGrade = (a, b) => ratingRankOf(a) - ratingRankOf(b) || evidenceRankOf(a) - evidenceRankOf(b) || byName(a, b);
  const sorters = {
    score: byGrade,
    'score-asc': (a, b) => ratingRankOf(b) - ratingRankOf(a) || evidenceRankOf(a) - evidenceRankOf(b) || byName(a, b),
    risk: (a, b) => a.worstGap - b.worstGap || byName(a, b),
    name: byName,
  };
  return [...views].sort(sorters[state.sort] || sorters.score);
}

export function renderArenaResults() {
  const wrap = $('arenaResults');
  if (!wrap) return;
  const pool = arenaPool();
  const views = sortViews(computeViews(pool));
  // v3.59 — 검수 완료 항목만 판정으로 줄을 세운다. 미검수(auto_fact)는 판정 없이 따로 모아 보여 준다.
  const judged = views.filter((view) => !view.pending);
  const pendingViews = views.filter((view) => view.pending);
  const picks = judged.filter((view) => view.recordEval.verdict !== 'avoid');
  const avoided = judged.filter((view) => view.recordEval.verdict === 'avoid');
  const counts = { recommend: 0, conditional: 0, avoid: 0 };
  const grades = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  for (const view of judged) {
    counts[view.recordEval.verdict] += 1;
    if (view.rating) grades[view.rating] += 1;
  }

  wrap.innerHTML = `
    <div class="arena-summary" id="arenaSummary">
      <div class="stat stat--grade stat--grade-s"><span class="stat-label">S</span><span class="stat-value">${grades.S}</span><span class="stat-sub">${esc(t('rating.S.summary'))}</span></div>
      <div class="stat stat--grade stat--grade-a"><span class="stat-label">A</span><span class="stat-value">${grades.A}</span><span class="stat-sub">${esc(t('rating.A.summary'))}</span></div>
      <div class="stat stat--grade stat--grade-b"><span class="stat-label">B</span><span class="stat-value">${grades.B}</span><span class="stat-sub">${esc(t('rating.B.summary'))}</span></div>
      <div class="stat stat--grade stat--grade-c"><span class="stat-label">C</span><span class="stat-value">${grades.C}</span><span class="stat-sub">${esc(t('rating.C.summary'))}</span></div>
      <div class="stat stat--grade stat--grade-d"><span class="stat-label">D</span><span class="stat-value">${grades.D}</span><span class="stat-sub">${esc(t('rating.D.summary'))}</span></div>
      ${pendingViews.length ? `<div class="stat stat--pending"><span class="stat-label">${esc(t('stats.pending'))}</span><span class="stat-value">${pendingViews.length}</span><span class="stat-sub">${esc(t('stats.pendingSub'))}</span></div>` : ''}
    </div>
    <div class="section-head">
      <h2>${esc(t('arena.resultsTitle'))}</h2>
      <span class="section-hint">${esc(t('arena.resultsHint', { n: picks.length }))}</span>
    </div>
    <div class="grid" id="grid">${picks.map(cardHtml).join('')}</div>
    <p class="empty" id="emptyPick" ${picks.length ? 'hidden' : ''}>${esc(t('arena.pickEmpty'))}</p>
    <section class="result-section" id="avoidSection" ${state.showAvoided && avoided.length ? '' : 'hidden'}>
      <div class="section-head">
        <h2><span class="verdict-dot verdict-dot--bad"></span>${esc(t('arena.avoidTitle'))}</h2>
        <span class="section-hint">${esc(t('arena.entries', { n: avoided.length }))}</span>
      </div>
      <p class="hint section-sub">${esc(t('arena.avoidHint'))}</p>
      <div class="grid grid--avoided" id="avoidGrid">${avoided.map(cardHtml).join('')}</div>
      <p class="empty" id="emptyAvoid" hidden>${esc(t('arena.avoidEmpty'))}</p>
    </section>
    <section class="result-section" id="pendingSection" ${pendingViews.length ? '' : 'hidden'}>
      <div class="section-head">
        <h2><span class="verdict-dot verdict-dot--pending"></span>${esc(t('pending.sectionTitle'))}</h2>
        <span class="section-hint">${esc(t('pending.sectionHint', { n: pendingViews.length }))}</span>
      </div>
      <p class="hint section-sub">${esc(t('pending.sectionNote'))}</p>
      <div class="grid grid--pending" id="pendingGrid">${pendingViews.map(cardHtml).join('')}</div>
    </section>`;
  $('listCount').textContent = t('arena.listCountValue', { shown: views.length, total: (state.arenaItems || []).length });
  renderCompareBar();
}

export function presetLabel() {
  if (state.preset === 'custom') return t('preset.custom');
  return PRESETS.some((p) => p.id === state.preset) ? presetLabelOf(state.preset) : t('preset.balanced');
}

/* -------------------------------------------------------------------- 카드 */

export function ring(score) {
  return '';
}

/* 발행 단계 배지 — 미검수(auto_fact) 항목에만 붙는다. 검수 완료(verified)는 배지 없음. */
export function reviewTierChip(item) {
  if (!item || !engine.isPending(item)) return '';
  return `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`;
}

export function maintenanceChip(item) {
  const key = item?.maintenance_status;
  const meta = engine.MAINTENANCE_STATUS_META[key];
  if (!meta || key === 'active') return '';
  return `<span class="chip chip--maintenance chip--maintenance--${esc(meta.tone)}" title="${esc(
    item.maintenance_note || meta.desc,
  )}">${esc(meta.label)}</span>`;
}

export function freshnessChip(item) {
  const fresh = engine.freshness(item, contract());
  const tone = fresh.stale ? 'warn' : 'ok';
  const text = fresh.stale ? fresh.label : t('verdict.fresh', { n: days(fresh.elapsed) });
  return `<span class="chip chip--fresh chip--fresh--${tone}" title="${esc(
    t('fresh.chipTitle', { date: fresh.assessedAt || t('modal.na'), limit: fresh.limit }),
  )}">${esc(text)}</span>`;
}

/* ---- 카드 한 줄 태그(최대 2개) — 상세는 모달에서.

   목록 카드에는 판정을 가른 핵심만 남긴다. 3축 점수·필터 통과 목록·가격 티어는
   카드에서 빼고 상세 모달(01 계산 과정·04 티어별·05 축별 신호)에만 둔다. */

function cardTagsHtml(view) {
  const { item, recordEval: e } = view;
  // v3.59 — 미검수 항목에는 필터 적중·근거 약함 같은 판정성 배지를 붙이지 않는다.
  if (view.pending) {
    return `<span class="chip chip--pending" title="${esc(t('pending.cardTagTitle'))}">${esc(t('pending.cardTag'))}</span>`;
  }
  const tags = [];
  const push = (html) => {
    if (tags.length < 2 && !tags.includes(html)) tags.push(html);
  };
  for (const fail of e.blocking) {
    if (fail.impact === 'core') {
      push(
        `<span class="chip chip--core" title="${esc(fail.note)}">${esc(engine.IMPACT_META.core.label)}</span>`,
      );
    } else {
      push(`<span class="chip chip--core" title="${esc(fail.note)}">${esc(fail.label)}</span>`);
    }
  }
  for (const fail of e.weakFails) {
    push(`<span class="chip chip--warn" title="${esc(t('card.weakEvidenceTitle', { note: fail.note }))}">${esc(t('card.weakEvidence', { label: fail.label }))}</span>`);
  }
  if (e.optionalFails?.length) {
    push(`<span class="chip chip--optional" title="${esc(t('card.optionalTitle'))}">${esc(t('card.optional'))}</span>`);
  }
  if (e.verdict === 'avoid' && !e.blocking.length && e.reds >= 2) {
    push(`<span class="chip chip--core">${esc(t('card.redSignals', { n: e.reds }))}</span>`);
  }
  const maintKey = item.maintenance_status;
  const maint = engine.MAINTENANCE_STATUS_META[maintKey];
  if (maint && maintKey !== 'active') {
    push(
      `<span class="chip chip--maintenance chip--maintenance--${esc(maint.tone)}" title="${esc(
        item.maintenance_note || maint.desc,
      )}">${esc(maint.label)}</span>`,
    );
  }
  if (!tags.length) push(`<span class="chip chip--pass">${esc(t('card.filterPass'))}</span>`);
  return tags.join('');
}

/** v4.03 — 추천 카드 포스터 우하단의 플랫폼 표식. */
function cardPlatMark(item) {
  if (!platSupported(item.domain)) return '';
  const families = platformFamiliesOf(item);
  if (!families.length) return '';
  const labels = families.map((key) => platLabel(key));
  return `<span class="enc-plat" title="${esc(t('plat.markAria', { plats: labels.join(' · ') }))}">${esc(labels.join('·'))}</span>`;
}

function cardHtml(view) {
  const { item, recordTier, recordEval } = view;
  const pending = view.pending;
  const rating = view.rating;
  const meta = pending ? engine.PENDING_META : engine.RATING_META[rating];
  const tone = pending ? 'pending' : meta.tone;
  const genres = (item.genres || []).slice(0, 2).join(' / ');
  const devLine = [item.developer, genres].filter(Boolean).join(' · ');
  const summary = recordTier?.one_liner || item.one_liner || '';
  const oneLiner = engine.plainSignals(pending ? item.one_liner || summary : summary);
  const selectable = state.route.arena && state.route.view !== 'compare';
  const checked = state.route.compare.includes(item.id);
  const bookmarked = state.bookmarks.includes(item.id);
  const statusHtml = pending
    ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : engine.ratingBadgeHtml(item, 'grade--lg');
  const aria = pending
    ? t('pending.aria', { name: item.name })
    : t('rating.aria', { grade: rating, summary: meta.summary });

  // v3.80 — 작은 정사각 아이콘 대신 대표 포스터를 카드 머리에 크게. 정사각 이미지를 잘라 먹이지 않고
  //   contain 으로 온전히 두고, 뒤에는 같은 이미지를 흐리게 깐다(제목·로고가 잘리지 않는다).
  const posterSrc = String(item.icon || '').trim().replace(/^\.?\//, '') || null;

  return `
  <article class="card card--${tone}" role="button" tabindex="0" data-item="${esc(item.id)}" data-id="${esc(item.id)}"
           data-rating="${esc(pending ? 'pending' : rating)}"
           aria-label="${esc(`${item.name} — ${aria}`)}">
    <div class="card-poster"${posterSrc ? ` style="--poster:url('${esc(posterSrc)}')"` : ''}>${iconHtml(item, 'poster')}${cardPlatMark(item)}</div>
    <header class="card-head">
      <div class="card-name-text">
        <h3>${esc(item.name)}</h3>
        <p class="card-dev">${esc(devLine)}</p>
      </div>
      <div class="card-grade">
        ${statusHtml}
      </div>
    </header>

    <p class="one-liner">${esc(oneLiner)}</p>
    <div class="card-tags">${cardTagsHtml(view)}</div>

    <div class="card-tools">
      ${selectable ? `<label class="compare-check" title="${esc(t('card.compareTitle'))}"><input type="checkbox" data-compare="${esc(item.id)}" ${checked ? 'checked' : ''}/><span>${esc(t('card.compare'))}</span></label>` : ''}
      <button type="button" class="icon-btn icon-btn--sm ${bookmarked ? 'is-on' : ''}" data-bookmark="${esc(item.id)}" aria-pressed="${bookmarked}" aria-label="${esc(bookmarked ? t('card.bookmarkRemove', { name: item.name }) : t('card.bookmarkAdd', { name: item.name }))}">${icon(bookmarked ? 'bookmark-check' : 'bookmark')}</button>
      <span class="card-more">${esc(t('card.more'))}</span>
    </div>
  </article>`;
}

/* ------------------------------------------------------------- 비교 바·비교 뷰 */

export function renderCompareBar() {
  const bar = $('compareBar');
  if (!bar) return;
  const ids = state.route.compare;
  const show = Boolean(state.route.arena) && ids.length > 0 && state.route.view !== 'compare';
  bar.hidden = !show;
  document.body.classList.toggle('has-compare-bar', show);
  if (!show) return;
  const label = bar.querySelector('.compare-bar-label');
  if (label) label.textContent = t('compareBar.label', { n: ids.length });
  $('compareList').innerHTML = ids
    .map((id) => `<span class="compare-chip">${esc(recordById(id)?.name || id)}<button type="button" class="chip-x" data-compare="${esc(id)}" aria-label="${esc(
      t('compareBar.remove', { name: recordById(id)?.name || id }),
    )}">${icon('x')}</button></span>`)
    .join('');
  $('compareOpen').disabled = ids.length < 2;
  $('compareOpen').textContent = ids.length < 2 ? t('compareBar.openOne') : t('compareBar.open');
  $('compareClear').textContent = t('compareBar.clear');
}

export function toggleCompare(id) {
  if (!state.route.arena) return;
  const rec = recordById(id);
  if (!rec || !rec.arenas.includes(state.route.arena)) {
    toast(t('compare.onlySameArena'));
    return;
  }
  const current = [...state.route.compare];
  const at = current.indexOf(id);
  if (at >= 0) current.splice(at, 1);
  else {
    if (current.length >= 3) {
      toast(t('compare.max'));
      return;
    }
    current.push(id);
  }
  state.route.compare = current;
  // 체크박스 상태만 맞춰 주고 목록을 다시 그리지 않는다(포커스 유지)
  document.querySelectorAll('[data-compare]').forEach((el) => {
    if (el.tagName === 'INPUT') el.checked = current.includes(el.dataset.compare);
  });
  renderCompareBar();
  syncUrl('replace');
  if (state.route.view === 'compare') render();
}

export async function renderCompare(seq) {
  const ids = state.route.compare.slice(0, 3);
  const arenaId = state.route.arena;
  const records = ids.map(recordById).filter(Boolean);
  let pool = [];
  try {
    pool = await state.store.load(arenaId);
  } catch (err) {
    $('view').innerHTML = `<div class="error-banner"><strong>${esc(t('compare.error'))}</strong><span>${esc(
      err?.message || err,
    )}</span></div>`;
    return;
  }
  if (seq !== renderSeq) return;
  state.arenaItems = pool;
  const views = ids
    .map((id) => {
      const item = pool.find((row) => row.id === id);
      return item ? computeViews([item])[0] : null;
    })
    .filter(Boolean);
  if (views.length < 2) {
    await navigate({ view: 'browse' }, { replace: true });
    return;
  }
  const arena = state.cat.arena(arenaId);
  const axisLabel = (key) => labeled('axis', key, contract().axes?.find((def) => def.key === key)?.label || key);
  const allMedia = views.every((v) => engine.isMediaDomain(v.item.domain));
  const rows = [
    {
      id: 'rating',
      label: t('compare.row.rating'),
      rank: (v) => engine.ratingRankOf(v.item),
      render: (v) => (v.pending ? `<span class="chip chip--pending">${esc(t('pending.short'))}</span>` : engine.ratingBadgeHtml(v.item, 'grade--lg')),
    },
    {
      id: 'tier',
      label: t('compare.row.tier'),
      render: (v) => `${esc(v.recordTier?.label || '—')}<br><span class="muted">${esc(v.recordTier?.price?.display || '—')}</span>`,
    },
    { id: 'cheapest', label: t('compare.row.cheapest'), render: (v) => (v.cheapest ? esc(v.cheapest.label) : '—') },
    ...['user_rating', 'objective', 'ai_review'].map((key) => ({
      id: key,
      label: t('compare.row.axis', { axis: axisLabel(key) }),
      render: (v) => {
        const axis = v.recordEval.axisStates.find((row) => row.key === key);
        if (!axis) return '—';
        if (v.pending) return `<span class="muted">${esc(t('pending.short'))}</span>`;
        const tone = axis.signal === 'green' ? 'ok' : axis.signal === 'yellow' ? 'warn' : axis.signal === 'red' ? 'bad' : 'muted';
        const label = t(`signal.${axis.signal || 'unknown'}`);
        return `<span class="pill pill--${tone}">${esc(label)}</span>`;
      },
    })),
    {
      id: 'impact',
      label: allMedia ? t('media.critAccess') : t('compare.row.impact'),
      render: (v) => {
        if (engine.isMediaDomain(v.item.domain)) {
          const cond = (key) => {
            const value = v.item.flags?.[key]?.value;
            return esc(value === 'yes' ? t('media.condYes') : value === 'no' ? t('media.condNo') : t('media.condUnknown'));
          };
          return `<span class="muted">${esc(t('media.condSubscription'))} ${cond('subscription_required')} · ${esc(t('media.condAccount'))} ${cond('account_required')}</span>`;
        }
        if (v.pending) return `<span class="muted" title="${esc(t('pending.cardTagTitle'))}">${esc(t('pending.short'))}</span>`;
        const impact = engine.monetizationImpactOf(v.recordEval);
        if (impact === 'none') return `<span class="muted">${esc(t('compare.noImpact'))}</span>`;
        return `<span class="pill pill--${impact === 'optional' ? 'sea' : 'bad'}">${esc(
          engine.IMPACT_META[impact]?.label || impact,
        )}</span>`;
      },
    },
    {
      id: 'filters',
      label: allMedia ? t('media.critTitle') : t('compare.row.filters'),
      render: (v) => {
        if (engine.isMediaDomain(v.item.domain)) {
          const life = engine.MAINTENANCE_STATUS_META[v.item.maintenance_status]?.label || '—';
          return `<span class="muted">${esc(t('media.tierFilters', { v: life }))}</span>`;
        }
        if (v.pending) return `<span class="muted" title="${esc(t('pending.cardTagTitle'))}">${esc(t('pending.cardTag'))}</span>`;
        const fails = engine.failedFilters(v.recordEval);
        const optional = engine.optionalFilters(v.recordEval);
        const chips = [
          ...fails.map((f) => `<span class="reason-chip reason-chip--bad">${esc(f.label)}</span>`),
          ...optional.map((f) => `<span class="reason-chip reason-chip--sea">${esc(t('compare.optionalSuffix', { label: f.label }))}</span>`),
        ];
        return chips.length ? chips.join('') : `<span class="muted">${esc(t('compare.none'))}</span>`;
      },
    },
    { id: 'stars', label: compareStarsLabel(views), num: (v) => storeStarsValue(v.item), render: (v) => storeStarsText(v.item) },
    { id: 'recent', label: t('compare.row.recent'), render: (v) => recentReviewText(v.item) },
    { id: 'life', label: t('compare.row.life'), render: (v) => esc(engine.MAINTENANCE_STATUS_META[v.item.maintenance_status]?.label || v.item.maintenance_status) },
    { id: 'freshness', label: t('compare.row.freshness'), render: (v) => {
      const fresh = v.fresh;
      return `${esc(v.item.assessed_at)}<br><span class="chip chip--fresh chip--fresh--${fresh.stale ? 'warn' : 'ok'}">${esc(
        fresh.stale ? fresh.label : t('verdict.fresh', { n: days(fresh.elapsed) }),
      )}</span>`;
    } },
    { id: 'grade', label: t('compare.row.grade'), render: (v) => esc(engine.gradeWeakest(v.item.data_quality?.overall_grade)) },
    { id: 'more', label: '', render: (v) => `<button type="button" class="ghost-btn" data-action="item" data-item="${esc(v.item.id)}">${esc(t('card.more'))}</button>` },
  ];
  // 미디어는 외부 평점을 쓰지 않는다(v0.8.0) — 별점·최근 리뷰 줄은 미디어만 비교할 때 뺀다.
  const mediaOnly = allMedia;
  const shownRows = mediaOnly ? rows.filter((row) => row.id !== 'stars' && row.id !== 'recent') : rows;
  const bestOf = (def) => {
    if (def.rank) {
      let at = -1;
      let value = 99;
      views.forEach((v, i) => {
        const n = def.rank(v);
        if (typeof n === 'number' && Number.isFinite(n) && n < value) {
          value = n;
          at = i;
        }
      });
      // 모두 같은 등급이면 '최고'로 강조하지 않는다.
      const ranks = views.map((v) => def.rank(v)).filter((n) => typeof n === 'number' && Number.isFinite(n));
      return ranks.length >= 2 && new Set(ranks).size > 1 ? at : -1;
    }
    if (!def.num) return -1;
    let at = -1;
    let value = null;
    let count = 0;
    views.forEach((v, i) => {
      const n = def.num(v);
      if (typeof n === 'number' && Number.isFinite(n)) {
        count += 1;
        if (value === null || n > value) {
          value = n;
          at = i;
        }
      }
    });
    // 값이 하나뿐이면 '최고'로 강조하지 않는다(비교가 아니라 단독 표시).
    return count >= 2 ? at : -1;
  };
  const gradesOf = views.map((v) => engine.ratingOf(v.item));
  const topGrade = gradesOf.filter(Boolean).sort((a, b) => engine.RATING_RANK[a] - engine.RATING_RANK[b]).pop();
  const topView = topGrade ? views.find((v) => engine.ratingOf(v.item) === topGrade) : null;
  $('view').innerHTML = `
  <section class="level">
    <header class="level-head level-head--arena">
      <p class="eyebrow">${esc(state.cat.domainLabel(arena.domain))} · ${esc(state.cat.categoryLabel(arena.category))}</p>
      <h1>${esc(t('compare.title', { arena: arena.label }))}</h1>
      <p class="lede">${esc(t('compare.lede', { n: views.length, preset: presetLabel() }))}</p>
      <div class="level-badges">
        <button type="button" class="ghost-btn" data-action="arena" data-domain="${esc(arena.domain)}" data-arena="${esc(arena.id)}">${esc(t('compare.back'))}</button>
        <button type="button" class="ghost-btn" data-copy-link title="${esc(t('compare.copyTitle'))}">${esc(t('arena.copyLink'))}</button>
        <button type="button" class="text-btn" data-action="clear-compare">${esc(t('compare.clear'))}</button>
      </div>
    </header>
    <div class="compare-summary" id="compareSummary">
      ${topView ? `<span>${t('compare.top', { name: esc(topView.item.name), grade: topGrade })}</span>` : ''}
      <span class="compare-summary-hint">${esc(t('compare.summaryHint', { preset: presetLabel() }))}</span>
    </div>
    <p class="scroll-hint">${esc(t('compare.scrollHint'))}</p>
    <div class="table-wrap compare-wrap">
      <table class="data compare-table" id="compareTable">
        <thead>
          <tr>
            <th class="compare-rowlabel" scope="col">${esc(t('compare.basis'))}</th>
            ${views.map((v) => `<th scope="col"><span class="compare-head-name">${iconHtml(v.item, 'compare')}<span class="compare-head-text">${esc(v.item.name)}</span></span>${v.pending ? `<span class="chip chip--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>` : engine.ratingBadgeHtml(v.item, 'grade--sm')}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${shownRows
            .map((def) => {
              const best = bestOf(def);
              return `<tr class="${def.id === 'rating' ? 'cmp-row--rating' : ''}"><th scope="row" class="compare-rowlabel">${esc(def.label)}</th>${views
                .map((v, i) => {
                  const isBest = (Boolean(def.num) || Boolean(def.rank)) && best === i;
                  const gap =
                    def.showDiff && def.num && best >= 0 && !isBest && typeof def.num(v) === 'number' && typeof def.num(views[best]) === 'number'
                      ? def.num(views[best]) - def.num(v)
                      : null;
                  return `<td class="cmp-cell${isBest ? ' cmp-cell--best' : ''}">${def.render(v)}${
                    isBest ? `<span class="cmp-best">${esc(t('compare.best'))}</span>` : gap ? `<span class="cmp-diff">−${gap.toFixed(1)}</span>` : ''
                  }</td>`;
                })
                .join('')}</tr>`;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  </section>`;
}

const STORE_PLATFORMS = ['android', 'ios', 'steam'];

/** 누적 별점 행의 이름 — 실제 스토어 표본이면 '스토어 누적 별점', G2 같은 3자 집계면 '누적 평점(3자 집계)'.
 *  작품 도메인(영화·애니·만화)은 5점·100점 척도를 섞어 쓰므로 표본 척도에 맞는 이름을 고른다. */
export function storeStarsLabel(item) {
  const rows = (item.review_snapshot?.platforms || []).filter((row) => row.cumulative);
  const stars = rows
    .filter((row) => row.cumulative.scale === 'stars5')
    .sort((a, b) => (b.cumulative.count || 0) - (a.cumulative.count || 0))[0];
  if (!stars) {
    const hundred = rows.filter((row) => row.cumulative.scale === 'out_of_100');
    return hundred.length ? t('compare.row.stars.score') : t('compare.row.stars');
  }
  return STORE_PLATFORMS.includes(stars.platform) ? t('stars.store') : t('stars.aggregate');
}

/** 비교 표의 누적 평점 행 이름 — 비교 대상 중 5점 척도 표본이 없으면(미디어 도메인) 100점 척도로 부른다. */
function compareStarsLabel(views) {
  const hasStars = (views || []).some((v) =>
    (v.item?.review_snapshot?.platforms || []).some((row) => row.cumulative?.scale === 'stars5'),
  );
  return hasStars ? t('compare.row.stars') : t('compare.row.stars.score');
}

export function storeStarsText(item) {
  const rows = (item.review_snapshot?.platforms || [])
    .map((row) => ({ row, metric: row.cumulative }))
    .filter(({ metric }) => metric && (metric.scale === 'stars5' || metric.scale === 'out_of_100'))
    .sort((a, b) => (b.metric.count || 0) - (a.metric.count || 0));
  if (!rows.length) return '<span class="muted">—</span>';
  const { row, metric } = rows[0];
  const head = metric.scale === 'stars5' ? `★ ${Number(metric.value).toFixed(1)}` : `${Number(metric.value).toFixed(metric.value % 1 ? 1 : 0)}/100`;
  return `${head} <span class="muted">${engine.PLATFORM_LABEL[row.platform] || row.platform} · ${esc(
    t('reviews.count', { n: num(metric.count) }),
  )}</span>`;
}

/** 비교 표에서 '최고'를 표시할 때 쓰는 누적 평점 숫자(가장 큰 표본 — 5점 척도는 그대로, 100점 척도는 그대로 비교). */
function storeStarsValue(item) {
  const values = (item.review_snapshot?.platforms || [])
    .map((row) => row.cumulative)
    .filter((metric) => metric && (metric.scale === 'stars5' || metric.scale === 'out_of_100'))
    .sort((a, b) => (b.count || 0) - (a.count || 0));
  return values.length ? Number(values[0].value) : undefined;
}

function recentReviewText(item) {
  const rows = (item.review_snapshot?.platforms || []).filter((row) => row.recent);
  if (!rows.length) return `<span class="muted">${esc(t('compare.noRecent'))}</span>`;
  return rows
    .map((row) => {
      const { gap } = engine.reviewGap(row);
      const metric = row.recent;
      const value = metric.scale === 'percent' ? `${metric.value}%` : metric.scale === 'stars5' ? `★ ${metric.value}` : metric.scale === 'out_of_100' ? `${metric.value}/100` : `${metric.value}/10`;
      return `${esc(engine.PLATFORM_LABEL[row.platform] || row.platform)} ${value}${
        gap == null ? '' : ` <span class="muted">(${gap > 0 ? '+' : ''}${gap.toFixed(1)}p)</span>`
      }`;
    })
    .join('<br>');
}

/* ---------------------------------------------------------------- 상세 모달 */
