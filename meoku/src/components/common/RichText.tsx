// 서식 있는 글을 그린다. HTML 로 해석하지 않으므로 태그는 글자로 보인다
import { css } from '@emotion/react';
import { CSSProperties, Fragment, ReactNode } from 'react';
import { Color, parseRichText, Run, Size, splitLinks } from '../../utils/richText';

/** 편집기도 같은 모양을 쓴다 */
export const TEXT_COLOR: Record<Color, string> = {
  orange: 'var(--color_01_text)',
  purple: 'var(--text_purple)',
  green: 'var(--text_green)',
};
export const TEXT_SIZE: Record<Size, string> = { large: '18px', huge: '22px' };
export const linkCss = css`
  color: var(--text_link);
  text-decoration: underline;
  overflow-wrap: anywhere;
`;
export const listCss = css`
  margin: 0;
  padding-left: 22px;
`;

const runStyle = ({ bold, underline, color, size }: Run): CSSProperties => ({
  fontWeight: bold ? 'var(--font_weight_bold)' : undefined,
  textDecoration: underline ? 'underline' : undefined,
  color: color && TEXT_COLOR[color],
  fontSize: size && TEXT_SIZE[size],
});

const Runs = ({ runs }: { runs: Run[] }) =>
  runs.map((run, i) => (
    <span key={i} style={runStyle(run)}>
      {(run.url ? [{ text: run.text, link: true }] : splitLinks(run.text)).map(
        ({ text, link }, k) =>
          link ? (
            <a
              key={k}
              href={run.url ?? text}
              target="_blank"
              rel="noopener noreferrer"
              css={linkCss}
            >
              {text}
            </a>
          ) : (
            <Fragment key={k}>{text}</Fragment>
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
    const { list } = lines[i];
    while (i < lines.length && lines[i].list === list) i++;
    const group = lines.slice(from, i);
    const List = list === 'number' ? 'ol' : 'ul';
    blocks.push(
      list ? (
        <List
          key={from}
          css={listCss}
          style={{ listStyleType: list === 'number' ? 'decimal' : 'disc' }}
        >
          {group.map(({ runs }, k) => (
            <li key={k}>
              <Runs runs={runs} />
            </li>
          ))}
        </List>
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
