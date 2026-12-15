import { t, labeled, nfmt } from './i18n.js?v=4.15.1';

/**
 * Pharos 계산 엔진
 * schema/item.schema.json 의 x-pharos.client 계약을 그대로 JavaScript로 옮긴 순수 함수 모음.
 * DOM 을 모르고, 점수·판정을 하드코딩하지 않는다. 모든 값은 아이템 JSON + 사용자 설정에서 계산한다.
 */

export const SIGNAL_META = {
  green: { emoji: '🟢', get label() { return t('signal.green'); }, short: 'G' },
  yellow: { emoji: '🟡', get label() { return t('signal.yellow'); }, short: 'Y' },
  red: { emoji: '🔴', get label() { return t('signal.red'); }, short: 'R' },
  unknown: { emoji: '⚪', get label() { return t('signal.unknown'); }, short: '?' },
};

export const VERDICT_META = {
  recommend: { emoji: '🟢', get label() { return t('verdictMeta.recommend'); }, tone: 'ok' },
  conditional: { emoji: '🟡', get label() { return t('verdictMeta.conditional'); }, tone: 'warn' },
  avoid: { emoji: '🔴', get label() { return t('verdictMeta.avoid'); }, tone: 'bad' },
};

/* ------------------------------------------------------------------
   v3.83 — 파로스 등급 v2.0 (S · A · B · C · D)

   화면의 판정 자리는 이 등급 배지 하나로 끝난다. 100점 숫자·점수 링·신호등 이모지(🟢🟡🔴)는
   화면에 내보내지 않는다(데이터의 score·verdict·signal 은 계산과 필터에 그대로 쓴다).
   등급은 아이템 데이터의 `rating` 필드에 들어 있다 — 계산은 scripts/grade_map.py,
   정의는 docs/rating-v2.md 2절, 스크립트는 schema/validate.py compute_ratings 와 같은 규칙이다.
   ------------------------------------------------------------------ */
export const RATINGS = ['S', 'A', 'B', 'C', 'D'];
export const RATING_RANK = { S: 0, A: 1, B: 2, C: 3, D: 4 };

export const RATING_META = {
  S: { key: 'S', tone: 'top', get summary() { return t('rating.S.summary'); }, get long() { return t('rating.S.long'); } },
  A: { key: 'A', tone: 'ok', get summary() { return t('rating.A.summary'); }, get long() { return t('rating.A.long'); } },
  B: { key: 'B', tone: 'warn', get summary() { return t('rating.B.summary'); }, get long() { return t('rating.B.long'); } },
  C: { key: 'C', tone: 'muted', get summary() { return t('rating.C.summary'); }, get long() { return t('rating.C.long'); } },
  D: { key: 'D', tone: 'bad', get summary() { return t('rating.D.summary'); }, get long() { return t('rating.D.long'); } },
};

/* v3.90 — 등급을 매기지 않는 분야. 음악은 순수 아카이브·사전·큐레이션이다(사용자 확정).
   데이터에도 rating 이 없고, 카드·상세·검색·정렬 어디에도 S~D 를 그리지 않는다. */
export const UNGRADED_DOMAINS = ['music'];
export function isUngraded(item) {
  return UNGRADED_DOMAINS.includes(item?.domain);
}

/** 아이템·레코드의 등급(S~D). 등급 없는 분야·미검수이거나 값이 없으면 null. */
export function ratingOf(item) {
  if (isUngraded(item)) return null;
  const key = item?.rating;
  return RATING_RANK[key] !== undefined ? key : null;
}

/** 등급 메타 — 없으면 '미검수' 상태(PENDING_META)를 돌려준다. */
export function ratingMetaOf(item) {
  const key = ratingOf(item);
  return key ? RATING_META[key] : PENDING_META;
}

/** 등급 정렬용 숫자 — S=0 … D=4, 없음=9. */
export function ratingRankOf(item) {
  const key = ratingOf(item);
  return key ? RATING_RANK[key] : 9;
}

/** 데이터 문장 안의 신호등 이모지를 말로 바꾼다 — 화면에 신호등을 남기지 않는다(v3.83). */
const SIGNAL_TO_WORD = { '🟢': '좋음', '🟡': '주의', '🔴': '나쁨', '⚪': '미확인' };
export function plainSignals(text) {
  let out = String(text ?? '');
  for (const [mark, word] of Object.entries(SIGNAL_TO_WORD)) out = out.split(mark).join(word);
  // 데이터 문장에 남은 계산 흔적(가중 점수 93.8 · 등대 검수 93점)도 화면에는 숫자 없이.
  out = out.replace(/\s*·\s*가중 점수\s*[\d.]+/g, '').replace(/가중 점수\s*[\d.]+/g, '').replace(/등대 검수\s*[\d.]+\s*점/g, '등대 검수');
  return out.replace(/\s{2,}/g, ' ').trim();
}

/** 등급 배지 HTML — 카드·타일·검색 결과·비교 헤더가 같이 쓴다. */
export function ratingBadgeHtml(item, extraClass = '') {
  if (isUngraded(item)) {
    return `<span class="chip chip--archive" title="${t('rating.archiveTitle')}" aria-label="${t('rating.archiveTitle')}">${t('rating.archiveChip')}</span>`;
  }
  const key = ratingOf(item);
  if (!key) return `<span class="chip chip--pending" title="${PENDING_META.title}">${PENDING_META.label}</span>`;
  const meta = RATING_META[key];
  return `<span class="grade grade--${meta.tone}${extraClass ? ` ${extraClass}` : ''}" title="${t('rating.badgeTitle', { grade: key, summary: meta.summary })}" aria-label="${t('rating.aria', { grade: key, summary: meta.summary })}"><b>${key}</b><span class="grade-word">${meta.summary}</span></span>`;
}

/* v3.59 — 검수 상태.
   verified 만 판정(🟢 추천·🟡 조건부·🔴 거름)을 붙인다.
   auto_fact(미검수)는 판정 자리에 '미검수'를 넣고, 점수는 참고값으로만 보여 준다.
   데이터의 verdict 필드는 지우지 않는다 — 화면 표시 경계에서만 가른다. */
export const REVIEWED_TIER = 'verified';

export function reviewTierOf(item) {
  return (item && item.review_tier) || REVIEWED_TIER;
}

export function isReviewed(item) {
  return reviewTierOf(item) === REVIEWED_TIER;
}

export function isPending(item) {
  return !isReviewed(item);
}

/** 판정 자리에 넣는 상태 — 검수 완료면 판정, 미검수면 미검수(이모지 없음). */
export const PENDING_META = {
  emoji: '',
  tone: 'pending',
  get label() { return t('pending.short'); },
  get long() { return t('pending.badge'); },
  get title() { return t('reviewTier.badgeTitle'); },
};

export function statusOf(item, verdict) {
  // v3.83 — 화면의 판정 자리는 등급 배지(S~D)다. 미검수는 상태만 미검수로 보여 준다.
  if (isPending(item)) return PENDING_META;
  const key = ratingOf(item);
  return key ? RATING_META[key] : PENDING_META;
}

/* v3.59 — 약속 분리. 소프트웨어(앱·게임·AI) / 미디어(영화·애니·만화·음악). */
export const MEDIA_DOMAINS = ['movie', 'anime', 'manga', 'music', 'drama', 'book'];
export const SOFTWARE_DOMAINS = ['app', 'game', 'ai'];

export function isMediaDomain(domain) {
  return MEDIA_DOMAINS.includes(domain);
}

export function promiseKind(domain) {
  return isMediaDomain(domain) ? 'media' : 'software';
}

export const TRI_LABEL = {
  get yes() { return t('tri.yes'); },
  get no() { return t('tri.no'); },
  get unknown() { return t('tri.unknown'); },
  get not_assessed() { return t('tri.not_assessed'); },
};

export const KIND_LABEL = {
  get free() { return t('kind.free'); },
  get freemium() { return t('kind.freemium'); },
  get demo() { return t('kind.demo'); },
  get one_time() { return t('kind.one_time'); },
  get subscription() { return t('kind.subscription'); },
  get license() { return t('kind.license'); },
  get consumable() { return t('kind.consumable'); },
};

export const CATEGORY_LABEL = { game: '게임', app: '앱', service: '서비스', tool: '도구' };

export const PLATFORM_LABEL = {
  steam: 'Steam',
  android: 'Android',
  ios: 'iOS',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  get web() { return t('platform.web'); },
  get console() { return t('platform.console'); },
  get other() { return t('platform.other'); },
  get tv() { return t('platform.tv'); },
  get cinema() { return t('platform.cinema'); },
  get streaming() { return t('platform.streaming'); },
  get print() { return t('platform.print'); },
};

/* v4.03 — 콘솔 세부 기종 표기. 고유명이라 언어와 무관하게 같은 이름을 쓴다. */
export const CONSOLE_LABEL = {
  switch: 'Switch',
  'switch2': 'Switch 2',
  ps5: 'PS5',
  ps4: 'PS4',
  ps3: 'PS3',
  ps2: 'PS2',
  ps1: 'PS1',
  psp: 'PSP',
  vita: 'PS Vita',
  'xbox-series': 'Xbox Series',
  'xbox-one': 'Xbox One',
  'xbox-360': 'Xbox 360',
  xbox: 'Xbox',
  'wii-u': 'Wii U',
  wii: 'Wii',
  gamecube: 'GameCube',
  n64: 'N64',
  snes: 'SNES',
  nes: 'NES',
  '3ds': '3DS',
  ds: 'DS',
  gba: 'GBA',
  gameboy: 'Game Boy',
  dreamcast: 'Dreamcast',
  saturn: 'Saturn',
};

/** 콘솔 기종 목록 — 데이터에 확인된 기종만(없으면 빈 배열). */
export const consoleModels = (item) => (item?.console_platforms || []).map((key) => CONSOLE_LABEL[key] || key);

/**
 * 작품의 플랫폼 표기 한 줄. platforms 를 라벨로 바꾸고, 콘솔이 있으면 확인된 기종을 괄호로 덧붙인다.
 * 기종이 확인되지 않은 작품은 그냥 '콘솔'로 남긴다(없다고 단정하지 않는다).
 */
export function platformListText(item) {
  const models = consoleModels(item);
  // 기종이 많은 작품(마인크래프트 등)은 여섯 개까지만 적고 나머지는 수로 줄인다 — 상세 표가 넘치지 않게.
  const shown = models.length > 6 ? `${models.slice(0, 6).join(' · ')} ${t('plat.moreModels', { n: models.length - 6 })}` : models.join(' · ');
  const toolDomain = item?.domain === 'app' || item?.domain === 'ai';
  return (item?.platforms || [])
    .map((p) => {
      if (p === 'console' && models.length) return `${PLATFORM_LABEL.console} (${shown})`;
      // 앱·AI 의 other(GitHub 발 데스크톱·셀프호스트)는 PC 계열로 보여 준다(v4.03).
      if (p === 'other' && toolDomain) return t('platform.pcDesktop');
      return PLATFORM_LABEL[p] || p;
    })
    .join(' · ');
}

export const EXPOSURE_LABEL = {
  get none() { return t('exposure.none'); },
  get low() { return t('exposure.low'); },
  get medium() { return t('exposure.medium'); },
  get high() { return t('exposure.high'); },
  get unknown() { return t('exposure.unknown'); },
};

export const HONESTY_LABEL = {
  get honest() { return t('honesty.honest'); },
  get partly_misleading() { return t('honesty.partly_misleading'); },
  get misleading() { return t('honesty.misleading'); },
  get unknown() { return t('honesty.unknown'); },
  get not_assessed() { return t('honesty.not_assessed'); },
};

export const AD_TYPE_LABEL = {
  get none() { return t('adType.none'); },
  get rewarded() { return t('adType.rewarded'); },
  get interstitial() { return t('adType.interstitial'); },
  get banner() { return t('adType.banner'); },
  get native() { return t('adType.native'); },
  get forced_interstitial() { return t('adType.forced_interstitial'); },
  get unknown() { return t('adType.unknown'); },
};

export const PROMPT_LABEL = {
  get immediate() { return t('prompt.immediate'); },
  get early() { return t('prompt.early'); },
  get mid() { return t('prompt.mid'); },
  get late() { return t('prompt.late'); },
  get none() { return t('prompt.none'); },
  get unknown() { return t('prompt.unknown'); },
};

export const MAINTENANCE_META = {
  healthy: { get label() { return t('maint.healthy'); }, tone: 'ok', get desc() { return t('maint.healthy.desc'); } },
  risky_terms: { get label() { return t('maint.risky_terms'); }, tone: 'bad', get desc() { return t('maint.risky_terms.desc'); } },
  stalled_but_trusted: { get label() { return t('maint.stalled_but_trusted'); }, tone: 'warn', get desc() { return t('maint.stalled_but_trusted.desc'); } },
  abandoned: { get label() { return t('maint.abandoned'); }, tone: 'bad', get desc() { return t('maint.abandoned.desc'); } },
  unknown: { get label() { return t('maint.unknown'); }, tone: 'muted', get desc() { return t('maint.unknown.desc'); } },
};

/**
 * 제품의 수명 단계(v0.3.1) — 업데이트 성격(maintenance_quality)과 별개 필드다.
 * feature_complete(완결작)만 stale_over_12m 필터에서 면제된다.
 */
export const MAINTENANCE_STATUS_META = {
  active: { get label() { return t('life.active'); }, tone: 'ok', get desc() { return t('life.active.desc'); } },
  feature_complete: { get label() { return t('life.feature_complete'); }, tone: 'ok', get desc() { return t('life.feature_complete.desc'); } },
  stale_unknown: { get label() { return t('life.stale_unknown'); }, tone: 'warn', get desc() { return t('life.stale_unknown.desc'); } },
  abandoned: { get label() { return t('life.abandoned'); }, tone: 'bad', get desc() { return t('life.abandoned.desc'); } },
};

export const STALE_FILTER_KEY = 'stale_over_12m';

/**
 * 확률형·P2W 상품의 강제성 3단계(v0.4)
 * none=상품 없음 · optional=상품은 있지만 무과금으로 본편을 충분히 즐길 수 있음 · core=벽·진행 불가.
 * gacha_random_items·p2w 에만 적용하며, 값이 없으면 상태에서 추론한다(pass→none, fail→core).
 */
export const MONETIZATION_IMPACT_KEYS = ['gacha_random_items', 'p2w'];

export const IMPACT_META = {
  none: { get label() { return t('impact.none'); }, tone: 'ok', get mark() { return t('impact.mark.none'); } },
  optional: { get label() { return t('impact.optional'); }, tone: 'warn', get mark() { return t('impact.mark.optional'); } },
  core: { get label() { return t('impact.core'); }, tone: 'bad', get mark() { return t('impact.mark.core'); } },
};

export function hasMonetizationImpact(key) {
  return MONETIZATION_IMPACT_KEYS.includes(key);
}

/** 티어의 impact — 기록이 없으면 필터 상태에서 추론한다(보수적 기본값: fail→core). */
export function tierImpact(tier, key, status) {
  if (!hasMonetizationImpact(key)) return null;
  const recorded = tier?.hard_filters?.[key]?.impact;
  if (recorded === 'none' || recorded === 'optional' || recorded === 'core') return recorded;
  return status === 'fail' ? 'core' : 'none';
}

/** strict_monetization 토글(기본 OFF) — 켜면 impact optional 도 상품 존재만으로 거른다. */
export function strictMonetizationOf(settings) {
  return settings?.strictMonetization === true;
}

/** 이 아이템이 '완결작 면제' 대상인가 — maintenance_status === 'feature_complete'. */
export function isFeatureComplete(item) {
  return item?.maintenance_status === 'feature_complete';
}

/**
 * stale_over_12m 의 유효 필터 상태.
 * 데이터에 fail 로 적혀 있어도 완결작이면 'exempt'(거름 아님)로 계산하고,
 * 반대로 완결작이 아닌데 exempt 로 적혀 있으면 fail 로 되돌린다.
 */
export function effectiveFilterStatus(item, key, rawStatus) {
  if (key !== STALE_FILTER_KEY) return rawStatus;
  if (rawStatus === 'fail' && isFeatureComplete(item)) return 'exempt';
  if (rawStatus === 'exempt' && !isFeatureComplete(item)) return 'fail';
  return rawStatus;
}

/** 플래그 값 읽기(v3.87 — 게임 강제성 판정). */
export function flagValue(item, key) {
  return item?.flags?.[key]?.value;
}

/** 보안·OS 호환성 별도 신호(완결작 면제 시 조건부 경고로 내리는 근거). */
function compatRiskSignal(item) {
  return item?.flags?.compat_risk?.value === 'yes';
}

export const CADENCE_LABEL = {
  get active() { return t('cadence.active'); },
  get irregular() { return t('cadence.irregular'); },
  get dormant() { return t('cadence.dormant'); },
  get unknown() { return t('cadence.unknown'); },
};

export const UPDATE_TYPE_LABEL = {
  get bugfix() { return t('updateType.bugfix'); },
  get performance() { return t('updateType.performance'); },
  get content() { return t('updateType.content'); },
  get monetization_terms() { return t('updateType.monetization_terms'); },
  get policy_terms() { return t('updateType.policy_terms'); },
  get other() { return t('updateType.other'); },
  get unknown() { return t('updateType.unknown'); },
};

export const PROMISE_LABEL = {
  get not_applicable() { return t('promise.not_applicable'); },
  get on_time() { return t('promise.on_time'); },
  get delayed() { return t('promise.delayed'); },
  get delivered_late() { return t('promise.delivered_late'); },
  get unfulfilled() { return t('promise.unfulfilled'); },
};

/** 근거 등급의 최약 성분 순위 (A=0 < B=1 < C=2 < unknown=3). */
export function gradeRank(grade) {
  if (!grade || grade === 'unknown') return 3;
  return Math.max(...String(grade).split('/').map((part) => {
    const idx = 'ABC'.indexOf(part.trim());
    return idx === -1 ? 3 : idx;
  }));
}

/** 'A/C' 처럼 복합 등급이면 카드에는 가장 약한 등급을 노출한다(기준표 0절). */
export function gradeWeakest(grade) {
  if (!grade || grade === 'unknown') return 'unknown';
  const parts = String(grade).split('/').map((p) => p.trim()).filter(Boolean);
  return parts.reduce((worst, part) => (gradeRank(part) > gradeRank(worst) ? part : worst), parts[0]);
}

export function gradeLabel(grade) {
  const weakest = gradeWeakest(grade);
  if (weakest === 'unknown') return t('grade.none');
  if (weakest === 'A') return t('grade.A');
  if (weakest === 'B') return t('grade.B');
  return t('grade.C');
}

/** ② 가중치 정규화 — 입력값 합계로 나눠 상대 비중으로 만든다. 전부 0이면 균등. */
export function normalizeWeights(raw, keys) {
  const list = keys || Object.keys(raw || {});
  const positive = (value) => {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? num : 0;
  };
  const total = list.reduce((sum, key) => sum + positive(raw?.[key]), 0);
  if (total <= 0) {
    const even = list.length ? 1 / list.length : 0;
    return Object.fromEntries(list.map((key) => [key, even]));
  }
  return Object.fromEntries(list.map((key) => [key, positive(raw?.[key]) / total]));
}

/** 신호 임계값 — 🟢 ≥ green_min · 🟡 ≥ yellow_min · 🔴 그 아래 · ⚪ 점수 없음. */
export function signalFromScore(score, thresholds) {
  if (score === null || score === undefined || Number.isNaN(score)) return 'unknown';
  const greenMin = thresholds?.green_min ?? 75;
  const yellowMin = thresholds?.yellow_min ?? 50;
  if (score >= greenMin) return 'green';
  if (score >= yellowMin) return 'yellow';
  return 'red';
}

/** 리뷰 척도를 0~100 으로 맞춘다(5점 ×20, 10점 ×10, % 그대로). */
export function reviewToHundred(value, scale) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  if (scale === 'stars5') return value * 20;
  if (scale === 'out_of_10') return value * 10;
  return value;
}

/** 축 유효 점수·신호 — 티어 오버라이드가 있으면 그 값, 없으면 아이템 축 값. */
export function buildAxisState(item, tier, def, normalizedWeights, thresholds) {
  const base = item.axes?.[def.key];
  const override = tier.axis_overrides?.[def.key];
  const hasOverrideScore = override && typeof override.score === 'number';
  const score = hasOverrideScore ? override.score : (typeof base?.score === 'number' ? base.score : null);
  const signal = override?.signal || base?.signal || signalFromScore(score, thresholds);
  return {
    key: def.key,
    label: labeled('axis', def.key, def.label),
    profileScoped: Boolean(def.profile_scoped),
    weight: normalizedWeights[def.key] ?? 0,
    score,
    signal,
    source: override ? 'tier' : (base ? 'item' : 'absent'),
    signalBasis: override?.signal ? 'tier_override' : (base?.signal_basis || 'score'),
    note: override?.note ?? base?.summary ?? '',
    evidenceGrade: base?.evidence_grade ?? null,
    confidence: base?.confidence ?? null,
    summary: base?.summary ?? '',
    sourceIds: base?.source_ids ?? [],
    overrideScore: hasOverrideScore ? override.score : null,
    axisScore: typeof base?.score === 'number' ? base.score : null,
  };
}

/**
 * 티어 1건 평가 — 기준표 v0.2 8절.
 * @param {object} item 파일럿 아이템
 * @param {object} tier 티어
 * @param {object} settings { contract, weights, enabledFilters, strict }
 */
export function evaluateTier(item, tier, settings) {
  tier = tier || {};
  const contract = settings.contract || {};
  const thresholds = contract.signal_thresholds || { green_min: 75, yellow_min: 50 };
  const axisDefs = contract.axes || [];
  const axisKeys = axisDefs.map((def) => def.key);
  const normalized = normalizeWeights(settings.weights || {}, axisKeys);

  const axisStates = axisDefs.map((def) => buildAxisState(item, tier, def, normalized, thresholds));

  // ② 가중 점수: 점수가 null 인 축은 분자·분모에서 모두 제외
  let numerator = 0;
  let denominator = 0;
  const contributions = [];
  for (const axis of axisStates) {
    if (axis.score === null || axis.weight <= 0) continue;
    numerator += axis.weight * axis.score;
    denominator += axis.weight;
    contributions.push({
      key: axis.key,
      label: axis.label,
      weight: axis.weight,
      score: axis.score,
      part: axis.weight * axis.score,
    });
  }
  const score = denominator > 0 ? numerator / denominator : null;

  // ① 하드 필터 — 켜진 필터 중 fail 이 하나라도 있으면 거름. 완결작은 stale_over_12m 면제.
  //    단 확률형·P2W 의 impact 'optional' 은 strict_monetization 을 켜지 않는 한 거름이 아니라 배지다.
  const enabledFilters = settings.enabledFilters || [];
  const strict = settings.strict !== false;
  const strictMonetization = strictMonetizationOf(settings);
  const maintenanceStatus = item.maintenance_status || 'stale_unknown';
  const filterChecks = (contract.hard_filters || []).map((def) => {
    const res = tier.hard_filters?.[def.key];
    const rawStatus = res?.status || 'unknown';
    const status = effectiveFilterStatus(item, def.key, rawStatus);
    const impact = tierImpact(tier, def.key, status);
    return {
      key: def.key,
      label: labeled('filter', def.key, def.label),
      flag: def.flag,
      impactKey: hasMonetizationImpact(def.key),
      impact,
      enabled: enabledFilters.includes(def.key),
      rawStatus,
      status,
      exempt: status === 'exempt',
      grade: res?.evidence_grade || 'unknown',
      note: res?.note || t('filter.noVerdict'),
      sourceIds: res?.source_ids || [],
      weakGrade: gradeRank(res?.evidence_grade) >= 2,
    };
  });
  // impact optional 은 기본 모드에서 차단하지 않는다 — 안내 배지로만 쓴다.
  const isOptionalImpact = (check) => check.impact === 'optional' && !strictMonetization;
  const activeFails = filterChecks.filter((f) => f.enabled && f.status === 'fail');
  const blocking = activeFails.filter((f) => !isOptionalImpact(f) && (strict || !f.weakGrade));
  const weakFails = activeFails.filter((f) => !isOptionalImpact(f) && !blocking.includes(f));
  const optionalFails = activeFails.filter((f) => isOptionalImpact(f));
  const exempts = filterChecks.filter((f) => f.enabled && f.status === 'exempt');
  const compatWarning = exempts.length > 0 && compatRiskSignal(item);
  for (const check of filterChecks) {
    check.blocking = blocking.includes(check);
    check.optional = optionalFails.includes(check);
  }

  // 가중치 0인 축(프로필 전용 personal_fit 등)은 판정 개수에 세지 않는다 — 기본 화면에는 프로필이 없다(v0.5.0).
  const counted = axisStates.filter((axis) => axis.weight > 0);
  const reds = counted.filter((axis) => axis.signal === 'red');
  const yellows = counted.filter((axis) => axis.signal === 'yellow');
  // 프로필 전용 축(personal_fit)이 데이터에 없을 때는 '미확인 축'으로 세지 않는다 — 그 축은 기본 가중치 0이다.
  const unknowns = counted.filter((axis) => axis.signal === 'unknown' || axis.score === null);

  let verdict;
  let rule;
  if (blocking.length) {
    verdict = 'avoid';
    rule = 1;
  } else if (weakFails.length) {
    // strict_evidence=false 일 때: 등급 C(또는 미확인) 근거의 필터 적중은 거름이 아니라 '조건부 경고'
    verdict = 'conditional';
    rule = '1w';
  } else if (reds.length >= 2) {
    verdict = 'avoid';
    rule = 2;
  } else if (reds.length === 1) {
    verdict = 'conditional';
    rule = 3;
  } else if (yellows.length >= 2) {
    verdict = 'conditional';
    rule = 4;
  } else if (score !== null && score >= 80 && yellows.length <= 1) {
    verdict = 'recommend';
    rule = 5;
  } else {
    verdict = 'conditional';
    rule = 6;
  }

  // ⑦ 완결작 면제 + 보안·OS 호환성 별도 신호 → 추천에서 조건부 경고로 내린다
  if (verdict === 'recommend' && compatWarning) {
    verdict = 'conditional';
    rule = '1c';
  }

  // ⑧ v3.87·v2.5.0 게임 — 과금의 '존재'가 아니라 '강제성'으로 내린다. 필수 결제·필수 구독은
  //    거름이 아니라 '조건부'다. 선택형 P2W(경쟁·랭킹·엔드 수집)는 상한도 감점도 걸지 않는다 —
  //    P2W 벽(core)은 하드 필터에서 이미 거름으로 잡히므로 여기서 다시 조건부로 내리지 않는다.
  if (item?.domain === 'game' && verdict !== 'avoid'
      && (flagValue(item, 'iap_required_to_progress') === 'yes'
        || flagValue(item, 'subscription_required') === 'yes')) {
    verdict = 'conditional';
    rule = '1g';
  }

  return {
    tierId: tier.tier_id,
    label: tier.label,
    kind: tier.kind,
    price: tier.price,
    verdict,
    rule,
    score,
    numerator,
    denominator,
    axisStates,
    filterChecks,
    activeFails,
    blocking,
    weakFails,
    optionalFails,
    optionalMonetization: optionalFails.length > 0,
    strictMonetization,
    exempts,
    compatWarning,
    maintenanceStatus,
    featureComplete: isFeatureComplete(item),
    reds: reds.length,
    yellows: yellows.length,
    unknowns: unknowns.length,
    signals: Object.fromEntries(axisStates.map((axis) => [axis.key, axis.signal])),
    storedVerdict: tier.verdict,
    recommendedPath: Boolean(tier.recommended_path),
    strict,
  };
}

/**
 * 기본 설정(스키마의 default_enabled_filters + strict) 기준으로 대표 티어가 걸리는지.
 * verdict.hard_filter_blocked 의 정의와 같다.
 */
export function defaultBlocked(item, tier, contract) {
  const result = evaluateTier(item, tier, {
    contract,
    weights: Object.fromEntries((contract.axes || []).map((def) => [def.key, def.default_weight ?? 0])),
    enabledFilters: contract.default_enabled_filters || [],
    strict: contract.evidence_rules?.strict_evidence_default !== false,
    strictMonetization: false,
  });
  return result.blocking.length > 0;
}

/** 최소 비용 추천 경로 티어(카드 하단 고정). */
export function recommendedTier(item) {
  return (item.tiers || []).find((tier) => tier.recommended_path) || null;
}

export function tierById(item, tierId) {
  return (item.tiers || []).find((tier) => tier.tier_id === tierId) || (item.tiers || [])[0] || null;
}

/** 최근 리뷰 표본 규칙 점검 (evidence_rules.recent_sample_min). */
export function reviewSampleCheck(item, contract) {
  const min = item.review_snapshot?.min_sample ?? contract?.evidence_rules?.recent_sample_min ?? 100;
  const withRecent = (item.review_snapshot?.platforms || []).filter((row) => row.recent);
  const insufficient = withRecent
    .filter((row) => (row.recent?.count ?? 0) < min)
    .map((row) => row.platform);
  return {
    min,
    checked: withRecent.length,
    insufficient,
    needsDowngrade: insufficient.length > 0,
    applied: Boolean(item.review_snapshot?.downgrade_applied),
    sampleSufficient: Boolean(item.review_snapshot?.sample_sufficient),
  };
}

/** 플랫폼별 누적 vs 최근 괴리(0~100 환산 기준). */
export function reviewGap(platformRow) {
  const cumulative = platformRow.cumulative
    ? reviewToHundred(platformRow.cumulative.value, platformRow.cumulative.scale)
    : null;
  const recent = platformRow.recent ? reviewToHundred(platformRow.recent.value, platformRow.recent.scale) : null;
  const gap = cumulative !== null && recent !== null ? recent - cumulative : null;
  return { cumulative, recent, gap };
}

export function moneyText(money) {
  if (!money || typeof money.amount !== 'number') return null;
  const symbols = { KRW: '₩', USD: '$', EUR: '€', JPY: '¥', GBP: '£' };
  const symbol = symbols[money.currency] || `${money.currency} `;
  const amount = money.currency === 'KRW' ? nfmt(money.amount) : money.amount;
  return `${symbol}${amount}`;
}

/** 근거 등급 표기(A/B/C 중 최약). */
export function weakestGradeOf(item) {
  return gradeWeakest(item.data_quality?.overall_grade || 'unknown');
}

/* ------------------------------------------------ v0.4.0 — 4단 탐색·상세 보강 도우미 */

/** 스키마 계약의 기본 가중치(0~100 표기). */
export function defaultWeights(contract) {
  const axes = (contract?.axes || []).filter((def) => !def.profile_scoped);
  return Object.fromEntries(axes.map((def) => [def.key, Math.round((def.default_weight ?? 0) * 100)]));
}

/**
 * 평가 신선도 — assessed_at 기준 경과일과 '재검토 필요' 여부.
 * 임계값은 스키마 계약(x-pharos.client.freshness.review_after_days, 기본 180일)을 따른다.
 */
export function freshness(item, contract, now = new Date()) {
  const limit = contract?.freshness?.review_after_days ?? 180;
  const raw = item?.assessed_at;
  const assessed = raw ? new Date(`${raw}T00:00:00`) : null;
  if (!assessed || Number.isNaN(assessed.getTime())) {
    return { assessedAt: raw || null, elapsed: null, limit, stale: true, label: t('fresh.unknown') };
  }
  const base = now instanceof Date ? now : new Date(now);
  const elapsed = Math.floor((base.getTime() - assessed.getTime()) / 86400000);
  return {
    assessedAt: raw,
    elapsed,
    limit,
    stale: elapsed > limit,
    label: elapsed > limit ? t('fresh.stale') : t('fresh.current'),
  };
}

/* --------------------------------------------------------------------------
   v3.61 — '같은 자리의 대안' 유사도

   같은 비교군(arena) 안에서도 점수만 높은 작품이 위로 올라와 맥락이 어긋나는 경우가 있었다.
   여기서는 데이터에 실제로 적힌 결(장르·취향 태그·키워드·과금/가격 구조·플랫폼)을 겹쳐 보고,
   도감이 사람 손으로 적어 둔 관련작(encyclopedia.related)을 가장 강한 신호로 쓴다.
   겹침은 그 비교군 안에서 흔한 장르일수록 약하게(역문서빈도 IDF) 센다 — '인디'가 겹치는 것보다
   '메트로배니아'가 겹치는 쪽이 결이 가깝다.
   -------------------------------------------------------------------------- */

/** 도감 관련작의 관계별 무게 — 대안 > 같은 계열 > 후속/전작 > 각색. */
const RELATION_WEIGHT = { alternative: 1, series: 0.8, sequel: 0.6, prequel: 0.6, adaptation: 0.5 };

/** 가격대 눈금(원) — 같은 띠에 있으면 과금 구조가 비슷하다고 본다. */
const PRICE_BANDS = [0, 5000, 15000, 30000, 60000, 120000];

/** 유사도 성분별 무게 — curated 는 사람이 적은 관련작, verified 는 검수 완료 우선. */
export const SIMILARITY_WEIGHTS = {
  curated: 0.24,
  genre: 0.23,
  tag: 0.12,
  keyword: 0.03,
  arena: 0.03,
  category: 0.02,
  money: 0.14,
  platform: 0.08,
  verified: 0.03,
  primary: 0.08,
};

/** 최종 순위 = 유사도 × 0.60 + 판정 점수(0~100) × 0.40 — 결이 먼저, 점수가 보정. */
export const SIMILARITY_RANK_WEIGHT = 0.6;
export const SIMILARITY_SCORE_WEIGHT = 0.4;

const SIM_PAREN = /\([^)]*\)|\[[^\]]*\]/g;
const SIM_PUNCT = /[^0-9a-z가-힣]+/g;

function normToken(raw) {
  return String(raw || '').toLowerCase().replace(SIM_PUNCT, '');
}

/** 장르·태그 문자열 → 비교용 토큰 — '지식 관리'와 '지식관리(PKM)'가 '지식관리'로 만난다. */
function tokenSet(values) {
  const out = new Set();
  for (const raw of values || []) {
    const clean = String(raw || '').replace(SIM_PAREN, ' ').trim();
    if (!clean) continue;
    const phrase = normToken(clean);
    if (phrase) out.add(phrase);
    for (const part of clean.split(/\s+/)) {
      const token = normToken(part);
      if (token.length > 1) out.add(token);
    }
  }
  return out;
}

/** 겹치는 토큰을 화면에 보일 원래 이름으로 되돌린다 — '인디'가 아니라 '2D 플랫포머'처럼 읽히게. */
function sharedLabels(listA, listB, limit = 3) {
  const labels = [];
  const seen = new Set();
  const tokensB = tokenSet(listB);
  for (const raw of listA || []) {
    const tokens = tokenSet([raw]);
    const hit = [...tokens].some((token) => tokensB.has(token));
    const label = String(raw || '').replace(SIM_PAREN, ' ').trim();
    if (!hit || !label || seen.has(label)) continue;
    seen.add(label);
    labels.push(label);
    if (labels.length >= limit) break;
  }
  return labels;
}

function idfOf(token, df, total) {
  return Math.log(1 + total / Math.max(df.get(token) || 1, 1));
}

/** IDF 가중 Jaccard — 흔한 장르의 겹침은 약하게, 드문 장르의 겹침은 세게 센다. */
function weightedJaccard(a, b, df, total) {
  if (!a.size || !b.size) return null;
  const union = new Set([...a, ...b]);
  let num = 0;
  let den = 0;
  for (const token of union) {
    const weight = idfOf(token, df, total);
    den += weight;
    if (a.has(token) && b.has(token)) num += weight;
  }
  return den > 0 ? num / den : 0;
}

function bump(map, token) {
  map.set(token, (map.get(token) || 0) + 1);
}

/** 비교군 하나의 토큰 문서빈도 — 이 안에서 흔한 장르를 가려내는 데 쓴다. */
function buildSimilaritySpace(pool) {
  const genreDf = new Map();
  const tagDf = new Map();
  for (const row of pool || []) {
    for (const token of tokenSet(row.genres)) bump(genreDf, token);
    for (const token of tokenSet(row.taste_tags)) bump(tagDf, token);
  }
  return { total: (pool || []).length, genreDf, tagDf };
}

function priceBandOf(item) {
  const amounts = (item.tiers || [])
    .map((tier) => tier?.price)
    .filter((price) => price && price.currency === 'KRW' && typeof price.amount === 'number')
    .map((price) => price.amount);
  if (!amounts.length) return null;
  const low = Math.min(...amounts);
  let band = 0;
  PRICE_BANDS.forEach((edge, index) => {
    if (low >= edge) band = index;
  });
  return band;
}

function moneyShapeOf(item) {
  const mon = item.monetization || {};
  return {
    iap: mon.iap?.present === 'yes',
    sub: mon.subscription?.present === 'yes',
    ads: mon.ads?.in_app_exposure || 'unknown',
    kinds: new Set((item.tiers || []).map((tier) => tier.kind).filter(Boolean)),
  };
}

function jaccardSets(a, b) {
  if (!a.size && !b.size) return 1;
  const union = new Set([...a, ...b]);
  let shared = 0;
  for (const value of union) if (a.has(value) && b.has(value)) shared += 1;
  return union.size ? shared / union.size : 1;
}

function curatedScoreOf(item, other) {
  let best = null;
  for (const [source, target] of [[item, other], [other, item]]) {
    for (const row of source?.encyclopedia?.related || []) {
      if (row?.id !== target.id) continue;
      const weight = RELATION_WEIGHT[row.relation] ?? 0.4;
      best = best === null ? weight : Math.max(best, weight);
    }
  }
  return best;
}

/**
 * 두 항목의 결이 얼마나 가까운가 (0~1) — 같은 비교군 안에서만 쓴다.
 * 반환: { score, parts, shared } — shared 는 화면에 '왜 가까운지' 적을 공통 항목.
 */
export function similarityBetween(item, other, space) {
  const total = space.total || 1;
  const parts = {};
  parts.curated = curatedScoreOf(item, other);
  parts.genre = weightedJaccard(tokenSet(item.genres), tokenSet(other.genres), space.genreDf, total);
  parts.tag = weightedJaccard(tokenSet(item.taste_tags), tokenSet(other.taste_tags), space.tagDf, total);
  parts.keyword = weightedJaccard(
    tokenSet([...(item.keywords || []), ...(item.aliases || [])]),
    tokenSet([...(other.keywords || []), ...(other.aliases || [])]),
    new Map(),
    1,
  );
  const arenasA = new Set(item.arenas || []);
  const arenasB = new Set(other.arenas || []);
  parts.arena = arenasA.size || arenasB.size ? jaccardSets(arenasA, arenasB) : null;
  parts.category = item.category === other.category ? 1 : 0;

  const moneyA = moneyShapeOf(item);
  const moneyB = moneyShapeOf(other);
  const kindSim = jaccardSets(moneyA.kinds, moneyB.kinds);
  const bandA = priceBandOf(item);
  const bandB = priceBandOf(other);
  const priceSim = bandA === null || bandB === null ? 1 : Math.max(0, 1 - Math.abs(bandA - bandB) / 5);
  const flagKeys = ['iap', 'sub', 'ads'];
  const flagSim = flagKeys.filter((key) => moneyA[key] === moneyB[key]).length / flagKeys.length;
  parts.money = kindSim * 0.5 + priceSim * 0.3 + flagSim * 0.2;

  // 플랫폼 — 후보가 '내가 쓰는 플랫폼'을 덮는지를 중요하게 본다. 더 많은 플랫폼을 지원한다고
  // 결이 멀어지지 않도록(예: Linux·macOS를 더 지원하는 VN) 포함도(containment)를 함께 쓴다.
  const platformsA = new Set(item.platforms || []);
  const platformsB = new Set(other.platforms || []);
  let covered = 0;
  for (const platform of platformsA) if (platformsB.has(platform)) covered += 1;
  const containment = platformsA.size ? covered / platformsA.size : 1;
  parts.platform = jaccardSets(platformsA, platformsB) * 0.4 + containment * 0.6;
  parts.verified = reviewTierOf(item) === reviewTierOf(other) ? 1 : 0;
  // 첫 장르는 데이터에서 그 항목을 정의하는 장르다 — '노트'가 겹치는 편악 앱과 '생산성'만 겹치는 앱을 가른다.
  const firstA = normToken(String((item.genres || [])[0] || '').replace(SIM_PAREN, ''));
  const firstB = normToken(String((other.genres || [])[0] || '').replace(SIM_PAREN, ''));
  parts.primary = firstA && firstB && firstA === firstB ? 1 : 0;

  let num = 0;
  let den = 0;
  for (const [key, weight] of Object.entries(SIMILARITY_WEIGHTS)) {
    const value = parts[key];
    if (value === null || value === undefined) continue;
    num += value * weight;
    den += weight;
  }
  const genres = sharedLabels(item.genres, other.genres);
  const tags = (item.taste_tags || []).filter((tag) => (other.taste_tags || []).includes(tag));
  return { score: den > 0 ? num / den : 0, parts, shared: { genres, tags } };
}

/**
 * 같은 비교군 안의 대체제 — 거름·조건부 항목 상세 하단과 추천 항목의 '같은 자리의 대안'에 붙인다.
 * 다른 비교군·도메인으로는 건너뛰지 않고, 추천 판정인 티어가 하나라도 있는 항목만 돌려준다.
 * 티어가 여러 개면(예: PC 1회 구매 + 모바일 무료) 추천 판정인 티어 중 점수가 가장 높은 것을 쓴다 —
 * 최소 비용 경로(recommended_path)가 조건부인 경우에도 그 항목을 대체제로 보여주기 위해서다.
 *
 * v3.61 — 정렬은 판정 점수 하나가 아니라 유사도(결)를 앞세우고 점수로 보정한다.
 * v3.59 — 미검수(auto_fact)는 판정이 없으므로 후보에서 빠진다(검수 완료가 항상 우선).
 */
export function alternatives(item, pool, settings) {
  const arenas = new Set(item?.arenas || []);
  const space = buildSimilaritySpace(pool || []);
  return (pool || [])
    .filter((other) => other.id !== item.id && (other.arenas || []).some((id) => arenas.has(id)))
    .filter((other) => isReviewed(other))
    .map((other) => {
      const evaluated = (other.tiers || []).map((tier) => ({ tier, evaluation: evaluateTier(other, tier, settings) }));
      const recommended = evaluated
        .filter((row) => row.evaluation.verdict === 'recommend')
        .sort((a, b) => (b.evaluation.score ?? -1) - (a.evaluation.score ?? -1))[0];
      const picked = recommended || {
        tier: recommendedTier(other) || (other.tiers || [])[0],
        evaluation: null,
      };
      const fallbackRow = evaluated.find((row) => row.tier === picked.tier);
      const sim = similarityBetween(item, other, space);
      return {
        item: other,
        tier: picked.tier,
        evaluation: picked.evaluation || (fallbackRow ? fallbackRow.evaluation : evaluateTier(other, picked.tier, settings)),
        similarity: sim.score,
        similarityParts: sim.parts,
        shared: sim.shared,
      };
    })
    .filter((row) => row.evaluation.verdict === 'recommend')
    .map((row) => ({
      ...row,
      rank: row.similarity * SIMILARITY_RANK_WEIGHT +
        ((row.evaluation.score ?? 0) / 100) * SIMILARITY_SCORE_WEIGHT,
    }))
    .sort((a, b) => b.rank - a.rank || b.similarity - a.similarity ||
      (b.evaluation.score ?? -1) - (a.evaluation.score ?? -1));
}

/** 비교 표에 쓸 하드 필터 적중 목록(유효 상태 기준, 거름으로 잡힌 것). */
export function failedFilters(evaluation) {
  return (evaluation?.blocking || []).slice();
}

/** impact 'optional' 로 차단되지 않은 확률형·P2W 적중(안내 배지용). */
export function optionalFilters(evaluation) {
  return (evaluation?.optionalFails || []).slice();
}

/** 티어의 확률형·P2W 강도 한 줄 — 대표 배지에 쓴다. */
export function monetizationImpactOf(evaluation) {
  const fails = (evaluation?.filterChecks || []).filter(
    (check) => check.impactKey && check.enabled && check.status === 'fail',
  );
  if (fails.some((check) => check.impact === 'core')) return 'core';
  if (fails.some((check) => check.impact === 'optional')) return 'optional';
  return 'none';
}

/** 공유·복사용 한 줄 요약 텍스트. (v3.83 — 점수 대신 등급) */
export function summaryText(item, tier, evaluation, options = {}) {
  // v3.59 — 미검수(auto_fact)에는 판정을 붙이지 않는다. 공유 요약도 같은 경계를 지킨다.
  const pending = isPending(item);
  const key = ratingOf(item);
  const meta = key ? RATING_META[key] : null;
  const parts = [
    `${item.name} — ${pending ? t('summary.pending') : t('rating.line', { grade: key, summary: meta.summary })}`,
    item.one_liner ? item.one_liner : '',
    tier?.label ? t('summary.tier', { tier: tier.label }) : '',
    (evaluation.optionalFails || []).length
      ? t('summary.optional', { list: evaluation.optionalFails.map((f) => f.label).join(', ') })
      : '',
    (evaluation.blocking || []).length
      ? t('summary.filters', { list: evaluation.blocking.map((f) => f.label).join(', ') })
      : '',
    item.assessed_at ? t('summary.assessed', { date: item.assessed_at }) : '',
    options.url ? t('summary.url', { url: options.url }) : '',
    t('summary.signature'),
  ];
  return parts.filter(Boolean).join('\n');
}
