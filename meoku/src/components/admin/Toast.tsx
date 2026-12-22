import { css } from '@emotion/react';
import { ReactNode, useEffect, useState } from 'react';

const SHOW_MS = 6000;

interface ToastProps {
  /** 뒤에 붙는 링크나 버튼까지 넣을 수 있다 */
  children: ReactNode;
  onClose: () => void;
  /** 저절로 사라지지 않는다 */
  persist?: boolean;
  /** 놓을 자리. 넘기지 않으면 머리 아래 가운데 */
  className?: string;
}

/**
 * 잠깐 겹쳐 떴다 사라지는 알림. 아래 내용을 밀지 않는다.
 * 마우스를 올리거나 안의 링크에 초점이 있는 동안은 사라지지 않는다.
 * 같은 문장을 다시 띄울 때는 key 를 바꾼다.
 */
const Toast = ({ children, onClose, className, persist = false }: ToastProps) => {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || persist) return;
    const timer = setTimeout(onClose, SHOW_MS);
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
        gap: 18px;
        box-sizing: border-box;
        height: 48px;
        padding: 0 18px;
        border-radius: 10px;
        background: var(--color_06);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        font-size: var(--font_size_14);
        color: var(--background_color_02);
        white-space: nowrap;
        a,
        button {
          display: inline-flex;
          align-items: center;
          box-sizing: border-box;
          height: 32px;
          padding: 0 10px;
          border: 1px solid var(--background_color_02);
          border-radius: 8px;
          background: none;
          font-family: inherit;
          font-size: 13px;
          font-weight: var(--font_weight_bold);
          color: var(--background_color_02);
          text-decoration: none;
          cursor: pointer;
        }
      `}
    >
      {children}
    </div>
  );
};

export default Toast;
