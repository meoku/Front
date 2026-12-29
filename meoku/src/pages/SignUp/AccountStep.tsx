// 아이디 가입의 첫 화면: 간편 가입, 계정, 닉네임, 나이대·성별, 약관 (SCR-AUTH-0015, BR-AUTH-0024, BR-AUTH-0025)
import { css } from '@emotion/react';
import { RefreshCw } from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkAvailable, checkEmailCode, sendEmailCode } from '../../api/authApi';
import { bigButtonCss, msgCss } from '../../components/admin/adminStyles';
import {
  disabledCss,
  footLinkCss,
  missingCss,
  secondaryCss,
  titleCss,
} from '../../components/auth/authStyles';
import SnsButtons from '../../components/auth/SnsButtons';
import TextField, { FIELD_HEIGHT, iconButtonCss } from '../../components/auth/TextField';
import { useAvailability } from '../../hooks/useAvailability';
import { getErrorMessage } from '../../utils/apiError';
import { EMAIL_MAX, isEmail } from '../../utils/email';
import { isPassword, PASSWORD_RULE_SHORT } from '../../utils/passwordRule';
import { overText } from '../../components/common/LimitText';
import ProfilePart, { useProfilePart } from './ProfilePart';
import { useSignUp } from './signUpContext';

type Notice = { state?: 'err' | 'good'; text: ReactNode };

const RESEND_MS = 60 * 1000;
const isId = (id: string) => /^[A-Za-z0-9]{5,20}$/.test(id);

const ID_NOTICES: Record<ReturnType<typeof useAvailability>['status'], Notice | null> = {
  idle: null,
  invalid: { state: 'err', text: '5~20자 영문과 숫자로 적어 주세요.' },
  checking: null,
  available: { state: 'good', text: '사용할 수 있는 아이디입니다.' },
  taken: { state: 'err', text: '이미 있는 아이디예요.' },
  failed: { state: 'err', text: '확인하지 못했어요.' },
};

const AccountStep = () => {
  const { values, errors, change, notice, toRestaurant } = useSignUp();
  const { missing: profileMissing, ...nickname } = useProfilePart();
  const { id, password, passwordConfirm, email } = values;
  // 이메일을 고치면 확인이 풀리고, 확인한 주소로 되돌리면 다시 살아난다
  const sent = values.codeSentTo !== '' && values.codeSentTo === email;
  const sentTo = sent ? values.codeSentTo : '';
  const code = sent ? values.code : '';
  const emailToken = sent ? values.emailToken : '';
  const { status: idStatus, recheck } = useAvailability(id, isId(id), 'memberId', (value) =>
    checkAvailable('id', value),
  );

  const [sending, setSending] = useState(false);
  // 1분 제한은 이메일마다 따로다
  const [waitingFor, setWaitingFor] = useState('');
  const waiting = waitingFor !== '' && waitingFor === email;
  const [emailNotice, setEmailNotice] = useState<Notice | null>(null);
  const [codeNotice, setCodeNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  // 늦게 온 응답이 그사이 고친 이메일을 확인된 것으로 만들지 않게 한다
  const latestEmail = useRef(email);
  latestEmail.current = email;
  // 늦게 온 확인을 그사이 다른 주소로 보낸 번호에 붙이지 않는다
  const latestSentTo = useRef(values.codeSentTo);
  latestSentTo.current = values.codeSentTo;
  const latestCode = useRef(code);
  latestCode.current = code;

  const passwordOk = isPassword(password);
  const same = password !== '' && password === passwordConfirm;
  // [다음]이 꺼져 있는 이유. 위에서부터 하나만 버튼 아래에 알린다
  const missing =
    idStatus !== 'available' || errors.id
      ? '아이디를 확인해 주세요.'
      : !passwordOk
        ? '비밀번호를 확인해 주세요.'
        : !same
          ? '비밀번호를 한 번 더 똑같이 적어 주세요.'
          : !emailToken
            ? '이메일을 인증해 주세요.'
            : profileMissing;
  const ready = !missing;

  const send = async () => {
    if (sending || waiting) return;
    if (!isEmail(email)) {
      setEmailNotice({ state: 'err', text: '이메일 주소를 다시 확인해 주세요.' });
      return;
    }
    setSending(true);
    change({ email }); // 가입할 때 서버가 알려 준 이유를 지운다. 앞 주소의 확인은 보낸 뒤에 지운다
    try {
      await sendEmailCode(email);
      if (latestEmail.current === email) {
        change({ codeSentTo: email, code: '', emailToken: '' });
        setCodeNotice(null);
        setEmailNotice(null);
        setWaitingFor(email);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setWaitingFor(''), RESEND_MS);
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
    change({ code: digits });
    if (digits.length < 6) {
      setCodeNotice(null);
      return;
    }
    setCodeNotice({ text: '확인하고 있어요...' });
    try {
      const token = await checkEmailCode(sentTo, digits);
      if (latestSentTo.current === sentTo) change({ emailToken: token, code: digits });
    } catch (err) {
      if (latestEmail.current !== sentTo || latestCode.current !== digits) return;
      const text = getErrorMessage(err, '확인하지 못했어요. 다시 적어 주세요.');
      setCodeNotice({ state: 'err', text });
    }
  };

  // 확인되면 인증번호 칸이 꺼져 커서를 잃는다. 다른 칸을 다 적었으면 [다음]으로 옮긴다
  const form = useRef<HTMLFormElement>(null);
  const wasConfirmed = useRef(emailToken !== '');
  useEffect(() => {
    if (emailToken && !wasConfirmed.current) {
      form.current?.querySelector<HTMLButtonElement>('[type=submit]:enabled')?.focus();
    }
    wasConfirmed.current = emailToken !== '';
  }, [emailToken]);

  const idError = overText(id, 20) ?? errors.id;
  const idNotice: Notice | null = idError ? { state: 'err', text: idError } : ID_NOTICES[idStatus];
  const passwordNotice: Notice | null = !password
    ? null
    : passwordOk
      ? { state: 'good', text: '사용할 수 있는 비밀번호입니다.' }
      : { state: 'err', text: PASSWORD_RULE_SHORT };

  // 쓸 수 없는 비밀번호면 위 칸의 안내만 보인다
  const confirmNotice: Notice | null =
    !passwordConfirm || !passwordOk
      ? null
      : same
        ? { state: 'good', text: '비밀번호가 일치합니다.' }
        : { state: 'err', text: '비밀번호가 일치하지 않습니다.' };

  const emailError = overText(email.trim(), EMAIL_MAX) ?? errors.email;
  const shownEmailNotice: Notice | null = emailError
    ? { state: 'err', text: emailError }
    : emailToken
      ? null
      : waiting
        ? { text: '메일을 보냈어요. 1분 뒤에 다시 받을 수 있어요.' }
        : emailNotice;
  const shownCodeNotice: Notice | null = emailToken
    ? { state: 'good', text: '이메일이 확인됐습니다.' }
    : codeNotice;

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) toRestaurant();
      }}
    >
      <h1
        css={[
          titleCss,
          css`
            margin-bottom: 16px;
          `,
        ]}
      >
        회원가입
      </h1>
      {notice && (
        <p
          role="alert"
          css={[
            msgCss('err'),
            css`
              margin-bottom: 12px;
              text-align: center;
            `,
          ]}
        >
          {notice}
        </p>
      )}
      <SnsButtons verb="가입" keep />
      <div
        css={css`
          display: flex;
          flex-direction: column;
          gap: 12px;
        `}
      >
        <TextField
          label="아이디"
          hint="5~20자 영문·숫자"
          autoComplete="username"
          value={id}
          onChange={(e) => change({ id: e.target.value })}
          state={idNotice?.state}
          message={idNotice?.text}
          icon={
            idStatus === 'failed' && (
              <button
                type="button"
                aria-label="아이디 다시 확인"
                onClick={() => recheck()}
                css={iconButtonCss}
              >
                <RefreshCw size={20} aria-hidden="true" />
              </button>
            )
          }
        />
        <TextField
          label="비밀번호"
          type="password"
          hint={PASSWORD_RULE_SHORT}
          autoComplete="new-password"
          value={password}
          onChange={(e) => change({ password: e.target.value })}
          state={passwordNotice?.state}
          message={passwordNotice?.text}
        />
        <TextField
          label="비밀번호 확인"
          type="password"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(e) => change({ passwordConfirm: e.target.value })}
          state={confirmNotice?.state}
          message={confirmNotice?.text}
        />
        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            change({ email: e.target.value });
            setCodeNotice(null);
            setEmailNotice(null);
          }}
          onKeyDown={(e) => {
            // Enter 는 다음 화면이 아니라 인증번호 받기다
            if (e.key !== 'Enter' || emailToken) return;
            e.preventDefault();
            send();
          }}
          state={shownEmailNotice?.state}
          message={shownEmailNotice?.text}
          beside={
            <button
              type="button"
              onClick={send}
              disabled={waiting || emailToken !== ''}
              css={[
                secondaryCss,
                css`
                  width: 104px;
                  height: ${FIELD_HEIGHT}px;
                  padding: 0;
                `,
              ]}
            >
              {sentTo ? '다시 받기' : '인증번호 받기'}
            </button>
          }
        />
        {/* 메일을 보내기 전에는 꺼져 있고, 확인되면 적은 번호 그대로 잠긴다 */}
        <TextField
          label="인증번호"
          hint="메일로 받은 6자리 숫자"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          disabled={!sentTo}
          readOnly={emailToken !== ''}
          onChange={(e) => enterCode(e.target.value)}
          state={shownCodeNotice?.state}
          message={shownCodeNotice?.text}
        />
      </div>
      <div
        css={css`
          margin-top: 12px;
        `}
      >
        <ProfilePart {...nickname} />
      </div>
      <button
        type="submit"
        disabled={!ready}
        css={[
          bigButtonCss,
          disabledCss,
          css`
            margin-top: 16px;
          `,
        ]}
      >
        다음
      </button>
      <p css={missingCss}>{missing}</p>
      <p css={footLinkCss}>
        이미 회원이세요?
        <Link to="/login">로그인</Link>
      </p>
    </form>
  );
};

export default AccountStep;
