import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import AdminButton from './AdminButton';
import { ERROR, inputCss, msgCss } from './adminStyles';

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
      css={dialogCss}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending) onConfirm(name);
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
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-error`}
            maxLength={30}
            value={name}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName(e.target.value)}
            css={[
              inputCss(error ? 'err' : undefined),
              css`
                margin-top: var(--space_4);
              `,
            ]}
          />
        )}
        {/* 이유가 나와도 창 크기와 버튼 자리가 그대로다. 긴 문장은 두 줄까지 보인다 */}
        <p
          id={`${id}-error`}
          role="alert"
          css={[
            msgCss('err'),
            css`
              height: 40px;
              margin-top: var(--space_2);
              white-space: normal;
              color: ${ERROR};
            `,
          ]}
        >
          {error}
        </p>
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: var(--space_2);
          `}
        >
          <AdminButton type="button" aria-disabled={pending} onClick={() => !pending && onCancel()}>
            {cancelText}
          </AdminButton>
          <AdminButton type="submit" dark aria-disabled={pending}>
            {confirmText}
          </AdminButton>
        </div>
      </form>
    </dialog>
  );
};

export default AdminDialog;
