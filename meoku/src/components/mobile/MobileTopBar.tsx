import { css } from '@emotion/react';
import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import icHamburger from '/icHamburger.svg';
import icNav from '../../assets/icNav.svg';
import ServicePrepareModal from '../modal/ServicePrepareModal';
import ShareModal from '../modal/ShareModal';
import { useMember } from '../../hooks/useMember';
import { homePathOf } from '../../hooks/useMyAccount';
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
}

/** 모바일 맨 윗줄: 로고, 식당 이름, 메뉴. 화면이 주간 식단 하나뿐이라 탭 줄은 없다 */
const MobileTopBar = ({ children, addressCode, bell }: MobileTopBarProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [modal, setModal] = useState<'prepare' | 'share' | null>(null);

  const navigate = useNavigate();
  const { status, me } = useMember();
  const goAuth = (path: '/login' | '/signup') => {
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
                min-height: 44px;
                margin-bottom: 8px;
                padding: 16px 20px 16px 42px;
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
              {/* 내 정보 화면을 만들면 잇는다 (R-023 Slice 3) */}
              {status === 'member' && (
                <button type="button" css={accountButtonCss} onClick={() => openModal('prepare')}>
                  {me?.nickname}
                </button>
              )}
              {status === 'admin' && me && (
                <Link
                  to={homePathOf(me)}
                  css={[
                    accountButtonCss,
                    css`
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    `,
                  ]}
                >
                  관리 화면
                </Link>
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
            <button type="button" css={menuItemCss} onClick={() => openModal('prepare')}>
              맛집지도
            </button>
            <button type="button" css={menuItemCss} onClick={() => openModal('prepare')}>
              AI추천
            </button>
            {addressCode && (
              <button type="button" css={menuItemCss} onClick={() => openModal('share')}>
                공유하기
              </button>
            )}
          </nav>
        )}
      </div>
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
