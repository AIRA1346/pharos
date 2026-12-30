/**
 * Pharos 데이터 로더.
 * 배포 단위는 web/ 폴더 하나다 — 카탈로그·인덱스·스키마 사본도 web/ 안에 둔다
 * (projects/pharos/scripts/sync_web_data.py 가 원본과 동기화).
 *
 * 읽는 순서
 *   1) core  : data/catalog.json (도메인·대분류·비교군 정의) + data/search-index.json + schema/item.schema.json
 *              + 영어 모드일 때만 data/en/core.json(카탈로그 라벨·장르 사전) 과 data/en/index.json(항목 요약).
 *              v35 부터 영문은 32MB 단일 en.json 이 아니라 core·index 두 파일만 먼저 받는다.
 *   2) arena : 선택한 비교군의 data_file 만 지연 로딩(lazy load)하고 캐시한다.
 *              영어 모드에서는 같은 경로의 data/en/{domain}/{arena}.json 청크를 함께 받아 합친다.
 *              그래서 상세 문장·출처·축 서술 같은 큰 텍스트는 그 비교군을 열 때만 내려온다.
 */

import { factsClean } from './facts.js?v=4.57';

export const DATA_PATHS = {
  catalog: './data/catalog.json',
  summary: './data/index-summary.json',
  searchIndex: './data/search-index.json',
  schema: './schema/item.schema.json',
  enCore: './data/en/core.json',
  enIndex: './data/en/index.json',
  // v3.90 — 9분야 표준 장르 칩(별칭 포함). 도감의 장르 박스가 항목 태그를 이 칩으로 묶는다.
  chips: './data/genre-chips.json',
  // v3.92 — 음악 사전(music-archive) 경량 색인. search-index.json 에는 넣지 않고 따로 받아 합친다.
  archiveIndex: './data/music/archive/index.json',
};

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

/* ------------------------------------------------------------ 번역 오버레이 */

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * 키가 있는 객체 배열의 병합 기준 — 티어는 tier_id, 출처는 id, 근거·업데이트 기록은 date.
 * 영문 오버레이는 문장만 덮으므로, 같은 키의 원본 객체에 병합해야 status·evidence_grade 같은
 * 판정 입력이 살아남는다(예전에는 배열을 통째로 바꿔 영어 화면에서 필터 상태가 사라졌다).
 */
const KEYED_LIST = { tiers: { key: 'tier_id', keepBaseOnly: true }, sources: { key: 'id', keepBaseOnly: false } };

function mergeKeyedList(baseList, overlayList, key, keepBaseOnly) {
  const byKey = new Map();
  const order = [];
  for (const row of baseList) {
    if (!isPlainObject(row) || !row[key]) continue;
    byKey.set(row[key], row);
    if (keepBaseOnly) order.push(row[key]);
  }
  for (const row of overlayList) {
    if (!isPlainObject(row) || !row[key]) continue;
    if (byKey.has(row[key])) {
      byKey.set(row[key], mergeOverlay(byKey.get(row[key]), row));
    } else {
      byKey.set(row[key], row);
    }
    if (!order.includes(row[key])) order.push(row[key]);
  }
  return order.map((id) => byKey.get(id));
}

/**
 * 오버레이 병합 — 객체는 키 단위로 내려가고, 배열·원시값은 통째로 바꾼다.
 * 단 티어·출처처럼 키(tier_id·id)가 있는 객체 배열은 같은 키끼리 병합한다.
 * 티어의 `price_display` 는 원본 `price.display` 자리에 들어간다(가격 표기 영문화).
 */
export function mergeOverlay(base, overlay) {
  if (overlay === undefined || overlay === null) return base;
  if (Array.isArray(overlay)) return overlay.slice();
  if (!isPlainObject(overlay)) return overlay;
  const out = isPlainObject(base) ? { ...base } : {};
  for (const [key, value] of Object.entries(overlay)) {
    if (key === 'price_display') {
      out.price = { ...(isPlainObject(out.price) ? out.price : {}), display: value };
      continue;
    }
    const keyed = KEYED_LIST[key];
    if (keyed && Array.isArray(value) && Array.isArray(out[key])) {
      out[key] = mergeKeyedList(out[key], value, keyed.key, keyed.keepBaseOnly);
      continue;
    }
    out[key] = mergeOverlay(out[key], value);
  }
  return out;
}

/**
 * 영문 오버레이는 '번역 레이어'다 — 문장만 가져오고 판정 입력은 원본(한국어 데이터)에서 되돌린다.
 * 오버레이가 오래된 판정(status·evidence_grade·score)을 들고 있어도 KO/EN 결과가 갈리지 않는다.
 */
const TIER_JUDGMENT_KEYS = ['kind', 'verdict', 'recommended_path'];
const FILTER_JUDGMENT_KEYS = ['status', 'evidence_grade', 'impact', 'source_ids'];
const FLAG_JUDGMENT_KEYS = ['value', 'evidence_grade', 'source_ids', 'verification'];
const AXIS_JUDGMENT_KEYS = ['score', 'signal', 'signal_basis', 'evidence_grade', 'confidence', 'scale_adjustment', 'profile_id'];

function restoreJudgment(merged, base) {
  if (!isPlainObject(merged) || !isPlainObject(base)) return merged;
  if (base.maintenance_status) merged.maintenance_status = base.maintenance_status;
  if (isPlainObject(base.verdict)) {
    for (const key of ['overall', 'signals', 'hard_filter_blocked', 'tier_of_record']) {
      if (key in base.verdict) merged.verdict[key] = base.verdict[key];
    }
  }
  if (Array.isArray(merged.tiers) && Array.isArray(base.tiers)) {
    const baseTiers = new Map(base.tiers.map((tier) => [tier.tier_id, tier]));
    merged.tiers = merged.tiers.map((tier) => {
      const src = baseTiers.get(tier.tier_id);
      if (!src) return tier;
      const out = { ...tier };
      for (const key of TIER_JUDGMENT_KEYS) if (key in src) out[key] = src[key];
      // 가격은 금액·통화·기간만 원본에서 되돌리고, 표시 문구(display)는 영문 오버레이를 남긴다.
      if (isPlainObject(src.price)) {
        out.price = { ...(isPlainObject(out.price) ? out.price : {}) };
        for (const key of ['amount', 'currency', 'period']) if (key in src.price) out.price[key] = src.price[key];
      }
      if (isPlainObject(tier.hard_filters) && isPlainObject(src.hard_filters)) {
        const filters = { ...tier.hard_filters };
        for (const [key, row] of Object.entries(filters)) {
          const srcRow = src.hard_filters[key];
          if (!isPlainObject(srcRow)) continue;
          const next = { ...row };
          for (const jkey of FILTER_JUDGMENT_KEYS) if (jkey in srcRow) next[jkey] = srcRow[jkey];
          filters[key] = next;
        }
        out.hard_filters = filters;
      }
      if (isPlainObject(tier.axis_overrides) && isPlainObject(src.axis_overrides)) {
        const overrides = { ...tier.axis_overrides };
        for (const [key, row] of Object.entries(overrides)) {
          const srcRow = src.axis_overrides[key];
          if (!isPlainObject(srcRow)) continue;
          overrides[key] = { ...row, ...(typeof srcRow.score === 'number' ? { score: srcRow.score } : {}), ...(srcRow.signal ? { signal: srcRow.signal } : {}) };
        }
        out.axis_overrides = overrides;
      }
      return out;
    });
  }
  if (isPlainObject(merged.flags) && isPlainObject(base.flags)) {
    const flags = { ...merged.flags };
    for (const [key, row] of Object.entries(flags)) {
      const srcRow = base.flags[key];
      if (!isPlainObject(srcRow)) continue;
      const next = { ...row };
      for (const jkey of FLAG_JUDGMENT_KEYS) if (jkey in srcRow) next[jkey] = srcRow[jkey];
      flags[key] = next;
    }
    merged.flags = flags;
  }
  if (isPlainObject(merged.axes) && isPlainObject(base.axes)) {
    const axes = { ...merged.axes };
    for (const [key, row] of Object.entries(axes)) {
      const srcRow = base.axes[key];
      if (!isPlainObject(srcRow)) continue;
      const next = { ...row };
      for (const jkey of AXIS_JUDGMENT_KEYS) if (jkey in srcRow) next[jkey] = srcRow[jkey];
      axes[key] = next;
    }
    merged.axes = axes;
  }
  return merged;
}

/** en 청크의 항목 오버레이를 한 항목에 적용한다. */
export function localizeItem(item, overlays) {
  const overlay = overlays?.[item?.id];
  if (!overlay) return factsClean(item);
  return factsClean(restoreJudgment(mergeOverlay(item, overlay), item));
}

/** 카탈로그 라벨·설명을 영어 공통부(en/core.json)로 바꾼 사본을 만든다. */
export function localizeCatalog(catalog, core) {
  if (!core) return catalog;
  const copy = JSON.parse(JSON.stringify(catalog));
  for (const domain of copy.domains || []) {
    const t = core.domains?.[domain.id];
    if (t?.label) domain.label = t.label;
    if (t?.description) domain.description = t.description;
    if (t?.filter_labels) domain.filter_labels = { ...(domain.filter_labels || {}), ...t.filter_labels };
  }
  for (const category of copy.categories || []) {
    const t = core.categories?.[category.id];
    if (t?.label) category.label = t.label;
    if (t?.description) category.description = t.description;
  }
  for (const arena of copy.arenas || []) {
    const t = core.arenas?.[arena.id];
    if (t?.label) arena.label = t.label;
    if (t?.description) arena.description = t.description;
  }
  for (const [key, pack] of Object.entries(copy.filter_packs || {})) {
    const t = core.filter_packs?.[key];
    if (t?.label) pack.label = t.label;
    if (t?.description) pack.description = t.description;
  }
  if (copy.home?.gap_report && core.home?.gap_report) {
    if (core.home.gap_report.title) copy.home.gap_report.title = core.home.gap_report.title;
    if (core.home.gap_report.note) copy.home.gap_report.note = core.home.gap_report.note;
  }
  return copy;
}

/**
 * 경량 인덱스(검색·홈 리포트·목록 카드)의 표시 문자열을 영어 요약(en/index.json)으로 바꾼 사본.
 * 항목 요약에는 이름·한 줄·대표 티어 한 줄·장르·개발사만 있으므로 비교군 청크 없이도 그려진다.
 */
export function localizeIndex(index, catalog, en, contract = null) {
  if (!en || !index) return factsClean(index);
  const core = en.core || {};
  const light = en.index?.items || {};
  const SIGNAL_EN = { 좋음: 'good', 주의: 'caution', 나쁨: 'poor', 미확인: 'unconfirmed' };
  const AXES_EN = { user_rating: 'User Rating', objective: 'Objective Trust', ai_review: 'AI Review' };
  const filterKo = new Map(
    (contract?.hard_filters || []).map((def) => [def.label, core.filter_labels?.[def.key] || def.label]),
  );
  for (const domain of catalog?.domains || []) {
    for (const [key, ko] of Object.entries(domain.filter_labels || {})) {
      filterKo.set(ko, core.domains?.[domain.id]?.filter_labels?.[key] || core.filter_labels?.[key] || ko);
    }
  }
  const copy = JSON.parse(JSON.stringify(index));
  const names = new Map();
  for (const rec of copy.items || []) {
    const t = light[rec.id];
    if (!t) continue;
    if (t.name) {
      names.set(rec.id, t.name);
      rec.name = t.name;
    }
    if (t.one_liner) rec.one_liner = t.one_liner;
    rec.tagline = t.tiers?.[rec.tier_of_record] || t.tagline || rec.tagline;
    /* v4.07 — 장르 칩은 한국어 원본 태그로 견준다. 화면에 보이는 genres 만 영문으로 바꾸고,
       원본은 genresKo 에 남겨 영문 모드에서도 한국어 모드와 같은 칩이 걸리게 한다. */
    rec.genresKo = rec.genres || [];
    if (Array.isArray(t.genres)) rec.genres = t.genres;
    else rec.genres = (rec.genres || []).map((g) => core.genres?.[g] || g);
    if (t.developer) rec.developer = t.developer;
    for (const driver of rec.drivers || []) {
      if (filterKo.has(driver.label)) {
        driver.label = filterKo.get(driver.label);
        continue;
      }
      // v3.83 — 이유 칩은 '축 · 신호 단어' 형식이다(이모지·숫자 없음). 축 이름만 영문으로 옮긴다.
      const [axisKo, ...rest] = String(driver.label).split(' · ');
      if (rest.length) {
        const axisDef = (contract?.axes || []).find((def) => def.label === axisKo.trim());
        const axisName = axisDef ? AXES_EN[axisDef.key] : axisKo.trim();
        const signalEn = SIGNAL_EN[rest.join(' · ').trim()] || rest.join(' · ').trim();
        driver.label = `${axisName} · ${signalEn}`;
      }
    }
  }
  for (const [arenaId, stat] of Object.entries(copy.arena_stats || {})) {
    const t = core.arenas?.[arenaId];
    if (t?.label) stat.label = t.label;
    if (stat.top_item && names.has(stat.top_item.id)) stat.top_item.name = names.get(stat.top_item.id);
  }
  if (copy.gap_report && core.home?.gap_report?.title) copy.gap_report.title = core.home.gap_report.title;
  return factsClean(copy);
}

/* ------------------------------------------------------------------ 로더 */

/** 영어 공통부. 항목 요약(en/index.json 4MB)은 검색 인덱스와 함께 지연 로딩한다. */
async function loadEnglishCore() {
  return fetchJson(DATA_PATHS.enCore).catch(() => null);
}

/**
 * 첫 화면 로드 — 카탈로그·스키마·첫 화면 요약만 받는다.
 * search-index.json(10MB)·en/index.json(4MB)은 여기서 받지 않는다(loadSearchIndex 로 미룸).
 * 첫 화면이 그리는 것은 요약(index-summary.json) 안의 추천 타일·갭 리포트·등대 작품 레코드로 충분하다.
 */
export async function loadCore(lang = 'ko') {
  const wantsEn = lang === 'en';
  const [catalog, summary, schema, enCore, chips] = await Promise.all([
    fetchJson(DATA_PATHS.catalog),
    fetchJson(DATA_PATHS.summary),
    fetchJson(DATA_PATHS.schema),
    wantsEn ? loadEnglishCore() : Promise.resolve(null),
    fetchJson(DATA_PATHS.chips).catch(() => null),
  ]);
  const contract = schema?.['x-pharos']?.client;
  if (!contract) throw new Error('스키마에 x-pharos.client 계산 계약이 없습니다.');
  if (!Array.isArray(catalog?.arenas) || !catalog.arenas.length) {
    throw new Error('data/catalog.json 에 비교군 정의가 없습니다.');
  }
  if (!Array.isArray(summary?.records) || !summary?.counts) {
    throw new Error('data/index-summary.json 이 없거나 비어 있습니다(sync_web_data.py 로 생성).');
  }
  const cleanSummary = factsClean(summary);
  return {
    catalog: localizeCatalog(catalog, enCore),
    summary: cleanSummary,
    summaryMap: new Map(cleanSummary.records.map((rec) => [rec.id, rec])),
    /** 검색 인덱스 — 첫 화면에서는 null 이고, 검색·도감에 들어갈 때 loadSearchIndex 가 채운다. */
    index: null,
    schema,
    contract,
    chips,
    en: enCore ? { core: enCore, index: null } : null,
    raw: { catalog, summary },
  };
}

/**
 * 검색 인덱스 지연 로딩 — 검색창에 처음 닿을 때 한 번만 받고, 받는 중이면 같은 promise 를 돌려준다.
 * 영어 모드에서는 en/index.json(항목 요약)도 함께 받아 이름·한 줄을 영어로 바꾼다.
 */
let indexPromise = null;

/* v3.92 — 음악 사전 색인 연동.

   MusicBrainz(CC0)로 자동 수록한 음악 아카이브(20,128곡)는 search-index.json 에 넣지 않는다.
   data/music/archive/index.json(배열 레코드 150B/곡, 약 2.2MB)을 검색 인덱스에 합쳐
   검색·도감·장르 칩에서 같은 목록으로 보이게 한다.
   v4.56 — 이 파일은 2.2MB 라서 검색 인덱스와 함께 받지 않고 loadArchiveIndex 로 미룬다:
   음악 도감·전체 도감·검색(통합·도감)·보관함처럼 그 곡이 실제로 필요한 순간에만 받는다.
   상세 화면은 비교군 파일(data/music/archive/mb-*.json)을 그때 지연 로딩한다(기존 arenaStore). */
const ARCHIVE_CATEGORY = 'music-archive';

function mergeArchiveIndex(index, archive) {
  const rows = archive?.items;
  if (!index || !Array.isArray(rows) || !rows.length) return 0;
  const items = index.items || (index.items = []);
  const known = new Set(items.map((rec) => rec.id));
  let added = 0;
  for (const row of rows) {
    const [id, name, artist, arena, year, genres, cover, length] = row || [];
    if (!id || known.has(id)) continue;
    known.add(id);
    items.push({
      id,
      name,
      domain: 'music',
      category: ARCHIVE_CATEGORY,
      arenas: [arena],
      developer: artist || '',
      genres: Array.isArray(genres) ? genres : [],
      one_liner: '',
      tagline: '',
      // 미검수(auto_fact) — 등급도 판정도 붙이지 않는다. 값은 인덱스 규격과 호환되도록만 둔다.
      verdict: 'conditional',
      stored_verdict: 'conditional',
      tier_of_record: 'listen',
      score: null,
      maintenance_status: 'feature_complete',
      review_tier: 'auto_fact',
      evidence_grade: 'C',
      user_rating: null,
      year: year ?? null,
      cover: cover ? 1 : 0,
      length: length ?? null,
      archive: 1,
    });
    added += 1;
  }
  if (added) {
    items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (index.counts) index.counts.items = items.length;
  }
  return added;
}

export function loadSearchIndex(core) {
  if (core?.index) return Promise.resolve(core.index);
  if (indexPromise) return indexPromise;
  indexPromise = Promise.all([
    fetchJson(DATA_PATHS.searchIndex),
    core?.en?.core ? fetchJson(DATA_PATHS.enIndex).catch(() => null) : Promise.resolve(null),
  ])
    .then(([index, enIndex]) => {
      const en = core?.en?.core ? { core: core.en.core, index: enIndex } : null;
      const localized = localizeIndex(index, core.raw.catalog, en, core.contract);
      if (core) {
        core.index = localized;
        if (en) core.en = { ...core.en, index: enIndex };
      }
      return localized;
    })
    .catch((err) => {
      indexPromise = null; // 실패하면 다음 시도에서 다시 받는다.
      throw err;
    });
  return indexPromise;
}

/**
 * v4.56 — 음악 아카이브 색인 지연 로딩. 검색 인덱스(main)가 먼저 있어야 합칠 수 있다.
 * 한 번 합치면 core.archiveLoaded=true 로 표시해 다시 받지 않는다.
 */
let archivePromise = null;

export function loadArchiveIndex(core) {
  if (!core) return Promise.resolve(0);
  if (core.archiveLoaded) return Promise.resolve(core.archiveCount || 0);
  if (!core.index) return Promise.reject(new Error('search index not loaded'));
  if (archivePromise) return archivePromise;
  archivePromise = fetchJson(DATA_PATHS.archiveIndex)
    .then((archive) => {
      const added = mergeArchiveIndex(core.index, archive);
      core.archiveLoaded = true;
      core.archiveCount = added;
      return added;
    })
    .catch((err) => {
      archivePromise = null;
      throw err;
    });
  return archivePromise;
}

/** 비교군 파일 경로 — data_file 은 catalog.json 이 있는 폴더(data/) 기준 상대경로다. */
export function arenaPath(catalog, arenaId) {
  const arena = (catalog?.arenas || []).find((row) => row.id === arenaId);
  if (!arena) return null;
  return `./data/${arena.data_file}`;
}

/** 비교군 영문 청크 경로 — 원본 비교군 파일과 같은 경로를 data/en/ 아래에 둔다. */
export function arenaEnPath(catalog, arenaId) {
  const arena = (catalog?.arenas || []).find((row) => row.id === arenaId);
  if (!arena) return null;
  return `./data/en/${arena.data_file}`;
}

/** 카탈로그 조회 도우미 (도메인·대분류·비교군 라벨). */
export function createCatalogView(catalog) {
  const domains = new Map((catalog?.domains || []).map((d) => [d.id, d]));
  const categories = new Map((catalog?.categories || []).map((c) => [c.id, c]));
  const arenas = new Map((catalog?.arenas || []).map((a) => [a.id, a]));
  return {
    catalog,
    domains,
    categories,
    arenas,
    domain: (id) => domains.get(id) || null,
    category: (id) => categories.get(id) || null,
    arena: (id) => arenas.get(id) || null,
    domainLabel: (id) => domains.get(id)?.label || id,
    categoryLabel: (id) => categories.get(id)?.label || id,
    arenaLabel: (id) => arenas.get(id)?.label || id,
    arenasOf: (domainId, categoryId) =>
      (catalog?.arenas || []).filter(
        (a) => (!domainId || a.domain === domainId) && (!categoryId || a.category === categoryId),
      ),
    categoriesOf: (domainId) => (catalog?.categories || []).filter((c) => c.domain === domainId),
    filterPack: (packId) => (catalog?.filter_packs || {})[packId] || null,
  };
}

/**
 * 비교군 데이터 지연 로딩 + 캐시.
 * 홈·검색은 경량 인덱스만 쓰고, 목록·상세·비교는 이 스토어로 필요한 파일만 읽는다.
 * 영어 모드에서는 비교군 파일과 그 영문 청크를 나란히 받아 항목마다 오버레이를 합친다
 * (영문 청크가 없거나 실패하면 한국어 항목 그대로 — 화면이 비지 않는다).
 */
export function createArenaStore(catalog, en = null) {
  const cache = new Map();
  const pending = new Map();
  async function load(arenaId) {
    if (cache.has(arenaId)) return cache.get(arenaId);
    if (pending.has(arenaId)) return pending.get(arenaId);
    const url = arenaPath(catalog, arenaId);
    if (!url) throw new Error(`알 수 없는 비교군: ${arenaId}`);
    const enUrl = en ? arenaEnPath(catalog, arenaId) : null;
    const task = Promise.all([
      fetchJson(url),
      enUrl ? fetchJson(enUrl).catch(() => null) : Promise.resolve(null),
    ])
      .then(([items, chunk]) => {
        const overlays = chunk?.items || null;
        const list = (Array.isArray(items) ? items : [items]).map((item) => localizeItem(item, overlays));
        cache.set(arenaId, list);
        pending.delete(arenaId);
        return list;
      })
      .catch((err) => {
        pending.delete(arenaId);
        throw err;
      });
    pending.set(arenaId, task);
    return task;
  }
  return {
    loaded: (arenaId) => cache.has(arenaId),
    get: (arenaId) => cache.get(arenaId) || null,
    load,
    async loadMany(arenaIds) {
      const unique = [...new Set(arenaIds.filter(Boolean))];
      const lists = await Promise.all(unique.map((id) => load(id)));
      return lists.flat();
    },
  };
}

/**
 * 검색 — 질의를 '낱말'과 '조건'으로 나눠 해석한다.
 *
 * 이전(v3.51)은 토큰마다 가산점을 단순 합산하고 설명문 1점만 맞아도 목록에 넣었다.
 * 그래서 '완결된 명작 애니'에 '애니 홀'(영화)이, '광고 없는 메모앱'에 브라우저가 섞였다.
 * v3.52 는 세 가지를 지킨다.
 *
 *   1) AND — 뜻 있는 낱말은 이름·별칭·키워드·장르·비교군/대분류 라벨에 모두 걸려야 통과한다.
 *      설명문(one_liner) 부분 일치는 순위에만 1점을 더하고 통과 조건이 되지 않는다.
 *   2) 분야·용도·조건 — '애니'는 분야(anime), '메모앱'은 비교군(pkm-notes),
 *      '광고 없는'·'완결된'·'무료'는 항목 상태(ads_block 없음·completed·free)로 해석한다.
 *   3) 의도 — 'X 대신/같은'은 기준작을 먼저 찾아 빼고, 같은 비교군 안에서
 *      장르·태그·핵심 용도가 겹치는 순서(대체 적합도)로 늘어놓는다.
 */

/** 검색에서 빼는 말 — 질문·연결어·요청 말투. 뜻이 없는 말이 결과를 흔들지 않게 한다. */
const KO_STOPWORDS = new Set([
  '대신', '말고', '말구', '대체', '비슷한', '비슷', '같은', '근데', '그리고', '혹시',
  '뭐', '뭘', '무엇', '뭔가', '어떤', '어디', '누가', '언제', '어떻게',
  '추천', '추천해', '알려줘', '알려주세요', '보여줘', '찾아줘', '해줘', '해주세요',
  '좀', '그', '저', '이', '좋아', '좋은', '좋은데', '쓸', '쓰는', '써', '쓰지', '쓸만한',
  '있어', '있나', '있는', '없어', '없는', '인가', '일까', '할까', '싶어', '싶다', '같아',
  '정도', '더', '제일', '최고', '베스트', '지금', '요즘', '나', '내', '난', '나는', '내가',
]);

const EN_STOPWORDS = new Set([
  'a', 'an', 'the', 'what', 'which', 'who', 'whom', 'do', 'does', 'did', 'i', 'im', 'me', 'my',
  'is', 'are', 'was', 'be', 'best', 'good', 'better', 'should', 'shall', 'can', 'could', 'would',
  'use', 'using', 'used', 'instead', 'of', 'for', 'to', 'in', 'on', 'at', 'with', 'without',
  'like', 'similar', 'alternative', 'alternatives', 'replace', 'replacement', 'something',
  'anything', 'app', 'apps', 'tool', 'tools', 'please', 'recommend', 'recommendation',
  'recommendations', 'vs', 'versus', 'and', 'or', 'but', 'you', 'your', 'it', 'that', 'this',
  'so', 'if', 'any', 'some', 'need', 'want', 'looking', 'get',
]);

/**
 * 분야 낱말 — 질의가 분야를 밝히면 그 분야로 좁힌다('애니' → anime).
 * 이름에 같은 글자가 든 작품('애니 홀')은 searchRecords 의 '정확한 이름 일치' 예외가 먼저 살린다.
 */
const DOMAIN_WORDS = new Map([
  ['앱', 'app'], ['어플', 'app'], ['애플리케이션', 'app'], ['프로그램', 'app'], ['소프트웨어', 'app'],
  ['app', 'app'], ['apps', 'app'], ['software', 'app'],
  ['게임', 'game'], ['게임들', 'game'], ['갓겜', 'game'], ['game', 'game'], ['games', 'game'],
  ['영화', 'movie'], ['영화들', 'movie'], ['movie', 'movie'], ['movies', 'movie'], ['film', 'movie'], ['films', 'movie'],
  ['애니', 'anime'], ['애니메이션', 'anime'], ['anime', 'anime'],
  ['만화', 'manga'], ['만화책', 'manga'], ['웹툰', 'manga'], ['manga', 'manga'], ['comic', 'manga'], ['comics', 'manga'],
  ['ai', 'ai'], ['인공지능', 'ai'],
]);

/**
 * 용도 낱말 — 그 용도의 비교군으로 좁힌다('메모앱' → 노트·지식관리).
 * 비교군 id 는 data/catalog.json 의 실제 id 다(없는 id 를 적으면 그 낱말이 아무것도 좁히지 못한다).
 */
const USE_ARENAS = new Map([
  ['메모', ['pkm-notes']], ['메모장', ['pkm-notes']], ['노트', ['pkm-notes']], ['필기', ['pkm-notes', 'translation-study-notes']],
  ['지식관리', ['pkm-notes']], ['위키', ['pkm-notes']],
  ['note', ['pkm-notes']], ['notes', ['pkm-notes']], ['memo', ['pkm-notes']], ['pkm', ['pkm-notes']],
  ['할일', ['task-managers']], ['투두', ['task-managers']], ['todo', ['task-managers']], ['task', ['task-managers']], ['tasks', ['task-managers']],
  ['일정', ['task-managers', 'calendar-apps']], ['캘린더', ['calendar-apps']], ['달력', ['calendar-apps']], ['calendar', ['calendar-apps']],
  ['비밀번호', ['password-managers']], ['암호', ['password-managers']], ['password', ['password-managers']],
  ['브라우저', ['web-browsers']], ['browser', ['web-browsers']],
  ['메일', ['email-clients']], ['이메일', ['email-clients']], ['mail', ['email-clients']], ['email', ['email-clients']],
  ['클라우드', ['cloud-storage']], ['드라이브', ['cloud-storage']], ['cloud', ['cloud-storage']],
  ['vpn', ['vpn']],
  ['pdf', ['pdf-tools']],
  ['이미지편집', ['image-editors']], ['영상편집', ['video-editing']],
  ['메신저', ['messaging-team']], ['채팅', ['messaging-team']], ['협업', ['messaging-team']],
  ['가계부', ['finance-budget-crypto']], ['지도', ['maps-navigation-travel']], ['내비', ['maps-navigation-travel']],
  ['헬스', ['health-fitness']], ['운동', ['health-fitness']], ['러닝', ['health-fitness']],
  ['터미널', ['dev-terminals-git']], ['슈터', ['fps-shooters']], ['fps', ['fps-shooters']],
  ['메트로배니아', ['metroidvania-platformer']], ['로그라이크', ['action-roguelike', 'roguelike-deckbuilder']],
  ['소울라이크', ['soulslike']], ['jrpg', ['anime-jrpg']], ['mmorpg', ['mmorpg']],
  // v4.09 — 플랫폼 접두를 뗀 새 비교군도 낱말로 찾히게 한다.
  ['가챠', ['gacha-collect-rpg']], ['수집형', ['gacha-collect-rpg']], ['방치형', ['idle-clicker']],
  ['클리커', ['idle-clicker']], ['러너', ['casual-arcade-runner']], ['타워디펜스', ['tower-defense']],
  ['디펜스', ['tower-defense']], ['매치3', ['match3-casual-puzzle']], ['moba', ['moba-arena']],
  ['트럭', ['driving-sim']], ['운송', ['driving-sim']], ['4x', ['base-building-strategy']],
  ['웹툰앱', ['reading-comics-webtoon']], ['전자책', ['reading-ebooks-news']], ['스트리밍', ['streaming-video']],
]);

/**
 * 조건 낱말 — 낱말이 아니라 항목의 '상태'를 요구한다.
 * 여러 낱말로 흩어지므로(광고·없는) 토큰으로 나누기 전에 원문에서 먼저 찾아 없앤다.
 */
const CONDITION_PATTERNS = [
  { key: 'adsFree', re: /(광고\s*(?:가|를|는)?\s*없(?:는|이|게|음|고)?|광고\s*제거|무광고|no[-\s]?ads?|ad[-\s]?free|without\s+ads)/gi },
  { key: 'complete', re: /(완결|끝까지\s*나온|완결판|completed|finished)/gi },
  { key: 'free', re: /(무료|공짜|free)/gi, word: true },
  { key: 'quality', re: /(명작|걸작|갓겜|masterpieces?|masterworks?)/gi },
];

/** 의도 — 대안('대신')·유사('같은') 질의. 기준작을 먼저 찾아 결과에서 뺀다. */
const ALT_INTENT = /(대신|말고|말구|대체|대안|비슷한|비슷|같은|instead\s+of|alternatives?\s+to|similar\s+to|something\s+like|anything\s+like)/gi;

/** 한국어 조사·어미 — 붙어 있는 말에서 떼어 본다(에버노트가·노션은·포토샵을…). */
const KO_SUFFIXES = [
  '에서는', '에서도', '으로는', '이라는', '이라는', '라고', '에서', '에게', '부터', '까지',
  '보다', '처럼', '이랑', '하고', '으로', '라도', '이나', '거나', '지만', '는데', '은', '는',
  '이', '가', '을', '를', '의', '에', '로', '와', '과', '도', '만', '랑', '야', '요',
];

/** 완결작 — 이미 끝난 작품(완결 태그)이거나 더 나올 콘텐츠가 없는 단계(feature_complete). */
function isCompleteRecord(rec) {
  return (rec.taste_tags || []).includes('completed') || rec.maintenance_status === 'feature_complete';
}

function stripKo(token) {
  for (const suffix of KO_SUFFIXES) {
    if (token.length > suffix.length + 1 && token.endsWith(suffix)) return token.slice(0, -suffix.length);
  }
  return token;
}

/**
 * 토큰의 표기 변형 — 원형을 먼저, 조사를 떼어 낸 형태를 그다음(노션은 → 노션은·노션).
 * 원형이 정확히 맞는 쪽이 이기도록 원형에 가산점을 준다(세키로가 세키로 시작하는 다른 이름에 밀리지 않게).
 */
function tokenVariants(token) {
  const stem = stripKo(token);
  return stem !== token && stem.length >= 2 ? [token, stem] : [token];
}

/** 항목의 검색 문자열 — 한 번만 만들어 캐시한다(키 입력마다 14,920건을 다시 join 하지 않게). */
const hayCache = new WeakMap();
function recHay(rec) {
  let hay = hayCache.get(rec);
  if (hay) return hay;
  hay = [
    rec.name,
    ...(rec.aliases || []),
    ...(rec.keywords || []),
    ...(rec.genres || []),
    ...(rec.taste_tags || []),
    rec.one_liner,
    rec.tagline,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  hayCache.set(rec, hay);
  return hay;
}

/**
 * 항목 1건에 대한 토큰 일치 점수.
 * 이름·별칭·키워드·장르가 설명문보다 훨씬 세게 친다. 설명문은 순위용 1점뿐이고 통과 조건이 아니다.
 */
function tokenScore(rec, token, view) {
  const name = String(rec.name || '').toLowerCase();
  const aliases = (rec.aliases || []).map((alias) => String(alias).toLowerCase());
  const keywords = (rec.keywords || []).map((word) => String(word).toLowerCase());
  const genres = (rec.genres || []).map((genre) => String(genre).toLowerCase());
  const compactName = name.replace(/\s+/g, '');
  const compactAliases = aliases.map((alias) => alias.replace(/\s+/g, ''));
  const compactKeywords = keywords.map((word) => word.replace(/\s+/g, ''));
  const compactToken = token.replace(/\s+/g, '');
  const arenaText = (rec.arenas || []).map((id) => view.arenaLabel(id)).join(' ').toLowerCase();
  const categoryText = `${view.categoryLabel(rec.category)} ${view.domainLabel(rec.domain)}`.toLowerCase();
  const developer = String(rec.developer || '').toLowerCase();
  const oneLiner = String(rec.one_liner || '').toLowerCase();
  if (name === token) return { score: 60, reason: 'name' };
  if (name.startsWith(token)) return { score: 30, reason: 'name' };
  if (name.includes(token)) return { score: 22, reason: 'name' };
  if (aliases.some((alias) => alias === token)) return { score: 40, reason: 'alias' };
  if (aliases.some((alias) => alias.includes(token))) return { score: 18, reason: 'alias' };
  if (keywords.some((word) => word === token)) return { score: 16, reason: 'keyword' };
  if (keywords.some((word) => word.includes(token))) return { score: 10, reason: 'keyword' };
  // 붙여 쓴 표기 — '다크소울' ↔ '다크 소울 3', 'eldenring' ↔ 'Elden Ring'.
  if (compactToken.length >= 3 && compactName.includes(compactToken)) return { score: 20, reason: 'name' };
  if (compactToken.length >= 3 && compactAliases.some((alias) => alias.includes(compactToken))) {
    return { score: 16, reason: 'alias' };
  }
  if (compactToken.length >= 3 && compactKeywords.some((word) => word.includes(compactToken))) {
    return { score: 8, reason: 'keyword' };
  }
  // 장르 — '메트로배니아'·'로그라이크'·'JRPG' 처럼 값을 매기는 축이 아니라 작품의 성격인 말.
  if (genres.some((genre) => genre === token)) return { score: 14, reason: 'genre' };
  if (genres.some((genre) => genre.includes(token) || token.includes(genre))) return { score: 9, reason: 'genre' };
  if (arenaText.includes(token)) return { score: 7, reason: 'arena' };
  if (developer.includes(token)) return { score: 6, reason: 'developer' };
  if (categoryText.includes(token)) return { score: 4, reason: 'category' };
  if (oneLiner.includes(token)) return { score: 1, reason: 'description' };
  return { score: 0, reason: null };
}

/** 토큰 1개에 대한 최고 점수 — 원형 일치가 조사를 뗀 형태보다 세다. */
function bestTokenHit(rec, token, view) {
  const variants = tokenVariants(token);
  let best = { score: 0, reason: null };
  variants.forEach((variant, index) => {
    const hit = tokenScore(rec, variant, view);
    const adjusted = hit.score > 0 ? hit.score - index * 3 : 0;
    if (adjusted > best.score) best = { score: adjusted, reason: hit.reason };
  });
  return best;
}

/** 통과 조건 — 낱말(AND)과 별개로 분야·비교군·상태를 본다. */
function passesConstraints(rec, spec) {
  if (spec.domains.size && !spec.domains.has(rec.domain)) return false;
  if (spec.arenas.size && !(rec.arenas || []).some((id) => spec.arenas.has(id))) return false;
  if (spec.conditions.has('adsFree') && rec.ads_block) return false;
  if (spec.conditions.has('complete') && !isCompleteRecord(rec)) return false;
  if (spec.conditions.has('free') && !rec.free) return false;
  return true;
}

const lowerList = (list) => new Set((list || []).map((value) => String(value).toLowerCase()));

/**
 * 기준작 찾기 — 모든 낱말이 함께 걸리는 항목 중 가장 정확한 것.
 * '할로우 나이트'처럼 낱말이 둘이면 두 낱말을 모두 품은 항목만 후보가 된다(한 낱말만 맞는 쪽이 이기지 않게).
 */
function findSubject(index, tokens) {
  if (!tokens.length) return null;
  let best = 0;
  let subject = null;
  for (const rec of index?.items || []) {
    const name = String(rec.name || '').toLowerCase();
    const aliases = (rec.aliases || []).map((alias) => String(alias).toLowerCase());
    const keywords = (rec.keywords || []).map((word) => String(word).toLowerCase());
    let total = 0;
    let covered = 0;
    for (const token of tokens) {
      let hit = 0;
      for (const variant of tokenVariants(token)) {
        let value = 0;
        if (name === variant) value = 3;
        else if (aliases.includes(variant) || keywords.includes(variant)) value = 2.6;
        else if (name.startsWith(variant)) value = 2.2;
        else if (name.includes(variant)) value = 1.6;
        else if (aliases.some((alias) => alias.includes(variant))) value = 1.2;
        if (value > hit) hit = value;
      }
      if (hit > 0) {
        covered += 1;
        total += hit;
      }
    }
    if (covered === tokens.length && total > best) {
      best = total;
      subject = rec;
    }
  }
  if (!subject) return null;
  return subject;
}

/** 질의 1건 해석 결과를 한 번만 계산한다(홈 검색은 한 입력에 두 번 부른다). */
let parseCache = { key: null, spec: null };

/**
 * 질의 해석 — 조건(광고·완결·무료)·분야·용도·의도 낱말을 떼어 내고 남은 낱말을 돌려준다.
 * 남은 낱말이 없어도 조건만으로 결과를 낼 수 있다('광고 없는 메모앱').
 */
function parseQuery(query, index, view) {
  const key = `${query}::${view?.catalog?.schema_version || ''}::${index ? index.content_hash : 'noindex'}`;
  if (parseCache.key === key) return parseCache.spec;
  const cleaned = String(query || '')
    .toLowerCase()
    .replace(/[?!.,"'“”‘’()[\]{}:;·…~<>]/g, ' ');
  let text = cleaned;
  const conditions = new Set();
  for (const rule of CONDITION_PATTERNS) {
    const re = new RegExp(rule.re.source, 'gi');
    if (!re.test(text)) continue;
    conditions.add(rule.key);
    text = text.replace(new RegExp(rule.re.source, 'gi'), ' ');
  }
  const wantsAlt = new RegExp(ALT_INTENT.source, 'i').test(text);
  text = text.replace(new RegExp(ALT_INTENT.source, 'gi'), ' ');

  const domains = new Set();
  const arenas = new Set();
  const focus = new Set();
  let tokens = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (KO_STOPWORDS.has(word) || EN_STOPWORDS.has(word)) continue;
    const domain = DOMAIN_WORDS.get(word);
    if (domain) {
      domains.add(domain);
      continue;
    }
    const stemmed = stripKo(word);
    const use =
      USE_ARENAS.get(word) || USE_ARENAS.get(stemmed) || (word.endsWith('앱') ? USE_ARENAS.get(word.slice(0, -1)) : null);
    if (use) {
      use.forEach((id) => arenas.add(id));
      focus.add(stemmed);
      use.forEach((id) => {
        for (const part of String(view.arenaLabel(id) || '').split(/[·,/()\s]+/)) {
          if (part.length >= 2) focus.add(part.toLowerCase());
        }
      });
      continue;
    }
    if (KO_STOPWORDS.has(stemmed) || EN_STOPWORDS.has(stemmed)) continue;
    if (stemmed.length < 2) continue;
    if (!tokens.some((token) => tokenVariants(token).includes(word) || tokenVariants(word).includes(token))) {
      tokens.push(word);
    }
  }

  let intent = null;
  if (wantsAlt) {
    const subject = findSubject(index, tokens);
    if (subject) {
      // 기준작을 가리키던 낱말은 결과에서 뺀다 — 남은 낱말은 실제로 다른 작품을 찾는 말이다.
      tokens = tokens.filter((token) => bestTokenHit(subject, token, view).score === 0);
      const subjectArenas = subject.arenas || [];
      intent = {
        mode: 'alternatives',
        subject,
        arenas: subjectArenas,
        arenaLabels: subjectArenas.map((id) => view.arenaLabel(id)),
        tokens,
      };
    }
  }
  const spec = { tokens, domains, arenas, conditions, focus: [...focus], intent };
  parseCache = { key, spec };
  return spec;
}

/** 비교군 라벨의 핵심 용도 낱말('노트·지식관리' → 노트·지식관리) — 지나치게 넓은 말은 뺀다. */
const GENERIC_USE_WORDS = new Set(['관리', '서비스', '도구', '앱', '기타', '작품', '시뮬', '어드벤처', '생산성']);

function coreUseWords(subject, view) {
  const words = new Set();
  for (const id of subject.arenas || []) {
    for (const part of String(view.arenaLabel(id) || '').split(/[·,/()\s]+/)) {
      const word = part.trim().toLowerCase();
      if (word.length >= 2 && !GENERIC_USE_WORDS.has(word)) words.add(word);
    }
  }
  return [...words];
}

/**
 * 대체 적합도 — 같은 비교군 안에서 '이걸 대신 쓸 수 있는가'를 장르·태그·핵심 용도로 잰다.
 * 단순 총점(품질)만 보면 기분 일기 앱(데일리오)이 노션보다 위로 올라온다.
 */
function substitutability(subject, rec, view) {
  let score = 45; // 같은 비교군(호출 전에 확인) — 기본
  const subjectGenres = lowerList(subject.genres);
  const recGenres = lowerList(rec.genres);
  let genreHits = 0;
  for (const genre of subjectGenres) if (recGenres.has(genre)) genreHits += 1;
  score += Math.min(36, genreHits * 18);
  const subjectTags = new Set(subject.taste_tags || []);
  let tagHits = 0;
  for (const tag of rec.taste_tags || []) if (subjectTags.has(tag)) tagHits += 1;
  score += Math.min(18, tagHits * 6);
  const subjectKeywords = lowerList(subject.keywords);
  let keywordHits = 0;
  for (const word of lowerList(rec.keywords)) if (subjectKeywords.has(word)) keywordHits += 1;
  score += Math.min(8, keywordHits * 4);
  // 핵심 용도 — 비교군의 용도 낱말('노트'·'지식관리')이 후보의 이름·설명·키워드에 있는가.
  // '생산성'처럼 넓은 말은 빼야 기분 일기 앱이 노트 앱과 같은 점수를 받지 않는다.
  const hay = recHay(rec);
  let coreHits = 0;
  for (const word of coreUseWords(subject, view)) if (hay.includes(word)) coreHits += 1;
  score += Math.min(20, coreHits * 10);
  score += rec.verdict === 'recommend' ? 8 : rec.verdict === 'conditional' ? 3 : -12;
  score += (rec.score ?? 50) / 12;
  return score;
}

/**
 * 통합 검색 — 경량 인덱스만 읽으므로 비교군 파일을 내려받지 않고 결과를 낸다.
 * 낱말은 AND(모두 걸려야 통과), 설명문 일치는 순위에만 반영한다.
 */
export function searchRecords(index, catalogView, query, options = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const spec = parseQuery(query, index, catalogView);
  const intent = options.intent === false ? null : spec.intent;
  const tokens = spec.tokens;
  const rows = [];
  const verdictRank = { recommend: 0, conditional: 1, avoid: 2 };
  const compactQ = q.replace(/\s+/g, '');
  const verdictBonus = (rec) => (rec.verdict === 'recommend' ? 8 : rec.verdict === 'conditional' ? 3 : -12);

  // 정확한 이름 일치('애니 홀') — 분야·조건 해석보다 먼저 살린다.
  let exact = null;
  if (compactQ.length >= 2 && !intent) {
    exact =
      (index?.items || []).find((rec) => String(rec.name || '').toLowerCase().replace(/\s+/g, '') === compactQ) || null;
  }

  for (const rec of index?.items || []) {
    if (exact && rec.id === exact.id) continue;
    if (!passesConstraints(rec, spec)) continue;
    let score = 0;
    let bestReason = null;

    if (intent) {
      const subject = intent.subject;
      if (rec.id === subject.id) continue;
      const sharesArena = (rec.arenas || []).some((id) => intent.arenas.includes(id));
      if (!sharesArena) continue;
      let matched = 0;
      for (const token of tokens) {
        const hit = bestTokenHit(rec, token, catalogView);
        if (hit.score > 0 && hit.reason !== 'description') matched += 1;
      }
      if (tokens.length && matched < tokens.length) continue;
      score = substitutability(subject, rec, catalogView);
      bestReason = 'alternative';
    } else {
      // 여러 단어 질의('elden ring')가 한 단어만 맞은 항목('Ring')에 밀리지 않게 이름·별칭 전체 일치를 크게 본다.
      // '다크 소울 3'은 별칭이 정확히 같은 Dark Souls III 가 DARK SOULS: REMASTERED 보다 앞선다.
      const compactName = String(rec.name || '').toLowerCase().replace(/\s+/g, '');
      const compactAliases = (rec.aliases || []).map((alias) => String(alias).toLowerCase().replace(/\s+/g, ''));
      if (compactQ.length >= 3 && compactName === compactQ) score += 60;
      else if (compactQ.length >= 3 && compactAliases.some((alias) => alias === compactQ)) score += 55;
      else if (compactQ.length >= 4 && compactName.includes(compactQ)) score += 26;
      else if (compactQ.length >= 4 && compactAliases.some((alias) => alias.includes(compactQ))) score += 24;
      let matched = 0;
      for (const token of tokens) {
        const hit = bestTokenHit(rec, token, catalogView);
        if (hit.score > 0 && hit.reason !== 'description') {
          matched += 1;
          score += hit.score;
          if (!bestReason) bestReason = hit.reason;
        }
      }
      if (tokens.length && matched < tokens.length) continue; // AND — 핵심 낱말이 모두 걸려야 통과
      if (tokens.length > 1 && matched === tokens.length) score += 30;
      // 조건·분야만 있는 질의도 품질·판정 순으로 늘어놓는다.
      score += verdictBonus(rec) + (rec.score ?? 50) / 12;
      // 용도 낱말('메모')·비교군 라벨('노트·지식관리')이 항목 안에 있으면 앞세운다.
      if (spec.focus.length) {
        const hay = recHay(rec);
        for (const word of spec.focus) if (word.length >= 2 && hay.includes(word)) score += 6;
      }
      if (!bestReason) bestReason = 'condition';
    }
    rows.push({
      record: rec,
      score,
      reason: bestReason,
      arenaLabels: (rec.arenas || []).map((id) => catalogView.arenaLabel(id)),
      intent: Boolean(intent),
      sharesArena: Boolean(intent),
    });
  }

  if (exact) {
    rows.unshift({
      record: exact,
      score: 1000,
      reason: 'name',
      arenaLabels: (exact.arenas || []).map((id) => catalogView.arenaLabel(id)),
      intent: false,
      sharesArena: false,
    });
  }

  // '명작' — 품질 하한을 둔다(결과가 너무 적으면 그대로 둔다).
  let out = rows;
  if (spec.conditions.has('quality') && !intent) {
    const strong = rows.filter((row) => (row.record.score ?? 0) >= 80);
    if (strong.length >= 3) out = strong;
  }

  return out.sort(
    (a, b) =>
      b.score - a.score ||
      (verdictRank[a.record.verdict] ?? 9) - (verdictRank[b.record.verdict] ?? 9) ||
      (b.record.score ?? -1) - (a.record.score ?? -1),
  );
}

/** '에버노트 대신' 같은 대안 질의의 기준작·비교군 — 화면 머리말이 쓴다. */
export function searchIntent(index, catalogView, query) {
  const spec = parseQuery(query, index, catalogView);
  return spec.intent;
}

/** 질의를 검색어 토큰으로 — 문장부호를 없애고, 뜻없는 말을 빼고, 조사를 떼어 본다. */
export function searchTokens(query) {
  const raw = String(query || '').toLowerCase().replace(/[?!.,"'“”‘’()[\]{}:;·…~<>]/g, ' ');
  const out = [];
  for (const word of raw.split(/\s+/).filter(Boolean)) {
    if (KO_STOPWORDS.has(word) || EN_STOPWORDS.has(word)) continue;
    const base = stripKo(word);
    if (KO_STOPWORDS.has(base) || EN_STOPWORDS.has(base)) continue;
    if (base.length < 2) continue;
    if (!out.some((token) => tokenVariants(token).includes(word) || tokenVariants(word).includes(token))) out.push(word);
  }
  return out;
}
