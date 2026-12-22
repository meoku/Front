import styled from '@emotion/styled';
import icLogoText from '/icLogoText.svg';
import { css } from '@emotion/react';
import { TextB20 } from '../../components/common/Text';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { loginCheckApi } from '../../api/userApi';
import { homePathOf, myAccountQuery } from '../../hooks/useMyAccount';
import { FormEvent, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import icClose from '/icClose.svg';
import Modal from '../../components/modal/Modal';
import PasswordInput from '../../components/common/PasswordInput';
import { bigButtonCss, fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import { getErrorStatus } from '../../utils/apiError';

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

const KeepLogin = styled.button`
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 8px;
  height: 20px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: 14px;
  color: var(--color_05);
  cursor: pointer;
  &::before {
    content: '';
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    border: 1px solid var(--color_03);
    border-radius: 6px;
    background: var(--background_color_02);
  }
`;

const SubMenu = styled.div`
  display: flex;
  justify-content: center;
  gap: 10px;
  font-size: 12px;
  line-height: 16px;
  color: var(--color_05);
  button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
`;

const DividerWithText = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  margin: 48px 0;
`;

const Line = styled.div`
  flex-grow: 1;
  height: 1px;
  background-color: #ccc;
`;

const Text = styled.span`
  margin: 0 16px;
  font-size: 12px;
  color: var(--color_04);
  white-space: nowrap;
`;

const SnsIconContainer = styled.div`
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 20px;
`;

const SnsIcon = styled.img`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  cursor: pointer;
  background-color: white;
  object-fit: cover;
  border: 1px solid #eee;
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
  const [notice, setNotice] = useState<{ state: 'err' | 'ok'; text: string } | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 같은 순간 두 번 눌러도 요청은 한 번만 간다 (isPending 은 다음 그리기 때 바뀐다)
  const sending = useRef(false);
  const { mutate: loginMutate, isPending } = useMutation({
    // 오프라인이면 기다리지 않고 바로 알린다
    networkMode: 'always',
    mutationFn: () => loginCheckApi(id, password),
    onSuccess: async (data) => {
      sessionStorage.setItem('access_token', data.access_token);
      sessionStorage.setItem('refresh_token', data.refresh_token);
      // 같은 탭에서 다른 계정으로 로그인해도 앞 계정의 조회 결과를 쓰지 않는다
      queryClient.clear();
      try {
        const me = await queryClient.fetchQuery(myAccountQuery);
        navigate(homePathOf(me), { replace: true });
      } catch {
        setNotice(UNAVAILABLE);
      }
    },
    onError: (err) => setNotice(getErrorStatus(err) === 400 ? WRONG : UNAVAILABLE),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    if (!id.trim()) return setNotice({ state: 'err', text: '아이디를 적어 주세요.' });
    if (!password) return setNotice({ state: 'err', text: '비밀번호를 적어 주세요.' });
    setNotice(null);
    sending.current = true;
    loginMutate(undefined, { onSettled: () => (sending.current = false) });
  };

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
          {/* 로그인 상태 유지 기능을 만들기 전까지 준비중 창을 띄운다 */}
          <KeepLogin type="button" onClick={() => setIsModalOpen(true)}>
            로그인 상태 유지
          </KeepLogin>
          <button type="submit" aria-disabled={isPending} css={bigButtonCss}>
            {isPending ? '로그인하는 중...' : '로그인'}
          </button>
          <SubMenu>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              아이디 찾기
            </button>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              비밀번호 찾기
            </button>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={() => setIsModalOpen(true)}>
              회원가입
            </button>
          </SubMenu>
        </LoginForm>
        <div
          css={css`
            width: 100%;
          `}
        >
          <DividerWithText>
            <Line />
            <Text>SNS 계정으로 로그인</Text>
            <Line />
          </DividerWithText>
          <SnsIconContainer>
            <SnsIcon
              src="/snsLogo/IcNaver.svg"
              alt="Naver Login"
              onClick={() => setIsModalOpen(true)}
            />
            <SnsIcon
              src="/snsLogo/IcKakao.svg"
              alt="Kakao Login"
              onClick={() => setIsModalOpen(true)}
            />
            <SnsIcon
              src="/snsLogo/IcApple.svg"
              alt="Apple Login"
              onClick={() => setIsModalOpen(true)}
            />
            <SnsIcon
              src="/snsLogo/IcGoogle.svg"
              alt="Google Login"
              onClick={() => setIsModalOpen(true)}
            />
          </SnsIconContainer>
        </div>
      </LoginDiv>
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        width="372px"
        height="164px"
      >
        <div
          css={css`
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100%;
            position: relative;
          `}
        >
          <img
            src="/icMain.svg"
            css={css`
              margin-bottom: 10px;
            `}
          />
          <TextB20>서비스 준비중...</TextB20>
          <img
            src={icClose}
            css={css`
              position: absolute;
              top: 10px;
              right: 10px;
              cursor: pointer;
            `}
            onClick={() => setIsModalOpen(false)}
          />
        </div>
      </Modal>
    </LoginMain>
  );
};
export default LoginPage;
