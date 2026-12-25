import { css } from '@emotion/react';
import { ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import icLogoText from '/icLogoText.png';
import { returnPath } from '../../utils/returnTo';
import { MOBILE } from './authStyles';

interface AuthLayoutProps {
  children: ReactNode;
  /** 약관처럼 읽는 글: 폭이 넓다 */
  wide?: boolean;
  /** 로그인·가입 방법의 큰 로고 */
  bigLogo?: boolean;
}

/** 로그인·가입·찾기·약관 화면의 틀. 로고를 누르면 보던 화면으로 간다 */
const AuthLayout = ({ children, wide = false, bigLogo = false }: AuthLayoutProps) => {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // 화면이나 가입 단계가 바뀌면 맨 위부터 보이고, 화면 읽기가 새 제목을 읽는다
  useEffect(() => {
    window.scrollTo(0, 0);
    const title = ref.current?.querySelector('h1');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <main
      ref={ref}
      css={css`
        h1:focus {
          outline: none;
        }
        box-sizing: border-box;
        width: min(${wide ? 720 : 424}px, 100%);
        margin: 0 auto;
        padding: 64px 0 80px;
        word-break: keep-all;
        @media (max-width: ${wide ? 760 : 464}px) {
          padding: 28px 20px 40px;
        }
        ${MOBILE} {
          padding-top: 28px;
        }
      `}
    >
      <Link
        to={returnPath()}
        css={css`
          display: block;
          width: max-content;
          margin: 0 auto 32px;
        `}
      >
        <img
          src={icLogoText}
          alt="먹어요 구내식당"
          css={css`
            display: block;
            width: ${bigLogo ? 219 : 164}px;
            height: ${bigLogo ? 77 : 58}px;
            /* 그림의 흰 바탕이 회색 화면에 비치지 않게 한다 (시안 Auth*) */
            mix-blend-mode: multiply;
            ${MOBILE} {
              width: 164px;
              height: 58px;
            }
          `}
        />
      </Link>
      {children}
    </main>
  );
};

export default AuthLayout;
