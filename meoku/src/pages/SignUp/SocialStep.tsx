// 소셜 가입의 첫 화면: 닉네임, 나이대·성별, 약관 묶음 (SCR-AUTH-0020)
import { css } from '@emotion/react';
import { bigButtonCss } from '../../components/admin/adminStyles';
import { disabledCss, missingCss, titleCss } from '../../components/auth/authStyles';
import ProfilePart, { useProfilePart } from './ProfilePart';
import { useSignUp } from './signUpContext';

const SocialStep = () => {
  const { toRestaurant } = useSignUp();
  const { missing, ...nickname } = useProfilePart();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!missing) toRestaurant();
      }}
    >
      <h1
        css={[
          titleCss,
          css`
            margin-bottom: 20px;
          `,
        ]}
      >
        회원가입
      </h1>
      <ProfilePart {...nickname} />
      <button
        type="submit"
        disabled={missing !== ''}
        css={[
          bigButtonCss,
          disabledCss,
          css`
            margin-top: 16px;
          `,
        ]}
      >
        다음
      </button>
      <p css={missingCss}>{missing}</p>
    </form>
  );
};

export default SocialStep;
