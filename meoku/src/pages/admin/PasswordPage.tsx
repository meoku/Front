// 비밀번호 변경 (SCR-AUTH-0004, BR-AUTH-0007). 임시 비밀번호로 로그인하면 바꾸기 전까지 이 화면으로만 온다.
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, Fragment, ReactNode, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePassword } from '../../api/userApi';
import AdminHeader from '../../components/admin/AdminHeader';
import Toast from '../../components/admin/Toast';
import {
  bigButtonCss,
  ERROR,
  fieldCss,
  inputCss,
  msgCss,
} from '../../components/admin/adminStyles';
import PasswordInput from '../../components/common/PasswordInput';
import { homePathOf, myAccountQuery, useMyAccount } from '../../hooks/useMyAccount';
import { getErrorStatus } from '../../utils/apiError';

// 회원가입과 같은 규칙 (서버도 같은 규칙으로 다시 검사한다)
const RULES = [
  { label: '8~64자', test: /^.{8,64}$/ },
  { label: '영문', test: /[A-Za-z]/ },
  { label: '숫자', test: /\d/ },
  { label: '특수문자 @$!%*#?&', test: /[@$!%*#?&]/ },
];

type Field = 'current' | 'next' | 'confirm';

const PasswordPage = () => {
  const id = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMyAccount();
  const forced = me?.passwordChangeYn === 'Y';
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  // 버튼을 눌러 본 뒤부터 빠진 것을 빨갛게 알린다
  const [tried, setTried] = useState(false);
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [currentWrong, setCurrentWrong] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  const { current, next, confirm } = values;
  const rulesMet = RULES.every(({ test }) => test.test(next));
  const sameAsCurrent = rulesMet && next === current;
  const matches = next !== '' && next === confirm;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !me) return;
    setTried(true);
    setFailed(false);
    if (!current) setCurrentWrong(true);
    if (!current || !rulesMet || sameAsCurrent || !matches) return;
    setPending(true);
    try {
      const tokens = await changePassword(current, next);
      // 비밀번호를 바꾸면 이전 갱신 토큰은 쓸 수 없으므로 새 토큰으로 바꾼다
      sessionStorage.setItem('access_token', tokens.access_token);
      sessionStorage.setItem('refresh_token', tokens.refresh_token);
      const updated = { ...me, passwordChangeYn: 'N' as const };
      queryClient.setQueryData(myAccountQuery.queryKey, updated);
      navigate(homePathOf(updated), { replace: true });
    } catch (err) {
      // 나머지 조건은 화면이 먼저 검사했으므로 400은 지금 비밀번호가 틀린 것이다
      if (getErrorStatus(err) === 400) setCurrentWrong(true);
      else setFailed(true);
      setPending(false);
    }
  };

  const currentLabel = forced ? '임시 비밀번호' : '지금 비밀번호';
  const nextInvalid = tried && (!rulesMet || sameAsCurrent);
  const confirmInvalid = !matches && (tried || (confirmLeft && confirm !== ''));

  const field = (
    name: Field,
    label: string,
    invalid: boolean,
    message: ReactNode,
    messageState?: 'err' | 'ok',
  ) => (
    <div css={fieldCss}>
      <label htmlFor={`${id}-${name}`}>{label}</label>
      <PasswordInput
        id={`${id}-${name}`}
        label={label}
        autoComplete={name === 'current' ? 'current-password' : 'new-password'}
        aria-invalid={invalid}
        aria-describedby={`${id}-${name}-msg`}
        value={values[name]}
        onChange={(e) => {
          setValues({ ...values, [name]: e.target.value });
          if (name === 'current') setCurrentWrong(false);
        }}
        onBlur={() => name === 'confirm' && setConfirmLeft(true)}
        css={inputCss(invalid ? 'err' : undefined)}
      />
      <p id={`${id}-${name}-msg`} aria-live="polite" css={msgCss(messageState)}>
        {message}
      </p>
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
          noValidate
          aria-labelledby={`${id}-title`}
          css={css`
            position: relative;
            display: flex;
            flex-direction: column;
            gap: 16px;
            width: min(424px, 100%);
          `}
        >
          <div
            css={css`
              margin-bottom: 8px;
            `}
          >
            <h1
              id={`${id}-title`}
              css={css`
                font-size: var(--font_size_24);
                font-weight: var(--font_weight_bold);
                line-height: 30px;
                color: var(--color_06);
              `}
            >
              {forced ? '비밀번호를 바꿔 주세요' : '비밀번호 변경'}
            </h1>
            {forced && (
              <p
                css={css`
                  margin-top: 6px;
                  font-size: 15px;
                  line-height: 21px;
                  word-break: keep-all;
                  color: var(--color_05);
                `}
              >
                임시 비밀번호로 로그인했어요. 새 비밀번호를 정하면 바로 시작해요.
              </p>
            )}
          </div>
          {field(
            'current',
            currentLabel,
            currentWrong,
            currentWrong && `${currentLabel}를 확인해 주세요.`,
            'err',
          )}
          {field(
            'next',
            '새 비밀번호',
            nextInvalid,
            tried && sameAsCurrent ? (
              <span
                css={css`
                  color: ${ERROR};
                `}
              >
                지금 비밀번호와 다른 비밀번호를 써 주세요.
              </span>
            ) : (
              RULES.map(({ label, test }, i) => {
                const met = test.test(next);
                return (
                  <Fragment key={label}>
                    {i > 0 && ' \u00a0·\u00a0 '}
                    <span
                      css={css`
                        color: ${met ? 'var(--color_06)' : tried ? ERROR : 'inherit'};
                      `}
                    >
                      {label}
                      {met ? ' ✓' : tried ? ' 필요' : ''}
                    </span>
                  </Fragment>
                );
              })
            ),
          )}
          {field(
            'confirm',
            '새 비밀번호 확인',
            confirmInvalid,
            matches ? '두 비밀번호가 같아요.' : confirmInvalid && '두 비밀번호가 달라요.',
            matches ? 'ok' : 'err',
          )}
          <button type="submit" aria-disabled={pending} css={bigButtonCss}>
            {forced ? '바꾸고 시작하기' : '비밀번호 바꾸기'}
          </button>
          {failed && (
            <Toast
              onClose={() => setFailed(false)}
              css={css`
                position: absolute;
                top: auto;
                bottom: 58px;
              `}
            >
              바꾸지 못했어요. 다시 시도해 주세요.
            </Toast>
          )}
        </form>
      </main>
    </>
  );
};

export default PasswordPage;
