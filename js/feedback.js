/**
 * 파로스 — 제보·요청 창구 (Google Form, v3.69)
 *
 * v3.68 까지는 `정정 제보` 가 GitHub 이슈 작성 페이지(이슈 템플릿 `correction.yml`)를 열었다.
 * 그 창구는 GitHub 계정과 이슈 작성법을 아는 사람만 쓸 수 있어, 비개발자가 판정 오류를 알리려면
 * 문턱이 높았다. v3.69 부터는 로그인·계정 없이 열리는 Google Form 하나로 모은다.
 *
 * 폼: runicatelier@gmail.com 소유 · 응답자 = 링크가 있는 모든 사용자(로그인·이메일 수집 없음)
 *   유형        entry.693599656  (객관식 — 옵션 문구를 그대로 보내야 선택된다)
 *   작품 이름·ID entry.969410051  (단답형, 선택)
 *   내용        entry.1046119890  (장문형, 필수 — 프리필하지 않는다)
 *   참고 URL    entry.141557475  (단답형, 선택)
 *
 * 폼 자체는 한국어로 만든다. 그래서 `type` 값은 화면 언어와 무관하게 항상 한국어 옵션 문구다
 * (영문 화면에서도 폼이 열리면 '정보/판정 정정 제보' 가 선택되어 있어야 한다).
 * 참조: handoffs/📝-룬아뜰리에-구글-폼-생성-파로스-피드백/form-reference.md
 */

export const FORM_VIEW_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSfhX0kjzgJsAkPQCtD4ivcZ48zpsrx-aiSFjKC8m8dID7wvpg/viewform';

/** 유형 옵션 문구 — 폼의 보기 문구와 한 글자도 달라선 안 된다(가운뎃점 `·`, 띄어쓰기 포함). */
export const FORM_TYPE = {
  correction: '정보/판정 정정 제보',
  request: '작품 추가 요청',
  opinion: '기능·UI 의견 / 버그 제보',
};

const ENTRY = {
  type: 'entry.693599656',
  item: 'entry.969410051',
  content: 'entry.1046119890',
  ref: 'entry.141557475',
};

/**
 * 미리 채운 폼 주소. 값이 없는 칸은 파라미터 자체를 넣지 않는다
 * (빈 `entry.*=` 는 프리필 링크를 어지럽히기만 한다).
 * @param {{type?: string, item?: string, content?: string, ref?: string}} fields
 */
export function formUrl({ type = '', item = '', content = '', ref = '' } = {}) {
  const params = new URLSearchParams();
  params.set('usp', 'pp_url');
  if (type) params.set(ENTRY.type, type);
  if (item) params.set(ENTRY.item, item);
  if (content) params.set(ENTRY.content, content);
  if (ref) params.set(ENTRY.ref, ref);
  return `${FORM_VIEW_URL}?${params.toString()}`;
}

/** 작품 상세의 `정정 제보` — 유형과 `작품 이름 · ID` 를 미리 채운다. */
export function correctionFormUrl(item) {
  return formUrl({
    type: FORM_TYPE.correction,
    item: `${item.name} (${item.id})`,
  });
}

/** 로그인 없이 여는 기본 폼 — 유형·칸을 비워 두어 방문자가 직접 고른다. */
export function openFormUrl() {
  return formUrl();
}
