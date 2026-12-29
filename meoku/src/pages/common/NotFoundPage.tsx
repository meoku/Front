import { css } from '@emotion/react';
import { Link } from 'react-router-dom';
import { buttonCss, primaryButtonCss } from '../../components/community/communityStyles';

const NotFoundPage = () => (
  <main
    css={css`
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-height: 100vh;
      padding: 24px 16px;
    `}
  >
    <img src="/icMain.png" alt="" width={57} height={63} />
    <h1
      css={css`
        margin: 12px 0 24px;
        font-size: var(--font_size_20);
        font-weight: var(--font_weight_bold);
        line-height: 26px;
        color: var(--color_06);
      `}
    >
      없는 페이지예요
    </h1>
    <Link
      to="/"
      css={[
        buttonCss,
        primaryButtonCss,
        css`
          text-decoration: none;
        `,
      ]}
    >
      식단표로 가기
    </Link>
  </main>
);

export default NotFoundPage;
