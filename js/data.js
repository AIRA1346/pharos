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

export const DATA_PATHS = {
  catalog: './data/catalog.json',
  searchIndex: './data/search-index.json',
  schema: './schema/item.schema.json',
  enCore: './data/en/core.json',
  enIndex: './data/en/index.json',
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
  if (!overlay) return item;
  return restoreJudgment(mergeOverlay(item, overlay), item);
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
  if (!en || !index) return index;
  const core = en.core || {};
  const light = en.index?.items || {};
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
    if (Array.isArray(t.genres)) rec.genres = t.genres;
    else rec.genres = (rec.genres || []).map((g) => core.genres?.[g] || g);
    if (t.developer) rec.developer = t.developer;
    for (const driver of rec.drivers || []) {
      if (filterKo.has(driver.label)) {
        driver.label = filterKo.get(driver.label);
        continue;
      }
      const mark = driver.label.match(/([🟢🟡🔴⚪])\s*(.*)$/);
      if (mark) {
        const axisKo = driver.label.slice(0, mark.index).trim();
        const axisDef = (contract?.axes || []).find((def) => def.label === axisKo);
        const axisName = axisDef ? AXES_EN[axisDef.key] : axisKo;
        driver.label = `${axisName} ${mark[1]} ${mark[2]}`.trim();
      }
    }
  }
  for (const [arenaId, stat] of Object.entries(copy.arena_stats || {})) {
    const t = core.arenas?.[arenaId];
    if (t?.label) stat.label = t.label;
    if (stat.top_item && names.has(stat.top_item.id)) stat.top_item.name = names.get(stat.top_item.id);
  }
  if (copy.gap_report && core.home?.gap_report?.title) copy.gap_report.title = core.home.gap_report.title;
  return copy;
}

/* ------------------------------------------------------------------ 로더 */

/** 영어 공통부 + 항목 요약. 한쪽이 없어도 나머지로 최대한 그린다(조용한 한국어 폴백). */
async function loadEnglish() {
  const [core, index] = await Promise.all([
    fetchJson(DATA_PATHS.enCore).catch(() => null),
    fetchJson(DATA_PATHS.enIndex).catch(() => null),
  ]);
  if (!core) return null;
  return { core, index };
}

export async function loadCore(lang = 'ko') {
  const wantsEn = lang === 'en';
  const [catalog, index, schema, en] = await Promise.all([
    fetchJson(DATA_PATHS.catalog),
    fetchJson(DATA_PATHS.searchIndex),
    fetchJson(DATA_PATHS.schema),
    wantsEn ? loadEnglish() : Promise.resolve(null),
  ]);
  const contract = schema?.['x-pharos']?.client;
  if (!contract) throw new Error('스키마에 x-pharos.client 계산 계약이 없습니다.');
  if (!Array.isArray(catalog?.arenas) || !catalog.arenas.length) {
    throw new Error('data/catalog.json 에 비교군 정의가 없습니다.');
  }
  return {
    catalog: localizeCatalog(catalog, en?.core),
    index: localizeIndex(index, catalog, en, contract),
    schema,
    contract,
    en,
    raw: { catalog, index },
  };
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

/** 한국어 조사·어미 — 붙어 있는 말에서 떼어 본다(에버노트가·노션은·포토샵을…). */
const KO_SUFFIXES = [
  '에서는', '에서도', '으로는', '이라는', '이라는', '라고', '에서', '에게', '부터', '까지',
  '보다', '처럼', '이랑', '하고', '으로', '라도', '이나', '거나', '지만', '는데', '은', '는',
  '이', '가', '을', '를', '의', '에', '로', '와', '과', '도', '만', '랑', '야', '요',
];

const ALT_INTENT = /(대신|말고|말구|대체|비슷한|비슷|instead of|alternative to|alternatives to|similar to|something like|anything like)/i;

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

/** 질의를 검색어 토큰으로 — 문장부호를 없애고, 뜻없는 말을 빼고, 조사를 떼어 본다. */
export function searchTokens(query) {
  const raw = String(query || '').toLowerCase().replace(/[?!.,"'“”‘’()\[\]{}:;·…~<>]/g, ' ');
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

/** 항목 1건에 대한 토큰 일치 점수 — 이름·별칭·키워드가 설명문보다 훨씬 세게 친다. */
function tokenScore(rec, token, view) {
  const name = String(rec.name || '').toLowerCase();
  const aliases = (rec.aliases || []).map((alias) => String(alias).toLowerCase());
  const keywords = (rec.keywords || []).map((word) => String(word).toLowerCase());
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
  if (arenaText.includes(token)) return { score: 7, reason: 'arena' };
  if (developer.includes(token)) return { score: 6, reason: 'developer' };
  if (categoryText.includes(token)) return { score: 4, reason: 'category' };
  if (oneLiner.includes(token)) return { score: 1, reason: 'description' };
  return { score: 0, reason: null };
}

/**
 * '에버노트 대신' 같은 대안 질의에서 기준 작품을 찾는다 — 이름·별칭·키워드가 맞는 항목 중 가장 정확한 것.
 * 못 찾으면 null(그때는 일반 검색으로 처리).
 */
export function searchIntent(index, catalogView, query) {
  const q = String(query || '').toLowerCase();
  if (!ALT_INTENT.test(q)) return null;
  const tokens = searchTokens(q);
  if (!tokens.length) return null;
  let subject = null;
  let best = 0;
  for (const rec of index?.items || []) {
    const name = String(rec.name || '').toLowerCase();
    const aliases = (rec.aliases || []).map((alias) => String(alias).toLowerCase());
    const keywords = (rec.keywords || []).map((word) => String(word).toLowerCase());
    for (const token of tokens) {
      for (const variant of tokenVariants(token)) {
        let hit = 0;
        if (name === variant) hit = 3;
        else if (aliases.includes(variant) || keywords.includes(variant)) hit = 2.6;
        else if (name.startsWith(variant)) hit = 2.2;
        else if (name.includes(variant)) hit = 1.6;
        else if (aliases.some((alias) => alias.includes(variant))) hit = 1.2;
        if (hit > best) {
          best = hit;
          subject = rec;
        }
      }
    }
  }
  if (!subject || best < 1.2) return null;
  const arenas = subject.arenas || [];
  return {
    mode: 'alternatives',
    subject,
    arenas,
    arenaLabels: arenas.map((id) => catalogView.arenaLabel(id)),
    tokens,
  };
}

/**
 * 통합 검색 — 이름·별칭·개발사·장르·취향 태그·키워드 + 비교군/대분류 라벨, 설명문은 마지막.
 * 경량 인덱스만 읽으므로 비교군 파일을 내려받지 않고 즉시 결과를 낸다.
 * 'X 대신' 질의는 같은 비교군의 대안을 먼저 올린다(설명문에 '대신'이 들어간 항목이 1위가 되지 않게).
 */
export function searchRecords(index, catalogView, query, options = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const tokens = searchTokens(q);
  if (!tokens.length) return [];
  const intent = options.intent === false ? null : searchIntent(index, catalogView, query);
  const verdictRank = { recommend: 0, conditional: 1, avoid: 2 };
  const rows = [];
  for (const rec of index?.items || []) {
    const arenaLabels = (rec.arenas || []).map((id) => catalogView.arenaLabel(id));
    const sharesArena = intent ? (rec.arenas || []).some((id) => intent.arenas.includes(id)) : false;
    const isSubject = intent ? rec.id === intent.subject.id : false;
    const compactQ = q.replace(/\s+/g, '');
    const compactName = String(rec.name || '').toLowerCase().replace(/\s+/g, '');
    let score = 0;
    // 여러 단어 질의('elden ring')가 한 단어만 맞은 항목('Ring')에 밀리지 않게 이름 전체 일치를 크게 본다.
    if (compactQ.length >= 3 && compactName === compactQ) score += 60;
    else if (compactQ.length >= 4 && compactName.includes(compactQ)) score += 26;
    let bestReason = null;
    let matched = 0;
    for (const token of tokens) {
      const hit = bestTokenHit(rec, token, catalogView);
      score += hit.score;
      if (hit.score > 0 && hit.reason !== 'description') matched += 1;
      if (hit.score > 0 && !bestReason) bestReason = hit.reason;
    }
    // 질의의 모든 단어가 이름·별칭·키워드에 걸린 항목을 앞세운다('다크 소울 3' → Dark Souls III).
    if (tokens.length > 1 && matched === tokens.length) score += 30;
    if (intent) {
      if (isSubject) continue;
      if (sharesArena) score += 40;
    }
    if (!score) continue;
    rows.push({ record: rec, score, reason: bestReason, arenaLabels, intent: Boolean(intent), sharesArena });
  }
  return rows.sort(
    (a, b) =>
      b.score - a.score ||
      (verdictRank[a.record.verdict] ?? 9) - (verdictRank[b.record.verdict] ?? 9) ||
      (b.record.score ?? -1) - (a.record.score ?? -1),
  );
}
