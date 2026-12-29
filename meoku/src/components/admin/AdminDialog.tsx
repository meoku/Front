import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { usePopupBack } from '../../hooks/usePopupBack';
import { TEMPLATE_NAME_MAX } from '../../utils/template';
import { overText } from '../common/LimitText';
import AdminButton from './AdminButton';
import { inputCss, msgCss } from './adminStyles';

interface AdminDialogProps {
  title: string;
  description?: string;
  confirmText: string;
  /** 지우기·삭제: 실행 버튼이 빨갛다 */
  danger?: boolean;
  cancelText?: string;
  /** 넘기면 이름 입력칸이 생기고 onConfirm 이 적은 이름을 받는다 */
  initialName?: string;
  error?: string | null;
  pending?: boolean;
  /** 화면을 떠나는 것을 막으며 띄우는 창은 false. 라우터가 방문 기록을 되돌리는 중이라 겹치면 꼬인다. 뒤로 가도 화면은 그대로다 */
  closeOnBack?: boolean;
  onCancel: () => void;
  onConfirm: (name: string) => void;
}

/** 창의 겉모양. 임시 비밀번호 창도 같이 쓴다 */
export const dialogCss = css`
  box-sizing: border-box;
  width: 460px;
  max-width: calc(100% - 32px);
  padding: 28px;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
  font-size: 15px;
  color: var(--color_05);
  &::backdrop {
    background: rgba(17, 17, 17, 0.5);
  }
`;

export const dialogTitleCss = css`
  margin: 0;
  font-size: var(--font_size_20);
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  overflow-wrap: anywhere;
`;

const buttonCss = isMobile
  ? css`
      height: 48px;
    `
  : undefined;

/** 관리자 화면 확인 창. 포커스 가두기·Esc·닫은 뒤 포커스 되돌리기는 브라우저 dialog 가 한다. */
const AdminDialog = ({
  title,
  description,
  confirmText,
  danger = false,
  cancelText = '취소',
  initialName,
  error,
  pending = false,
  closeOnBack = true,
  onCancel,
  onConfirm,
}: AdminDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const cancel = () => {
    if (!pending) onCancel();
  };
  usePopupBack(cancel, isMobile && closeOnBack);
  const [name, setName] = useState(initialName ?? '');

  // 이름을 받는 창은 템플릿 이름뿐이다
  const over = overText(name.trim(), TEMPLATE_NAME_MAX);
  const message = over ?? error;

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description && `${id}-description`}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      css={dialogCss}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending && !over) onConfirm(name);
        }}
      >
        <h2 id={`${id}-title`} css={dialogTitleCss}>
          {title}
        </h2>
        {description && (
          <p
            id={`${id}-description`}
            css={css`
              margin: 6px 0 0;
              line-height: 1.5;
              word-break: keep-all;
            `}
          >
            {description}
          </p>
        )}
        {initialName !== undefined && (
          <input
            type="text"
            aria-label="템플릿 이름"
            aria-invalid={Boolean(message)}
            aria-describedby={`${id}-error`}
            value={name}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName(e.target.value)}
            css={[
              inputCss(message ? 'err' : undefined),
              css`
                margin-top: var(--space_4);
              `,
            ]}
          />
        )}
        <p
          id={`${id}-error`}
          role="alert"
          css={[
            msgCss('err'),
            css`
              margin: 6px 0 10px;
            `,
          ]}
        >
          {message}
        </p>
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: var(--space_2);
          `}
        >
          <AdminButton type="button" aria-disabled={pending} onClick={cancel} css={buttonCss}>
            {cancelText}
          </AdminButton>
          <AdminButton
            type="submit"
            dark
            danger={danger}
            aria-disabled={pending || Boolean(over)}
            css={buttonCss}
          >
            {confirmText}
          </AdminButton>
        </div>
      </form>
    </dialog>
  );
};

export default AdminDialog;
