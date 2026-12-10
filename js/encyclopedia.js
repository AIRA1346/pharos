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
 * v3.89 — 첫 화면의 군더더기를 걷었다.
 *   · 'ENCYCLOPEDIA · 도감 / 게임 도감' 이중 제목과 통계 줄을 없앴다(제목은 스크린리더용, 통계는 페이지 끝).
 *   · 장르·비교군 칩을 가로 1줄 스크롤에서 테두리 박스 안의 줄바꿈 그리드로 바꿔 한눈에 보이게 했다.
 *     같은 칩을 두 번 누르면 그 장르만 빼고 보는 '제외', 세 번째에 해제된다.
 */

import { t } from './i18n.js?v=3.89';
import { icon } from './icons.js?v=3.89';
import * as engine from './engine.js?v=3.89';
import { $, ENC_DEFAULT_SORT, ENC_FILTERS, ENC_PAGE, ENC_SORTS, displayName, esc, indexRecords, num, state } from './state.js?v=3.89';
import { searchRecords } from './data.js?v=3.89';

/* ------------------------------------------------------------------ 상태 */

export function resetEncState() {
  state.enc.q = '';
  state.enc.sort = ENC_DEFAULT_SORT;
  state.enc.filters = { book: false, complete: false, free: false };
  state.enc.category = null;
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

/** 분야·장르·비교군 칸 안에서 훑는 기본 목록(검색어가 없을 때). */
function inScope(rec) {
  if (state.route.domain && rec.domain !== state.route.domain) return false;
  if (state.enc.category && rec.category !== state.enc.category) return false;
  // v3.89 — 장르를 두 번 누른 '제외' 상태: 그 장르만 빼고 분야 전체를 본다.
  if (state.enc.exclude && rec.category === state.enc.exclude) return false;
  if (state.enc.arena && !(rec.arenas || []).includes(state.enc.arena)) return false;
  return passesEncFilters(rec);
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
    ? hits.map((row) => row.record).filter(passesEncFilters)
    : indexRecords().filter(inScope);
  const cmp = collator();
  const byName = (a, b) => cmp.compare(a.name, b.name);
  const sorters = {
    name: byName,
    newest: (a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')) || byName(a, b),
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

/** 카드 보조 한 줄 — 장르 1~2개, 없으면 출시연도. 텍스트를 더 얹지 않는다. */
function subLine(rec) {
  const genres = (rec.genres || []).slice(0, 2).join(' · ');
  return genres || yearOf(rec);
}

function encCard(rec) {
  const src = posterSrc(rec.icon);
  const name = displayName(rec);
  const initial = String(name || '?').trim().slice(0, 1).toUpperCase();
  const complete = isComplete(rec);
  // v3.59 — 미검수(auto_fact)는 판정 대신 '미검수' 꼬리표만 붙인다(도감 카드는 원래 판정을 그리지 않는다).
  const pending = Boolean(rec.review_tier) && rec.review_tier !== 'verified';
  return `
  <article class="enc-card" role="button" tabindex="0" data-item="${esc(rec.id)}" data-id="${esc(rec.id)}"
    data-release="${esc(rec.release_date || '')}" data-scale="${Number(rec.scale || 0)}" data-book="${rec.enc ? 1 : 0}"
    aria-label="${esc(t('encmode.cardAria', { name }))}">
    <span class="item-icon item-icon--poster" data-initial="${esc(initial)}" aria-hidden="true">${
      src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" />` : ''
    }</span>
    <div class="enc-card-body">
      <h3 class="enc-card-title" title="${esc(name)}">${esc(name)}</h3>
      <p class="enc-card-sub">${esc(subLine(rec))}</p>
    </div>
    ${complete ? `<span class="enc-done-chip">${esc(t('encmode.badge.complete'))}</span>` : ''}
    ${pending ? `<span class="enc-pending-chip" title="${esc(t('pending.encTitle'))}">${esc(t('pending.encChip'))}</span>` : ''}
  </article>`;
}

/* -------------------------------------------------------- 장르·비교군 칩 */

/* v3.89 — 장르 칩 한 알의 라벨은 `전략 · 카드` → `전략·카드` 로 띄어쓰기를 빼 폭을 줄인다(목록 라벨·툴팁은 원문 그대로). */
const chipText = (label) => String(label || '').replace(/\s*·\s*/g, '·');

/** 장르 칩 한 알 — 선택(is-on) · 제외(is-off) · 해제 세 상태를 가진다. */
function genreChip(key, label, count, { all = false, sm = false } = {}) {
  const selected = all ? !state.enc.category : state.enc.category === key;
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
  const cats = state.cat.categoriesOf(domain);
  if (!cats.length) return '';

  const inDomain = records.filter((rec) => rec.domain === domain);
  const catCount = new Map();
  for (const rec of inDomain) catCount.set(rec.category, (catCount.get(rec.category) || 0) + 1);
  const excludedCount = state.enc.exclude ? catCount.get(state.enc.exclude) || 0 : 0;

  const rows = [
    '<div class="enc-genre-box">',
    // 레이블과 규칙 힌트를 같은 줄에 둔다 — 세로 한 줄을 아끼고, 힌트는 오른쪽에 조용히 붙인다.
    '<div class="enc-genre-head">',
    `<span class="enc-genre-label">${esc(t('encmode.genreLabel'))}</span>`,
    `<span class="enc-genre-hint">${esc(t('encmode.genreHint'))}</span>`,
    '</div>',
    `<nav class="enc-genres" id="encGenres" aria-label="${esc(t('encmode.genreAria'))}">`,
    genreChip('', t('encmode.genreAll'), inDomain.length - excludedCount, { all: true }),
    ...cats.map((cat) => genreChip(cat.id, cat.label, catCount.get(cat.id) || 0)),
    '</nav>',
  ];

  if (state.enc.category) {
    const arenas = state.cat.arenasOf(domain, state.enc.category);
    const arenaCount = new Map();
    for (const rec of inDomain) {
      if (rec.category !== state.enc.category) continue;
      for (const id of rec.arenas || []) arenaCount.set(id, (arenaCount.get(id) || 0) + 1);
    }
    if (arenas.length > 1) {
      const on = (id) => (id ? state.enc.arena === id : !state.enc.arena);
      const arenaChip = (id, label, count) =>
        `<button type="button" class="enc-genre enc-genre--sm${on(id) ? ' is-on' : ''}" data-action="enc-arena"
          data-arena="${esc(id || '')}" aria-pressed="${on(id) ? 'true' : 'false'}"><span>${esc(
          chipText(label),
        )}</span>${count == null ? '' : `<b>${num(count)}</b>`}</button>`;
      rows.push(`<p class="enc-genre-label enc-genre-label--sub">${esc(t('encmode.arenaLabel'))}</p>`);
      rows.push(`<nav class="enc-genres enc-genres--sub" id="encArenas" aria-label="${esc(t('encmode.arenaAria'))}">`);
      rows.push(arenaChip(null, t('encmode.genreAll'), null));
      for (const arena of arenas) rows.push(arenaChip(arena.id, arena.label, arenaCount.get(arena.id) || 0));
      rows.push('</nav>');
    }
  }

  rows.push('</div>');
  return rows.join('');
}

/* ------------------------------------------------------------- 결과 그리기 */

export function renderEncResults() {
  const grid = $('encGrid');
  if (!grid) return;
  const pool = encPool();
  const limit = Math.min(state.enc.limit, pool.length);
  grid.innerHTML = pool.slice(0, limit).map(encCard).join('');
  const empty = $('encEmpty');
  if (empty) empty.hidden = pool.length > 0;

  const count = $('encCount');
  if (count) {
    const allTotal = state.core?.summary?.counts?.items ?? indexRecords().length;
    const searching = Boolean(state.enc.q.trim());
    const domainTotal = state.route.domain ? (domainCounts()[state.route.domain] ?? allTotal) : allTotal;
    const total = num(searching ? allTotal : domainTotal);
    // 검색어가 있으면 분야 칩을 넘어 전체에서 찾으므로, 분야를 고른 상태에서는 범위를 밝힌다.
    const base =
      searching && state.route.domain
        ? t('encmode.countAll', { shown: num(pool.length), n: total })
        : t('encmode.count', { shown: num(pool.length), n: total });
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
}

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
      <div class="enc-filters">${ENC_FILTERS.map(filterCell).join('')}</div>
      <span class="enc-count" id="encCount"></span>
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
