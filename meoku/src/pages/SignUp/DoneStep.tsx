// 가입 완료 (SCR-AUTH-0008)
import { css } from '@emotion/react';
import { bigButtonCss } from '../../components/admin/adminStyles';
import { MOBILE, titleCss } from '../../components/auth/authStyles';
import { useSignUp } from './signUpContext';

const DoneStep = () => {
  const { values, finish } = useSignUp();
  return (
    <div
      css={css`
        padding-top: 40px;
        text-align: center;
        ${MOBILE} {
          padding-top: 80px;
        }
      `}
    >
      <img
        src="/icMain.svg"
        alt=""
        css={css`
          display: block;
          width: 57px;
          height: 63px;
          margin: 0 auto 24px;
          object-fit: contain;
        `}
      />
      <h1 css={titleCss}>가입이 완료됐어요</h1>
      <p
        css={css`
          margin-top: 8px;
          font-size: var(--font_size_16);
          color: var(--color_05);
        `}
      >
        {values.nickname}
      </p>
      <button
        type="button"
        onClick={finish}
        css={[
          bigButtonCss,
          css`
            margin-top: 36px;
          `,
        ]}
      >
        보던 화면으로
      </button>
    </div>
  );
};

export default DoneStep;
