// 계정 만들기 (SCR-AUTH-0015, BR-AUTH-0024, BR-AUTH-0025)
import { css } from '@emotion/react';
import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkAvailable, checkEmailCode, sendEmailCode } from '../../api/authApi';
import { fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import { inputRowCss, secondaryCss, titleCss } from '../../components/auth/authStyles';
import PasswordInput from '../../components/common/PasswordInput';
import { useAvailability } from '../../hooks/useAvailability';
import { getErrorMessage } from '../../utils/apiError';
import { isPassword, PASSWORD_RULE_TEXT } from '../../utils/passwordRule';
import { useSignUp } from './signUpContext';
import StepActions from './StepActions';

type Notice = { state?: 'err' | 'good'; text: ReactNode };

const CODE_HINT: Notice = { text: '메일로 받은 6자리 숫자를 적어 주세요.' };
const RESEND_MS = 60 * 1000;
const isId = (id: string) => /^[A-Za-z0-9]{5,20}$/.test(id);
const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const ID_NOTICES: Record<ReturnType<typeof useAvailability>['status'], Notice> = {
  idle: { text: '5~20자 영문과 숫자로 적어 주세요.' },
  invalid: { state: 'err', text: '5~20자 영문과 숫자로 적어 주세요.' },
  checking: { text: '쓸 수 있는지 확인하고 있어요...' },
  available: { state: 'good', text: '사용할 수 있는 아이디입니다.' },
  taken: { state: 'err', text: '이미 있는 아이디예요.' },
  failed: { state: 'err', text: '확인하지 못했어요.' },
};

const AccountStep = () => {
  const formId = useId();
  const navigate = useNavigate();
  const { values, errors, change } = useSignUp();
  const { id, password, passwordConfirm, email, emailToken, codeSentTo: sentTo } = values;
  const { status: idStatus, recheck } = useAvailability(id, isId(id), 'memberId', (value) =>
    checkAvailable('id', value),
  );

  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [emailNotice, setEmailNotice] = useState<Notice | null>(null);
  const [codeNotice, setCodeNotice] = useState<Notice | null>(sentTo ? CODE_HINT : null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  // 늦게 온 응답이 그사이 고친 이메일을 확인된 것으로 만들지 않게 한다
  const latestEmail = useRef(email);
  latestEmail.current = email;

  const passwordOk = isPassword(password);
  const same = password !== '' && password === passwordConfirm;
  const ready = idStatus === 'available' && !errors.id && passwordOk && same && emailToken !== '';

  const send = async () => {
    if (sending || waiting) return;
    if (!isEmail(email)) {
      setEmailNotice({ state: 'err', text: '이메일 주소를 다시 확인해 주세요.' });
      return;
    }
    setSending(true);
    change({ emailToken: '' }); // 가입할 때 서버가 알려 준 이유를 지운다
    try {
      await sendEmailCode(email);
      if (latestEmail.current === email) {
        change({ codeSentTo: email });
        setCode('');
        setCodeNotice(CODE_HINT);
        setEmailNotice({ text: '메일을 보냈어요. 1분 뒤에 다시 받을 수 있어요.' });
        setWaiting(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          setWaiting(false);
          setEmailNotice(null);
        }, RESEND_MS);
      }
    } catch (err) {
      const text = getErrorMessage(err, '지금 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.');
      if (latestEmail.current === email) setEmailNotice({ state: 'err', text });
    }
    setSending(false);
  };

  const enterCode = async (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 6);
    if (digits === code) return; // 같은 번호를 다시 보내 틀린 횟수를 쓰지 않는다
    setCode(digits);
    if (digits.length < 6) {
      setCodeNotice(CODE_HINT);
      return;
    }
    setCodeNotice({ text: '확인하고 있어요...' });
    try {
      const token = await checkEmailCode(sentTo, digits);
      if (latestEmail.current === sentTo) change({ emailToken: token });
    } catch (err) {
      if (latestEmail.current !== sentTo) return;
      const text = getErrorMessage(err, '확인하지 못했어요. 다시 적어 주세요.');
      setCodeNotice({ state: 'err', text });
    }
  };

  // 확인되면 인증번호 칸이 꺼져 포커스를 잃는다. 누를 수 있으면 [다음]으로 옮긴다
  const form = useRef<HTMLFormElement>(null);
  const wasConfirmed = useRef(emailToken !== '');
  useEffect(() => {
    if (emailToken && !wasConfirmed.current) {
      form.current?.querySelector<HTMLButtonElement>('[type=submit]:enabled')?.focus();
    }
    wasConfirmed.current = emailToken !== '';
  }, [emailToken]);

  const idNotice: Notice = errors.id ? { state: 'err', text: errors.id } : ID_NOTICES[idStatus];
  const passwordNotice: Notice = passwordOk
    ? { state: 'good', text: '사용할 수 있는 비밀번호입니다.' }
    : { state: password ? 'err' : undefined, text: PASSWORD_RULE_TEXT };
  const confirmNotice: Notice | null = !passwordConfirm
    ? null
    : same
      ? { state: 'good', text: '비밀번호가 일치합니다.' }
      : { state: 'err', text: '비밀번호가 일치하지 않습니다.' };

  const message = (name: string, notice: Notice | null) => (
    <p id={`${formId}-${name}-msg`} aria-live="polite" css={msgCss(notice?.state)}>
      {notice?.text}
    </p>
  );
  const box = (notice: Notice | null) => inputCss(notice?.state === 'err' ? 'err' : undefined);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) navigate('/signup/info');
      }}
      css={css`
        & > div + div:not(:last-child) {
          margin-top: 12px;
        }
      `}
    >
      <h1
        css={[
          titleCss,
          css`
            margin-bottom: 24px;
          `,
        ]}
      >
        계정을 만들어 주세요
      </h1>
      <div css={fieldCss}>
        <label htmlFor={`${formId}-id`}>아이디</label>
        <div css={inputRowCss}>
          <input
            id={`${formId}-id`}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            value={id}
            onChange={(e) => change({ id: e.target.value })}
            aria-invalid={idNotice.state === 'err'}
            aria-describedby={`${formId}-id-msg`}
            css={box(idNotice)}
          />
          {idStatus === 'failed' && (
            <button type="button" onClick={() => recheck()} css={secondaryCss}>
              다시 확인
            </button>
          )}
        </div>
        {message('id', idNotice)}
      </div>
      <div css={fieldCss}>
        <label htmlFor={`${formId}-password`}>비밀번호</label>
        <PasswordInput
          id={`${formId}-password`}
          label="비밀번호"
          autoComplete="new-password"
          value={password}
          onChange={(e) => change({ password: e.target.value })}
          aria-invalid={passwordNotice.state === 'err'}
          aria-describedby={`${formId}-password-msg`}
          css={box(passwordNotice)}
        />
        {message('password', passwordNotice)}
      </div>
      <div css={fieldCss}>
        <label htmlFor={`${formId}-confirm`}>비밀번호 확인</label>
        <PasswordInput
          id={`${formId}-confirm`}
          label="비밀번호 확인"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(e) => change({ passwordConfirm: e.target.value })}
          aria-invalid={confirmNotice?.state === 'err'}
          aria-describedby={`${formId}-confirm-msg`}
          css={box(confirmNotice)}
        />
        {message('confirm', confirmNotice)}
      </div>
      <div css={fieldCss}>
        <label htmlFor={`${formId}-email`}>이메일</label>
        <div css={inputRowCss}>
          <input
            id={`${formId}-email`}
            type="email"
            autoComplete="email"
            maxLength={100}
            value={email}
            onChange={(e) => {
              change({ email: e.target.value, emailToken: '', codeSentTo: '' });
              // 1분 제한은 이메일마다 따로다. 같은 이메일이면 서버가 막는다
              setWaiting(false);
              clearTimeout(timer.current);
              setCode('');
              setCodeNotice(null);
              setEmailNotice(null);
            }}
            onKeyDown={(e) => {
              // Enter 는 다음 단계가 아니라 인증번호 받기다
              if (e.key !== 'Enter' || emailToken) return;
              e.preventDefault();
              send();
            }}
            aria-invalid={Boolean(errors.email) || emailNotice?.state === 'err'}
            aria-describedby={`${formId}-email-msg`}
            css={[
              box(errors.email ? { state: 'err', text: '' } : emailNotice),
              css`
                flex: 1;
                min-width: 0;
              `,
            ]}
          />
          <button
            type="button"
            onClick={send}
            disabled={waiting || emailToken !== ''}
            css={[
              secondaryCss,
              css`
                width: 124px;
              `,
            ]}
          >
            {sentTo || emailToken ? '다시 받기' : '인증번호 받기'}
          </button>
        </div>
        {message(
          'email',
          errors.email
            ? { state: 'err', text: errors.email }
            : (!emailToken && emailNotice) || { text: '아이디와 비밀번호를 찾을 때만 써요.' },
        )}
      </div>
      <div css={fieldCss}>
        <label htmlFor={`${formId}-code`}>인증번호</label>
        <input
          id={`${formId}-code`}
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          disabled={!sentTo || emailToken !== ''}
          onChange={(e) => enterCode(e.target.value)}
          aria-invalid={codeNotice?.state === 'err'}
          aria-describedby={`${formId}-code-msg`}
          css={[
            box(emailToken ? null : codeNotice),
            css`
              &:disabled {
                background: var(--color_02);
              }
            `,
          ]}
        />
        {message(
          'code',
          emailToken ? { state: 'good', text: '이메일이 확인됐습니다.' } : codeNotice,
        )}
      </div>
      <StepActions next="다음" disabled={!ready} />
    </form>
  );
};

export default AccountStep;
