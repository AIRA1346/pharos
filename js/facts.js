/**
 * Pharos — 데이터 문구의 사실 표기 정리(v3.78).
 *
 * 왜 필요한가
 *   모든 항목은 `review_tier: verified`(검수 완료)인데, 일부 자료 문장이 아직 확인하지 못한
 *   세부 필드를 '검수 전'이라고 적고 있었다. 화면에서는 그 문장이 그대로 보여 "검수 완료 100%"
 *   와 "'검수 전'" 이 한 화면에 겹쳐 모순처럼 읽혔다. 확인하지 못한 값은 '미확인'이지
 *   '검수 전'이 아니다 — 작품 전체의 검수 상태(auto_fact/pending)와 세부 필드의 미확인을 섞지 않는다.
 *
 * 무엇을 하는가
 *   자료에 남아 있는 '검수 전' 표기만 골라 '공개 자료로 미확인 / 공개 자료로 확인하지 못했다'로
 *   바꾼다. 판정·점수·필터 상태 같은 계산 입력은 건드리지 않는다(문자열만).
 *   `schema/validate.py` 의 같은 규칙(scripts/factual_copy.py)이 이 목록과 짝을 이룬다 —
 *   한쪽만 고치면 검증이 FAIL 한다.
 *
 * v3.82 — 기계가 만든 어색한 표기(`아카이브 아니오` · `archived false`)도 같은 방식으로 고친다.
 *   GitHub API 의 boolean 을 그대로 옮겨 적은 출처 메모가 화면과 정적 페이지에 그대로 보였다.
 */

const REWRITES = [
  // 확인하지 못한 세부 필드 — 사실에 맞는 '미확인' 문장으로.
  ['구조는 검수 전이다.', '구조는 공개 자료로 확인하지 못했다.'],
  ['여부도 검수 전이다.', '여부도 공개 자료로 확인하지 못했다.'],
  ['해석은 검수 전이다.', '해석은 공개 자료로 확인하지 못했다.'],
  ['여부는 검수 전', '여부는 공개 자료로 미확인'],
  ['과금은 검수 전', '과금은 공개 자료로 미확인'],
  ['한도는 검수 전', '한도는 공개 자료로 미확인'],
  ['구조는 검수 전', '구조는 공개 자료로 미확인'],
  // 폐기한 자동 추정값 — '검수 전 추정'이 아니라 '자동 추정'이다.
  ['검수 전 추정이라', '자동 추정이라'],
  ['심층 검수 전 자동 기록', '심층 검수 이전의 자동 기록'],
  // 영문 오버레이의 같은 표기.
  ['not reviewed yet', 'not confirmed from public sources'],
  ['pre-review auto estimate', 'earlier automatic estimate'],
  // v3.82 — GitHub API 의 boolean 을 그대로 옮겨 적은 출처 메모.
  ['아카이브 아니오', '아카이브 아님'],
  ['아카이브 예', '아카이브됨'],
  ['아카이브 false', '아카이브 아님'],
  ['아카이브 true', '아카이브됨'],
  ['archived false', 'not archived'],
  ['archived true', 'archived'],
];

/** 한 문자열의 '검수 전' 표기를 사실 표기로 바꾼다. 바뀔 것이 없으면 같은 문자열을 돌려준다. */
export function factText(value) {
  if (typeof value !== 'string') return value;
  if (!value.includes('검수 전') && !value.includes('not reviewed yet') && !value.includes('pre-review')
    && !value.includes('아카이브') && !value.includes('archived')) {
    return value;
  }
  let out = value;
  for (const [from, to] of REWRITES) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  // 목록에 없는 변형이 남아도 뜻이 뒤집히지 않게 마지막으로 바꾼다(검증기가 이 잔여를 잡는다).
  return out.split('검수 전').join('공개 자료로 미확인');
}

/** 자료 구조 전체(문자열·배열·객체)에 factText 를 적용한다. 바뀐 곳이 없으면 원본 참조를 돌려준다. */
export function factsClean(value) {
  if (typeof value === 'string') return factText(value);
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((row) => {
      const next = factsClean(row);
      if (next !== row) changed = true;
      return next;
    });
    return changed ? out : value;
  }
  if (value && typeof value === 'object') {
    let changed = false;
    const out = {};
    for (const [key, row] of Object.entries(value)) {
      const next = factsClean(row);
      out[key] = next;
      if (next !== row) changed = true;
    }
    return changed ? out : value;
  }
  return value;
}
