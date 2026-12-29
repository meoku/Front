import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef } from 'react';
import { isMobile } from 'react-device-detect';
import { resumeText } from '../../utils/menuDraft';
import AdminButton from './AdminButton';
import { dialogCss, dialogTitleCss } from './AdminDialog';

interface ResumeDialogProps {
  /** 남은 것이 있는 주의 월요일 'YYYY-MM-DD' */
  monday: string;
  savedAt: number;
  onDiscard: () => void;
  onResume: () => void;
}

const buttonCss = isMobile
  ? css`
      height: 48px;
    `
  : undefined;

/** 이어서 적기 창 (SCR-MENU-0016). 두 버튼으로만 닫힌다. Esc 나 뒤로 가기로는 버려지지 않는다 */
const ResumeDialog = ({ monday, savedAt, onDiscard, onResume }: ResumeDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  const open = (dialog: HTMLDialogElement) => {
    dialog.showModal();
    // 브라우저는 첫 버튼인 [버리기]에 초점을 둔다. Enter 로 지워지지 않게 옮긴다
    resumeRef.current?.focus();
  };

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog) open(dialog);
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(e) => e.preventDefault()}
      // Chrome 은 Esc 나 뒤로 가기를 거듭하면 막아도 닫는다
      onClose={(e) => {
        if (e.currentTarget.isConnected && !e.currentTarget.open) open(e.currentTarget);
      }}
      css={dialogCss}
    >
      <h2 id={`${id}-title`} css={dialogTitleCss}>
        적던 메뉴가 있어요
      </h2>
      <div
        id={`${id}-description`}
        css={css`
          margin-top: 6px;
          line-height: 1.5;
          word-break: keep-all;
          p {
            margin: 0;
          }
        `}
      >
        <p>{resumeText(monday, savedAt, Date.now())}</p>
        <p>버리면 적은 메뉴와 사진이 지워져요.</p>
      </div>
      <div
        css={css`
          display: flex;
          justify-content: space-between;
          gap: var(--space_2);
          margin-top: 36px;
        `}
      >
        <AdminButton type="button" css={buttonCss} onClick={onDiscard}>
          버리기
        </AdminButton>
        <AdminButton ref={resumeRef} type="button" dark css={buttonCss} onClick={onResume}>
          이어서 적기
        </AdminButton>
      </div>
    </dialog>
  );
};

export default ResumeDialog;
