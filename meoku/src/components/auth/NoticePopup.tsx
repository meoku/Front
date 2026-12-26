import { css } from '@emotion/react';
import { useIsFetching } from '@tanstack/react-query';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useHasSession } from '../../api/session';
import { PopupContent } from '../../utils/flash';
import { bigButtonCss } from '../admin/adminStyles';
import { dialogCss } from '../admin/AdminDialog';
import { secondaryCss } from './authStyles';
import Meoku from './Meoku';
import WelcomeHero from './WelcomeHero';

type NoticePopupProps = PopupContent & { onClose: () => void };

const titleCss = css`
  font-weight: var(--font_weight_bold);
  word-break: keep-all;
  color: var(--color_06);
`;

const Welcome = ({
  id,
  nickname,
  onClose,
}: {
  id: string;
  nickname: string;
  onClose: () => void;
}) => (
  <>
    <WelcomeHero />
    <div
      css={css`
        padding: 28px;
      `}
    >
      <h2
        id={id}
        css={[
          titleCss,
          css`
            font-size: var(--font_size_24);
            line-height: 32px;
            span {
              display: block;
              overflow-wrap: anywhere;
            }
            @media (max-width: 359px) {
              font-size: var(--font_size_18);
              line-height: 24px;
            }
          `,
        ]}
      >
        <span>{nickname}님,</span> 먹구에 오신 걸 환영해요!
      </h2>
      <button
        type="button"
        onClick={onClose}
        css={[
          bigButtonCss,
          css`
            margin-top: 24px;
          `,
        ]}
      >
        시작하기
      </button>
    </div>
  </>
);

const Goodbye = ({ id, onClose }: { id: string; onClose: () => void }) => (
  <div
    css={css`
      padding: 36px 28px 28px;
    `}
  >
    <svg
      width="72"
      height="72"
      viewBox="0 0 1116 1116"
      aria-hidden="true"
      css={css`
        display: block;
        margin: 0 auto;
        border-radius: 50%;
        background: var(--color_01);
      `}
    >
      <Meoku />
      <circle cx="558" cy="558" r="550" fill="none" stroke="var(--color_01)" strokeWidth="16" />
    </svg>
    <h2
      id={id}
      css={[
        titleCss,
        css`
          margin-top: 20px;
          font-size: var(--font_size_20);
          line-height: 28px;
        `,
      ]}
    >
      탈퇴가 완료됐어요
    </h2>
    <p
      css={css`
        margin-top: 8px;
        font-size: var(--font_size_14);
        line-height: 21px;
        color: var(--color_05);
      `}
    >
      그동안 이용해 주셔서 감사합니다.
    </p>
    <button
      type="button"
      onClick={onClose}
      css={[
        secondaryCss,
        css`
          width: 100%;
          margin-top: 24px;
          font-size: var(--font_size_16);
        `,
      ]}
    >
      확인
    </button>
  </div>
);

const Popup = (props: NoticePopupProps) => {
  const { onClose } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // 어두운 곳을 누르면 닫는다. 창 안쪽은 내용이 덮고 있다
      onClick={(e) => e.target === e.currentTarget && onClose()}
      css={[
        dialogCss,
        css`
          width: 372px;
          padding: 0;
          overflow: hidden;
          border: 0;
          border-radius: 16px;
          text-align: center;
        `,
      ]}
    >
      {props.kind === 'welcome' ? (
        <Welcome id={id} nickname={props.nickname} onClose={onClose} />
      ) : (
        <Goodbye id={id} onClose={onClose} />
      )}
    </dialog>
  );
};

/**
 * 가입이나 탈퇴를 마친 사람에게 한 번 뜨는 창 (SCR-AUTH-0018, SCR-AUTH-0019).
 * 옮긴 화면을 다 불러온 뒤에 띄워 로딩이 창을 덮지 않게 한다
 */
const NoticePopup = (props: NoticePopupProps) => {
  const { kind, onClose } = props;
  const hasSession = useHasSession();
  // 날씨는 로딩을 띄우지 않으니 기다리지 않는다
  const loading =
    useIsFetching({
      predicate: ({ state, queryKey }) =>
        state.data === undefined && queryKey[0] !== 'publicWeather',
    }) > 0;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(timer);
  }, [loading]);
  // 뒤로 가면 뜨기 전이라도 그만둔다. 환영 창은 로그아웃해도 닫는다
  useEffect(() => {
    if (kind === 'welcome' && !hasSession) onClose();
    window.addEventListener('popstate', onClose);
    return () => window.removeEventListener('popstate', onClose);
  }, [kind, hasSession, onClose]);
  return ready ? <Popup {...props} /> : null;
};

export default NoticePopup;
