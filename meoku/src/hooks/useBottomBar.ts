// 휴대폰 화면 아래에 붙은 쓰는 칸을 키보드 바로 위에 둔다.
// 칸을 누르면 브라우저가 칸이 보이게 화면을 민다. 그동안 스크롤이나 칸을 옮기면 화면이 튀므로 다 멈춘 뒤에 맞춘다
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useVisualViewport } from './useVisualViewport';

/** 이보다 작게 가려진 것은 주소 줄이 접히는 것이다 */
const KEYBOARD_MIN = 120;
/** 칸을 누른 뒤 키보드가 다 올라오고 브라우저가 화면을 다 밀 때까지 */
const SETTLE_MS = 700;

const moveBy = (y: number) => {
  if (Math.abs(y) >= 1) window.scrollTo(0, window.scrollY + y);
};

export const useBottomBar = () => {
  const { height, offsetTop, covered } = useVisualViewport();
  const [moving, setMoving] = useState(false);
  /** 칸을 누른 뒤 손으로 넘겼다. 보던 자리를 더 옮기지 않는다 */
  const touched = useRef(false);
  const hidden = document.documentElement.clientHeight - height;
  /** 키보드의 높이와, 그중 화면이 덜 밀려 칸을 가린 높이. 화면이 움직이는 동안은 앞의 값을 쓴다 */
  const keyboard = useRef({ height: 0, covering: 0 });
  if (!moving)
    keyboard.current =
      isMobile && hidden > KEYBOARD_MIN
        ? { height: hidden, covering: covered }
        : { height: 0, covering: 0 };

  const [barHeight, setBarHeight] = useState(0);
  const observer = useRef<ResizeObserver>();
  const barNow = useRef<HTMLElement | null>(null);
  const barRef = useCallback((bar: HTMLElement | null) => {
    barNow.current = bar;
    observer.current?.disconnect();
    setBarHeight(bar?.offsetHeight ?? 0);
    if (!bar) return;
    observer.current = new ResizeObserver(() => setBarHeight(bar.offsetHeight));
    observer.current.observe(bar);
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    let timer: number | undefined;
    const settle = ({ target }: Event) => {
      if (!(target instanceof HTMLTextAreaElement)) return;
      touched.current = false;
      setMoving(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMoving(false), SETTLE_MS);
    };
    // 안드로이드는 키보드를 내려도 초점이 칸에 남아, 다시 누를 때 focusin 이 없다
    const reopen = (e: MouseEvent) => {
      if (e.target === document.activeElement && !keyboard.current.height) settle(e);
    };
    const release = () => {
      touched.current = true;
    };
    document.addEventListener('focusin', settle);
    document.addEventListener('click', reopen);
    document.addEventListener('touchmove', release, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', settle);
      document.removeEventListener('click', reopen);
      document.removeEventListener('touchmove', release);
    };
  }, []);

  // 줄이 늘어 칸이 커지면 그만큼 넘겨 칸 위에 보이던 글을 남긴다
  const lastBar = useRef(barHeight);
  useLayoutEffect(() => {
    const grown = barHeight - lastBar.current;
    const typing = document.activeElement instanceof HTMLTextAreaElement;
    if (isMobile && !moving && typing && lastBar.current && grown > 0) moveBy(grown);
    lastBar.current = barHeight;
  }, [barHeight]);

  // 화면이 멈춘 뒤 한 번만, 브라우저가 덜 밀어 가려진 만큼 넘긴다. 다 밀었으면 0이라 움직이지 않는다
  useEffect(() => {
    const field = document.activeElement;
    const { height: raised, covering } = keyboard.current;
    if (moving || touched.current || !raised || !(field instanceof HTMLTextAreaElement)) return;
    if (barHeight) {
      moveBy(covering);
      return;
    }
    // 답글을 쓰거나 고치는 칸은 글 사이에 있다. [등록]까지 보인다
    const form = field.closest('form');
    const below = form ? form.getBoundingClientRect().bottom + 12 - (offsetTop + height) : 0;
    if (below > 0) moveBy(below);
  }, [moving, keyboard.current.height > 0]);

  /** 새로 단 댓글처럼 다른 자리를 보인다. 등록하며 막 줄어든 칸의 높이는 직접 잰다 */
  const show = (end: HTMLElement) => {
    const barTop = offsetTop + height - (barNow.current?.offsetHeight ?? 0);
    moveBy(Math.max(0, end.getBoundingClientRect().bottom + 12 - barTop));
  };

  return {
    barRef,
    /** 칸과 키보드가 가리는 높이 */
    inset: Math.round(barHeight + keyboard.current.height),
    bottom: keyboard.current.covering,
    show,
  };
};
