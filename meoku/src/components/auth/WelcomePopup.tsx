import { css } from '@emotion/react';
import { useIsFetching } from '@tanstack/react-query';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useHasSession } from '../../api/session';
import { bigButtonCss } from '../admin/adminStyles';
import { dialogCss } from '../admin/AdminDialog';

interface WelcomePopupProps {
  nickname: string;
  onClose: () => void;
}

/** 모양은 시안 5-4의 창과 같다 */
const Popup = ({ nickname, onClose }: WelcomePopupProps) => {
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
      // 어두운 곳을 누르면 닫는다. 창 안쪽은 아래 div 가 덮고 있다
      onClick={(e) => e.target === e.currentTarget && onClose()}
      css={[
        dialogCss,
        css`
          width: 372px;
          padding: 0;
          text-align: center;
        `,
      ]}
    >
      <div
        css={css`
          padding: 48px 28px 28px;
        `}
      >
        <img src="/icMain_modal.png" alt="" width={57} height={63} css={{ objectFit: 'contain' }} />
        <h2
          id={id}
          css={css`
            margin-top: 18px;
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            line-height: 1.3;
            word-break: keep-all;
            text-wrap: balance;
            color: var(--color_05);
          `}
        >
          {nickname}님, 환영해요!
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
    </dialog>
  );
};

/** 가입을 마친 사람에게 한 번 뜬다. 옮긴 화면을 다 불러온 뒤에 띄워 로딩이 창을 덮지 않게 한다 */
const WelcomePopup = (props: WelcomePopupProps) => {
  const { onClose } = props;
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
  // 뒤로 가거나 로그아웃하면 뜨기 전이라도 그만둔다
  useEffect(() => {
    if (!hasSession) onClose();
    window.addEventListener('popstate', onClose);
    return () => window.removeEventListener('popstate', onClose);
  }, [hasSession, onClose]);
  return ready ? <Popup {...props} /> : null;
};

export default WelcomePopup;
