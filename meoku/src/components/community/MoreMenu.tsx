// 글과 댓글의 [⋯]. 바깥을 누르거나 Esc 로 닫힌다
import { css } from '@emotion/react';
import { Ellipsis } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { ERROR } from '../admin/adminStyles';

interface MoreMenuProps {
  items: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean }[];
}

const MoreMenu = ({ items }: MoreMenuProps) => {
  const [open, setOpen] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const size = isMobile ? 44 : 32;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!areaRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div
      ref={areaRef}
      // Tab 으로 나가면 닫는다. 초점이 갈 곳이 없는 때(사파리의 누르기)는 두어 항목이 눌리게 한다
      onBlur={({ currentTarget, relatedTarget }) => {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (!open || e.key !== 'Escape') return;
        setOpen(false);
        buttonRef.current?.focus();
      }}
      css={css`
        position: relative;
        margin: 0 ${isMobile ? -12 : -6}px 0 auto;
      `}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="더 할 일"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        css={css`
          display: flex;
          align-items: center;
          justify-content: center;
          width: ${size}px;
          height: ${size}px;
          padding: 0;
          border: 0;
          border-radius: 8px;
          background: none;
          color: var(--color_05);
          cursor: pointer;
          &:hover {
            background: var(--color_02);
          }
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 1px;
          }
        `}
      >
        <Ellipsis size={20} strokeWidth={3} aria-hidden="true" />
      </button>
      {open && (
        <div
          // 사파리는 버튼을 눌러도 초점을 주지 않는다. 누르는 사이에 초점이 옮겨 메뉴가 닫히지 않게 한다
          onMouseDown={(e) => e.preventDefault()}
          css={css`
            position: absolute;
            z-index: 21;
            top: ${size + 2}px;
            right: 0;
            box-sizing: border-box;
            width: max-content;
            min-width: 136px;
            padding: 6px;
            border: var(--border_default);
            border-radius: 12px;
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          `}
        >
          {items.map(({ label, onClick, disabled, danger }) => (
            <button
              key={label}
              type="button"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                // 창을 닫으면 초점이 [⋯]로 돌아온다
                buttonRef.current?.focus();
                onClick();
              }}
              css={css`
                display: flex;
                align-items: center;
                width: 100%;
                height: 44px;
                padding: 0 12px;
                white-space: nowrap;
                border: 0;
                border-radius: 8px;
                background: none;
                font-family: inherit;
                font-size: var(--font_size_14);
                color: ${danger ? ERROR : 'var(--color_06)'};
                cursor: pointer;
                &:hover {
                  background: var(--background_color_01);
                }
                &:focus-visible {
                  outline: 2px solid var(--color_06);
                }
                &:disabled {
                  background: none;
                  color: var(--color_05);
                  cursor: default;
                }
              `}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default MoreMenu;
