// 먹구 말풍선 안의 글 (BR-NOTICE-0011). 이용자 화면과 공지 쓰는 칸의 미리보기가 같이 쓴다
import { css } from '@emotion/react';
import { Ref } from 'react';
import { PublicNotice } from '../../api/publicApi';
import RichText from '../common/RichText';

export const LINE_HEIGHT = 21;

const textCss = css`
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_regular);
  line-height: ${LINE_HEIGHT}px;
  text-align: left;
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
  color: var(--color_06);
`;

interface BubbleTextProps extends Pick<PublicNotice, 'title' | 'content'> {
  /** 제목과 내용 두 줄, [더 보기]만 */
  folded?: boolean;
  contentRef?: Ref<HTMLDivElement>;
}

const BubbleText = ({ title, content, folded, contentRef }: BubbleTextProps) => (
  <div css={textCss}>
    <div
      css={css`
        font-weight: var(--font_weight_bold);
      `}
    >
      {title}
    </div>
    <div
      ref={contentRef}
      css={
        folded &&
        css`
          max-height: ${LINE_HEIGHT * 2}px;
          overflow: hidden;
        `
      }
    >
      <RichText value={content} compact skipBlank={folded} />
    </div>
    {folded && (
      <div
        css={css`
          margin-top: 6px;
          font-weight: var(--font_weight_bold);
        `}
      >
        더 보기
      </div>
    )}
  </div>
);

export default BubbleText;
