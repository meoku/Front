// 식단표 아래 원산지 한 줄 글 (BR-NOTICE-0005·0006, 피그마 메인페이지 25.07.13). 상자 없이 가운데 글
import { css } from '@emotion/react';
import { Fragment } from 'react';
import { cleanOrigin, dotDate, OriginItem } from '../../utils/briefing';

const pairCss = css`
  display: inline-block;
  max-width: 100%;
  /* 띄어쓰기 없는 긴 원산지도 화면을 넘지 않게 */
  overflow-wrap: anywhere;
`;

/** 품목과 원산지 한 쌍은 줄이 갈라지지 않는다. 품목은 굵게, 사이는 ` / ` */
export const OriginPairs = ({ rows }: { rows: OriginItem[] }) => {
  const shown = cleanOrigin(rows).filter(({ name }) => name);
  return (
    <>
      <span css={pairCss}>
        <b>[원산지 표기]</b>
      </span>
      {shown.map(({ name, origin }, i) => (
        <Fragment key={i}>
          {' '}
          <span css={pairCss}>
            <b>{name}</b>: {origin}
            {i < shown.length - 1 && ' /'}
          </span>
        </Fragment>
      ))}
    </>
  );
};

/** 줄 글 모양: 14/22 color_05, 품목 color_06 굵게 */
export const originTextCss = css`
  font-size: var(--font_size_14);
  line-height: 22px;
  color: var(--color_05);
  text-align: center;
  word-break: keep-all;
  b {
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;

export const OriginDate = ({ date, mobile = false }: { date?: string; mobile?: boolean }) => (
  <p
    css={css`
      margin: 12px 0 0;
      font-size: var(--font_size_12);
      line-height: ${mobile ? 18 : 16}px;
      color: var(--color_05);
      text-align: center;
      word-break: keep-all;
    `}
  >
    *메뉴와 원산지는 식자재 수급 사정에 의해 변경될 수 있습니다.
    {date && ` (${dotDate(date)} 수정)`}
  </p>
);

/** PC 는 저녁 카드 아래 52, 모바일은 하루 식단 맨 아래. 0줄이면 숨긴다 */
export const hasOrigin = (rows?: OriginItem[]) => cleanOrigin(rows ?? []).some(({ name }) => name);

interface OriginNoteProps {
  rows?: OriginItem[];
  date?: string;
  mobile?: boolean;
}

const OriginNote = ({ rows, date, mobile = false }: OriginNoteProps) => {
  if (!rows || !hasOrigin(rows)) return null;
  return (
    <section
      aria-label="원산지"
      css={
        mobile
          ? css`
              box-sizing: border-box;
              margin: 32px 0 0;
              padding: 0 24px;
            `
          : css`
              box-sizing: border-box;
              width: 100%;
              max-width: var(--layout_content_width);
              margin: 52px auto 0;
              padding: 0 10px;
            `
      }
    >
      <p
        css={[
          originTextCss,
          css`
            max-width: ${mobile ? 'none' : '968px'};
            margin: 0 auto;
          `,
        ]}
      >
        <OriginPairs rows={rows} />
      </p>
      <OriginDate date={date} mobile={mobile} />
    </section>
  );
};

export default OriginNote;
