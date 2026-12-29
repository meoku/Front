// 메뉴 등록 (PC)의 코너에 붙는 작은 창의 틀 (스티커, 사진)
import { css } from '@emotion/react';
import { ReactNode, useEffect, useRef } from 'react';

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
        right: -12px;
        top: calc(100% - 4px);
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
