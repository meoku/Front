import { css } from '@emotion/react';
import { Check } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { isMobile } from 'react-device-detect';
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
  /** 휴대폰 관리 화면에서도 원래 모양으로 */
  plain?: boolean;
  /** 놓을 자리. 넘기지 않으면 머리 아래 가운데 */
  className?: string;
}

/** 휴대폰 관리 화면: 머리에 겹쳐 띄워 아래의 버튼을 가리지 않고, 긴 문장은 줄을 바꾼다 */
const mobileCss = css`
  z-index: 60;
  top: 8px;
  height: auto;
  min-height: 56px;
  width: max-content;
  max-width: calc(100vw - 32px);
  padding: 8px 20px;
  font-size: var(--font_size_16);
  line-height: 1.4;
  white-space: normal;
  word-break: keep-all;
  a,
  button {
    position: relative;
    flex: none;
    /* 보이는 크기는 두고 누르는 곳만 48로 */
    &::after {
      content: '';
      position: absolute;
      inset: -7px 0;
    }
  }
`;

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
  plain = false,
}: ToastProps) => {
  const [held, setHeld] = useState(false);
  // 이용자 화면과, 휴대폰 머리가 없는 식당 목록은 원래 모양 그대로.
  const { pathname } = window.location;
  const mobileAdmin =
    isMobile && !plain && pathname.startsWith('/admin') && pathname !== '/admin/restaurants';

  useEffect(() => {
    if (held || persist) return;
    const timer = setTimeout(onClose, hasAction ? 6000 : done ? 2000 : 4000);
    return () => clearTimeout(timer);
  }, [held]);

  return (
    <div
      role="status"
      className={className}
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
        gap: 14px;
        box-sizing: border-box;
        height: 64px;
        padding: 0 24px;
        border: var(--border_default);
        border-radius: 16px;
        background: var(--background_color_02);
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
        font-size: var(--font_size_18);
        font-weight: var(--font_weight_bold);
        color: #000;
        white-space: nowrap;
        a,
        button {
          display: inline-flex;
          align-items: center;
          box-sizing: border-box;
          height: 36px;
          margin-left: 6px;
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
        ${mobileAdmin && mobileCss};
      `}
    >
      <span
        aria-hidden="true"
        css={css`
          display: flex;
          flex: none;
          align-items: center;
          justify-content: center;
          width: 28px;
          font-size: 28px;
          font-weight: 900;
          line-height: 1;
          color: ${done ? 'var(--color_01)' : ERROR};
        `}
      >
        {done ? <Check size={28} strokeWidth={4} /> : '!'}
      </span>
      {children}
    </div>
  );
};

export default Toast;
