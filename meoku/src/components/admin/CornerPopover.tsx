// 메뉴 등록 (PC)의 코너에 붙는 작은 창의 틀 (스티커, 사진)
import { css } from '@emotion/react';
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

const EDGE = 8;
/** 위로 열 때 코너 아랫줄의 버튼을 가리지 않는 높이 */
export const BUTTON_ROW = 44;

/**
 * 아래 자리가 모자라면 버튼 위로 열고, 왼쪽으로 넘치면 그만큼 밀어 넣는다.
 * 넘기는 상자의 위로 나간 곳은 넘겨서도 볼 수 없어, 상자 안에 다 들어갈 때만 위로 연다
 */
export const placeOf = (popover: HTMLElement) => {
  const corner = popover.offsetParent?.getBoundingClientRect();
  if (!corner) return { up: false, shift: 0 };
  let box = popover.parentElement;
  while (box && getComputedStyle(box).overflowX === 'visible') box = box.parentElement;
  const { left, top, bottom } = (box ?? document.documentElement).getBoundingClientRect();
  const below = Math.min(window.innerHeight, bottom) - corner.bottom;
  const height = popover.offsetHeight + EDGE;
  const above = corner.bottom - BUTTON_ROW;
  return {
    up: height > below && above - Math.max(0, top) > below && above - top >= height,
    shift: Math.max(0, left + EDGE - (corner.right + 12 - popover.offsetWidth)),
  };
};

interface CornerPopoverProps {
  heading: string;
  /** 창의 접근성 이름 */
  label: string;
  /** 코너 이름 */
  title: string;
  /** 이 창을 여닫는 버튼의 선택자. 그 버튼은 바깥으로 치지 않는다 */
  chip: string;
  onClose: () => void;
  children: ReactNode;
}

/** 바깥을 누르거나 Esc로 닫힌다 */
const CornerPopover = ({ heading, label, title, chip, onClose, children }: CornerPopoverProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<ReturnType<typeof placeOf> | null>(null);
  const { up, shift } = place ?? { up: false, shift: 0 };

  // 전에 올린 사진이 늦게 와 창이 커질 때도 다시 잰다
  useLayoutEffect(() => {
    const popover = ref.current;
    if (!popover) return;
    const measure = () => setPlace(placeOf(popover));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(popover);
    return () => observer.disconnect();
  }, []);

  // 자리를 잡은 뒤에 초점을 준다. 먼저 주면 브라우저가 옛 자리로 화면을 넘긴다.
  // 열 때 한 번만 한다. 나중에 창 크기가 바뀌어도 이용자가 넘긴 화면을 끌고 오지 않는다
  const opened = useRef(false);
  useEffect(() => {
    const popover = ref.current;
    if (!place || !popover || opened.current) return;
    opened.current = true;
    if (!popover.contains(document.activeElement))
      popover.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    popover.scrollIntoView({ block: 'nearest' });
  }, [place]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      // 칩 자체 클릭은 칩의 토글이 처리한다
      if (target.closest(chip)) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [chip, onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      css={css`
        position: absolute;
        z-index: 5;
        box-sizing: border-box;
        width: 300px;
        padding: 14px 16px 16px;
        background: var(--background_color_02);
        border: 1px solid var(--color_03);
        border-radius: 15px;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
        text-align: left;
      `}
      style={{ right: -12 - shift, ...(up ? { bottom: BUTTON_ROW } : { top: 'calc(100% - 4px)' }) }}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
        `}
      >
        <b
          css={css`
            font-size: 15px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          {heading}
        </b>
        <span
          css={css`
            flex: 1;
            font-size: 12px;
            color: var(--color_05);
          `}
        >
          {title}
        </span>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          css={css`
            display: flex;
            width: 28px;
            height: 28px;
            align-items: center;
            justify-content: center;
            padding: 0;
            border: none;
            background: none;
            cursor: pointer;
          `}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path
              d="M6 6 L14 14 M14 6 L6 14"
              stroke="#333333"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
};

export default CornerPopover;
