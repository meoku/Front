// 가입 방법 (SCR-AUTH-0016)
import { css } from '@emotion/react';
import { useNavigate } from 'react-router-dom';
import { bigButtonCss, ERROR } from '../../components/admin/adminStyles';
import { titleCss, viewCss } from '../../components/auth/authStyles';
import SnsButtons from '../../components/auth/SnsButtons';
import { useSignUp } from './signUpContext';

const MethodStep = () => {
  const navigate = useNavigate();
  const { chooseId, notice } = useSignUp();
  return (
    <>
      <h1 css={titleCss}>회원가입</h1>
      {notice && (
        <p
          role="alert"
          css={css`
            margin-top: 12px;
            font-size: var(--font_size_14);
            text-align: center;
            color: ${ERROR};
          `}
        >
          {notice}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          chooseId();
          navigate('/signup/terms');
        }}
        css={[
          bigButtonCss,
          css`
            margin-top: 32px;
          `,
        ]}
      >
        아이디로 가입
      </button>
      <SnsButtons verb="가입" keep />
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 32px;
          font-size: var(--font_size_14);
          color: var(--color_05);
        `}
      >
        이미 회원이세요?
        <button type="button" onClick={() => navigate('/login')} css={viewCss}>
          로그인하기
        </button>
      </div>
    </>
  );
};

export default MethodStep;
