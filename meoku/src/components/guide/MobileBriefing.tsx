// 모바일 메인 게시판: 첫 게시글만 보이고(글은 제목과 첫 줄, 표는 첫 줄), 누르면 모두 창으로 보여 준다
import { css } from '@emotion/react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { usePopupBack } from '../../hooks/usePopupBack';
import { BriefingSheet, isTextSheet } from '../../utils/briefing';

const lineCss = css`
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font_size_12);
  font-weight: var(--font_weight_medium);
  line-height: 1;
  color: var(--color_05);
`;

const Dialog = ({ sheets, onClose }: { sheets: BriefingSheet[]; onClose: () => void }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  usePopupBack(onClose);

  // 브라우저 dialog 로 열어 Tab 이 창 뒤로 나가지 않는다. 열려 있는 동안 뒤 화면은 움직이지 않는다
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // showModal 이 없는 옛 브라우저는 그냥 연다
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute('open', '');
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      dialog?.close?.();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="메인 게시판"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // 어두운 곳을 누르면 닫는다. 창 안쪽은 아래 div 가 덮고 있다
      onClick={(e) => e.target === e.currentTarget && onClose()}
      css={css`
        box-sizing: border-box;
        width: calc(100% - 40px);
        max-width: 300px;
        padding: 0;
        border: 0;
        background: none;
        overflow: visible;
        &::backdrop {
          background: rgba(0, 0, 0, 0.5);
        }
      `}
    >
      <div
        css={css`
          box-sizing: border-box;
          width: 100%;
          max-height: calc(100vh - 40px);
          max-height: calc(100dvh - 40px);
          overflow-y: auto;
          padding: 24px 20px 20px;
          border-radius: var(--radius_mobile);
          background: var(--background_color_02);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
        `}
      >
        {sheets.map((sheet, s) => (
          <section
            key={s}
            css={css`
              & + & {
                margin-top: 24px;
              }
            `}
          >
            <h2
              css={css`
                font-size: var(--font_size_16);
                font-weight: var(--font_weight_bold);
                text-align: center;
                color: var(--color_06);
              `}
            >
              {sheet.title}
            </h2>
            {isTextSheet(sheet) ? (
              <p
                css={css`
                  margin-top: 16px;
                  font-size: var(--font_size_14);
                  line-height: 1.6;
                  white-space: pre-wrap;
                  overflow-wrap: anywhere;
                  color: var(--color_06);
                `}
              >
                {sheet.rows.map(({ left }) => left).join('\n')}
              </p>
            ) : (
              <ul
                css={css`
                  margin-top: 20px;
                  li {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 14px 0;
                    border-top: var(--border_width) solid var(--color_03);
                  }
                  li:first-of-type {
                    border-top: none;
                  }
                `}
              >
                {sheet.rows.map(({ left, right }, i) => (
                  <li key={i}>
                    <span
                      css={css`
                        font-size: var(--font_size_14);
                        font-weight: var(--font_weight_bold);
                        color: var(--color_06);
                        white-space: ${right ? 'nowrap' : 'normal'};
                        word-break: keep-all;
                      `}
                    >
                      {left}
                    </span>
                    {right && (
                      <span
                        css={css`
                          font-size: var(--font_size_14);
                          text-align: right;
                          color: var(--color_05);
                        `}
                      >
                        {right}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          css={css`
            display: block;
            width: 100%;
            min-height: 44px;
            margin-top: 20px;
            padding: 12px 0;
            border: none;
            border-radius: var(--radius_mobile_sm);
            background: var(--color_01);
            font-family: inherit;
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
            color: var(--background_color_02);
            cursor: pointer;
          `}
        >
          닫기
        </button>
      </div>
    </dialog>
  );
};

/** 보는 주 순서로 돌린 장을 받는다. 없으면 그리지 않는다 */
const MobileBriefing = ({ sheets }: { sheets: BriefingSheet[] }) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // 닫으면 누른 버튼으로 초점이 돌아온다
  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);
  const first = sheets[0]?.rows[0];
  if (!first) return null;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-label={`${sheets[0].title} ${first.left} ${first.right}. 누르면 전체를 볼 수 있어요.`}
        onClick={() => setOpen(true)}
        css={css`
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 90px;
          height: 48px;
          padding: 0 8px;
          overflow: hidden;
          border: 0;
          border-radius: var(--radius_mobile_sm);
          background: var(--color_02);
          font-family: inherit;
          cursor: pointer;
        `}
      >
        <span css={lineCss}>{isTextSheet(sheets[0]) ? sheets[0].title : first.left}</span>
        <span css={lineCss}>{isTextSheet(sheets[0]) ? first.left : first.right}</span>
      </button>
      {open && <Dialog sheets={sheets} onClose={close} />}
    </>
  );
};

export default MobileBriefing;
