// 회원가입의 틀. /signup(계정과 약관) → /signup/info(닉네임과 식당). 소셜로 온 사람은 뒤의 한 화면만 적는다
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { signUp } from '../../api/authApi';
import AuthLayout from '../../components/auth/AuthLayout';
import { consented } from '../../components/auth/ProfileFields';
import Loading from '../../components/common/Loading';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { useReturnAfterLogin } from '../../hooks/useReturnAfterLogin';
import { getErrorMessage, getFieldError } from '../../utils/apiError';
import { showPopup } from '../../utils/flash';
import { isPassword } from '../../utils/passwordRule';
import { returnPath } from '../../utils/returnTo';
import { clearSocialSignup, getSocialSignup, isExpired } from '../../utils/social';
import { EMPTY, SignUpContext, SignUpErrors, SignUpValues } from './signUpContext';

const EXPIRED = '시간이 지나 다시 확인해야 해요.';

const SignUpPage = () => {
  const navigate = useNavigate();
  const onInfo = useLocation().pathname === '/signup/info';
  const queryClient = useQueryClient();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [failed, setFailed] = useState('');

  const [saved] = useState(getSocialSignup);
  const expired = saved !== null && isExpired(saved);
  const [social, setSocial] = useState(expired ? null : saved);
  // 적던 화면을 새로고침한 사람에게만 알린다. 그만뒀다가 나중에 [회원가입]을 누른 사람에게는 상관없다
  const [notice, setNotice] = useState(expired && onInfo ? EXPIRED : '');
  const leaveSocial = () => {
    clearSocialSignup();
    setSocial(null);
  };
  useEffect(() => {
    if (expired) clearSocialSignup();
  }, []);

  // 가입하는 사이 뒤로 가기를 눌러 이미 옮겼으면 그대로 둔다
  const backToAccount = () => window.location.pathname === '/signup/info' && navigate(-1);

  // 같은 순간 두 번 눌러도 요청은 한 번만 간다 (isPending 은 다음 그리기 때 바뀐다)
  const sending = useRef(false);
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: () => {
      // 닉네임을 확인한 결과는 남긴다. 가입에 실패하면 바로 다시 누를 수 있어야 한다
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'availability' });
      const { id, password, emailToken, nickname, restaurant } = values;
      const { optionalConsent, overseasConsent } = values;
      // 골랐다가 앞 화면에서 동의를 풀었으면 보내지 않는다
      const { ageRange, sex } = consented(values) ? values : { ageRange: null, sex: null };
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
        backToAccount();
      } else if (error?.field === 'id') {
        setErrors({ id: error.message });
        backToAccount();
      } else if (error?.field === 'nickname' || error?.field === 'restaurant') {
        setErrors({ [error.field]: error.message });
      } else setFailed(getErrorMessage(err, '가입하지 못했어요. 다시 시도해 주세요.'));
    },
  });
  const { leave, checking } = useReturnAfterLogin(isPending);

  if (checking) return <Loading />;

  // 첫 화면을 건너뛰어 주소로 들어오면 처음부터 한다. 이메일 확인이 만료돼 돌아가는 중에는 막지 않는다
  const accountReady =
    values.emailToken &&
    values.codeSentTo === values.email &&
    isPassword(values.password) &&
    values.password === values.passwordConfirm &&
    values.termsAgreed &&
    values.over14;
  if (onInfo && !social && !accountReady && !errors.email) {
    return <Navigate to="/signup" replace />;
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
    toInfo: () => {
      leaveSocial();
      setNotice('');
      navigate('/signup/info');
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
    <AuthLayout onBack={onInfo ? () => navigate(-1) : undefined}>
      <Outlet context={context} />
    </AuthLayout>
  );
};

export default SignUpPage;
