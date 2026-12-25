import styled from '@emotion/styled';
import icLogoText from '/icLogoText.svg';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { login } from '../../api/authApi';
import { useHasSession } from '../../api/session';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import ServicePrepareModal from '../../components/modal/ServicePrepareModal';
import PasswordInput from '../../components/common/PasswordInput';
import { bigButtonCss, fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import { MyAccount } from '../../type/restaurant';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { takeReturnTo } from '../../utils/returnTo';

const LoginMain = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100vw;
  height: 100%;
`;
const LoginDiv = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 550px;
  max-width: 100%;
  height: 774px;
  padding-top: 101px;
  box-sizing: border-box;
`;

// 안내 줄 자리를 늘 비워 두므로 상태가 바뀌어도 크기와 버튼 위치가 같다 (design-spec.md 1절)
const LoginForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 424px;
  @media (max-width: 768px) {
    width: 322px;
  }
`;

const LogoImg = styled.img`
  width: 219px;
  height: 77px;
  margin: 0 auto 32px;
`;

// 누르는 칸은 PC 24, 모바일 44이고 보이는 상자는 18이다 (시안 3-1, M3-1)
const KeepLogin = styled.label`
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 8px;
  min-height: 24px;
  margin-left: -3px;
  font-size: 14px;
  color: var(--color_06);
  cursor: pointer;
  input {
    appearance: none;
    display: grid;
    place-content: center;
    width: 24px;
    height: 24px;
    margin: 0;
    border-radius: 6px;
    cursor: pointer;
  }
  input::before {
    content: '';
    grid-area: 1 / 1;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    border: 1px solid var(--color_04);
    border-radius: 6px;
    background: var(--background_color_02);
  }
  input:checked::before {
    border-color: var(--color_01);
    background: var(--color_01);
  }
  input:checked::after {
    content: '';
    grid-area: 1 / 1;
    place-self: center;
    width: 9px;
    height: 5px;
    margin-top: -2px;
    border-bottom: 2px solid #fff;
    border-left: 2px solid #fff;
    transform: rotate(-45deg);
  }
  input:focus-visible {
    outline: 2px solid var(--color_06);
  }
  @media (max-width: 768px) {
    min-height: 44px;
    margin-left: 0;
    input {
      width: 44px;
      height: 44px;
      margin: 0 -8px 0 -13px;
    }
  }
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
  const [notice, setNotice] = useState<{ state: 'err' | 'ok'; text: string } | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 로그인한 채로 이 화면에 오면 확인하는 동안 칸을 보이지 않고 바로 돌려보낸다
  const hasSession = useHasSession();
  const [checking] = useState(hasSession);
  const left = useRef(false);
  const leave = (account: MyAccount) => {
    if (left.current) return;
    left.current = true;
    navigate(takeReturnTo(account), { replace: true });
  };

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

  // 로그인하는 동안에는 앞 계정으로 묻지 않는다. 로그인한 뒤의 조회는 위에서 한다
  const { data: me, isError } = useQuery({ ...myAccountQuery, enabled: hasSession && !isPending });
  useEffect(() => {
    if (hasSession && me) leave(me);
  }, [hasSession, me]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    if (!id.trim()) return setNotice({ state: 'err', text: '아이디를 적어 주세요.' });
    if (!password) return setNotice({ state: 'err', text: '비밀번호를 적어 주세요.' });
    setNotice(null);
    sending.current = true;
    loginMutate(undefined, { onSettled: () => (sending.current = false) });
  };

  if (checking && hasSession && !isError && !isPending) return <Loading />;

  return (
    <LoginMain>
      <LoginDiv>
        <LoginForm onSubmit={handleSubmit} noValidate>
          <LogoImg src={icLogoText} alt="먹어요 구내식당" />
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
          <KeepLogin>
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
            로그인 상태 유지
          </KeepLogin>
          <button type="submit" aria-disabled={isPending} css={bigButtonCss}>
            {isPending ? '로그인하는 중...' : '로그인'}
          </button>
          {/* 찾기는 Slice 3, 회원가입은 Slice 2에서 화면을 만들면 잇는다 */}
          <SubMenu>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              아이디 찾기
            </button>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              비밀번호 찾기
            </button>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              회원가입
            </button>
          </SubMenu>
        </LoginForm>
      </LoginDiv>
      <ServicePrepareModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </LoginMain>
  );
};
export default LoginPage;
