import { css } from '@emotion/react';
import { ChevronRight, X } from 'lucide-react';
import { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { bigButtonCss } from '../admin/adminStyles';
import { dialogCss, dialogTitleCss } from '../admin/AdminDialog';
import { MOBILE } from './authStyles';

const iconCss = css`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color_05);
  cursor: pointer;
`;

interface LegalPopupProps {
  title: string;
  /** 창 안에서 스크롤되는 글 */
  children: ReactNode;
  /** 넘기면 [동의하기]가 생긴다. 닫기만 하면 불리지 않는다 */
  onAgree?: () => void;
  /** 여는 버튼의 글자. 없으면 줄 오른쪽 끝의 화살표 */
  trigger?: string;
}

type PopupProps = Omit<LegalPopupProps, 'trigger'> & { onClose: () => void };

const Popup = ({ title, children, onAgree, onClose }: PopupProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // 휴대폰의 뒤로 가기가 화면을 떠나지 않고 창만 닫게, 같은 주소를 한 번 더 쌓는다
  useEffect(() => {
    if (!window.history.state?.popup) {
      window.history.pushState({ ...window.history.state, popup: true }, '');
    }
    window.addEventListener('popstate', onClose);
    return () => window.removeEventListener('popstate', onClose);
  }, []);

  // 쌓은 주소를 되돌리면 위에서 창이 닫힌다. 두 번 눌러도 한 번만 되돌린다
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    window.history.back();
  };

  // 부르는 곳의 글자 모양(가운데 정렬 등)을 물려받지 않게 밖에 그린다
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      css={[
        dialogCss,
        css`
          width: 560px;
          max-height: min(720px, calc(100% - 64px));
          padding: 0;
          overflow: hidden;
          &[open] {
            display: flex;
            flex-direction: column;
          }
          ${MOBILE} {
            width: 100%;
            max-width: none;
            height: 100%;
            max-height: none;
            border: 0;
            border-radius: 0;
          }
        `,
      ]}
    >
      <div
        css={css`
          flex: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 8px 8px 24px;
          border-bottom: var(--border_default);
          ${MOBILE} {
            padding-left: 20px;
          }
        `}
      >
        <h1 id={id} css={dialogTitleCss}>
          {title}
        </h1>
        <button type="button" aria-label="닫기" onClick={close} css={iconCss}>
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={id}
        css={css`
          flex: 1;
          min-height: 0;
          padding: 20px 24px 24px;
          overflow-y: auto;
          overscroll-behavior: contain;
          font-size: var(--font_size_14);
          line-height: 1.6;
          white-space: pre-line;
          overflow-wrap: anywhere;
          color: var(--color_06);
          & > section:first-of-type > h2 {
            margin-top: 0;
          }
          ${MOBILE} {
            padding: 20px;
          }
        `}
      >
        {children}
      </div>
      {onAgree && (
        <div
          css={css`
            flex: none;
            padding: 12px 24px 20px;
            border-top: var(--border_default);
            ${MOBILE} {
              padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
            }
          `}
        >
          <button
            type="button"
            onClick={() => {
              onAgree();
              close();
            }}
            css={bigButtonCss}
          >
            동의하기
          </button>
        </div>
      )}
    </dialog>,
    document.body,
  );
};

/** 약관·안내를 적던 화면 위의 창으로 연다. 닫으면 적던 것이 그대로다 */
const LegalPopup = ({ title, trigger, ...popup }: LegalPopupProps) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={`${title} 보기`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        css={
          trigger
            ? css`
                min-height: 24px;
                padding: 0;
                border: 0;
                background: none;
                font: inherit;
                font-weight: var(--font_weight_bold);
                color: inherit;
                cursor: pointer;
                ${MOBILE} {
                  min-height: 44px;
                }
              `
            : [
                iconCss,
                css`
                  margin: -10px -14px -10px 0;
                `,
              ]
        }
      >
        {trigger ?? <ChevronRight size={20} aria-hidden="true" />}
      </button>
      {open && <Popup title={title} {...popup} onClose={() => setOpen(false)} />}
    </>
  );
};

export default LegalPopup;
