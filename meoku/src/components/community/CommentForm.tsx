// 댓글·답글을 쓰거나 고치는 칸. 적던 내용은 이 탭에 지켜 둔다 (REQ-0015)
import { css } from '@emotion/react';
import { FormEvent, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useDraft } from '../../hooks/useDraft';
import { buttonCss, primaryButtonCss, textareaCss } from './communityStyles';

interface CommentFormProps {
  /** 지켜 둘 자리. 쓰는 사람의 아이디로 시작한다. */
  slot: string;
  label: string;
  initial?: string;
  maxLength?: number;
  submitText: string;
  /** 저장했으면 true. 실패하면 적은 내용이 남는다 */
  onSubmit: (content: string) => Promise<boolean>;
  /** 넘기면 [취소]가 생긴다 */
  onCancel?: () => void;
  autoFocus?: boolean;
  /** 모바일 화면 아래에 붙은 한 줄 칸 */
  bar?: boolean;
}

const CommentForm = ({
  slot,
  label,
  initial = '',
  maxLength = 300,
  submitText,
  onSubmit,
  onCancel,
  autoFocus = false,
  bar = false,
}: CommentFormProps) => {
  const [content, setContent, clear] = useDraft(slot, initial);
  const [pending, setPending] = useState(false);
  const ready = content.trim() !== '' && content.trim() !== initial && !pending;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setPending(true);
    const saved = await onSubmit(content.trim());
    if (saved) {
      setContent(initial);
    }
    setPending(false);
  };

  return (
    <form
      onSubmit={submit}
      css={css`
        display: flex;
        align-items: ${bar ? 'center' : 'flex-end'};
        gap: 8px;
        ${!bar && 'margin-top: 12px;'}
        ${isMobile && !bar && 'flex-wrap: wrap; justify-content: flex-end; padding-bottom: 8px;'}
      `}
    >
      <textarea
        aria-label={label}
        placeholder={label}
        maxLength={maxLength}
        autoFocus={autoFocus}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        // 고칠 때 커서가 글 맨 앞이 아니라 끝에서 시작한다
        onFocus={({ target }) =>
          autoFocus && target.setSelectionRange(content.length, content.length)
        }
        css={[
          textareaCss,
          css`
            flex: ${isMobile && !bar ? '0 0 100%' : 1};
            min-width: 0;
          `,
          bar &&
            css`
              height: 44px;
              padding: 9px 12px;
            `,
        ]}
      />
      {/* 칸이 차 가면 말없이 잘리지 않게 글자 수를 보인다 */}
      {content.length >= maxLength * 0.9 && (
        <span
          css={css`
            align-self: center;
            font-size: var(--font_size_12);
            font-variant-numeric: tabular-nums;
            color: var(--color_05);
          `}
        >
          {content.length}/{maxLength}
        </span>
      )}
      {onCancel && (
        <button
          type="button"
          onClick={() => {
            clear();
            onCancel();
          }}
          css={buttonCss}
        >
          취소
        </button>
      )}
      <button type="submit" disabled={!ready} css={[buttonCss, primaryButtonCss]}>
        {submitText}
      </button>
    </form>
  );
};

export default CommentForm;
