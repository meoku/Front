// 비밀번호 변경 (SCR-AUTH-0004, BR-AUTH-0007). 임시 비밀번호로 로그인하면 바꾸기 전까지 이 화면으로만 온다.
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePassword } from '../../api/authApi';
import { clearSession } from '../../api/session';
import AdminHeader from '../../components/admin/AdminHeader';
import Toast from '../../components/admin/Toast';
import { bigButtonCss, fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import { disabledCss } from '../../components/auth/authStyles';
import PasswordInput from '../../components/common/PasswordInput';
import { myAccountQuery, useMyAccount } from '../../hooks/useMyAccount';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { isPassword, PASSWORD_RULE_SHORT } from '../../utils/passwordRule';
import { takeReturnTo } from '../../utils/returnTo';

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
  const [failed, setFailed] = useState('');
  const [pending, setPending] = useState(false);

  const { current, next, confirm } = values;
  const rulesMet = isPassword(next);
  const sameAsCurrent = rulesMet && next === current;
  const matches = next !== '' && next === confirm;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !me) return;
    setTried(true);
    setFailed('');
    if (!rulesMet || sameAsCurrent || !matches) return;
    setPending(true);
    try {
      await changePassword(current, next);
      const updated = { ...me, passwordChangeYn: 'N' as const };
      queryClient.setQueryData(myAccountQuery.queryKey, updated);
      navigate(takeReturnTo(updated), { replace: true });
    } catch (err) {
      // 나머지 조건은 화면이 먼저 검사했으므로 400은 지금 비밀번호가 틀린 것이다
      if (getErrorStatus(err) === 400) setCurrentWrong(true);
      else if (getErrorStatus(err) === 401)
        return clearSession(); // 로그인이 풀렸다. ProtectedRoute 가 로그인 화면으로 보낸다
      else setFailed(getErrorMessage(err, '바꾸지 못했어요. 다시 시도해 주세요.'));
      setPending(false);
    }
  };

  const currentLabel = forced ? '임시 비밀번호' : '지금 비밀번호';
  const nextInvalid = tried && (!rulesMet || sameAsCurrent);
  // 쓸 수 없는 비밀번호면 위 칸의 안내만 보인다
  const usable = rulesMet && !(tried && sameAsCurrent);
  const confirmInvalid = usable && !matches && (tried || (confirmLeft && confirm !== ''));

  const field = (
    name: Field,
    label: string,
    invalid: boolean,
    message: string | false,
    messageState?: 'err' | 'good',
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
      {/* 이 화면만 안내 줄은 문구가 있을 때만 생기고 아래가 밀린다 (BR-UX-0002 예외, audit 75) */}
      {message && (
        <p id={`${id}-${name}-msg`} aria-live="polite" css={msgCss(messageState)}>
          {message}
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
              {forced ? '비밀번호를 바꿔 주세요' : '비밀번호 바꾸기'}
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
            // 새 비밀번호 칸은 늘 한 줄을 차지한다. 빨강은 [바꾸고 시작하기]를 누른 뒤부터(지금 동작 유지)
            tried && sameAsCurrent
              ? '지금 비밀번호와 다른 비밀번호를 입력해 주세요.'
              : rulesMet
                ? '사용할 수 있는 비밀번호입니다.'
                : PASSWORD_RULE_SHORT,
            nextInvalid ? 'err' : rulesMet ? 'good' : undefined,
          )}
          {field(
            'confirm',
            '새 비밀번호 확인',
            confirmInvalid,
            usable && matches
              ? '비밀번호가 일치합니다.'
              : confirmInvalid && '비밀번호가 일치하지 않습니다.',
            usable && matches ? 'good' : 'err',
          )}
          <button
            type="submit"
            disabled={!current || !next || !confirm}
            aria-disabled={pending}
            css={[bigButtonCss, disabledCss]}
          >
            {forced ? '바꾸고 시작하기' : '비밀번호 바꾸기'}
          </button>
          {failed && (
            <Toast
              onClose={() => setFailed('')}
              css={css`
                position: absolute;
                top: auto;
                bottom: 58px;
              `}
            >
              {failed}
            </Toast>
          )}
        </form>
      </main>
    </>
  );
};

export default PasswordPage;
