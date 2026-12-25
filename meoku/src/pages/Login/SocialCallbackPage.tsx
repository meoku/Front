// 네이버·카카오에서 돌아오는 화면 (/login/naver, /login/kakao)
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { socialLogin } from '../../api/authApi';
import Loading from '../../components/common/Loading';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { takeReturnTo } from '../../utils/returnTo';
import { redirectUriOf, saveSocialSignup, SocialName, takeSocialResult } from '../../utils/social';

const SocialCallbackPage = () => {
  const provider = useParams().provider as SocialName;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // code 는 한 번만 쓸 수 있다. 개발 중 효과가 두 번 돌아도 한 번만 보낸다
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const run = async () => {
      const result = takeSocialResult(provider);
      // 취소는 안내 없이 누른 화면으로 돌아간다
      if (result.type === 'cancelled') return navigate(result.from, { replace: true });
      const fail = () => navigate('/login', { replace: true, state: { socialFailed: true } });
      if (result.type === 'failed') return fail();
      try {
        queryClient.clear();
        const { code, state, keep } = result;
        const signupToken = await socialLogin({
          provider,
          code,
          state,
          redirectUri: redirectUriOf(provider),
          keep,
        });
        if (signupToken) {
          saveSocialSignup({ provider, signupToken, keep });
          // 뒤로 가면 다른 사이트가 아니라 가입 방법이 나오게, 이 자리를 가입 방법으로 바꾸고 다음 단계를 쌓는다
          window.history.replaceState({ ...window.history.state, usr: null }, '', '/signup');
          return navigate('/signup/terms');
        }
        const me = await queryClient.fetchQuery(myAccountQuery);
        navigate(takeReturnTo(me), { replace: true });
      } catch {
        fail();
      }
    };
    run();
  }, []);

  return <Loading />;
};

export default SocialCallbackPage;
