import { css } from '@emotion/react';
import { Link, useLocation } from 'react-router-dom';
import { MOBILE } from './authStyles';

const linkCss = css`
  display: flex;
  align-items: center;
  min-height: 32px;
  padding: 0 4px;
  font-size: var(--font_size_12);
  color: var(--color_05);
  ${MOBILE} {
    min-height: 44px;
    padding: 0 8px;
  }
`;

interface LegalLinksProps {
  className?: string;
  /** 링크를 눌렀다 */
  onClick?: () => void;
}

/** 푸터와 모바일 메뉴의 [이용약관] [개인정보 처리방침] */
const LegalLinks = ({ className, onClick }: LegalLinksProps) => {
  // 가입하던 화면을 떠나면 적던 내용이 사라지므로 새 창으로 연다
  const target = useLocation().pathname.startsWith('/signup') ? '_blank' : undefined;
  return (
    <nav
      aria-label="약관"
      className={className}
      css={css`
        display: flex;
        justify-content: center;
        gap: 12px;
      `}
    >
      <Link to="/terms" target={target} onClick={onClick} css={linkCss}>
        이용약관
      </Link>
      <Link to="/privacy" target={target} onClick={onClick} css={linkCss}>
        개인정보 처리방침
      </Link>
    </nav>
  );
};

export default LegalLinks;
