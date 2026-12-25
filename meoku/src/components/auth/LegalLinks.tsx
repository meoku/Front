import { css } from '@emotion/react';
import { Link } from 'react-router-dom';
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

/** [이용약관] [개인정보 처리방침]. 로그인 화면 맨 아래와 푸터에 있다 */
const LegalLinks = ({ className }: { className?: string }) => (
  <nav
    aria-label="약관"
    className={className}
    css={css`
      display: flex;
      justify-content: center;
      gap: 12px;
    `}
  >
    <Link to="/terms" css={linkCss}>
      이용약관
    </Link>
    <Link to="/privacy" css={linkCss}>
      개인정보 처리방침
    </Link>
  </nav>
);

export default LegalLinks;
