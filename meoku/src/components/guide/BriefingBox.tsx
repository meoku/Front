// 식단표 위 오른쪽 메인 게시판: 식당이 늘 띄워 두는 작은 게시판 (BR-NOTICE-0002·0004). 324×96, 점이나 옆으로 밀어 넘긴다. 저절로 넘어가지 않는다
import { css } from '@emotion/react';
import { useRef, useState } from 'react';
import { BriefingSheet, isTextSheet, lineCount } from '../../utils/briefing';

export const briefingBoxCss = css`
  position: relative;
  box-sizing: border-box;
  flex: none;
  /* 공유하기(104)와 합쳐 왼쪽 날씨와 같은 428 */
  width: 324px;
  height: 96px;
  overflow: hidden;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
  color: var(--color_06);
  text-align: left;
`;

const pageCss = css`
  box-sizing: border-box;
  flex: none;
  width: 100%;
  height: 100%;
  padding: 10px 16px;
`;

const titleCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 20px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
`;

const rowCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 18px;
  font-size: var(--font_size_14);
  line-height: 18px;
  white-space: nowrap;
  /* 둘 사이는 8 이상. 넘치면 끝을 …로 줄이고, 오른쪽 값이 먼저 보이게 왼쪽이 줄어든다 */
  gap: 8px;
  span,
  b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  span {
    flex: 0 1 auto;
    color: var(--color_05);
  }
  b {
    flex: 0 0 auto;
    max-width: 100%;
    font-weight: var(--font_weight_regular);
    font-variant-numeric: tabular-nums;
  }
`;

/** 글: 상자 폭에 맞춰 줄이 바뀌고 세 줄까지 보인다 */
const bodyCss = (full: boolean) => css`
  display: -webkit-box;
  margin-top: ${full ? 0 : 4}px;
  overflow: hidden;
  font-size: var(--font_size_14);
  line-height: ${full ? 18 : 20}px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: ${full ? 3 : 2};
`;

/** 표에서 오른쪽이 빈 줄은 글로 쓴다. 줄 수와 상관없이 한 줄, 넘치면 … */
const textCss = css`
  margin-top: 4px;
  overflow: hidden;
  font-size: var(--font_size_14);
  line-height: 20px;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

/** 줄이 3개면 글 줄도 항목 줄과 같은 높이(18)로 한 줄에 쓴다. 세 줄이 다 보이게 */
const textFullCss = css`
  height: 18px;
  overflow: hidden;
  font-size: var(--font_size_14);
  line-height: 18px;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

interface PageProps {
  sheet: BriefingSheet;
  dots?: JSX.Element;
  hidden?: boolean;
}

const Page = ({ sheet, dots, hidden }: PageProps) => (
  <div aria-hidden={hidden || undefined} css={pageCss}>
    <p css={titleCss}>
      <span
        css={css`
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        `}
      >
        {sheet.title}
      </span>
      {dots}
    </p>
    {isTextSheet(sheet) ? (
      <p css={bodyCss(lineCount(sheet.rows) >= 3)}>
        {sheet.rows
          .map(({ left }) => left)
          .filter((left) => left.trim())
          .join('\n')}
      </p>
    ) : (
      sheet.rows.map(({ left, right }, i) =>
        right ? (
          <p key={i} css={rowCss}>
            <span>{left}</span>
            <b>{right}</b>
          </p>
        ) : (
          <p key={i} css={sheet.rows.length >= 3 ? textFullCss : textCss}>
            {left}
          </p>
        ),
      )
    )}
  </div>
);

/** 관리 화면의 미리보기: 고르는 장을 보여 주고 점은 그림만 */
export const BriefingPreview = ({ sheets, index }: { sheets: BriefingSheet[]; index: number }) => {
  const sheet = sheets[index];
  if (!sheet) return null;
  const dots = sheets.length > 1 && (
    <span
      aria-hidden="true"
      css={css`
        display: flex;
        align-items: center;
        gap: 10px;
        i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--color_03);
        }
        i[data-on] {
          background: var(--color_05);
        }
      `}
    >
      {sheets.map((_, i) => (
        <i key={i} data-on={i === index ? '' : undefined} />
      ))}
    </span>
  );
  return <Page sheet={sheet} dots={dots || undefined} />;
};

/** 이 거리보다 많이 밀면 넘긴다 */
const SWIPE_PX = 24;

/** 이용자 화면. 보는 주 순서로 돌린 장을 받는다. 없으면 그리지 않는다 */
const BriefingBox = ({ sheets }: { sheets: BriefingSheet[] }) => {
  const [picked, setPicked] = useState(0);
  const startX = useRef<number | null>(null);
  const index = Math.min(picked, sheets.length - 1);
  const many = sheets.length > 1;

  const end = (x: number) => {
    if (startX.current === null) return;
    const dx = x - startX.current;
    startX.current = null;
    if (Math.abs(dx) < SWIPE_PX) return;
    setPicked(Math.max(0, Math.min(sheets.length - 1, index + (dx < 0 ? 1 : -1))));
  };

  return (
    <div
      role="group"
      aria-label="메인 게시판"
      onPointerDown={many ? (e) => (startX.current = e.clientX) : undefined}
      onPointerUp={many ? (e) => end(e.clientX) : undefined}
      onPointerLeave={many ? (e) => end(e.clientX) : undefined}
      onPointerCancel={() => (startX.current = null)}
      css={[
        briefingBoxCss,
        css`
          touch-action: pan-y;
          user-select: none;
        `,
      ]}
    >
      <div
        css={css`
          display: flex;
          height: 100%;
          transform: translateX(${-index * 100}%);
          transition: transform 0.25s ease;
          @media (prefers-reduced-motion: reduce) {
            transition: none;
          }
        `}
      >
        {sheets.map((sheet, i) => (
          <Page key={i} sheet={sheet} hidden={i !== index} />
        ))}
      </div>
      {many && (
        <div
          css={css`
            position: absolute;
            top: 8px;
            right: 7px;
            display: flex;
          `}
        >
          {sheets.map((sheet, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${sheet.title} 보기`}
              aria-pressed={i === index}
              onClick={() => setPicked(i)}
              css={css`
                box-sizing: border-box;
                width: 24px;
                height: 24px;
                padding: 9px;
                border: 0;
                border-radius: 50%;
                background: var(--color_03);
                background-clip: content-box;
                cursor: pointer;
                &[aria-pressed='true'] {
                  background-color: var(--color_05);
                }
                &:focus-visible {
                  outline: 2px solid var(--color_06);
                  outline-offset: -2px;
                }
              `}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BriefingBox;
