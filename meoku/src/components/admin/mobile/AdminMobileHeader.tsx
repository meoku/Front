// SCR-MENU-0014 휴대폰 관리 화면의 머리, 화면 이름 줄, 메뉴 펼침
import { css, Global } from '@emotion/react';
import { Lock } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import icHamburger from '/icHamburger.svg';
import type { useAdminMenu } from '../../../hooks/useAdminMenu';
import { usePopupBack } from '../../../hooks/usePopupBack';
import { tagCss } from '../../community/communityStyles';
import { dotCss } from '../adminStyles';

const itemCss = css`
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  height: 48px;
  padding: 0 20px 0 42px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_16);
  color: var(--color_06);
  text-align: left;
  text-decoration: none;
  &[aria-current='page'] {
    font-weight: var(--font_weight_bold);
  }
`;

const smallItemCss = css`
  font-size: var(--font_size_14);
`;

interface AdminMobileHeaderProps {
  menu: ReturnType<typeof useAdminMenu>;
  onLogout: () => void;
}

const AdminMobileHeader = ({ menu, onLogout }: AdminMobileHeaderProps) => {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  // 닫으면 누른 항목이 없어지므로 초점을 메뉴 버튼으로 돌려준다
  const close = () => {
    setOpen(false);
    menuButton.current?.focus({ preventScroll: true });
  };
  usePopupBack(close, open);
  const { me, admin, pathname, tabs, passwordFirst, restaurantName, addressCode, isPrivate } = menu;
  const title = tabs.find((tab) => tab.path === pathname)?.label;

  return (
    <>
      <header
        css={css`
          position: relative;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-sizing: border-box;
          height: 56px;
          padding: 0 4px 0 16px;
          border-bottom: var(--border_default);
          background: var(--background_color_02);
        `}
      >
        <span
          css={css`
            font-size: 26px;
            font-weight: 800;
            color: var(--color_01);
          `}
        >
          먹구
          <small
            css={css`
              margin-left: 10px;
              font-size: var(--font_size_14);
              font-weight: var(--font_weight_bold);
              color: var(--color_05);
            `}
          >
            {me && (admin ? '최고 관리자' : '식당 관리자')}
          </small>
        </span>
        <button
          ref={menuButton}
          type="button"
          aria-label="메뉴"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          css={css`
            display: flex;
            align-items: center;
            justify-content: center;
            width: 48px;
            height: 48px;
            padding: 0;
            border: 0;
            background: none;
          `}
        >
          <img src={icHamburger} alt="" />
        </button>
        {open && (
          <nav
            aria-label="관리자 메뉴"
            css={css`
              position: absolute;
              top: 56px;
              left: 0;
              box-sizing: border-box;
              width: 100%;
              max-height: calc(100vh - 56px);
              max-height: calc(100dvh - 56px);
              overflow-y: auto;
              padding: 0 0 8px;
              background: var(--background_color_02);
              box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
            `}
          >
            {/* 임시 비밀번호 계정의 메뉴에는 로그아웃만 */}
            {!passwordFirst && me && (
              <>
                <p
                  css={css`
                    display: flex;
                    align-items: baseline;
                    gap: 8px;
                    margin: 0 0 6px;
                    padding: 18px 20px 18px 42px;
                    border-bottom: 1px solid var(--color_02);
                    font-size: var(--font_size_16);
                    font-weight: var(--font_weight_bold);
                    color: var(--color_06);
                    overflow-wrap: anywhere;
                  `}
                >
                  {restaurantName}
                  <span
                    css={css`
                      font-size: var(--font_size_14);
                      font-weight: 400;
                      color: var(--color_05);
                    `}
                  >
                    {me.id}
                  </span>
                </p>
                {tabs.map(({ label, path, search, lock, dot }) => {
                  const content = (
                    <>
                      {lock && <Lock size={16} role="img" aria-label="잠김" />}
                      {label}
                      {dot && <span role="img" aria-label="처리할 신고 있음" css={dotCss} />}
                    </>
                  );
                  return path === pathname ? (
                    <span key={path} aria-current="page" css={itemCss}>
                      {content}
                    </span>
                  ) : (
                    <Link key={path} to={path + search} onClick={close} css={itemCss}>
                      {content}
                    </Link>
                  );
                })}
                <div
                  css={css`
                    height: 1px;
                    margin: 6px 20px 6px 42px;
                    background: var(--color_02);
                  `}
                />
                {/* 비공개 식당은 이용자 식단표가 열리지 않는다 */}
                {addressCode && !isPrivate && (
                  <Link
                    to={`/restaurants/${addressCode}`}
                    onClick={close}
                    css={[itemCss, smallItemCss]}
                  >
                    식단표 보기
                  </Link>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                close();
                onLogout();
              }}
              css={[
                itemCss,
                smallItemCss,
                css`
                  color: var(--color_05);
                `,
              ]}
            >
              로그아웃
            </button>
          </nav>
        )}
      </header>
      {/* 창이나 메뉴를 연 채 쓸어도 뒤 화면이 넘어가지 않게 한다 */}
      <Global styles={{ [open ? 'html' : 'html:has(dialog[open])']: { overflow: 'hidden' } }} />
      {open && (
        <div
          onClick={close}
          css={css`
            position: fixed;
            inset: 0;
            z-index: 40;
            background: rgba(0, 0, 0, 0.6);
          `}
        />
      )}
      {title && (
        <div
          css={css`
            display: flex;
            align-items: baseline;
            gap: 8px;
            padding: 12px 16px 0;
            font-size: var(--font_size_14);
            line-height: 1.3;
            color: var(--color_05);
          `}
        >
          <h1
            css={css`
              flex: none;
              margin: 0;
              font-size: var(--font_size_20);
              font-weight: var(--font_weight_bold);
              color: #000;
            `}
          >
            {title}
          </h1>
          <span
            css={css`
              min-width: 0;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            `}
          >
            {restaurantName}
          </span>
          {isPrivate && <span css={tagCss}>비공개</span>}
        </div>
      )}
    </>
  );
};

export default AdminMobileHeader;
