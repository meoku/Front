// 제안에 답하기: 상태 하나와 한 줄(선택). 적던 답은 이 탭에 지켜 둔다 (BR-COMMUNITY-0013)
import { css, Global } from '@emotion/react';
import { FormEvent, useId } from 'react';
import { isMobile } from 'react-device-detect';
import { AdminPost, answerPost } from '../../../api/communityAdminApi';
import { AnswerStatus } from '../../../api/communityApi';
import { useDraft } from '../../../hooks/useDraft';
import { useKeyboard } from '../../../hooks/useKeyboard';
import { ANSWER_STATUS } from '../../../utils/postText';
import { FieldNote, NearCount, overCss, overText } from '../../common/LimitText';
import { buttonCss, inputCss, primaryButtonCss } from '../../community/communityStyles';
import { bottomBarCss } from '../mobile/mobileStyles';

const MAX = 100;

const overNoteCss = css`
  margin-top: 4px;
`;

interface AnswerFormProps {
  restaurantId: number;
  /** 쓰는 관리자의 아이디 */
  writer: string;
  post: AdminPost;
  pending: boolean;
  /** 저장하고 다시 읽는다. 실패하면 알리고 적은 것은 남는다 */
  onSave: (task: () => Promise<void>) => void;
}

const AnswerForm = ({ restaurantId, writer, post, pending, onSave }: AnswerFormProps) => {
  const id = useId();
  // 휴대폰: 적는 칸을 키보드 위로 올린다
  const keyboard = useKeyboard();
  const slot = `${writer}:${restaurantId}:${post.postId}:answer`;
  const savedText = post.answerText ?? '';
  const [status, setStatus, clearStatus] = useDraft(`${slot}:status`, post.answerStatus ?? '');
  const [text, setText, clearText] = useDraft(`${slot}:text`, savedText);
  const changed = status !== (post.answerStatus ?? '') || text.trim() !== savedText;
  const over = overText(text.trim(), MAX);
  const ready = status !== '' && changed && !over && !pending;

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    onSave(async () => {
      await answerPost(restaurantId, post.postId, status as AnswerStatus, text.trim());
      clearStatus();
      clearText();
    });
  };

  return (
    <form
      onSubmit={save}
      css={css`
        margin-top: 24px;
        padding-top: 20px;
        border-top: var(--border_default);
      `}
    >
      <h2
        id="answer-title"
        css={css`
          margin-bottom: 12px;
          font-size: var(--font_size_16);
          font-weight: var(--font_weight_bold);
          color: #000;
        `}
      >
        제안에 답하기
      </h2>
      <div
        role="radiogroup"
        aria-labelledby="answer-title"
        css={css`
          display: flex;
          gap: 8px;
        `}
      >
        {(Object.keys(ANSWER_STATUS) as AnswerStatus[]).map((key) => (
          <label
            key={key}
            css={css`
              position: relative;
              box-sizing: border-box;
              display: flex;
              align-items: center;
              height: ${isMobile ? 48 : 44}px;
              padding: 0 18px;
              ${isMobile && 'flex: 1; justify-content: center; min-width: 0; padding: 0;'}
              border: var(--border_default);
              border-radius: 10px;
              background: var(--background_color_02);
              font-size: var(--font_size_14);
              color: var(--color_06);
              ${status === key &&
              css`
                border-color: var(--color_06);
                background: var(--color_06);
                font-weight: var(--font_weight_bold);
                color: var(--background_color_02);
              `}
              &:focus-within:has(:focus-visible) {
                outline: 2px solid var(--color_06);
                outline-offset: 2px;
              }
              input {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                margin: 0;
                opacity: 0;
                cursor: pointer;
              }
            `}
          >
            <input
              type="radio"
              name="answer-status"
              checked={status === key}
              onChange={() => setStatus(key)}
            />
            {ANSWER_STATUS[key]}
          </label>
        ))}
      </div>
      <div
        css={css`
          display: flex;
          gap: 8px;
          margin-top: 12px;
        `}
      >
        <input
          type="text"
          aria-label="한 줄 답 (선택)"
          placeholder="한 줄 답 (선택)"
          aria-invalid={Boolean(over)}
          aria-describedby={over && `${id}-over`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          css={[
            inputCss,
            css`
              height: ${isMobile ? 48 : 44}px;
              ${isMobile && 'min-width: 0;'}
            `,
            over && overCss,
          ]}
        />
        <NearCount value={text.trim()} max={MAX} />
        {!isMobile && (
          <button type="submit" disabled={!ready} css={[buttonCss, primaryButtonCss]}>
            저장하기
          </button>
        )}
      </div>
      {over && <FieldNote id={`${id}-over`} error={over} css={overNoteCss} />}
      {isMobile && (
        <>
          <div data-bottom-bar css={bottomBarCss}>
            <button type="submit" data-primary aria-disabled={!ready}>
              저장하기
            </button>
          </div>
          <Global styles={{ body: { paddingBottom: 80 + keyboard } }} />
        </>
      )}
    </form>
  );
};

export default AnswerForm;
