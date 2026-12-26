// 서식 있는 글을 그린다. HTML 로 해석하지 않으므로 태그는 글자로 보인다
import { css } from '@emotion/react';
import { Fragment, ReactNode } from 'react';
import { Line, parseRichText, splitLinks } from '../../utils/richText';

/** 편집기도 같은 모양을 쓴다 */
export const boldCss = css`
  font-weight: var(--font_weight_bold);
`;
export const accentCss = css`
  color: var(--color_01_text);
`;
export const listCss = css`
  margin: 0;
  padding-left: 20px;
  list-style: disc;
`;

const Runs = ({ runs }: Pick<Line, 'runs'>) =>
  runs.map(({ text, bold, accent }, i) => (
    <span key={i} css={[bold && boldCss, accent && accentCss]}>
      {splitLinks(text).map(({ text: part, link }, k) =>
        link ? (
          <a
            key={k}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            css={css`
              color: inherit;
              text-decoration: underline;
              overflow-wrap: anywhere;
            `}
          >
            {part}
          </a>
        ) : (
          <Fragment key={k}>{part}</Fragment>
        ),
      )}
    </span>
  ));

/** 줄바꿈을 지키는 상자(white-space: pre-wrap) 안에 쓴다 */
const RichText = ({ value }: { value: string }) => {
  const lines = parseRichText(value);
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const from = i;
    const { item } = lines[i];
    while (i < lines.length && lines[i].item === item) i++;
    const group = lines.slice(from, i);
    blocks.push(
      item ? (
        <ul key={from} css={listCss}>
          {group.map(({ runs }, k) => (
            <li key={k}>
              <Runs runs={runs} />
            </li>
          ))}
        </ul>
      ) : (
        <div key={from}>
          {group.map(({ runs }, k) => (
            <Fragment key={k}>
              <Runs runs={runs} />
              {/* 마지막 빈 줄은 줄바꿈이 하나 더 있어야 보인다 */}
              {(k < group.length - 1 || !runs.length) && '\n'}
            </Fragment>
          ))}
        </div>
      ),
    );
  }
  return <>{blocks}</>;
};

export default RichText;
