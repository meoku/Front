import { css, Global } from '@emotion/react';
import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import icHamburger from '/icHamburger.svg';
import icNav from '../../assets/icNav.png';
import { logout } from '../../api/authApi';
import LegalLinks from '../auth/LegalLinks';
import { Avatar } from '../auth/ProfileMenu';
import ServicePrepareModal from '../modal/ServicePrepareModal';
import ShareModal from '../modal/ShareModal';
import { useMember } from '../../hooks/useMember';
import { useAccountMenu } from '../../hooks/useAccountMenu';
import { usePopupBack } from '../../hooks/usePopupBack';
import { rememberReturnTo } from '../../utils/returnTo';

const menuItemCss = css`
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  padding: 0 20px 0 42px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_16);
  color: var(--color_06);
`;

/** 아직 준비 중인 메뉴. PC 맨 윗줄(Navbar)과 같은 색 */
const preparingCss = css`
  color: var(--color_04);
`;

const accountButtonCss = css`
  flex: 1;
  height: 44px;
  padding: 0;
  border: 1px solid var(--color_03);
  border-radius: var(--radius_mobile_sm);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  text-decoration: none;
`;

/** 프로필 메뉴의 항목 (시안 M5-2) */
const subItemCss = css`
  box-sizing: border-box;
  font-size: var(--font_size_14);
  text-decoration: none;
`;

const loginButtonCss = css`
  border-color: var(--color_01);
  background: var(--color_01);
  color: var(--background_color_02);
`;

interface MobileTopBarProps {
  /** 로고 옆 식당 이름 */
  children?: ReactNode;
  /** 식당 화면의 주소 코드. 있을 때만 공유하기가 나온다 */
  addressCode?: string;
  /** 메뉴 버튼 왼쪽의 나팔. 식당 화면에만 있다 */
  bell?: ReactNode;
  /** 내 정보는 로그아웃하기 전에 화면을 먼저 치운다 */
  onLogout?: () => void;
}

/** 모바일 맨 윗줄: 로고, 식당 이름, 메뉴. 탭 줄은 RestaurantTabs 가 아래에 따로 그린다 */
const MobileTopBar = ({ children, addressCode, bell, onLogout = logout }: MobileTopBarProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [modal, setModal] = useState<'prepare' | 'share' | null>(null);
  usePopupBack(() => setIsMenuOpen(false), isMenuOpen);

  const navigate = useNavigate();
  const { status } = useMember();
  const menu = useAccountMenu();
  const goAuth = (path: '/login' | '/signup') => {
    setIsMenuOpen(false);
    rememberReturnTo();
    navigate(path);
  };

  const openModal = (next: 'prepare' | 'share') => {
    setIsMenuOpen(false);
    setModal(next);
  };

  return (
    <>
      <div
        css={css`
          position: relative;
          z-index: 50;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          width: 100vw;
          height: 44px;
          border-bottom: 1px solid rgba(0, 0, 0, 0.2);
          background: var(--background_color_02);
        `}
      >
        <Link to="/">
          <img
            css={css`
              display: block;
              width: 148px;
              height: 32px;
              margin-left: 10px;
              /* 누르는 곳은 44, 보이는 크기는 그대로 */
              padding: 6px 0;
              object-fit: contain;
            `}
            src={icNav}
            alt="먹어요 구내식당 홈"
          />
        </Link>
        {/* 로고 오른쪽 10에 식당 이름. 남는 폭만큼 쓴다 */}
        <div
          css={css`
            flex: 1;
            min-width: 0;
            margin-left: 10px;
          `}
        >
          {children}
        </div>
        {bell}
        <button
          type="button"
          aria-label="메뉴"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          css={css`
            flex: none;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 43px;
            margin-right: 4px;
            padding: 0;
            border: 0;
            background: none;
          `}
        >
          <img src={icHamburger} alt="" />
        </button>
        {isMenuOpen && (
          <nav
            aria-label="대메뉴"
            css={css`
              position: absolute;
              top: 44px;
              left: 0;
              width: 100%;
              padding: 0 0 8px;
              background: var(--background_color_02);
              box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
            `}
          >
            <div
              css={css`
                display: flex;
                gap: 8px;
                min-height: 36px;
                margin-bottom: 6px;
                padding: 16px 20px 18px 42px;
                border-bottom: 1px solid var(--color_02);
              `}
            >
              {status === 'guest' && (
                <>
                  <button
                    type="button"
                    css={[accountButtonCss, loginButtonCss]}
                    onClick={() => goAuth('/login')}
                  >
                    로그인
                  </button>
                  <button type="button" css={accountButtonCss} onClick={() => goAuth('/signup')}>
                    회원가입
                  </button>
                </>
              )}
              {menu && (
                <p
                  css={css`
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                    font-size: var(--font_size_16);
                    font-weight: var(--font_weight_bold);
                    color: var(--color_06);
                  `}
                >
                  <Avatar />
                  {menu.name}
                </p>
              )}
            </div>
            <span
              aria-current="page"
              css={[
                menuItemCss,
                css`
                  box-sizing: border-box;
                  font-weight: var(--font_weight_bold);
                  &::after {
                    content: '';
                    width: 6px;
                    height: 6px;
                    margin-left: 8px;
                    border-radius: 50%;
                    background: var(--color_01);
                  }
                `,
              ]}
            >
              구내식당표
            </span>
            <button
              type="button"
              css={[menuItemCss, preparingCss]}
              onClick={() => openModal('prepare')}
            >
              맛집지도
            </button>
            <button
              type="button"
              css={[menuItemCss, preparingCss]}
              onClick={() => openModal('prepare')}
            >
              AI추천
            </button>
            {addressCode && (
              <button type="button" css={menuItemCss} onClick={() => openModal('share')}>
                공유하기
              </button>
            )}
            {menu && (
              <>
                <div
                  css={css`
                    height: 1px;
                    margin: 6px 20px 6px 42px;
                    background: var(--color_02);
                  `}
                />
                {menu.items.map(({ label, to }) => (
                  <Link
                    key={label}
                    to={to}
                    onClick={() => {
                      setIsMenuOpen(false);
                      if (!to.startsWith('/admin')) rememberReturnTo();
                    }}
                    css={[menuItemCss, subItemCss]}
                  >
                    {label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onLogout();
                  }}
                  css={[
                    menuItemCss,
                    subItemCss,
                    css`
                      color: var(--color_05);
                    `,
                  ]}
                >
                  로그아웃
                </button>
              </>
            )}
            <LegalLinks
              onClick={() => setIsMenuOpen(false)}
              css={css`
                justify-content: flex-start;
                /* 링크 안쪽 8 을 더해 다른 항목과 같은 42 */
                padding: 0 20px 0 34px;
                a {
                  min-height: 44px;
                  padding: 0 8px;
                }
              `}
            />
          </nav>
        )}
      </div>
      {/* 식단표는 화면 전체가 한 겹이라, 서랍과 창이 떠 있는 먹구 아래에 깔리지 않게 먹구를 뒤로 보낸다 */}
      {(isMenuOpen || modal) && <Global styles={{ ':root': { '--mascot-layer': '-1' } }} />}
      {isMenuOpen && (
        <div
          css={css`
            position: fixed;
            inset: 0;
            z-index: 40;
            background: rgba(0, 0, 0, 0.6);
          `}
          onClick={() => setIsMenuOpen(false)}
        />
      )}
      <ServicePrepareModal isOpen={modal === 'prepare'} onClose={() => setModal(null)} />
      {modal === 'share' && addressCode && (
        <ShareModal addressCode={addressCode} onClose={() => setModal(null)} />
      )}
    </>
  );
};

export default MobileTopBar;
