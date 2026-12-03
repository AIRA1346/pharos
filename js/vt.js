/**
 * Pharos — View Transitions API 래퍼 (v3.68 · 의존성 0 · 점진적 향상)
 *
 * 이 사이트는 빌드 도구 없이 순수 ES 모듈로 동작한다. 화면 전환 연속성(탭 크로스페이드,
 * 카드 → 상세 모달 아이콘 모프)도 같은 원칙으로, 라이브러리 없이 브라우저 기본 API만 쓴다.
 *
 *   · `document.startViewTransition` 이 없는 브라우저(Firefox 143 이하 등)에서는 그냥 즉시 실행한다.
 *   · `prefers-reduced-motion: reduce` 사용자에게는 전환을 걸지 않는다(브라우저가 대신 꺼 주지 않는다).
 *   · 전환 중에 또 전환이 시작되면(빠른 연타) 새 전환을 만들지 않고 즉시 실행한다 — DOM 은 그대로 갱신된다.
 *   · 전환이 어떤 이유로 실패해도 update 는 반드시 한 번 실행되고, 그 결과는 그대로 돌려준다.
 *
 * 모프(공유 요소)는 이름 하나(`pharos-morph`)를 카드 아이콘 → 모달 아이콘으로 넘겨 쓰는 방식이다.
 * 같은 이름을 가진 요소가 둘 이상이면 브라우저가 전환을 건너뛰므로, 이름은 반드시 새 스냅샷을
 * 찍기 전(update 콜백 안)에 옮기고, 전환이 끝나면 지운다.
 */

export const MORPH = 'pharos-morph';

let running = 0;

/** 이 브라우저에서 View Transition 을 쓸 수 있는가(모션 감속 설정 포함). */
export function viewTransitionsReady() {
  if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') return false;
  const mq = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  return !(mq && mq.matches);
}

function resolve(target) {
  if (!target) return null;
  if (typeof target === 'function') {
    try {
      return target();
    } catch {
      return null;
    }
  }
  return target;
}

function setVtName(el, name) {
  if (!el || !el.style) return;
  el.style.viewTransitionName = name;
}

/**
 * update 를 View Transition 으로 감싼다.
 *
 * @param {() => any} update 새 화면을 그리는 함수(동기·비동기 모두).
 * @param {{ morphFrom?: Element|(() => Element|null), morphTo?: Element|(() => Element|null), name?: string }} opts
 *   morphFrom  전환 전 스냅샷에서 이름을 가질 요소(예: 클릭한 카드의 포스터)
 *   morphTo    전환 후 스냅샷에서 같은 이름을 이어받을 요소(예: 모달 아이콘)
 * @returns {Promise<any>} update 의 결과
 */
export function startViewTransition(update, opts = {}) {
  const run = () => Promise.resolve().then(update);
  if (!viewTransitionsReady() || running > 0) return run();

  const name = opts.name || MORPH;
  const from = resolve(opts.morphFrom);
  if (from) setVtName(from, name);

  let result;
  let toEl = null;
  let transition;
  try {
    transition = document.startViewTransition(async () => {
      try {
        result = await update();
      } finally {
        if (from) setVtName(from, '');
        toEl = resolve(opts.morphTo);
        if (toEl) setVtName(toEl, name);
      }
    });
  } catch {
    if (from) setVtName(from, '');
    return run();
  }

  running += 1;
  const done = () => {
    running = Math.max(0, running - 1);
    if (toEl) setVtName(toEl, '');
  };
  transition.finished.then(done, done);
  return transition.updateCallbackDone.then(() => result);
}

/** 카드 요소에서 모프에 쓸 아이콘을 찾는다. */
export function iconOf(el) {
  if (!el || typeof el.querySelector !== 'function') return null;
  return el.querySelector('.item-icon') || (el.classList && el.classList.contains('item-icon') ? el : null);
}
