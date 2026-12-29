// 먹구 말풍선 안의 글 (BR-NOTICE-0011). 이용자 화면과 공지 쓰는 칸의 미리보기가 같이 쓴다
import { css } from '@emotion/react';
import { PublicNotice } from '../../api/publicApi';
import { BUBBLE_TEXT_WIDTH, bubbleProblem } from '../../utils/bubble';
import RichText from '../common/RichText';

const textCss = css`
  max-width: ${BUBBLE_TEXT_WIDTH}px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_regular);
  line-height: 21px;
  text-align: left;
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
  color: var(--color_06);
`;

const BubbleText = ({
  title,
  content,
  bubbleText,
}: Pick<PublicNotice, 'title' | 'content' | 'bubbleText'>) =>
  // 내용이 긴 예전 말풍선은 그때 적은 두 줄을 보인다
  bubbleText && bubbleProblem(content) ? (
    <div css={textCss}>{bubbleText}</div>
  ) : (
    <div css={textCss}>
      <div
        css={css`
          font-weight: var(--font_weight_bold);
        `}
      >
        {title}
      </div>
      <RichText value={content} compact />
    </div>
  );

export default BubbleText;
