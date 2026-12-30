// 공지 고치는 칸의 먹구 말풍선: 이용자가 볼 크기로 미리 보인다 (SCR-NOTICE-0005, BR-NOTICE-0011)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import meokuFloatingButton from '../../assets/meoku_floating_button.png';
import { BUBBLE_LINES, BUBBLE_MAX, BUBBLE_WIDTH, bubbleProblem } from '../../utils/bubble';
import { FieldNote } from '../common/LimitText';
import BubbleText from '../notice/BubbleText';
import { BellIcon } from '../notice/NoticeBell';

interface BubbleFieldProps {
  title: string;
  content: string;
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

const BubbleField = ({ title, content, other, replaces, endless, reserve }: BubbleFieldProps) => {
  const problem = bubbleProblem(content);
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
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: flex-end;
          min-height: 168px;
          padding: 16px ${isMobile ? 8 : 16}px 80px;
          border-radius: 10px;
          background: var(--color_02);
        `}
      >
        <div
          css={css`
            position: relative;
            box-sizing: border-box;
            max-width: min(${BUBBLE_WIDTH}px, 100%);
            min-height: 70px;
            padding: 13px 35px 13px 39px;
            border: var(--border_default);
            border-radius: 12px;
            background: var(--background_color_02);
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
          {/* 긴 글을 붙여 넣어도 화면을 다 차지하지 않는다 */}
          <div
            css={css`
              /* 20줄까지는 다 보이고, 더 길면 안에서 넘겨 본다 */
              max-height: 462px;
              overflow-y: auto;
            `}
          >
            <BubbleText title={title.trim() || '제목'} content={content.trim() || '내용'} />
          </div>
          <svg
            width="16"
            height="9"
            viewBox="0 0 16 9"
            aria-hidden="true"
            css={css`
              position: absolute;
              right: ${isMobile ? 23 : 15}px;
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
        aria-live="polite"
        css={css`
          min-height: ${reserve ? 88 : 0}px;
        `}
      >
        <FieldNote
          error={problem}
          hint={`내용은 ${BUBBLE_MAX}자, ${BUBBLE_LINES}줄까지 쓸 수 있어요.`}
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
