// 공지 고치는 칸의 먹구 말풍선: 이용자가 볼 크기의 말풍선 안에 바로 적는다 (SCR-NOTICE-0005, BR-NOTICE-0011)
import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import meokuFloatingButton from '../../assets/meoku_floating_button.png';
import { BUBBLE_TEXT_WIDTH, bubbleCount, fitBubble } from '../../utils/bubble';
import { FieldNote } from '../common/LimitText';
import { BellIcon } from '../notice/NoticeBell';

interface BubbleFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** 말풍선이 떠 있는 다른 공지의 제목 */
  replacing?: string;
}

const BubbleField = ({ value, onChange, replacing }: BubbleFieldProps) => {
  const id = useId();
  const [cut, setCut] = useState(false);
  // 한글을 조합하는 동안의 글. 조합이 끝난 뒤에 들어가는 만큼만 남긴다
  const [composing, setComposing] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<number | null>(null);

  // 적은 글을 바꿔 넣으면 브라우저가 커서를 맨 뒤로 보낸다
  useLayoutEffect(() => {
    if (caretRef.current === null) return;
    fieldRef.current?.setSelectionRange(caretRef.current, caretRef.current);
    caretRef.current = null;
  });

  const accept = (field: HTMLTextAreaElement) => {
    setComposing(null);
    // 조합이 끝난 신호가 두 번 오는 브라우저에서 안내가 바로 꺼지지 않게 한다
    if (field.value === value) return;
    const fitted = fitBubble(value, field.value, field.selectionStart);
    if (fitted.text !== field.value) caretRef.current = fitted.caret;
    setCut(fitted.cut);
    onChange(fitted.text);
  };

  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      `}
    >
      <label
        htmlFor={id}
        css={css`
          padding: 0 14px;
          font-size: var(--font_size_14);
          font-weight: var(--font_weight_bold);
          line-height: 20px;
          color: var(--color_06);
        `}
      >
        먹구 말풍선 (선택)
      </label>
      <div
        css={css`
          position: relative;
          /* 넓은 카드에서도 이름 바로 아래에 모여 보인다 */
          max-width: 410px;
          height: 168px;
          border-radius: 10px;
          background: var(--color_02);
        `}
      >
        <div
          css={css`
            position: absolute;
            right: 16px;
            bottom: 80px;
            box-sizing: border-box;
            width: ${76 + BUBBLE_TEXT_WIDTH}px;
            height: 70px;
            border: var(--border_default);
            border-radius: 12px;
            background: var(--background_color_02);
            &:focus-within {
              outline: 2px solid var(--color_06);
              outline-offset: 1px;
            }
            > svg:first-of-type {
              position: absolute;
              top: 13.5px;
              left: 11px;
              width: 20px;
              height: 20px;
            }
          `}
        >
          <BellIcon />
          <textarea
            ref={fieldRef}
            id={id}
            data-guide-field="n-bubble"
            placeholder="말풍선에 보일 짧은 말"
            aria-describedby={`${id}-note`}
            rows={2}
            value={composing ?? value}
            onChange={(e) => {
              if ((e.nativeEvent as InputEvent).isComposing) setComposing(e.target.value);
              else accept(e.target);
            }}
            onCompositionEnd={(e) => accept(e.currentTarget)}
            css={css`
              position: absolute;
              top: 13px;
              left: 39px;
              box-sizing: border-box;
              width: ${BUBBLE_TEXT_WIDTH}px;
              height: 42px;
              padding: 0;
              border: 0;
              outline: none;
              overflow: hidden;
              resize: none;
              background: none;
              font-family: inherit;
              font-size: var(--font_size_14);
              font-weight: var(--font_weight_medium);
              line-height: 21px;
              white-space: pre;
              color: var(--color_06);
              &::placeholder {
                font-weight: var(--font_weight_regular);
                color: var(--color_05);
              }
            `}
          />
          <svg
            width="16"
            height="9"
            viewBox="0 0 16 9"
            aria-hidden="true"
            css={css`
              position: absolute;
              right: 15px;
              bottom: -9px;
            `}
          >
            <path d="M0 0H16V1L8 9L0 1Z" fill="var(--background_color_02)" />
            <path d="M0 .5L8 8.3L16 .5" fill="none" stroke="var(--color_03)" />
          </svg>
        </div>
        <div
          css={css`
            position: absolute;
            right: 16px;
            bottom: 16px;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: url(${meokuFloatingButton}) center / cover no-repeat;
            box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2);
          `}
        />
      </div>
      <div
        id={`${id}-note`}
        aria-live="polite"
        css={css`
          display: flex;
          gap: 12px;
          padding: 0 14px;
          > p {
            flex: none;
            padding: 0;
          }
          > p + p {
            flex: 1;
            min-width: 0;
            text-overflow: ellipsis;
          }
        `}
      >
        <FieldNote hint={bubbleCount(value)} />
        {(cut || (value && replacing)) && (
          <FieldNote
            hint={
              cut
                ? '말풍선에는 두 줄까지만 들어가요.'
                : `지금 떠 있는 ‘${replacing}’ 대신 이 공지가 떠요.`
            }
          />
        )}
      </div>
    </div>
  );
};

export default BubbleField;
