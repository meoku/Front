// 아이디·비밀번호 찾기 (SCR-AUTH-0013, BR-AUTH-0026)
import { css } from '@emotion/react';
import { FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendFindMail } from '../../api/authApi';
import { bigButtonCss, fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import AuthLayout from '../../components/auth/AuthLayout';
import { disabledCss, secondaryCss, titleCss } from '../../components/auth/authStyles';
import { getErrorMessage } from '../../utils/apiError';
import { isEmail } from '../../utils/email';

const FindPage = () => {
  const id = useId();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ state: 'good' | 'err'; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || !isEmail(email)) return;
    setSending(true);
    setNotice(null);
    try {
      await sendFindMail(email);
      setNotice({
        state: 'good',
        text: '가입된 이메일이면 메일을 보냈어요. 메일함을 확인해 주세요.',
      });
    } catch (err) {
      const text = getErrorMessage(err, '지금 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.');
      setNotice({ state: 'err', text });
    }
    setSending(false);
  };

  return (
    <AuthLayout>
      <h1 css={titleCss}>아이디·비밀번호 찾기</h1>
      <form
        onSubmit={submit}
        noValidate
        css={css`
          margin-top: 24px;
        `}
      >
        <div css={fieldCss}>
          <label htmlFor={`${id}-email`}>가입할 때 적은 이메일</label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            maxLength={100}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setNotice(null);
            }}
            aria-describedby={`${id}-notice`}
            css={inputCss()}
          />
        </div>
        <button
          type="submit"
          disabled={!isEmail(email)}
          aria-disabled={sending}
          css={[
            bigButtonCss,
            disabledCss,
            css`
              margin-top: 16px;
            `,
          ]}
        >
          메일 보내기
        </button>
        <p
          id={`${id}-notice`}
          aria-live="polite"
          css={[
            msgCss(notice?.state),
            css`
              height: auto;
              min-height: 40px;
              margin-top: 12px;
              padding: 0;
              white-space: normal;
            `,
          ]}
        >
          {notice?.text}
        </p>
      </form>
      <p
        css={css`
          margin-top: 8px;
          font-size: var(--font_size_14);
          line-height: 1.5;
          color: var(--color_05);
        `}
      >
        네이버·카카오로 가입했다면 그 계정으로 로그인해 주세요. 식당 관리자는 최고 관리자에게
        초기화를 요청해 주세요.
      </p>
      <button
        type="button"
        onClick={() => navigate('/login')}
        css={[
          secondaryCss,
          css`
            width: 100%;
            margin-top: 24px;
            font-size: var(--font_size_16);
          `,
        ]}
      >
        로그인하기
      </button>
    </AuthLayout>
  );
};

export default FindPage;
