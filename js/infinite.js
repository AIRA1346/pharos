/* v4.44 — 스크롤을 아래로 내리면 '더 보기'를 누르지 않아도 다음 묶음을 자동으로 불러온다.
 *
 *   · IntersectionObserver 로 '더 보기' 버튼(#encMore · #genreMore)을 지켜보다가,
 *     화면 아래 200px 안에 들어오면 같은 동작(limit += 한 묶음)을 대신 실행한다.
 *   · 버튼 자체는 그대로 남겨 둔다 — 터치·키보드로 직접 누르는 수동 경로이자,
 *     IntersectionObserver 가 없는 브라우저의 대체 경로다.
 *   · 다시 그릴 때마다(목록·필터·검색·탭 전환) 이전 관찰자를 반드시 끊고 새로 연결한다.
 *     더 보여 줄 항목이 없어 버튼이 숨겨지면(observeMore 호출 시 hidden) 관찰하지 않는다.
 *   · 관찰자가 한 번 깨어나면 즉시 끊은 뒤 onHit 를 부르므로, 같은 교차에 대해 두 번 불리지 않는다.
 *     onHit 가 다시 그린 화면이 observeMore 를 다시 부르면 새 상태에서 이어서 관찰한다.
 */
let observer = null;

/** 지금 걸린 '더 보기' 관찰자를 모두 끊는다. 화면이 바뀔 때마다 호출한다. */
export function stopMore() {
  if (!observer) return;
  try {
    observer.disconnect();
  } catch {
    /* 이미 끊긴 관찰자 */
  }
  observer = null;
}

/**
 * '더 보기' 버튼이 화면 가까이 들어오면 onHit 를 한 번 부른다.
 * @param {Element|null} el  '더 보기' 버튼(#encMore · #genreMore)
 * @param {() => void} onHit  버튼을 눌렀을 때와 같은 동작
 */
export function observeMore(el, onHit) {
  stopMore();
  if (!el || el.hidden || el.disabled) return;
  if (typeof IntersectionObserver === 'undefined') return;
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      stopMore();
      onHit();
    },
    { rootMargin: '200px 0px' },
  );
  observer.observe(el);
}
