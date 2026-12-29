// 공지 고치는 칸의 먹구 말풍선: 이용자가 볼 크기의 말풍선 안에 바로 적는다 (SCR-NOTICE-0005, BR-NOTICE-0011)
import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import meokuFloatingButton from '../../assets/meoku_floating_button.png';
import { BUBBLE_LINE, BUBBLE_TEXT_WIDTH, fitBubble } from '../../utils/bubble';
import { FieldNote } from '../common/LimitText';
import { BellIcon } from '../notice/NoticeBell';

interface BubbleFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** 지금 떠 있는 다른 공지의 제목 */
  other?: string;
  /** 저장하면 그것 대신 뜬다 */
  replaces: boolean;
  /** 종료일이 없어 끌 때까지 뜬다 */
  endless: boolean;
  /** 안내가 늘어도 아래가 밀리지 않게 네 줄 자리를 비운다 */
  reserve: boolean;
}

const lineCss = css`
  display: flex;
  height: 20px;
  margin: 0;
  padding: 0 14px;
  font-size: 13px;
  line-height: 20px;
  white-space: pre;
  color: var(--color_05);
  /* 긴 제목만 줄고 뒷말은 늘 보인다 */
  b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: var(--font_weight_bold);
  }
  span {
    flex: none;
  }
`;

// 휴대폰: 아이폰은 16보다 작은 칸을 누르면 화면을 키운다. 16으로 적고 14로 줄여 그려 줄 나눔은 그대로다.
// 그려지는 높이는 48(누르는 곳)
const SCALE = 16 / 14;
const touchTextCss = css`
  top: 10px;
  width: ${BUBBLE_TEXT_WIDTH * SCALE}px;
  height: ${48 * SCALE}px;
  padding: ${3 * SCALE}px 0;
  font-size: 16px;
  line-height: ${21 * SCALE}px;
  transform: scale(${1 / SCALE});
  transform-origin: top left;
`;

const BubbleField = ({
  value,
  onChange,
  error,
  other,
  replaces,
  endless,
  reserve,
}: BubbleFieldProps) => {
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
        margin-top: 12px;
      `}
    >
      <div
        css={css`
          position: relative;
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
              outline: 1px solid var(--color_06);
              outline-offset: -1px;
            }
            /* 키보드로 옮길 때만 굵게 (index.css 와 같다) */
            html[data-keyboard] &:focus-within {
              outline-width: 2px;
            }
            ${isMobile &&
            css`
              right: 8px;
              max-width: calc(100% - 10px);
            `}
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
            aria-label="말풍선에 보일 말"
            aria-invalid={Boolean(error)}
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
            css={[
              css`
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
              `,
              isMobile && touchTextCss,
            ]}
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
          min-height: ${reserve ? 88 : 0}px;
        `}
      >
        <FieldNote
          error={error}
          hint={
            cut
              ? '말풍선에는 두 줄까지만 들어가요.'
              : `한 줄에 ${BUBBLE_LINE}자, 두 줄까지 쓸 수 있어요.`
          }
          css={css`
            padding: 0 14px;
          `}
        />
        {(other || endless) && (
          <div
            css={css`
              margin-top: 8px;
            `}
          >
            {other && (
              <p css={lineCss}>
                <span>지금은 </span>
                <b>{other}</b>
                <span> 말풍선이 떠 있어요.</span>
              </p>
            )}
            {other && replaces && <p css={lineCss}>저장하면 이 공지로 바뀌어요.</p>}
            {endless && <p css={lineCss}>종료일이 없어서 직접 끌 때까지 계속 보여요.</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default BubbleField;
