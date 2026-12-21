import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import AdminButton from './AdminButton';
import { DANGER } from './CornerControls';

interface AdminDialogProps {
  title: string;
  description?: string;
  confirmText: string;
  cancelText?: string;
  /** 넘기면 이름 입력칸이 생기고 onConfirm 이 적은 이름을 받는다 */
  initialName?: string;
  error?: string | null;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: (name: string) => void;
}

/** 관리자 화면 확인 창. 포커스 가두기·Esc·닫은 뒤 포커스 되돌리기는 브라우저 dialog 가 한다. */
const AdminDialog = ({
  title,
  description,
  confirmText,
  cancelText = '취소',
  initialName,
  error,
  pending = false,
  onCancel,
  onConfirm,
}: AdminDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState(initialName ?? '');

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
        if (!pending) onCancel();
      }}
      css={css`
        box-sizing: border-box;
        width: 420px;
        padding: 28px;
        border: var(--border_default);
        border-radius: var(--radius_widget);
        background: var(--background_color_02);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        font-size: 15px;
        color: var(--color_05);
        &::backdrop {
          background: rgba(0, 0, 0, 0.5);
        }
        p {
          margin: 10px 0 0;
        }
      `}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending) onConfirm(name);
        }}
      >
        <h2
          id={`${id}-title`}
          css={css`
            margin: 0;
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
            overflow-wrap: anywhere;
          `}
        >
          {title}
        </h2>
        {description && <p id={`${id}-description`}>{description}</p>}
        {initialName !== undefined && (
          <input
            type="text"
            aria-label="템플릿 이름"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            maxLength={30}
            value={name}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName(e.target.value)}
            css={css`
              box-sizing: border-box;
              width: 100%;
              height: 48px;
              margin-top: var(--space_4);
              padding: 0 14px;
              border: 1px solid ${error ? DANGER : 'var(--color_03)'};
              border-radius: var(--radius_mobile);
              background: var(--background_color_02);
              font-family: inherit;
              font-size: var(--font_size_16);
              color: #000;
            `}
          />
        )}
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            css={css`
              font-size: 13px;
              font-weight: var(--font_weight_bold);
              color: ${DANGER};
            `}
          >
            {error}
          </p>
        )}
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: var(--space_2);
            margin-top: var(--space_6);
          `}
        >
          <AdminButton type="button" aria-disabled={pending} onClick={() => !pending && onCancel()}>
            {cancelText}
          </AdminButton>
          <AdminButton type="submit" primary aria-disabled={pending}>
            {confirmText}
          </AdminButton>
        </div>
      </form>
    </dialog>
  );
};

export default AdminDialog;
