// 휴대폰 화면 아래에 붙은 쓰는 칸을 키보드 바로 위에 두고, 칸 위에 보이던 글을 그대로 칸 위에 남긴다.
// 아이폰과 안드로이드 모두 키보드가 올라와도 화면 높이가 줄지 않아 보이는 자리(visualViewport)로 잰다
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useVisualViewport } from './useVisualViewport';

/** 이보다 작게 가려진 것은 주소 줄이 접히는 것이다 */
const KEYBOARD_MIN = 120;
/** 키보드가 다 올라오거나 내려갈 때까지. 그동안 브라우저가 화면을 밀어도 보던 자리를 지킨다 */
const SETTLE_MS = 700;

/** 보이는 자리의 맨 위. scrollY 는 키보드에 밀린 만큼을 아이폰에서만 더하므로 쓰지 않는다 */
const pageTop = () => window.visualViewport?.pageTop ?? window.scrollY;
const moveBy = (y: number) => {
  if (Math.abs(y) >= 1) window.scrollTo(0, window.scrollY + y);
};

export const useBottomBar = () => {
  const { height, offsetTop, covered } = useVisualViewport();
  const hidden = document.documentElement.clientHeight - height;
  const keyboard = isMobile && hidden > KEYBOARD_MIN ? hidden : 0;

  const [barHeight, setBarHeight] = useState(0);
  const observer = useRef<ResizeObserver>();
  const barRef = useCallback((bar: HTMLElement | null) => {
    observer.current?.disconnect();
    setBarHeight(bar?.offsetHeight ?? 0);
    if (!bar) return;
    observer.current = new ResizeObserver(() => setBarHeight(bar.offsetHeight));
    observer.current.observe(bar);
  }, []);

  /** 칸과 키보드가 가리는 높이 */
  const inset = Math.round(barHeight + keyboard);
  const insetNow = useRef(inset);
  insetNow.current = inset;
  /** 칸 바로 위에 보이던 자리. 가리는 높이가 바뀌어도 그대로 둔다 */
  const place = useRef(0);
  const settleUntil = useRef(0);
  const lastInset = useRef(inset);

  useEffect(() => {
    if (!isMobile) return;
    const keep = () => {
      if (performance.now() > settleUntil.current) place.current = pageTop() - insetNow.current;
    };
    const settle = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLTextAreaElement)) return;
      keep();
      settleUntil.current = performance.now() + SETTLE_MS;
    };
    // 손으로 넘기기 시작하면 더 지키지 않는다
    const release = () => {
      settleUntil.current = 0;
    };
    keep();
    window.addEventListener('scroll', keep, { passive: true });
    window.visualViewport?.addEventListener('scroll', keep);
    document.addEventListener('touchmove', release, { passive: true });
    document.addEventListener('focusin', settle);
    document.addEventListener('focusout', settle);
    return () => {
      window.removeEventListener('scroll', keep);
      window.visualViewport?.removeEventListener('scroll', keep);
      document.removeEventListener('touchmove', release);
      document.removeEventListener('focusin', settle);
      document.removeEventListener('focusout', settle);
    };
  }, []);

  useLayoutEffect(() => {
    const field = document.activeElement;
    const typing = field instanceof HTMLTextAreaElement;
    const changed = lastInset.current !== inset;
    lastInset.current = inset;
    const settling = performance.now() < settleUntil.current;
    if (!isMobile || !(settling || (typing && changed))) {
      place.current = pageTop() - inset;
      return;
    }
    if (barHeight) {
      const { scrollHeight, clientHeight } = document.documentElement;
      moveBy(Math.min(place.current + inset, scrollHeight - clientHeight) - pageTop());
      return;
    }
    // 답글을 쓰거나 고치는 칸은 글 사이에 있다. [등록]까지 키보드 위에 보인다
    const form = typing && keyboard ? field.closest('form') : null;
    const below = form ? form.getBoundingClientRect().bottom + 12 - (offsetTop + height) : 0;
    if (below > 0) moveBy(below);
  }, [inset, offsetTop]);

  /** 새로 단 댓글처럼 다른 자리를 보인다. 지키던 자리로 되돌아가지 않게 새 자리를 기억한다 */
  const show = (end: HTMLElement) => {
    moveBy(Math.max(0, end.getBoundingClientRect().bottom + 12 - (offsetTop + height - barHeight)));
    place.current = pageTop() - inset;
  };

  return { barRef, inset, bottom: keyboard ? covered : 0, show };
};
