// 댓글·답글을 쓰거나 고치는 칸. 적던 내용은 이 탭에 지켜 둔다 (REQ-0015)
import { css } from '@emotion/react';
import { FormEvent, ReactNode, useId, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useDraft } from '../../hooks/useDraft';
import { FieldNote, NearCount, overCss, overText } from '../common/LimitText';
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
  /** 칸 앞에 붙는 꼬리표. 누구 이름으로 달리는지 */
  tag?: ReactNode;
}

const wideCss = css`
  flex: 0 0 100%;
  padding: 0;
`;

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
  tag,
}: CommentFormProps) => {
  const id = useId();
  const [content, setContent, clear] = useDraft(slot, initial);
  const [pending, setPending] = useState(false);
  const over = overText(content.trim(), maxLength);
  const ready = content.trim() !== '' && content.trim() !== initial && !over && !pending;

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
        ${over && 'flex-wrap: wrap;'}
        ${!bar && 'margin-top: 12px;'}
        ${isMobile && !bar && 'flex-wrap: wrap; justify-content: flex-end; padding-bottom: 8px;'}
      `}
    >
      {tag}
      <textarea
        aria-label={label}
        placeholder={label}
        aria-invalid={Boolean(over)}
        aria-describedby={over && `${id}-over`}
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
          over && overCss,
        ]}
      />
      {isMobile && !bar && over && <FieldNote id={`${id}-over`} error={over} css={wideCss} />}
      <NearCount value={content.trim()} max={maxLength} />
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
      {!(isMobile && !bar) && over && <FieldNote id={`${id}-over`} error={over} css={wideCss} />}
    </form>
  );
};

export default CommentForm;
