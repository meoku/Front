import styled from '@emotion/styled';
import { css } from '@emotion/react';
import AuthLayout from '../../components/auth/AuthLayout';
import Checkbox from '../../components/auth/Checkbox';
import LegalLinks from '../../components/auth/LegalLinks';
import SnsButtons from '../../components/auth/SnsButtons';
import { useReturnAfterLogin } from '../../hooks/useReturnAfterLogin';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login } from '../../api/authApi';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import PasswordInput from '../../components/common/PasswordInput';
import { bigButtonCss, fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';

// 안내 줄 자리를 늘 비워 두므로 상태가 바뀌어도 크기와 버튼 위치가 같다 (design-spec.md 1절)
const LoginForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const SubMenu = styled.div`
  display: flex;
  justify-content: center;
  gap: 12px;
  button {
    min-height: 32px;
    padding: 0 4px;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: 14px;
    color: var(--color_05);
    cursor: pointer;
  }
  @media (max-width: 768px) {
    gap: 8px;
    button {
      min-height: 44px;
      padding: 0 8px;
    }
  }
`;

// 틀림: 아이디가 있는지는 알려 주지 않는다 (BR-AUTH-0008)
const WRONG = { state: 'err', text: '아이디나 비밀번호를 확인해 주세요.' } as const;
const UNAVAILABLE = {
  state: 'ok',
  text: '지금 로그인할 수 없어요. 잠시 후 다시 시도해 주세요.',
} as const;

const LoginPage = () => {
  const formId = useId();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(true);
  // 네이버·카카오에서 확인하지 못하고 돌아왔으면 알린다
  const socialFailed = Boolean(useLocation().state?.socialFailed);
  useEffect(() => {
    if (!socialFailed) return;
    setNotice(UNAVAILABLE);
    // 새로고침하거나 뒤로 왔을 때 다시 나오지 않게 표시를 지운다
    navigate('/login', { replace: true, state: null });
  }, [socialFailed]);
  const [notice, setNotice] = useState<{ state: 'err' | 'ok'; text: string } | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // 같은 순간 두 번 눌러도 요청은 한 번만 간다 (isPending 은 다음 그리기 때 바뀐다)
  const sending = useRef(false);
  const { mutate: loginMutate, isPending } = useMutation({
    // 오프라인이면 기다리지 않고 바로 알린다
    networkMode: 'always',
    mutationFn: () => {
      // 같은 탭에서 다른 계정으로 로그인해도 앞 계정의 조회 결과를 쓰지 않는다
      queryClient.clear();
      return login(id, password, keep);
    },
    onSuccess: async () => {
      try {
        leave(await queryClient.fetchQuery(myAccountQuery));
      } catch {
        setNotice(UNAVAILABLE);
      }
    },
    onError: (err) => {
      const status = getErrorStatus(err);
      if (status === 400) setNotice(WRONG);
      // 5번 틀려 막힘 (BR-AUTH-0028)
      else if (status === 429)
        setNotice({ state: 'err', text: getErrorMessage(err, UNAVAILABLE.text) });
      else setNotice(UNAVAILABLE);
    },
  });

  const { leave, checking } = useReturnAfterLogin(isPending);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    if (!id.trim()) return setNotice({ state: 'err', text: '아이디를 적어 주세요.' });
    if (!password) return setNotice({ state: 'err', text: '비밀번호를 적어 주세요.' });
    setNotice(null);
    sending.current = true;
    loginMutate(undefined, { onSettled: () => (sending.current = false) });
  };

  if (checking) return <Loading />;

  return (
    <AuthLayout bigLogo>
      <LoginForm onSubmit={handleSubmit} noValidate>
        <div css={fieldCss}>
          <label htmlFor={`${formId}-id`}>아이디</label>
          <input
            id={`${formId}-id`}
            autoComplete="username"
            autoCapitalize="none"
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setNotice(null);
            }}
            css={inputCss()}
          />
        </div>
        <div css={fieldCss}>
          <label htmlFor={`${formId}-password`}>비밀번호</label>
          <PasswordInput
            id={`${formId}-password`}
            label="비밀번호"
            autoComplete="current-password"
            aria-describedby={`${formId}-notice`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setNotice(null);
            }}
            css={inputCss()}
          />
          <p id={`${formId}-notice`} aria-live="polite" css={msgCss(notice?.state)}>
            {notice?.text}
          </p>
        </div>
        <Checkbox checked={keep} onChange={setKeep}>
          로그인 상태 유지
        </Checkbox>
        <button type="submit" aria-disabled={isPending} css={bigButtonCss}>
          {isPending ? '로그인하는 중...' : '로그인'}
        </button>
        <SubMenu>
          <button type="button" onClick={() => navigate('/find')}>
            아이디 찾기
          </button>
          <button type="button" onClick={() => navigate('/find')}>
            비밀번호 찾기
          </button>
          <button type="button" onClick={() => navigate('/signup')}>
            회원가입
          </button>
        </SubMenu>
      </LoginForm>
      <SnsButtons verb="로그인" keep={keep} />
      <LegalLinks
        css={css`
          margin-top: 40px;
        `}
      />
    </AuthLayout>
  );
};
export default LoginPage;
