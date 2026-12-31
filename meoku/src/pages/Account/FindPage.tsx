// 아이디·비밀번호 찾기 (SCR-AUTH-0013, BR-AUTH-0026)
import { css } from '@emotion/react';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { sendFindMail } from '../../api/authApi';
import { bigButtonCss, msgCss } from '../../components/admin/adminStyles';
import AuthLayout from '../../components/auth/AuthLayout';
import { footLinkCss, titleCss } from '../../components/auth/authStyles';
import TextField from '../../components/auth/TextField';
import { getErrorMessage } from '../../utils/apiError';
import { EMAIL_MAX, isEmail } from '../../utils/email';
import { overText } from '../../components/common/LimitText';

const FindPage = () => {
  const [email, setEmail] = useState('');
  const [emailWrong, setEmailWrong] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ state: 'good' | 'err'; text: string } | null>(null);

  const tooLong = overText(email.trim(), EMAIL_MAX);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!isEmail(email)) return setEmailWrong(true);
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
        <TextField
          label="가입할 때 적은 이메일"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailWrong(false);
            setNotice(null);
          }}
          state={tooLong || emailWrong ? 'err' : undefined}
          message={tooLong ?? (emailWrong && '이메일 주소를 다시 확인해 주세요.')}
        />
        <button
          type="submit"
          aria-disabled={sending}
          css={[
            bigButtonCss,
            css`
              margin-top: 4px;
            `,
          ]}
        >
          메일 보내기
        </button>
        <p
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
      <p css={footLinkCss}>
        <Link to="/login">로그인으로 돌아가기</Link>
      </p>
    </AuthLayout>
  );
};

export default FindPage;
