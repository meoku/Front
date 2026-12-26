import { css } from '@emotion/react';
import { Link } from 'react-router-dom';
import icNav from '../../assets/icNav.svg';
import { buttonCss, primaryButtonCss } from '../../components/community/communityStyles';

const NotFoundPage = () => {
  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        width: 100vw;
        font-size: 1rem; /* 변경: 텍스트 크기 조정 */
        margin: 0 auto;
        &:hover {
          color: pink;
        }
      `}
    >
      <img
        css={css`
          width: 20rem;
        `}
        src={icNav}
        alt="image"
      />
      존재하지 않는 페이지 입니다.
      <Link
        to="/"
        css={[
          buttonCss,
          primaryButtonCss,
          css`
            margin-top: 24px;
            text-decoration: none;
          `,
        ]}
      >
        식단표로 가기
      </Link>
    </div>
  );
};
export default NotFoundPage;
