// 새 비밀번호 (SCR-AUTH-0014). 메일의 링크로 오거나, 로그인한 회원이 내 정보에서 온다
import { css } from '@emotion/react';
import { FormEvent, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { changePassword, checkResetLink, logout, resetPassword } from '../../api/authApi';
import { clearSession, useHasSession } from '../../api/session';
import Toast from '../../components/admin/Toast';
import { bigButtonCss } from '../../components/admin/adminStyles';
import LoadingPage from '../../components/common/LoadingPage';
import AuthLayout from '../../components/auth/AuthLayout';
import { disabledCss, titleCss } from '../../components/auth/authStyles';
import TextField from '../../components/auth/TextField';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { showFlash } from '../../utils/flash';
import { returnPath } from '../../utils/returnTo';
import { isPassword, PASSWORD_RULE_SHORT } from '../../utils/passwordRule';

/** index.html 이 주소에서 옮겨 둔다. 주소에 남기면 방문 기록과 통계에 링크가 남는다 */
const TOKEN_KEY = 'resetToken';

const NewPasswordPage = () => {
  const navigate = useNavigate();
  const hasSession = useHasSession();
  const [token] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [currentWrong, setCurrentWrong] = useState(false);
  const [badLink, setBadLink] = useState(false);
  const [failed, setFailed] = useState('');
  const [pending, setPending] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // 내 정보에서 왔으면 예전에 연 링크가 남아 있어도 쓰지 않는다
  const fromMe = Boolean(useLocation().state?.fromMe);
  const fromMail = token !== null && !fromMe;
  const ruleMet = isPassword(next);
  const sameAsCurrent = !fromMail && ruleMet && next === current;
  const usable = ruleMet && !sameAsCurrent;
  const matches = next !== '' && next === confirm;
  const ready = usable && matches && (fromMail || current !== '');

  const leave = () => {
    // 먼저 이 화면을 치운다. 그냥 로그아웃하면 아래에서 로그인이나 찾기 화면으로 보낸다
    flushSync(() => setLeaving(true));
    navigate(returnPath(), { replace: true });
    logout();
  };

  // 쓴 링크면 다 적기 전에 알린다. 확인하지 못했으면(인터넷 끊김 등) 적게 두고 [바꾸기]에서 거른다
  const [checking, setChecking] = useState(fromMail);
  useEffect(() => {
    if (!fromMail) return;
    checkResetLink(token)
      .catch((err) => {
        if (getErrorStatus(err) !== 400) return;
        sessionStorage.removeItem(TOKEN_KEY);
        setBadLink(true);
      })
      .finally(() => setChecking(false));
  }, []);

  if (leaving || checking) return <LoadingPage />;
  if (!fromMail && !hasSession) {
    return <Navigate to={fromMe ? '/login' : '/find'} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || pending) return;
    setPending(true);
    try {
      if (fromMail) {
        await resetPassword(token, next);
        sessionStorage.removeItem(TOKEN_KEY);
        logout(); // 이 브라우저의 로그인도 풀고 새 비밀번호로 다시 로그인하게 한다
        showFlash('비밀번호를 바꿨어요');
        navigate('/login', { replace: true });
      } else {
        await changePassword(current, next);
        showFlash('비밀번호를 바꿨어요');
        navigate('/me', { replace: true });
      }
    } catch (err) {
      const status = getErrorStatus(err);
      // 나머지 조건은 화면이 먼저 검사했으므로 400은 링크나 지금 비밀번호가 틀린 것이다
      if (status === 400 && fromMail) {
        sessionStorage.removeItem(TOKEN_KEY);
        setBadLink(true);
      } else if (status === 400) setCurrentWrong(true);
      else if (status === 401) clearSession();
      else setFailed(getErrorMessage(err, '바꾸지 못했어요. 다시 시도해 주세요.'));
      setPending(false);
    }
  };

  if (badLink) {
    return (
      <AuthLayout>
        <h1 css={titleCss}>쓸 수 없는 링크예요</h1>
        <p
          css={css`
            margin-top: 12px;
            font-size: var(--font_size_14);
            line-height: 1.5;
            text-align: center;
            color: var(--color_05);
          `}
        >
          30분이 지났거나 이미 쓴 링크예요.
        </p>
        <button
          type="button"
          onClick={() => navigate('/find', { replace: true })}
          css={[
            bigButtonCss,
            css`
              margin-top: 32px;
            `,
          ]}
        >
          메일 다시 받기
        </button>
      </AuthLayout>
    );
  }

  const field = (
    name: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    state: 'err' | 'good' | undefined,
    message: string,
  ) => (
    <TextField
      label={label}
      type="password"
      hint={name === 'next' ? PASSWORD_RULE_SHORT : undefined}
      autoComplete={name === 'current' ? 'current-password' : 'new-password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      state={state}
      message={message}
    />
  );

  return (
    <AuthLayout onLogout={leave}>
      <h1 css={titleCss}>{fromMail ? '새 비밀번호를 정해 주세요' : '비밀번호 바꾸기'}</h1>
      <form
        onSubmit={submit}
        noValidate
        css={css`
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 24px;
        `}
      >
        {!fromMail &&
          field(
            'current',
            '지금 비밀번호',
            current,
            (value) => {
              setCurrent(value);
              setCurrentWrong(false);
            },
            currentWrong ? 'err' : undefined,
            currentWrong ? '지금 비밀번호를 확인해 주세요.' : '',
          )}
        {field(
          'next',
          '새 비밀번호',
          next,
          setNext,
          sameAsCurrent || (next && !ruleMet) ? 'err' : ruleMet ? 'good' : undefined,
          sameAsCurrent
            ? '지금 비밀번호와 다른 비밀번호를 입력해 주세요.'
            : ruleMet
              ? '사용할 수 있는 비밀번호입니다.'
              : next
                ? PASSWORD_RULE_SHORT
                : '',
        )}
        {field(
          'confirm',
          '새 비밀번호 확인',
          confirm,
          setConfirm,
          !confirm || !usable ? undefined : matches ? 'good' : 'err',
          // 쓸 수 없는 비밀번호면 위 칸의 안내만 보인다
          !confirm || !usable
            ? ''
            : matches
              ? '비밀번호가 일치합니다.'
              : '비밀번호가 일치하지 않습니다.',
        )}
        <button
          type="submit"
          disabled={!ready}
          aria-disabled={pending}
          css={[bigButtonCss, disabledCss]}
        >
          바꾸기
        </button>
      </form>
      {failed && <Toast onClose={() => setFailed('')}>{failed}</Toast>}
    </AuthLayout>
  );
};

export default NewPasswordPage;
