/**
 * Pharos — Lucide 아이콘 (인라인 SVG, CDN 없음)
 *
 * 출처: lucide-icons/lucide `lucide-static` (ISC). Feather 유래 아이콘은 MIT —
 * 두 고지 모두 Lucide 저장소의 LICENSE 에 함께 있다. 필요한 도형(path)만 문자열로
 * 옮겨 왔고, 마크업은 저장소 SVG 와 같은 24×24 viewBox · fill none · round cap 이다.
 *
 * 굵기는 사이트 규격(stroke-width 1.9)으로 통일한다 — 등대 탭 인라인 SVG(LH_TAB_ICON)와
 * 같은 값이라, 아이콘끼리 나란히 놓아도 선이 굵고 얇은 차이가 생기지 않는다.
 * 색은 currentColor 라서 비활성=뮤트, 활성=금색 같은 CSS 색 규칙을 그대로 따라간다.
 */

const LUCIDE_PATHS = {
  /* 테마 전환 — 달/해 겹침 */
  'sun-moon': `<path d="M12 2v2"/><path d="M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715"/><path d="M16 12a4 4 0 0 0-4-4"/><path d="m19 5-1.256 1.256"/><path d="M20 12h2"/>`,
  /* 보관함 — 빈 상태 */
  bookmark: `<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>`,
  /* 보관함 — 보관된 상태(체크) */
  'bookmark-check': `<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/><path d="m9 10 2 2 4-4"/>`,
  /* 도움말 */
  'circle-question-mark': `<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>`,
  /* 내 기준 미세조정 */
  'sliders-horizontal': `<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>`,
  /* 제보·요청 (v3.69) — 말풍선 */
  'message-circle': `<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>`,
  /* 추천 */
  compass: `<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>`,
  /* 도감 */
  'book-open': `<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>`,
  /* 닫기 */
  x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
  /* 검색 */
  search: `<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>`,
  /* 공유(v3.78) — 보관함 링크 복사 */
  share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>`,
  /* 등대 — v3.56 손으로 그린 사이트 고유 라인 드로잉(히어로 등대와 같은 결). Lucide 가 아니라
     같은 규격(24×24 · 1.9 · round)으로 맞춘 자체 아이콘이다. */
  lighthouse: `<path d="M12 2.4v1.6M9.2 7.2 12 3.4l2.8 3.8M9.9 7.2v3.4h4.2V7.2M8.6 10.6h6.8M9.9 10.6 8.2 20.4h7.6l-1.7-9.8M6.8 20.4h10.4M9.4 13.6h5.2M8.8 17h6.4M9.9 8.6 6.2 7.6M14.1 8.6l3.7-1"/>`,
};

const NAMES = Object.keys(LUCIDE_PATHS);

/** 아이콘 이름 → `<svg class="ico ...">` 문자열. 모르는 이름은 빈 문자열(레이아웃을 흔들지 않는다). */
export function icon(name, className = '') {
  const body = LUCIDE_PATHS[name];
  if (!body) return '';
  const cls = className ? `ico ${className}` : 'ico';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** 이미 있는 요소의 내용을 아이콘으로 바꾼다(보관함 토글처럼 상태가 바뀌는 버튼). */
export function setIcon(el, name, className = '') {
  if (!el) return;
  el.innerHTML = icon(name, className);
}

/**
 * index.html 의 `<span data-icon="bookmark">` 자리표시자를 SVG 로 채운다.
 * 정적 마크업에 경로를 복사해 두면 icons.js 와 두 벌이 되므로, HTML 에는 이름만 둔다.
 */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.dataset.iconDone === '1') return;
    el.innerHTML = icon(el.dataset.icon, el.dataset.iconClass || '');
    el.dataset.iconDone = '1';
  });
}

export function iconNames() {
  return [...NAMES];
}
