// 가입 방법 (SCR-AUTH-0016). SNS 버튼은 Slice 4에서 더한다
import { css } from '@emotion/react';
import { useNavigate } from 'react-router-dom';
import { bigButtonCss } from '../../components/admin/adminStyles';
import { titleCss, viewCss } from '../../components/auth/authStyles';
import { useSignUp } from './signUpContext';

const MethodStep = () => {
  const navigate = useNavigate();
  const { change } = useSignUp();
  return (
    <>
      <h1 css={titleCss}>회원가입</h1>
      <button
        type="button"
        onClick={() => {
          change({ started: true });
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
