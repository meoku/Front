// 약관 동의 (SCR-AUTH-0007, BR-AUTH-0013). 미리 체크하지 않고 전체 동의를 두지 않는다
import { css } from '@emotion/react';
import { useNavigate } from 'react-router-dom';
import { cardCss, cardRowCss, titleCss } from '../../components/auth/authStyles';
import Checkbox from '../../components/auth/Checkbox';
import Expandable from '../../components/auth/Expandable';
import { terms } from '../../legal/terms';
import { toPlainText } from '../../legal/types';
import { useSignUp } from './signUpContext';
import StepActions from './StepActions';

const TermsStep = () => {
  const navigate = useNavigate();
  const { values, change, social } = useSignUp();
  const agreed = values.termsAgreed && values.over14;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (agreed) navigate(social ? '/signup/info' : '/signup/account');
      }}
    >
      <h1 css={titleCss}>약관에 동의해 주세요</h1>
      <div
        css={[
          cardCss,
          css`
            margin-top: 28px;
          `,
        ]}
      >
        <Expandable label="이용약관" body={toPlainText(terms.versions[0])}>
          <Checkbox
            checked={values.termsAgreed}
            onChange={(termsAgreed) => change({ termsAgreed })}
          >
            이용약관 동의 (필수)
          </Checkbox>
        </Expandable>
        <div css={cardRowCss}>
          <Checkbox checked={values.over14} onChange={(over14) => change({ over14 })}>
            만 14세 이상입니다 (필수)
          </Checkbox>
        </div>
      </div>
      <div
        css={[
          cardCss,
          css`
            margin-top: 12px;
          `,
        ]}
      >
        <Expandable
          label="개인정보 안내"
          body={
            <>
              {social
                ? '이용 목적: 로그인, 내 식당에 글쓰기\n보관: 탈퇴할 때까지\n'
                : '이용 목적: 로그인, 아이디·비밀번호 찾기, 내 식당에 글쓰기\n보관: 탈퇴할 때까지\n'}
              <a
                href="/privacy"
                target="_blank"
                rel="noopener"
                css={css`
                  font-weight: var(--font_weight_bold);
                `}
              >
                개인정보 처리방침 전체 보기 (새 창)
              </a>
            </>
          }
        >
          <p
            css={css`
              font-size: var(--font_size_14);
              line-height: 1.3;
              color: #000;
              small {
                display: block;
                margin-top: 4px;
                font-size: var(--font_size_14);
                color: var(--color_05);
              }
            `}
          >
            개인정보 안내
            <small>
              {social ? '회원번호, 닉네임, 내 식당' : '아이디, 비밀번호, 이메일, 닉네임, 내 식당'}
            </small>
          </p>
        </Expandable>
      </div>
      <StepActions back={social ? '/signup' : undefined} next="다음" disabled={!agreed} />
    </form>
  );
};

export default TermsStep;
