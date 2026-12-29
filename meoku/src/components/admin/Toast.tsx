import { css } from '@emotion/react';
import { Check } from 'lucide-react';
import {
  CSSProperties,
  ReactNode,
  RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { isMobile } from 'react-device-detect';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { ERROR } from './adminStyles';

interface ToastProps {
  /** 뒤에 붙는 링크나 버튼까지 넣을 수 있다 */
  children: ReactNode;
  onClose: () => void;
  /** 저장·삭제·복사가 끝났다: 주황 체크, 2초. 아니면 느낌표, 4초 */
  done?: boolean;
  /** 누를 것이 있으면 6초 */
  hasAction?: boolean;
  /** 저절로 사라지지 않는다 */
  persist?: boolean;
  /** PC에서 놓을 자리. 넘기지 않으면 머리 아래 가운데 */
  className?: string;
}

/** 휴대폰은 PC와 같은 모양에서 크기만 한 단계 작다 */
const mobileCss = css`
  z-index: 60;
  gap: 8px;
  min-height: 40px;
  /* 누를 것이 없는 알림은 아래의 버튼을 막지 않는다 */
  &:not(:has(a, button)) {
    pointer-events: none;
  }
  padding: 9px 16px;
  border-radius: 10px;
  font-size: var(--font_size_14);
  line-height: 20px;
  a,
  button {
    position: relative;
    margin: -4px 0 -4px 4px;
    padding: 0 10px;
    /* 보이는 크기는 두고 누르는 곳만 48로 */
    &::after {
      content: '';
      position: absolute;
      inset: -11px 0;
    }
  }
`;

const ICON = isMobile ? 16 : 20;

/** 알림과 아래에 붙은 것 사이 */
const GAP = 12;

/** 휴대폰: 지금 보이는 곳에서 키보드와 아래에 붙은 것(data-bottom-bar) 바로 위. PC는 쓰지 않는다 */
const useAboveBottom = (ref: RefObject<HTMLElement>) => {
  const { height, offsetTop } = useVisualViewport();
  const [spot, setSpot] = useState<CSSProperties>();
  useLayoutEffect(() => {
    if (!isMobile) return;
    const dialog = ref.current?.closest('dialog');
    const findBars = () =>
      [...document.querySelectorAll('[data-bottom-bar]')].filter(
        (bar) => bar.closest('dialog') == dialog && bar.clientHeight > 0,
      );
    const place = () => {
      const end = offsetTop + height;
      const tops = findBars()
        .map((bar) => bar.getBoundingClientRect().top)
        .filter((top) => top < end);
      const top = Math.min(end, ...tops) - GAP;
      // 내용이 옆으로 넘치는 화면은 100vw 와 bottom 이 보이는 곳보다 크다
      const { width, scale, offsetLeft } = window.visualViewport ?? {
        width: window.innerWidth,
        scale: 1,
        offsetLeft: 0,
      };
      const zoomed = scale > 1;
      const seen = zoomed ? width * scale : width;
      setSpot({
        position: 'fixed',
        bottom: 'auto',
        top: tops.length > 0 ? top : `calc(${top}px - env(safe-area-inset-bottom))`,
        left: (zoomed ? 0 : offsetLeft) + seen / 2,
        maxWidth: seen - 32,
        transform: 'translate(-50%, -100%)',
      });
    };
    place();
    const resized = new ResizeObserver(place);
    findBars().forEach((bar) => resized.observe(bar));
    // 떠 있는 동안 아래에 붙은 것이 생기거나 없어진다 (로그아웃, 먹구 버튼)
    const changed = new MutationObserver(place);
    changed.observe(document.body, { childList: true, subtree: true });
    return () => {
      resized.disconnect();
      changed.disconnect();
    };
  }, [height, offsetTop]);
  return spot;
};

/** 지금 떠 있는 알림을 닫는다. 한 화면의 다른 곳에서 띄운 알림과 겹치지 않게 한다 */
let closeShown: (() => void) | null = null;

/**
 * 잠깐 겹쳐 떴다 사라지는 알림. 아래 내용을 밀지 않는다.
 * 마우스를 올리거나 안의 링크에 초점이 있는 동안은 사라지지 않는다.
 * 같은 문장을 다시 띄울 때는 key 를 바꾼다.
 */
const Toast = ({
  children,
  onClose,
  className,
  done = false,
  hasAction = false,
  persist = false,
}: ToastProps) => {
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const spot = useAboveBottom(ref);

  // 새 알림이 뜨면 앞의 것은 사라진다. 저절로 사라지지 않는 알림은 남는다
  useEffect(() => {
    if (persist) return;
    closeShown?.();
    closeShown = onClose;
    return () => {
      if (closeShown === onClose) closeShown = null;
    };
  }, []);

  useEffect(() => {
    if (held || persist) return;
    const timer = setTimeout(onClose, hasAction ? 6000 : done ? 2000 : 4000);
    return () => clearTimeout(timer);
  }, [held]);

  return (
    <div
      ref={ref}
      role="status"
      className={className}
      // 부르는 쪽이 정한 PC 자리(className)보다 앞선다
      style={spot}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      css={css`
        position: fixed;
        z-index: 20;
        top: 100px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 10px;
        box-sizing: border-box;
        /* 얇은 한 줄. 길 때만 두 줄 */
        width: max-content;
        max-width: 760px;
        min-height: 44px;
        padding: 10px 18px;
        border: var(--border_default);
        border-radius: 12px;
        background: var(--background_color_02);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
        font-size: var(--font_size_16);
        font-weight: var(--font_weight_medium);
        line-height: 22px;
        color: var(--color_06);
        word-break: keep-all;
        a,
        button {
          display: inline-flex;
          flex: none;
          align-items: center;
          box-sizing: border-box;
          height: 28px;
          /* 버튼이 있어도 한 줄 높이가 그대로다 */
          margin: -3px 0 -3px 6px;
          padding: 0 12px;
          border: 1px solid var(--color_06);
          border-radius: 8px;
          background: none;
          font-family: inherit;
          font-size: var(--font_size_14);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
          text-decoration: none;
          cursor: pointer;
        }
        ${isMobile && mobileCss};
      `}
    >
      <span
        aria-hidden="true"
        css={css`
          display: flex;
          flex: none;
          align-items: center;
          justify-content: center;
          width: ${ICON}px;
          font-size: ${ICON}px;
          font-weight: 900;
          line-height: 1;
          color: ${done ? 'var(--color_01)' : ERROR};
        `}
      >
        {done ? <Check size={ICON} strokeWidth={4} /> : '!'}
      </span>
      {children}
    </div>
  );
};

export default Toast;
