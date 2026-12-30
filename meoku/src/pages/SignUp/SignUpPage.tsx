// 회원가입의 틀. 첫 화면은 아이디 /signup, 소셜 /signup/social. 둘째 화면은 같이 /signup/restaurant (BR-AUTH-0012)
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { signUp } from '../../api/authApi';
import AuthLayout from '../../components/auth/AuthLayout';
import { needsConsent } from '../../components/auth/ProfileFields';
import Loading from '../../components/common/Loading';
import LoadingPage from '../../components/common/LoadingPage';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { useReturnAfterLogin } from '../../hooks/useReturnAfterLogin';
import { getErrorMessage, getFieldError } from '../../utils/apiError';
import { showPopup } from '../../utils/flash';
import { isPassword } from '../../utils/passwordRule';
import { returnPath } from '../../utils/returnTo';
import { clearSocialSignup, getSocialSignup, isExpired } from '../../utils/social';
import { EMPTY, SignUpContext, SignUpErrors, SignUpValues } from './signUpContext';

const EXPIRED = '시간이 지나 다시 확인해야 해요.';

/** 한 칸 뒤로. StrictMode 가 effect 를 두 번 불러도 한 번만 간다 */
const GoBack = () => {
  const navigate = useNavigate();
  const gone = useRef(false);
  useEffect(() => {
    if (gone.current) return;
    gone.current = true;
    navigate(-1);
  }, []);
  return <LoadingPage />;
};

const SignUpPage = () => {
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const onSocial = pathname === '/signup/social';
  const onLast = pathname === '/signup/restaurant';
  const queryClient = useQueryClient();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [failed, setFailed] = useState('');

  const [saved] = useState(getSocialSignup);
  const expired = saved !== null && isExpired(saved);
  const [social, setSocial] = useState(expired ? null : saved);
  // 적던 화면을 새로고침한 사람에게만 알린다. 그만뒀다가 나중에 [회원가입]을 누른 사람에게는 상관없다
  const [notice, setNotice] = useState(expired && (onSocial || onLast) ? EXPIRED : '');
  const leaveSocial = () => {
    clearSocialSignup();
    setSocial(null);
  };
  useEffect(() => {
    if (expired) clearSocialSignup();
  }, []);

  // 가입하는 사이 뒤로 가기를 눌러 이미 옮겼으면 그대로 둔다
  const backToFirst = () => window.location.pathname === '/signup/restaurant' && navigate(-1);

  // 돌아오면 고칠 칸이 화면 밖에 있을 수 있다
  useEffect(() => {
    document.querySelector<HTMLInputElement>('main input[aria-invalid=true]')?.focus();
  }, [pathname]);

  // 같은 순간 두 번 눌러도 요청은 한 번만 간다 (isPending 은 다음 그리기 때 바뀐다)
  const sending = useRef(false);
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: () => {
      // 닉네임을 확인한 결과는 남긴다. 가입에 실패하면 바로 다시 누를 수 있어야 한다
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'availability' });
      const { id, password, emailToken, nickname, restaurant } = values;
      const { ageRange, sex, optionalConsent, overseasConsent } = values;
      return signUp(
        social ? { signupToken: social.signupToken } : { id, password, emailToken },
        { nickname, restaurant, ageRange, sex, optionalConsent, overseasConsent },
        social?.keep,
      );
    },
    // 완료 화면 없이 보던 화면으로 바로 간다
    onSuccess: async () => {
      clearSocialSignup();
      try {
        leave(await queryClient.fetchQuery(myAccountQuery));
      } catch {
        navigate(returnPath(), { replace: true });
      }
      showPopup({ kind: 'welcome', nickname: values.nickname });
    },
    onError: (err) => {
      const error = getFieldError(err);
      if (social && error?.field === 'token') {
        // 확인한 지 30분이 지났거나 그사이 가입했다
        setNotice(error.message);
        leaveSocial();
        navigate('/signup', { replace: true });
      } else if (error?.field === 'token' || error?.field === 'email') {
        // 이메일을 확인한 지 60분이 지났거나 그사이 가입된 이메일이다
        setValues((v) => ({ ...v, emailToken: '', codeSentTo: '', code: '' }));
        setErrors({ email: error.message });
        backToFirst();
      } else if (error?.field === 'id') {
        setErrors({ id: error.message });
        backToFirst();
      } else if (error?.field === 'nickname') {
        setErrors({ nickname: error.message });
        backToFirst();
      } else if (error?.field === 'restaurant') {
        setErrors({ restaurant: error.message });
      } else
        setFailed(error?.message ?? getErrorMessage(err, '가입하지 못했어요. 다시 시도해 주세요.'));
    },
  });
  const { leave, checking } = useReturnAfterLogin(isPending);

  if (checking) return <LoadingPage />;

  // 첫 화면을 건너뛰어 주소로 들어오면 처음부터 한다. 이메일 확인이 만료돼 돌아가는 중에는 막지 않는다
  const profileReady =
    values.nickname && values.termsAgreed && values.over14 && !needsConsent(values);
  const accountReady =
    social ||
    (values.emailToken &&
      values.codeSentTo === values.email &&
      isPassword(values.password) &&
      values.password === values.passwordConfirm);
  if (onSocial && !social) return <Navigate to="/signup" replace />;
  if (onLast && !(accountReady && profileReady) && !errors.email) {
    // 앱 안에서 왔으면 앞 기록이 가입 첫 화면이다. 바꿔 넣으면 첫 화면이 두 번 남는다
    if (key !== 'default') return <GoBack />;
    return <Navigate to={social ? '/signup/social' : '/signup'} replace />;
  }

  const context: SignUpContext = {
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
    social,
    toRestaurant: () => {
      // 소셜로 확인하고도 아이디 가입을 적었으면 아이디로 가입한다
      if (!onSocial) leaveSocial();
      setNotice('');
      navigate('/signup/restaurant');
    },
    notice,
    submit: () => {
      if (sending.current) return;
      sending.current = true;
      mutate(undefined, { onSettled: () => (sending.current = false) });
    },
    submitting: isPending,
    failed,
    closeFailed: () => setFailed(''),
  };

  return (
    <AuthLayout onBack={onSocial || onLast ? () => navigate(-1) : undefined}>
      {isPending && <Loading />}
      <Outlet context={context} />
    </AuthLayout>
  );
};

export default SignUpPage;
