// 서식 있는 글을 그린다. HTML 로 해석하지 않으므로 태그는 글자로 보인다
import { css } from '@emotion/react';
import { CSSProperties, Fragment, ReactNode } from 'react';
import {
  Color,
  isCustomColor,
  NamedColor,
  parseRichText,
  Run,
  Size,
  splitLinks,
} from '../../utils/richText';

/** 편집기도 같은 모양을 쓴다 */
export const TEXT_COLOR: Record<NamedColor, string> = {
  red: 'var(--color_01_text)',
  orange: 'var(--text_orange)',
  brown: 'var(--text_brown)',
  green: 'var(--text_green)',
  teal: 'var(--text_teal)',
  blue: 'var(--text_blue)',
  purple: 'var(--text_purple)',
  pink: 'var(--text_pink)',
  gray: 'var(--text_gray)',
};
/** 저장된 색을 그릴 값. 모르는 값은 그리지 않는다 */
export const colorCss = (color?: Color) =>
  color && (isCustomColor(color) ? color : TEXT_COLOR[color as NamedColor]);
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
  color: colorCss(color),
  fontSize: size && TEXT_SIZE[size],
});

const Runs = ({ runs, compact }: { runs: Run[]; compact?: boolean }) =>
  runs.map((run, i) => (
    <span key={i} style={runStyle(compact ? { ...run, size: undefined } : run)}>
      {(run.url ? [{ text: run.text, link: true }] : splitLinks(run.text)).map(
        ({ text, link }, k) =>
          link && !compact ? (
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

interface RichTextProps {
  value: string;
  /** 글자 크기를 하나로 하고 링크를 걸지 않는다. 버튼 안(먹구 말풍선)에 쓴다 */
  compact?: boolean;
  /** 빈 줄을 건너뛴다. 접은 먹구 말풍선에 쓴다 */
  skipBlank?: boolean;
}

/** 줄바꿈을 지키는 상자(white-space: pre-wrap) 안에 쓴다 */
const RichText = ({ value, compact, skipBlank }: RichTextProps) => {
  const lines = parseRichText(value).filter(
    ({ runs }) => !skipBlank || runs.some(({ text }) => text.trim()),
  );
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
              <Runs runs={runs} compact={compact} />
            </li>
          ))}
        </List>
      ) : (
        <div key={from}>
          {group.map(({ runs }, k) => (
            <Fragment key={k}>
              <Runs runs={runs} compact={compact} />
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
