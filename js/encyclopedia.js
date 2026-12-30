/**
 * 파로스 — 📖 도감(encyclopedia) 모드.
 *
 * 점수·판정으로 줄을 세우는 '추천' 모드와 달리, 4,436종을 사전처럼 찾아보는 화면이다.
 * 목록은 경량 인덱스(data/search-index.json)만으로 그린다 — 비교군 파일을 내려받지 않는다.
 *
 * v40 — 카드를 '포스터 + 제목' 으로 다시 짰다.
 *   · 카드의 주인공은 큰 정사각 포스터(아이콘)다. 제목은 두 줄까지, 그 아래 보조 한 줄(장르 또는 출시연도)만.
 *   · 📖 사전 꼬리표·한 줄 개요·제작사·대분류 텍스트 줄은 뺐다 — 이미 도감에 들어왔는데 또 붙일 이유가 없다.
 *   · 모바일 3열 · 데스크톱 6열 고밀도 그리드라 한 화면에 여러 작품이 함께 보인다.
 *   · 분야를 고르면 그 분야의 대분류(장르) 칩 바가, 대분류를 고르면 비교군 칩이 이어진다.
 *
 * 정렬은 인기·규모순(기본) · 파로스 평가순 · 사전 등재 우선 · 이름순 · 최신 출시순 다섯 가지이고,
 * 필터는 사전 수록만 · 완결작 · 무료로 시작 세 가지다. 4,436장을 한 번에 그리지 않고
 * ENC_PAGE(120)장씩 '더 보기'로 이어 그린다.
 *
 * v3.94 — 도감 카드 포스터 우상단에 등급 한 글자(S·A·B·C·D) 배지를 붙였다. 등급이 없는 항목
 *   (음악 아카이브·미검수 auto_fact)에는 배지를 그리지 않는다.
 *
 * v3.89 — 첫 화면의 군더더기를 걷었다.
 *   · 'ENCYCLOPEDIA · 도감 / 게임 도감' 이중 제목과 통계 줄을 없앴다(제목은 스크린리더용, 통계는 페이지 끝).
 *   · 장르·비교군 칩을 가로 1줄 스크롤에서 테두리 박스 안의 줄바꿈 그리드로 바꿔 한눈에 보이게 했다.
 *     같은 칩을 두 번 누르면 그 장르만 빼고 보는 '제외', 세 번째에 해제된다.
 */

import { t } from './i18n.js?v=4.57';
import { icon } from './icons.js?v=4.57';
import * as engine from './engine.js?v=4.57';
import { $, ENC_DEFAULT_SORT, ENC_FILTERS, ENC_PAGE, ENC_SORTS, archiveSummaryCount, displayName, esc, indexRecords, num, platKeysFor, platLabel, platMatches, platsOn, platSupported, platformFamiliesOf, state } from './state.js?v=4.57';
import { searchRecords } from './data.js?v=4.57';
import { observeMore, stopMore } from './infinite.js?v=4.57';

/** v4.44 — '더 보기' 버튼을 눌렀을 때와 같은 동작(다음 묶음 120종 더 그리기). 스크롤 자동 로딩도 이걸 부른다. */
function loadMoreEnc() {
  state.enc.limit += ENC_PAGE;
  renderEncResults();
}

/* ------------------------------------------------------------------ 상태 */

export function resetEncState() {
  state.enc.q = '';
  state.enc.sort = ENC_DEFAULT_SORT;
  state.enc.filters = { book: false, complete: false, free: false };
  state.enc.category = null;
  state.enc.genre = null;
  state.enc.exclude = null;
  state.enc.arena = null;
  state.enc.limit = ENC_PAGE;
}

/** 완결작 — 이미 끝난 작품(완결 태그)이거나 더 나올 콘텐츠가 없는 단계(feature_complete). */
export const isComplete = (rec) =>
  (rec.taste_tags || []).includes('completed') || rec.maintenance_status === 'feature_complete';

/*
 * v3.54 — 도감 검색은 추천 화면과 **같은 질의 해석**(data.js searchRecords)을 쓴다.
 *   · 검색어가 있으면 분야·장르·비교군 칩을 넘어 6개 분야 전체에서 찾는다(상단 검색창은 통합 검색).
 *   · '에버노트 대신' → 노트 앱 대안, '광고 없는 메모앱' → 광고 없는 노트 비교군, '완결된 명작 애니' → 끝난 작품,
 *     '할로우 나이트 같은 게임' → 같은 비교군처럼 조건·의도 낱말까지 해석한다.
 *   · 조건과 상관없는 도감 자체 필터(사전 수록만·완결작·무료)는 검색 결과에도 그대로 건다.
 */
const passesEncFilters = (rec) => {
  const filters = state.enc.filters;
  if (filters.book && !rec.enc) return false;
  if (filters.complete && !isComplete(rec)) return false;
  if (filters.free && !rec.free) return false;
  return true;
};

/** 분야·장르·비교군·도감 필터 범위(플랫폼 필터는 따로 건다) — 칩 건수도 이 범위로 센다. */
function inScopeBase(rec) {
  if (state.route.domain && rec.domain !== state.route.domain) return false;
  if (state.enc.genre && !chipIdsOf(rec).includes(state.enc.genre)) return false;
  if (state.enc.category && rec.category !== state.enc.category) return false;
  // v3.89 — 장르를 두 번 누른 '제외' 상태: 그 장르만 빼고 분야 전체를 본다.
  if (state.enc.exclude && rec.category === state.enc.exclude) return false;
  if (state.enc.arena && !(rec.arenas || []).includes(state.enc.arena)) return false;
  return passesEncFilters(rec);
}

/** 분야·장르·비교군 칸 안에서 훑는 기본 목록(검색어가 없을 때). */
function inScope(rec) {
  if (!inScopeBase(rec)) return false;
  // v4.03 — 플랫폼 칩(전체·PC·모바일·콘솔·모바일 제외). 창작물 7분야에서는 칩을 숨기고 거르지도 않는다.
  return platMatches(rec, state.plat);
}

function collator() {
  try {
    return new Intl.Collator(state.lang === 'en' ? 'en-US' : 'ko-KR', { numeric: true, sensitivity: 'base' });
  } catch {
    return { compare: (a, b) => a.localeCompare(b) };
  }
}

/* v3.83 — 파로스 평가순 정렬 키. 화면의 판정 자리가 등급(S·A·B·C·D)이 되었으니 정렬도 등급이 먼저다.
   등급이 같으면 근거 등급(A/B/C 중 가장 약한 것)을 본다. */
const ENC_GRADE_RANK = { A: 0, B: 1, C: 2, unknown: 3 };

function pharosRatingRank(rec) {
  const pending = Boolean(rec.review_tier) && rec.review_tier !== 'verified';
  if (pending) return 9;
  return engine.RATING_RANK[rec.rating] ?? 9;
}

function gradeRankOf(value) {
  const parts = String(value || '')
    .split('/')
    .map((part) => part.trim().toUpperCase())
    .filter((part) => part in ENC_GRADE_RANK);
  if (!parts.length) return ENC_GRADE_RANK.unknown;
  return Math.max(...parts.map((part) => ENC_GRADE_RANK[part]));
}

export function encPool() {
  const q = state.enc.q.trim();
  const hits = q ? searchRecords(state.core?.index, state.cat, q) : null;
  const rows = hits
    ? hits.map((row) => row.record).filter(passesEncFilters).filter((rec) => platMatches(rec, state.plat))
    : indexRecords().filter(inScope);
  const cmp = collator();
  const byName = (a, b) => cmp.compare(a.name, b.name);
  const sorters = {
    name: byName,
    newest: (a, b) => String(b.release_date || b.year || '').localeCompare(String(a.release_date || a.year || '')) || byName(a, b),
    book: (a, b) => (b.enc ? 1 : 0) - (a.enc ? 1 : 0) || byName(a, b),
    scale: (a, b) => (b.scale || 0) - (a.scale || 0) || (b.score ?? -1) - (a.score ?? -1) || byName(a, b),
    // v3.83 — 파로스 평가순: 등급(S→D, 미검수는 맨 뒤) → 근거 등급.
    pharos: (a, b) =>
      pharosRatingRank(a) - pharosRatingRank(b) ||
      gradeRankOf(a.evidence_grade) - gradeRankOf(b.evidence_grade) ||
      byName(a, b),
  };
  // 검색 중에는 기본 정렬 대신 검색이 매긴 관련도 순서를 그대로 둔다.
  if (hits && state.enc.sort === ENC_DEFAULT_SORT) return rows;
  return rows.sort(sorters[state.enc.sort] || sorters[ENC_DEFAULT_SORT]);
}

export function domainCounts() {
  const counts = {};
  for (const rec of indexRecords()) counts[rec.domain] = (counts[rec.domain] || 0) + 1;
  // v4.56 — 음악 아카이브가 아직 지연 로딩 전이면 요약의 아카이브 건수를 음악 칸에 더한다.
  if (!state.core?.archiveLoaded) {
    const extra = archiveSummaryCount();
    if (extra) counts.music = (counts.music || 0) + extra;
  }
  return counts;
}

/* ------------------------------------------------------------------ 카드 */

const yearOf = (rec) =>
  rec.release_date
    ? t('encmode.releaseYear', { year: String(rec.release_date).slice(0, 4) })
    : t('encmode.releaseUnknown');

const posterSrc = (icon) => {
  const raw = String(icon || '').trim().replace(/^\.?\//, '');
  return raw ? `./${raw}` : null;
};

/* v3.90 — 9분야 표준 장르 칩. 항목의 원래 태그(긴 비교군·장르명)를 taxonomy 별칭표로
   짧은 칩(12~20개)에 묶어 카드·장르 박스에 쓴다. 데이터는 건드리지 않고 화면에서 묶는다. */
const normTag = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
let chipTable = null;

function chipData() {
  return state.core?.chips || null;
}

function chipTableOf(domain) {
  const data = chipData();
  if (!data?.domains?.[domain]) return null;
  if (!chipTable) chipTable = new Map();
  if (chipTable.has(domain)) return chipTable.get(domain);
  const chips = data.domains[domain].chips || [];
  const byAlias = new Map();
  const byId = new Map();
  for (const chip of chips) {
    byId.set(chip.id, chip);
    for (const alias of chip.aliases || [chip.label]) byAlias.set(normTag(alias), chip.id);
  }
  /* v4.06 — 태그로 칩을 하나도 못 정한 항목의 마지막 보조. 아레나(비교군) 라벨이 그 칩 이름을
     그대로 이르고 아레나 안 점유율이 70% 이상일 때만 데이터 쪽에서 짝을 지어 둔다(arena_fallback). */
  const fallback = data.arena_fallback?.domains?.[domain] || null;
  const table = { chips, byAlias, byId, fallback };
  chipTable.set(domain, table);
  return table;
}

/** 레코드의 장르 태그 → 표준 칩 id 목록(칩 순서). 별칭에 없는 태그는 버리고, 아무것도 없으면 아레나 보조. */
export function chipIdsOf(rec) {
  const table = chipTableOf(rec?.domain);
  if (!table) return [];
  const ids = new Set();
  /* v4.07 — 영문 모드의 rec.genres 는 영어 표기라 별칭표(한국어)에 걸리지 않는다.
     data.js 가 남긴 원본 한국어 배열(genresKo)이 있으면 그쪽으로 견줘 두 언어의 칩이 같아진다. */
  for (const tag of rec.genresKo || rec.genres || []) {
    const id = table.byAlias.get(normTag(tag));
    if (id) ids.add(id);
  }
  if (!ids.size && table.fallback) {
    const id = table.fallback[(rec.arenas || [])[0]];
    if (id && table.byId.has(id)) ids.add(id);
  }
  return [...ids].sort((a, b) => (table.byId.get(a)?.order ?? 99) - (table.byId.get(b)?.order ?? 99));
}

export function chipLabel(domain, id) {
  const table = chipTableOf(domain);
  const chip = table?.byId.get(id);
  if (!chip) return '';
  return state.lang === 'en' ? chip.label_en || chip.label : chip.label;
}

/** 카드 보조 한 줄 — 표준 칩 1~2개, 없으면 원래 장르, 그것도 없으면 출시연도. */
function shortMonogram(name) {
  // 괄호 표지((소설)·(드라마))는 빼고, 14자까지는 이름 전체를 카드에 적는다 — 한 글자 배지보다 읽힌다.
  const base = String(name || '?').replace(/\s*\([^)]*\)\s*$/, '').trim() || '?';
  return base.length > 14 ? `${base.slice(0, 13)}…` : base;
}

function subLine(rec) {
  const ids = chipIdsOf(rec).slice(0, 2).map((id) => chipLabel(rec.domain, id)).filter(Boolean);
  if (ids.length) return ids.join(' · ');
  const genres = (rec.genres || []).slice(0, 2).join(' · ');
  return genres || yearOf(rec);
}

/** 카드 아래 구석의 플랫폼 표식 — 목록에서 어디서 할 수 있는지 바로 보이게. */
function platMark(rec) {
  if (!platSupported(rec.domain)) return '';
  const families = platformFamiliesOf(rec);
  if (!families.length) return '';
  const labels = families.map((key) => platLabel(key));
  return `<span class="enc-plat" title="${esc(t('plat.markAria', { plats: labels.join(' · ') }))}">${esc(labels.join('·'))}</span>`;
}

function encCard(rec, { showDomain = false } = {}) {
  const src = posterSrc(rec.icon);
  const name = displayName(rec);
  // v4.56 — 도감 검색은 전체 분야에서 찾는다. 결과 카드에 그 작품의 분야를 붙여 교차 분야 결과를 구분한다.
  const domainBadge = showDomain
    ? `<span class="enc-domain-badge enc-domain-badge--${esc(rec.domain)}" title="${esc(t('encmode.domainBadge'))}">${esc(state.cat.domainLabel(rec.domain))}</span>`
    : '';
  // v3.90 — 이미지가 없는 카드는 한 글자 대신 짧은 이름표를 쓴다(드라마·도서처럼 포스터가 드문 분야에서
  //   빈 카드가 늘어서지 않게). 첫 낱말을 6자까지.
  const initial = shortMonogram(name);
  // v3.92 — 이름표 길이에 따라 글자 크기를 낮춘다(긴 곡 제목이 포스터를 넘치지 않게).
  const initialLen = initial.length > 10 ? 'long' : initial.length > 6 ? 'mid' : 'short';
  const complete = isComplete(rec);
  // v3.59 — 미검수(auto_fact)는 판정 대신 '미검수' 꼬리표만 붙인다(도감 카드는 원래 판정을 그리지 않는다).
  const pending = Boolean(rec.review_tier) && rec.review_tier !== 'verified';
  // v3.94 — 포스터 우상단에 등급 한 글자(S~D). 등급이 없는 항목(음악·미검수 auto_fact)은 배지를 그리지 않는다.
  // v3.95 — 마크업은 그대로 두고 CSS 만 '솔리드 둥근 사각'으로 바꿨다(배경은 .enc-grade 의 background-image).
  const grade = engine.ratingOf(rec);
  const gradeBadge = grade
    ? `<span class="enc-grade enc-grade--${engine.RATING_META[grade].tone}" title="${esc(t('rating.badgeTitle', { grade, summary: engine.RATING_META[grade].summary }))}" aria-hidden="true">${grade}</span>`
    : '';
  return `
  <article class="enc-card" role="button" tabindex="0" data-item="${esc(rec.id)}" data-id="${esc(rec.id)}"
    data-release="${esc(rec.release_date || '')}" data-scale="${Number(rec.scale || 0)}" data-book="${rec.enc ? 1 : 0}"
    aria-label="${esc(t('encmode.cardAria', { name }))}">
    <span class="item-icon item-icon--poster" data-initial="${esc(initial)}" data-len="${initialLen}" aria-hidden="true">${
      src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" />` : ''
    }${platMark(rec)}${domainBadge}</span>
    <div class="enc-card-body">
      <h3 class="enc-card-title" title="${esc(name)}">${esc(name)}</h3>
      <p class="enc-card-sub">${esc(subLine(rec))}</p>
    </div>
    ${gradeBadge}
    ${complete ? `<span class="enc-done-chip">${esc(t('encmode.badge.complete'))}</span>` : ''}
    ${pending ? `<span class="enc-pending-chip" title="${esc(t('pending.encTitle'))}">${esc(t('pending.encChip'))}</span>` : ''}
  </article>`;
}

/* -------------------------------------------------------- 장르·비교군 칩 */

/* v3.89 — 장르 칩 한 알의 라벨은 `전략 · 카드` → `전략·카드` 로 띄어쓰기를 빼 폭을 줄인다(목록 라벨·툴팁은 원문 그대로). */
const chipText = (label) => String(label || '').replace(/\s*·\s*/g, '·');

/** 장르 칩 한 알 — 선택(is-on) · 제외(is-off) · 해제 세 상태를 가진다. */
function genreChip(key, label, count, { all = false, sm = false } = {}) {
  const selected = all ? !state.enc.genre : state.enc.genre === key;
  const excluded = !all && state.enc.exclude === key;
  const cls = `enc-genre${sm ? ' enc-genre--sm' : ''}${selected ? ' is-on' : ''}${excluded ? ' is-off' : ''}`;
  const title = excluded
    ? t('encmode.genreChipOff', { label })
    : t('encmode.genreChipOn', { label });
  return `<button type="button" class="${cls}" data-action="enc-category" data-category="${esc(key || '')}"
    aria-pressed="${selected || excluded ? 'true' : 'false'}" title="${esc(title)}"
    ><span>${esc(chipText(label))}</span><b>${num(count)}</b></button>`;
}

/**
 * v3.89 — 장르 칩을 가로 1줄 스크롤에서 '한눈에 펼쳐지는 박스'로 바꿨다.
 * · 테두리 박스 안에서 '장르' 레이블 아래로 칩이 줄바꿈되어 모두 보인다(가로 스크롤 없음).
 * · 같은 칩을 두 번 누르면 그 장르만 빼고 보는 '제외' 상태, 세 번이면 해제된다(아래 한 줄 힌트).
 * · 대분류를 고르면 그 아래에 '비교군' 줄이 같은 박스 안에 이어진다.
 */
function genreBox(records) {
  const domain = state.route.domain;
  if (!domain) return '';
  const table = chipTableOf(domain);
  if (!table || !table.chips.length) return '';

  const inDomain = records.filter((rec) => rec.domain === domain);
  const counts = new Map();
  for (const rec of inDomain) for (const id of chipIdsOf(rec)) counts.set(id, (counts.get(id) || 0) + 1);

  const rows = [
    '<div class="enc-genre-box">',
    '<div class="enc-genre-head">',
    `<span class="enc-genre-label">${esc(t('encmode.genreLabel'))}</span>`,
    `<span class="enc-genre-hint">${esc(t('encmode.genreHint'))}</span>`,
    '</div>',
    `<nav class="enc-genres" id="encGenres" aria-label="${esc(t('encmode.genreAria'))}">`,
    genreChip('', t('encmode.genreAll'), inDomain.length, { all: true }),
    ...table.chips
      .filter((chip) => counts.get(chip.id))
      .map((chip) => chipChip(chip, counts.get(chip.id) || 0)),
    '</nav>',
  ];

  // 대분류·비교군으로 들어온 링크(홈 장르 블록 등)는 한 줄로만 알리고 지울 수 있게 한다.
  const active = [];
  if (state.enc.category) active.push(state.cat.categoryLabel(state.enc.category));
  if (state.enc.arena) active.push(state.cat.arenaLabel(state.enc.arena));
  if (active.length) {
    rows.push(`<p class="enc-active">${esc(t('encmode.activeFilter', { label: active.join(' · ') }))} <button type="button" class="enc-active-clear" data-action="enc-clear-scope">${esc(t('encmode.clearScope'))}</button></p>`);
  }

  rows.push('</div>');
  return rows.join('');
}

/** 표준 장르 칩 한 알 — 누르면 그 칩만, 다시 누르면 해제. */
function chipChip(chip, count) {
  const selected = state.enc.genre === chip.id;
  return `<button type="button" class="enc-genre${selected ? ' is-on' : ''}" data-action="enc-genre" data-genre="${esc(chip.id)}"
    aria-pressed="${selected ? 'true' : 'false'}"><span>${esc(state.lang === 'en' ? chip.label_en || chip.label : chip.label)}</span><b>${num(count)}</b></button>`;
}

/**
 * v4.09 — 플랫폼 토글. 기존 정렬·필터 줄에 붙여 모바일 상단 높이를 늘리지 않는다(가로 스크롤).
 * PC·모바일·콘솔 세 칩을 각각 켜고 끄며, 기본은 전부 켜짐(전체)이다. 앱·AI 는 콘솔 칩을 숨긴다.
 * 칩의 숫자는 그 계열로 낼 수 있는 작품 수다(다른 칩을 끈 것과 무관하게 그 계열 자체의 수).
 */
function platBar(records) {
  const domain = state.route.domain;
  if (!domain || !platSupported(domain)) return '';
  const scoped = records.filter(inScopeBase);
  const count = (key) => scoped.reduce((n, rec) => n + (platMatches(rec, [key]) ? 1 : 0), 0);
  const on = platsOn(domain);
  return `<div class="enc-plats" role="group" aria-label="${esc(t('plat.aria'))}">${platKeysFor(domain).map((key) => {
    const active = on.includes(key);
    return `<button type="button" class="enc-plat-chip${active ? ' is-on' : ''}" data-action="plat" data-plat="${key}"
      aria-pressed="${active}" title="${esc(t('plat.hint'))}"><span>${esc(platLabel(key))}</span><b>${num(count(key))}</b></button>`;
  }).join('')}</div>`;
}

/* ------------------------------------------------------------- 결과 그리기 */

export function renderEncResults() {
  const grid = $('encGrid');
  if (!grid) return;
  const pool = encPool();
  const limit = Math.min(state.enc.limit, pool.length);
  const searching = Boolean(state.enc.q.trim());
  grid.innerHTML = pool.slice(0, limit).map((rec) => encCard(rec, { showDomain: searching })).join('');
  const empty = $('encEmpty');
  if (empty) empty.hidden = pool.length > 0;

  const count = $('encCount');
  if (count) {
    const allTotal = state.core?.summary?.counts?.items ?? indexRecords().length;
    const domainTotal = state.route.domain ? (domainCounts()[state.route.domain] ?? allTotal) : allTotal;
    // v4.56 — 검색 결과 카운터는 실제 검색 범위(전체 분야)와 일치시킨다. 분야를 고른 상태여도 검색은 전체에서 찾는다.
    const base = searching
      ? t('encmode.countAll', { shown: num(pool.length), n: num(allTotal) })
      : t('encmode.count', { shown: num(pool.length), n: num(domainTotal) });
    // 기본 정렬일 때 검색은 관련도 순서를 그대로 보여 준다.
    count.textContent = searching && state.enc.sort === ENC_DEFAULT_SORT ? `${base} · ${t('encmode.relevance')}` : base;
  }
  const more = $('encMore');
  if (more) {
    const all = limit >= pool.length;
    more.hidden = all;
    more.disabled = all;
    if (!all) more.textContent = t('encmode.more', { shown: num(limit), n: num(pool.length) });
  }
  const done = $('encDone');
  if (done) {
    done.hidden = limit < pool.length;
    done.textContent = t('encmode.allShown', { n: num(pool.length) });
  }
  // v4.44 — 스크롤이 '더 보기' 버튼(화면 아래 200px 안)에 닿으면 다음 묶음을 자동으로 불러온다.
  //   다시 그릴 때마다 이전 관찰자를 끊고 새로 연결하며, 다 보였으면(버튼 hidden) 관찰하지 않는다.
  observeMore(more, loadMoreEnc);
}

export { loadMoreEnc, stopMore };

/* ------------------------------------------------------------------ 화면 */

export function renderEncyclopedia() {
  const records = indexRecords();
  const counts = state.core.index?.counts || state.core.summary?.counts || {};
  const domain = state.route.domain ? state.cat.domain(state.route.domain) : null;
  const scoped = domain ? records.filter((rec) => rec.domain === domain.id) : records;
  const itemCount = domain ? scoped.length : (counts.items ?? records.length);
  const books = scoped.filter((rec) => rec.enc).length;
  const arenaCount = domain ? state.cat.arenasOf(domain.id).length : counts.arenas;
  const last = state.core.summary?.last_assessed || records.map((rec) => rec.assessed_at).filter(Boolean).sort().pop();

  const filterCell = (key) =>
    `<label class="enc-filter"><input type="checkbox" data-enc-filter="${esc(key)}" ${
      state.enc.filters[key] ? 'checked' : ''
    } /><span>${esc(t(`encmode.filter.${key}`))}</span></label>`;

  const meta = [
    t('encmode.meta.items', { n: num(itemCount) }),
    t('encmode.meta.books', { n: num(books) }),
    t('encmode.meta.arena', { n: arenaCount }),
    last ? t('encmode.meta.last', { date: last }) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  // v3.89 — 화면 제목은 접근성·공유용으로만 남기고(시각적으로 숨김), 눈에 보이는 중복 제목·통계 줄은 걷어냈다.
  //   상단 모드 바가 이미 '도감', 분야 바가 이미 '게임'을 말하고 있고, 통계는 페이지 맨 아래로 내렸다.
  const heading = domain ? `${domain.label} ${t('encmode.titleShort')}` : t('encmode.title');

  $('view').innerHTML = `
  <section class="level enc-mode">
    <h1 class="sr-only">${esc(heading)}</h1>

    <div class="enc-toolbar">
      <div class="search enc-search">
        <span class="search-ico" aria-hidden="true">${icon('search')}</span>
        <input type="search" id="encSearch" autocomplete="off" spellcheck="false"
               enterkeyhint="search" value="${esc(state.enc.q)}"
               placeholder="${esc(t('encmode.searchPlaceholder'))}" aria-label="${esc(t('encmode.searchAria'))}" />
        <button type="button" class="enc-search-clear" data-action="enc-clear"
                aria-label="${esc(t('encmode.searchClear'))}" title="${esc(t('encmode.searchClear'))}" ${
          state.enc.q ? '' : 'hidden'
        }><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3 3l6 6M9 3l-6 6" /></svg></button>
      </div>
      <div class="select-row">
        <select id="encSort" aria-label="${esc(t('encmode.sortAria'))}">${ENC_SORTS.map(
          (key) =>
            `<option value="${key}" ${state.enc.sort === key ? 'selected' : ''}>${esc(t(`encmode.sort.${key}`))}</option>`,
        ).join('')}</select>
      </div>
      <div class="enc-bar">
        <div class="enc-filters">${ENC_FILTERS.map(filterCell).join('')}</div>
        ${platBar(records)}
        <span class="enc-count" id="encCount"></span>
      </div>
    </div>

    ${genreBox(records)}

    <div class="enc-grid" id="encGrid"></div>
    <p class="empty" id="encEmpty" hidden>${esc(t('encmode.empty'))}</p>
    <div class="enc-foot">
      <button type="button" class="ghost-btn enc-more" id="encMore" data-action="enc-more"></button>
      <p class="enc-done" id="encDone" hidden></p>
    </div>
    <p class="enc-meta-foot" id="encMeta">${esc(meta)}</p>
  </section>`;

  renderEncResults();
}
