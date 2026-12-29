// 게시판·제안의 창. PC는 가운데, 모바일은 아래에서 올라온다. 초점 가두기와 되돌리기는 브라우저 dialog 가 한다
import { css, Global, keyframes } from '@emotion/react';
import { ReactNode, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { isMobile } from 'react-device-detect';
import { usePopupBack } from '../../hooks/usePopupBack';
import { useSheetDrag } from '../../hooks/useSheetDrag';
import { buttonCss, dangerButtonCss } from './communityStyles';

const slideUp = keyframes`
  from { transform: translateY(100%); }
`;

const sheetCss = css`
  width: 100%;
  max-width: none;
  max-height: 92%;
  margin: auto 0 0;
  padding: 0 20px 20px;
  border: 0;
  border-radius: 15px 15px 0 0;
  overscroll-behavior: contain;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${slideUp} 0.2s ease-out;
  }
`;

/** 창 맨 위에 붙어 있는 줄. 손잡이는 모양만이고, X는 줄 아래로 내려와 제목과 나란하다 */
const barCss = css`
  position: sticky;
  z-index: 3;
  top: 0;
  height: 24px;
  margin: 0 -20px;
  background: var(--background_color_02);
  /* 여기서는 브라우저가 스크롤을 시작하지 않는다 */
  touch-action: none;
  &::before {
    content: '';
    position: absolute;
    top: 8px;
    left: calc(50% - 18px);
    width: 36px;
    height: 4px;
    border-radius: 2px;
    background: var(--color_03);
  }
`;

/** 창의 X. 모든 창이 같은 모양을 쓴다 */
export const closeCss = css`
  position: absolute;
  top: 16px;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--background_color_02);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`;

const boxCss = css`
  width: 460px;
  padding: 28px;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
`;

/** 모바일 창의 가운데 놓인 작은 제목 (공지사항, 다른 식당 찾기) */
export const centerTitleCss = css`
  & > h2 {
    margin-bottom: 10px;
    padding: 0 40px;
    font-size: var(--font_size_16);
    text-align: center;
    color: var(--color_06);
  }
`;

/** 창 아래의 버튼 줄. 모바일은 버튼이 폭을 나눠 가진다 */
export const dialogButtonsCss = css`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
  ${isMobile &&
  css`
    & > button {
      flex: 1;
    }
  `}
`;

interface CommunityDialogProps {
  title: ReactNode;
  children: ReactNode;
  /** X·바깥·Esc·뒤로 가기로 닫기 */
  onClose: () => void;
  /** 창을 열 때 제목 다음에 읽어 줄 글의 id */
  describedBy?: string;
  /** 저장 중. 닫히지 않는다 */
  pending?: boolean;
  /** 아래에서 올라오고 쓸어내려 닫는 창. 오른쪽 위에 X가 있다. 기본은 모바일이면 true */
  sheet?: boolean;
  className?: string;
}

const CommunityDialog = ({
  title,
  children,
  onClose,
  describedBy,
  pending = false,
  sheet = isMobile,
  className,
}: CommunityDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pressedOutside = useRef(false);
  const close = () => {
    if (!pending) onClose();
  };
  usePopupBack(close);
  useSheetDrag(ref, close, sheet);
  const id = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    // showModal 이 없는 옛 브라우저는 그냥 연다
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute('open', '');
    return () => dialog?.close?.();
  }, []);

  // Esc를 연달아 누르면 크롬은 onCancel 에서 막아도 닫는다. 저장 중에는 누른 버튼이 꺼져 초점이 창 밖에 있다
  useEffect(() => {
    if (!pending) return;
    const block = (e: KeyboardEvent) => e.key === 'Escape' && e.preventDefault();
    document.addEventListener('keydown', block);
    return () => document.removeEventListener('keydown', block);
  }, [pending]);

  // 누른 버튼이 없어지며 다른 내용으로 바뀌면 초점이 창 밖으로 빠진다. 새 제목으로 옮긴다
  useEffect(() => {
    const heading = titleRef.current;
    if (!heading || document.activeElement !== document.body) return;
    // 늘 붙여 두면 창이 열릴 때의 첫 초점이 제목으로 갈 수 있다
    heading.tabIndex = -1;
    heading.focus();
  }, [title]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      aria-describedby={describedBy}
      className={className}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // 창 안에서 누르기 시작해 밖에서 뗀 것(글자 고르기)은 닫기로 보지 않는다
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const outside =
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom;
        pressedOutside.current = e.target === e.currentTarget && outside;
      }}
      // 손을 대자마자 닫으면 휴대폰에서 이어지는 click 이 창 뒤의 것을 누른다
      onClick={(e) => {
        if (pressedOutside.current && e.target === e.currentTarget) close();
      }}
      css={[
        css`
          box-sizing: border-box;
          background: var(--background_color_02);
          line-height: 1.5;
          color: var(--color_06);
          word-break: keep-all;
          &::backdrop {
            background: rgba(0, 0, 0, 0.5);
          }
        `,
        sheet ? sheetCss : boxCss,
      ]}
    >
      {sheet && (
        <>
          {/* 뒤 화면은 움직이지 않는다 */}
          <Global styles={{ ':root': { overflow: 'hidden' } }} />
          <div data-sheet-bar css={barCss}>
            <button
              type="button"
              aria-label="닫기"
              disabled={pending}
              onClick={close}
              css={closeCss}
            >
              <img src="/icClose.svg" alt="" width={36} height={36} />
            </button>
          </div>
        </>
      )}
      <h2
        ref={titleRef}
        id={id}
        css={css`
          outline: none;
          font-size: ${isMobile ? 'var(--font_size_18)' : 'var(--font_size_20)'};
          font-weight: var(--font_weight_bold);
          color: #000;
          ${sheet && 'padding-right: 40px; line-height: 28px; touch-action: none;'}
        `}
      >
        {title}
      </h2>
      {children}
    </dialog>
  );
};

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmText: string;
  cancelText?: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 지우거나 쓰던 것을 버리기 전에 묻는다 */
export const ConfirmDialog = ({
  title,
  description,
  confirmText,
  cancelText = '취소',
  pending = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) => {
  const id = useId();
  return (
    <CommunityDialog title={title} describedBy={id} pending={pending} onClose={onCancel}>
      <p
        id={id}
        css={css`
          margin-top: 6px;
          font-size: var(--font_size_14);
          color: var(--color_05);
        `}
      >
        {description}
      </p>
      <div data-bottom-bar css={dialogButtonsCss}>
        <button type="button" disabled={pending} onClick={onCancel} css={buttonCss}>
          {cancelText}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onConfirm}
          css={[buttonCss, dangerButtonCss]}
        >
          {confirmText}
        </button>
      </div>
    </CommunityDialog>
  );
};

export default CommunityDialog;
