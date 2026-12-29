// 휴대폰에서 아래에서 올라온 창을 쓸어내려 닫는다. 창이 열린 동안 뒤 화면이 끌려 움직이는 것도 막는다
import { RefObject, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

/** 이만큼 움직이면 방향을 정한다 */
const DECIDE_PX = 6;
/** 창 맨 위에서 X와 제목의 아래까지. 스크롤된 제목은 제목 줄로 보지 않는다 */
const GRIP_PX = 60;
/** 이보다 작게 가려진 것은 주소 줄이 접히는 것이다 */
const KEYBOARD_MIN = 120;
/** 손을 떼기 직전 이 동안의 빠르기를 잰다. 멈췄다 떼면 0이 된다 */
const SPEED_MS = 100;
const MOVE_MS = 200;

/** native: 브라우저에 맡긴다. block: 아무것도 움직이지 않는다 */
type Mode = 'undecided' | 'drag' | 'block' | 'native';

export const useSheetDrag = (
  ref: RefObject<HTMLElement>,
  onClose: () => void,
  enabled: boolean,
) => {
  const latest = useRef(onClose);
  latest.current = onClose;

  useEffect(() => {
    const sheet = ref.current;
    if (!enabled || !sheet) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    let mode: Mode = 'native';
    let start = { x: 0, y: 0 };
    let points: { y: number; t: number }[] = [];
    /** 닫히거나 제자리로 가는 중 */
    let timer: number | undefined;

    const moveTo = (transform: string, done?: () => void) => {
      const finish = () => {
        timer = undefined;
        sheet.style.transition = '';
        done?.();
      };
      sheet.style.transform = transform;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }
      sheet.style.transition = `transform ${MOVE_MS}ms ease-out`;
      timer = window.setTimeout(finish, MOVE_MS);
    };
    const goBack = () => moveTo('');
    const close = () =>
      moveTo('translateY(100%)', () => {
        flushSync(() => latest.current());
        // 저장 중이라 닫히지 않았다
        if (sheet.isConnected) goBack();
      });

    const decide = (e: TouchEvent, dx: number, dy: number): Mode => {
      const target = e.target as Element;
      const top = sheet.getBoundingClientRect().top;
      // 어두운 곳을 만져도 target 은 창이다
      const inside = start.y >= top;
      const onGrip =
        target.closest('[data-sheet-bar]') || (target.closest('h2') && start.y - top < GRIP_PX);
      const { clientHeight } = document.documentElement;
      const keyboard = clientHeight - (visualViewport?.height ?? clientHeight) > KEYBOARD_MIN;
      const down = dy > Math.abs(dx);
      const up = -dy > Math.abs(dx);

      const parents: Element[] = [];
      for (let el: Element | null = target; el; el = el === sheet ? null : el.parentElement)
        parents.push(el);
      const atTop = parents.every(({ scrollTop }) => scrollTop <= 0);

      if (down && inside && e.cancelable && (onGrip || (!keyboard && atTop))) return 'drag';
      // 막으면 키보드에 가려진 칸을 볼 수 없다
      if (keyboard) return 'native';
      if (!inside) return 'block';
      if (down) return atTop ? 'block' : 'native';
      const scrolls = parents.some((el) => {
        const { overflowX, overflowY } = getComputedStyle(el);
        return up
          ? /auto|scroll/.test(overflowY) && el.scrollTop + el.clientHeight < el.scrollHeight - 1
          : /auto|scroll/.test(overflowX) && el.scrollWidth > el.clientWidth;
      });
      return scrolls ? 'native' : 'block';
    };

    const onEnd = (e: TouchEvent) => {
      const dragged = mode === 'drag';
      mode = 'native';
      if (!dragged) return;
      // 손을 뗀 자리의 버튼이 눌리지 않게 한다
      if (e.cancelable) e.preventDefault();
      const y = e.changedTouches[0].clientY;
      const dy = y - start.y;
      const from = points.find(({ t }) => e.timeStamp - t < SPEED_MS);
      const speed = from ? (y - from.y) / Math.max(1, e.timeStamp - from.t) : 0;
      const far = dy > Math.min(120, sheet.offsetHeight / 4);
      if (e.type === 'touchend' && (far || (dy > 24 && speed > 0.5))) close();
      else goBack();
    };

    const onStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        if (mode === 'drag') goBack();
        mode = 'native';
        return;
      }
      if ((visualViewport?.scale ?? 1) > 1) mode = 'native';
      else mode = timer === undefined ? 'undecided' : 'block';
      const { clientX, clientY } = e.touches[0];
      start = { x: clientX, y: clientY };
      points = [{ y: clientY, t: e.timeStamp }];
      // 끄는 사이에 창 내용이 바뀌어 누른 것이 없어지면 손을 뗀 것이 창까지 오지 않는다. 누른 것에서 듣는다
      const target = e.target as HTMLElement;
      target.addEventListener('touchend', onEnd, { signal });
      target.addEventListener('touchcancel', onEnd, { signal });
    };

    const onMove = (e: TouchEvent) => {
      const { clientX, clientY } = e.touches[0];
      const dx = clientX - start.x;
      const dy = clientY - start.y;
      if (mode === 'undecided') {
        const next = decide(e, dx, dy);
        // 아이폰은 첫 움직임을 막지 않으면 스스로 스크롤을 시작하고, 그 뒤로는 막을 수 없다
        if (next === 'drag') e.preventDefault();
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= DECIDE_PX) return;
        mode = next;
        // 올라오는 움직임이 끝나기 전에는 그것이 transform 을 덮는다. 되살리면 다시 올라오므로 꺼 둔다
        if (mode === 'drag') sheet.style.animation = 'none';
      }
      if (mode !== 'drag' && mode !== 'block') return;
      if (e.cancelable) e.preventDefault();
      if (mode === 'block') return;
      points = points.filter(({ t }) => e.timeStamp - t < SPEED_MS);
      points.push({ y: clientY, t: e.timeStamp });
      sheet.style.transform = `translateY(${Math.max(0, dy)}px)`;
    };

    sheet.addEventListener('touchstart', onStart, { passive: true, signal });
    sheet.addEventListener('touchmove', onMove, { passive: false, signal });
    return () => {
      listeners.abort();
      clearTimeout(timer);
    };
  }, [ref, enabled]);
};
