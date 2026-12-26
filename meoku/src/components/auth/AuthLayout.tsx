import { css } from '@emotion/react';
import { ReactNode, useEffect, useRef } from 'react';
import { BrowserView, isMobile, MobileView } from 'react-device-detect';
import { Link, useLocation } from 'react-router-dom';
import icLogoText from '/icLogoText.png';
import { returnPath } from '../../utils/returnTo';
import { ChevronLeft } from 'lucide-react';
import SiteFooter from '../guide/SiteFooter';
import MobileTopBar from '../mobile/MobileTopBar';
import Navbar from '../Navbar';
import { MOBILE } from './authStyles';

const pageCss = css`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  & > main {
    flex: 1 0 auto;
  }
`;

interface AuthLayoutProps {
  children: ReactNode;
  /** 약관처럼 읽는 글: 폭이 넓다 */
  wide?: boolean;
  /** 왼쪽 위의 뒤로 */
  onBack?: () => void;
  /** PC 로그인만 본문에 큰 로고가 있다. 다른 화면은 머리의 로고뿐이다 */
  bigLogo?: boolean;
  /** 머리의 로그아웃을 이 화면이 직접 처리할 때 */
  onLogout?: () => void;
}

/** 로그인·가입·찾기·내 정보·약관 화면의 틀 */
const AuthLayout = ({
  children,
  wide = false,
  bigLogo = false,
  onBack,
  onLogout,
}: AuthLayoutProps) => {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // 화면이나 가입 단계가 바뀌면 맨 위부터 보이고, 화면 읽기가 새 제목을 읽는다
  useEffect(() => {
    window.scrollTo(0, 0);
    const title = ref.current?.querySelector('h1');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }, [pathname]);

  const content = (
    <main
      ref={ref}
      css={css`
        h1:focus {
          outline: none;
        }
        position: relative;
        box-sizing: border-box;
        width: min(${wide ? 720 : 424}px, 100%);
        margin: 0 auto;
        padding: ${bigLogo ? 80 : 48}px 0 ${bigLogo ? 40 : 24}px;
        word-break: keep-all;
        @media (max-width: ${wide ? 760 : 464}px) {
          padding: 20px 20px 32px;
        }
        ${MOBILE} {
          padding-top: 20px;
        }
      `}
    >
      {onBack && (
        <button
          type="button"
          aria-label="이전"
          onClick={onBack}
          css={css`
            position: absolute;
            top: 42px;
            left: -10px;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            padding: 0;
            border: 0;
            background: none;
            color: var(--color_06);
            cursor: pointer;
            @media (max-width: ${wide ? 760 : 464}px) {
              top: 11px;
              left: 8px;
            }
          `}
        >
          <ChevronLeft size={28} aria-hidden="true" />
        </button>
      )}
      {bigLogo && !isMobile && (
        <Link
          to={returnPath()}
          css={css`
            display: block;
            width: max-content;
            margin: 0 auto 48px;
          `}
        >
          <img
            src={icLogoText}
            alt="먹어요 구내식당"
            css={css`
              display: block;
              width: 219px;
              height: 77px;
              /* 그림의 흰 바탕이 회색 화면에 비치지 않게 한다 (시안 Auth*) */
              mix-blend-mode: multiply;
            `}
          />
        </Link>
      )}
      {children}
    </main>
  );

  // 이용자 메인과 같은 머리와 푸터 (피그마 로그인페이지 25.07.07). 푸터는 짧은 화면에서도 맨 아래에 붙는다
  return (
    <>
      <BrowserView css={pageCss}>
        <Navbar onLogout={onLogout} />
        {content}
        <SiteFooter />
      </BrowserView>
      <MobileView css={pageCss}>
        <MobileTopBar onLogout={onLogout} />
        {content}
        <SiteFooter mobile />
      </MobileView>
    </>
  );
};

export default AuthLayout;
