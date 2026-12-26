import { css } from '@emotion/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccountMenu } from '../../hooks/useAccountMenu';
import { rememberReturnTo } from '../../utils/returnTo';

export const Avatar = () => (
  <span
    css={css`
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--color_02);
    `}
  >
    <img src="/icMain_modal.png" alt="" width={20} height={23} />
  </span>
);

const itemCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 10px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  text-decoration: none;
  color: var(--color_06);
  cursor: pointer;
  &:hover {
    background: var(--background_color_01);
  }
`;

type ProfileMenuProps = NonNullable<ReturnType<typeof useAccountMenu>> & { onLogout: () => void };

/** PC 맨 윗줄 오른쪽의 프로필. 누르면 아래로 펼쳐진다 (시안 5-2) */
const ProfileMenu = ({ name, items, onLogout }: ProfileMenuProps) => {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={boxRef}
      // Tab 으로 밖에 나가면 닫는다
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      css={css`
        position: relative;
      `}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        css={css`
          display: flex;
          align-items: center;
          gap: 10px;
          height: 44px;
          padding: 0 8px 0 4px;
          border: 0;
          border-radius: var(--radius_widget);
          background: none;
          font-family: inherit;
          font-size: var(--font_size_16);
          white-space: nowrap;
          color: var(--color_06);
          cursor: pointer;
          &:hover {
            background: var(--background_color_01);
          }
          svg {
            color: var(--color_05);
          }
        `}
      >
        <Avatar />
        {name}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          css={css`
            position: absolute;
            top: 60px;
            right: 0;
            z-index: 50;
            box-sizing: border-box;
            width: 220px;
            padding: 8px;
            border: var(--border_default);
            border-radius: var(--radius_widget);
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          `}
        >
          <p
            css={css`
              margin-bottom: 6px;
              padding: 12px 12px 14px;
              border-bottom: 1px solid var(--color_02);
              font-size: var(--font_size_16);
              font-weight: var(--font_weight_bold);
              color: var(--color_06);
            `}
          >
            {name}
          </p>
          {items.map(({ label, to }) => (
            <Link
              key={label}
              to={to}
              onClick={() => {
                setOpen(false);
                // 관리 화면에서 로그아웃하고 다시 로그인하면 관리 화면이 나와야 한다
                if (!to.startsWith('/admin')) rememberReturnTo();
              }}
              css={itemCss}
            >
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={onLogout}
            css={[
              itemCss,
              css`
                color: var(--color_05);
              `,
            ]}
          >
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
