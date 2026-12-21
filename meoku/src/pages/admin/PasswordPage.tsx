// 비밀번호 변경 (BR-AUTH-0007). 임시 비밀번호로 로그인하면 바꾸기 전까지 이 화면으로만 온다.
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePassword } from '../../api/userApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminHeader from '../../components/admin/AdminHeader';
import {
  errorCss,
  fieldCss,
  hintCss,
  inputCss,
  panelCss,
} from '../../components/admin/adminStyles';
import PasswordInput from '../../components/common/PasswordInput';
import { homePathOf, myAccountQuery, useMyAccount } from '../../hooks/useMyAccount';
import { getErrorMessage } from '../../utils/apiError';

// 회원가입과 같은 규칙 (서버도 같은 규칙으로 다시 검사한다)
const RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&]).{8,64}$/;
const RULE_TEXT = '영문, 숫자, 특수문자(@$!%*#?&)를 포함한 8~64자';

type Field = 'current' | 'next' | 'confirm';

const PasswordPage = () => {
  const id = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMyAccount();
  const forced = me?.passwordChangeYn === 'Y';
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState<{ field: Field | null; message: string } | null>(null);
  const [pending, setPending] = useState(false);

  const check = (): { field: Field; message: string } | null => {
    if (!values.current) return { field: 'current', message: '지금 비밀번호를 적어 주세요.' };
    if (!RULE.test(values.next))
      return { field: 'next', message: `새 비밀번호는 ${RULE_TEXT}여야 해요.` };
    if (values.next === values.current) {
      return { field: 'next', message: '지금 비밀번호와 다른 비밀번호를 써 주세요.' };
    }
    if (values.next !== values.confirm)
      return { field: 'confirm', message: '두 비밀번호가 달라요.' };
    return null;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    const problem = check();
    setError(problem);
    if (problem) return;
    setPending(true);
    try {
      const tokens = await changePassword(values.current, values.next);
      // 비밀번호를 바꾸면 이전 갱신 토큰은 쓸 수 없으므로 새 토큰으로 바꾼다
      sessionStorage.setItem('access_token', tokens.access_token);
      sessionStorage.setItem('refresh_token', tokens.refresh_token);
      const updated = await queryClient.fetchQuery({ ...myAccountQuery, staleTime: 0 });
      navigate(homePathOf(updated), { replace: true });
    } catch (err) {
      setError({
        field: null,
        message: getErrorMessage(err, '바꾸지 못했어요. 다시 시도해 주세요.'),
      });
    } finally {
      setPending(false);
    }
  };

  const input = (field: Field, label: string, hint?: string) => (
    <div css={fieldCss}>
      <label htmlFor={`${id}-${field}`}>{label}</label>
      <PasswordInput
        id={`${id}-${field}`}
        label={label}
        autoComplete={field === 'current' ? 'current-password' : 'new-password'}
        maxLength={64}
        aria-invalid={error?.field === field}
        aria-describedby={
          error?.field === field ? `${id}-error` : hint ? `${id}-${field}-hint` : undefined
        }
        value={values[field]}
        onChange={(e) => setValues({ ...values, [field]: e.target.value })}
        css={inputCss(error?.field === field)}
      />
      {hint && (
        <p id={`${id}-${field}-hint`} css={hintCss}>
          {hint}
        </p>
      )}
      {error?.field === field && (
        <p id={`${id}-error`} role="alert" css={errorCss}>
          {error.message}
        </p>
      )}
    </div>
  );

  return (
    <>
      <AdminHeader />
      <main
        css={css`
          display: flex;
          justify-content: center;
          padding: 72px var(--space_4) 56px;
        `}
      >
        <form
          onSubmit={submit}
          aria-labelledby={`${id}-title`}
          css={[
            panelCss,
            css`
              display: flex;
              flex-direction: column;
              gap: 20px;
              width: min(480px, 100%);
              padding: 40px 36px;
            `,
          ]}
        >
          <div>
            <h1
              id={`${id}-title`}
              css={css`
                margin: 0;
                font-size: 26px;
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
              `}
            >
              {forced ? '비밀번호를 바꿔 주세요' : '비밀번호 변경'}
            </h1>
            {forced && (
              <p
                css={css`
                  margin: 8px 0 0;
                  font-size: 15px;
                  color: var(--color_05);
                `}
              >
                임시 비밀번호로 로그인했어요. 새 비밀번호를 정해야 다음으로 넘어갈 수 있어요.
              </p>
            )}
          </div>
          {input('current', forced ? '임시 비밀번호' : '지금 비밀번호')}
          {input('next', '새 비밀번호', RULE_TEXT)}
          {input('confirm', '새 비밀번호 확인')}
          {error && error.field === null && (
            <p
              role="alert"
              css={[
                errorCss,
                css`
                  margin: 0;
                `,
              ]}
            >
              {error.message}
            </p>
          )}
          <AdminButton
            type="submit"
            primary
            aria-disabled={pending}
            css={css`
              height: 52px;
            `}
          >
            {pending ? '바꾸는 중...' : forced ? '바꾸고 시작하기' : '비밀번호 바꾸기'}
          </AdminButton>
        </form>
      </main>
    </>
  );
};

export default PasswordPage;
