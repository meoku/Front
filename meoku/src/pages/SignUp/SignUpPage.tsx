// 회원가입의 틀 (/signup 아래 5화면). 적던 값은 여기에만 두고 단계 화면이 나눠 쓴다
import { css } from '@emotion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useBlocker, useLocation, useNavigate } from 'react-router-dom';
import { signUp } from '../../api/authApi';
import AdminDialog from '../../components/admin/AdminDialog';
import AuthLayout from '../../components/auth/AuthLayout';
import Loading from '../../components/common/Loading';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { useReturnAfterLogin } from '../../hooks/useReturnAfterLogin';
import { getFieldError } from '../../utils/apiError';
import { returnPath } from '../../utils/returnTo';
import { clearSocialSignup, getSocialSignup, isExpired } from '../../utils/social';
import { EMPTY, SignUpContext, SignUpErrors, SignUpValues } from './signUpContext';

const ALL_STEPS = [
  { path: '/signup/terms', label: '약관 동의' },
  { path: '/signup/account', label: '계정 만들기' },
  { path: '/signup/info', label: '정보 입력' },
];

type Step = (typeof ALL_STEPS)[number];

const Steps = ({ steps, current }: { steps: Step[]; current: number }) => (
  <ol
    aria-label="가입 단계"
    css={css`
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin: 0 0 28px;
      font-size: 13px;
      white-space: nowrap;
      color: var(--color_05);
      li {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      li + li::before {
        content: '';
        width: 24px;
        height: 1px;
        margin-right: 2px;
        background: var(--color_03);
      }
      li[aria-current] {
        font-weight: var(--font_weight_bold);
        color: var(--color_06);
      }
      b {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: var(--color_02);
        font-size: var(--font_size_12);
      }
      li[data-done] b {
        background: var(--color_06);
        color: #fff;
      }
      li[aria-current] b {
        background: var(--color_01);
        color: #fff;
      }
    `}
  >
    {steps.map(({ path, label }, i) => (
      <li
        key={path}
        aria-current={i === current ? 'step' : undefined}
        data-done={i < current || undefined}
      >
        <b>{i + 1}</b>
        {label}
      </li>
    ))}
  </ol>
);

const SignUpPage = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [failed, setFailed] = useState(false);
  const [saved] = useState(getSocialSignup);
  const expired = saved !== null && isExpired(saved);
  const [social, setSocial] = useState(expired ? null : saved);
  const [notice, setNotice] = useState(
    // 단계를 새로고침한 사람에게만 알린다. 그만뒀다가 나중에 [회원가입]을 누른 사람에게는 상관없다
    expired && pathname !== '/signup' ? '시간이 지나 다시 확인해야 해요.' : '',
  );
  useEffect(() => {
    if (expired) clearSocialSignup();
  }, []);
  const leaveSocial = () => {
    clearSocialSignup();
    setSocial(null);
  };
  // 같은 순간 두 번 눌러도 요청은 한 번만 간다 (isPending 은 다음 그리기 때 바뀐다)
  const sending = useRef(false);

  // 가입하는 사이 뒤로 가기를 눌러 이미 옮겼으면 그대로 둔다
  const backToAccount = () => window.location.pathname === '/signup/info' && navigate(-1);

  const {
    mutate,
    isPending,
    isSuccess: done,
  } = useMutation({
    networkMode: 'always',
    mutationFn: () => {
      queryClient.clear();
      const { id, password, emailToken, nickname, restaurant, ageRange, sex } = values;
      const { optionalConsent, overseasConsent } = values;
      return signUp(
        social ? { signupToken: social.signupToken } : { id, password, emailToken },
        { nickname, restaurant, ageRange, sex, optionalConsent, overseasConsent },
        social?.keep,
      );
    },
    onSuccess: () => {
      clearSocialSignup();
      navigate('/signup/done', { replace: true });
    },
    onError: (err) => {
      const error = getFieldError(err);
      // 확인한 지 30분이 지났다. 네이버·카카오에서 다시 확인해야 한다
      if (social && error?.field === 'token') {
        setNotice(error.message);
        leaveSocial();
        navigate('/signup', { replace: true });
        return;
      }
      // 이메일을 확인한 지 60분이 지났거나 그사이 가입된 이메일이다
      if (error?.field === 'token' || error?.field === 'email') {
        setValues((v) => ({ ...v, emailToken: '', codeSentTo: '' }));
        setErrors({ email: error.message });
        backToAccount();
      } else if (error?.field === 'id') {
        setErrors({ id: error.message });
        backToAccount();
      } else if (error?.field === 'nickname' || error?.field === 'restaurant') {
        setErrors({ [error.field]: error.message });
      } else setFailed(true);
    },
  });
  const { leave, checking } = useReturnAfterLogin(isPending || done);

  // 적은 것이 있으면 가입 화면을 떠날 때 묻는다
  const dirty = values.termsAgreed || values.over14 || values.id !== '' || values.email !== '';
  const blocker = useBlocker(
    ({ nextLocation }) => dirty && !done && !/^\/signup(\/|$)/.test(nextLocation.pathname),
  );

  if (checking) return <Loading />;

  const steps = social ? ALL_STEPS.filter(({ path }) => path !== '/signup/account') : ALL_STEPS;
  const step = steps.findIndex(({ path }) => path === pathname);
  const isStep = ALL_STEPS.some(({ path }) => path === pathname);
  const accountReady = values.id && values.password && values.emailToken;
  // 가입을 마쳤으면 뒤로 가도 단계로 돌아가지 않고, 단계를 건너뛰어 들어오면 처음부터 한다
  if (done && pathname !== '/signup/done') return <Navigate to="/signup/done" replace />;
  if (
    !done &&
    (pathname === '/signup/done' ||
      (isStep && step < 0) ||
      (step >= 0 && !social && !values.started) ||
      (step >= 1 && !(values.termsAgreed && values.over14)) ||
      // 이메일 확인이 만료돼 계정 만들기로 돌아가는 중에는 막지 않는다
      (pathname === '/signup/info' && !social && !accountReady && !errors.email))
  ) {
    // 소셜 가입은 새로고침해도 30분 안이면 약관 동의부터 이어 간다
    return <Navigate to={social && step >= 0 ? '/signup/terms' : '/signup'} replace />;
  }

  const context: SignUpContext = {
    social,
    chooseId: () => {
      leaveSocial();
      setNotice('');
      setValues((v) => ({ ...v, started: true }));
    },
    notice,
    values,
    errors,
    change: (changes) => {
      setValues((v) => ({ ...v, ...changes }));
      // 고친 칸의 이유만 지운다
      setErrors((e) => ({
        id: 'id' in changes ? undefined : e.id,
        email: 'email' in changes || 'emailToken' in changes ? undefined : e.email,
        nickname: 'nickname' in changes ? undefined : e.nickname,
        restaurant: 'restaurant' in changes ? undefined : e.restaurant,
      }));
    },
    submit: () => {
      if (sending.current) return;
      sending.current = true;
      mutate(undefined, { onSettled: () => (sending.current = false) });
    },
    submitting: isPending,
    failed,
    closeFailed: () => setFailed(false),
    finish: async () => {
      try {
        leave(await queryClient.fetchQuery(myAccountQuery));
      } catch {
        navigate(returnPath(), { replace: true });
      }
    },
  };

  return (
    <AuthLayout bigLogo={pathname === '/signup'}>
      {step >= 0 && <Steps steps={steps} current={step} />}
      <Outlet context={context} />
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="가입을 그만할까요?"
          description="지금까지 적은 내용이 사라져요."
          confirmText="그만하기"
          cancelText="계속하기"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </AuthLayout>
  );
};

export default SignUpPage;
