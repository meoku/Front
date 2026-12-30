// 글자 서식의 저장 모양. HTML 이 아니라 글 사이에 키보드로 칠 수 없는 문자를 넣는다. 서버의 NoticeText 와 같아야 한다
// 굵게, 밑줄, 색, 크기는 켜고 끄는 자리에 넣고 줄마다 꺼진 채로 시작한다. 다른 색(크기)을 켜면 앞의 것은 꺼진다
// 링크는 LINK 주소 LINK_TEXT 글자 LINK_END. 목록은 줄 앞에 "- " 나 NUMBER
/** 정해 둔 색 */
export type NamedColor =
  | 'red'
  | 'orange'
  | 'brown'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'gray';
/** 직접 고른 색은 #rrggbb */
export type Color = NamedColor | `#${string}`;
export type Size = 'large' | 'huge';
const BOLD = '\uFDD0';
const UNDERLINE = '\uFDD2';
const COLORS: Record<NamedColor, string> = {
  red: '\uFDD1',
  purple: '\uFDD3',
  green: '\uFDD4',
  orange: '\uFDDB',
  brown: '\uFDDC',
  teal: '\uFDDD',
  blue: '\uFDDE',
  pink: '\uFDDF',
  gray: '\uFDE0',
};
const SIZES: Record<Size, string> = { large: '\uFDD5', huge: '\uFDD6' };
// 직접 고른 색: CUSTOM 뒤에 색을 8진수 여덟 자리로. 숫자도 칠 수 없는 문자라 옛 화면에 글자로 보이지 않는다
const CUSTOM = '\uFDE1';
const ZERO = 0xfde2;
const LINK = '\uFDD7';
const LINK_TEXT = '\uFDD8';
const LINK_END = '\uFDD9';
const NUMBER = '\uFDDA';

export const MAX_LINK_URL = 500;
export const MAX_LINKS = 10;

export interface Run {
  text: string;
  bold?: boolean;
  underline?: boolean;
  color?: Color;
  size?: Size;
  url?: string;
}
export type ListKind = 'bullet' | 'number';
export interface Line {
  list?: ListKind;
  runs: Run[];
}

/** 누르면 스크립트가 도는 주소를 막는다 */
export const isLinkUrl = (url: string) =>
  url.length <= MAX_LINK_URL && /^https?:\/\/[^\s/?#\uFDD0-\uFDEF][^\s\uFDD0-\uFDEF]*$/i.test(url);

export const isCustomColor = (color: string): color is `#${string}` => /^#[0-9a-f]{6}$/.test(color);

export const isColor = (value: unknown): value is Color =>
  typeof value === 'string' && (isCustomColor(value) || Object.keys(COLORS).includes(value));

const colorMark = (color: Color) =>
  isCustomColor(color)
    ? CUSTOM +
      parseInt(color.slice(1), 16)
        .toString(8)
        .padStart(8, '0')
        .replace(/./g, (digit) => String.fromCharCode(ZERO + Number(digit)))
    : COLORS[color as NamedColor];

const customColor = (mark: string): Color => {
  const digits = [...mark.slice(1)].map((digit) => digit.charCodeAt(0) - ZERO).join('');
  return `#${parseInt(digits, 8).toString(16).padStart(6, '0')}`;
};

const toggled = <T extends string>(marks: Record<T, string>, mark: string, now?: string) => {
  const picked = (Object.keys(marks) as T[]).find((key) => marks[key] === mark);
  return picked === now ? undefined : picked;
};

export const parseRichText = (value: string): Line[] =>
  value.split('\n').map((line) => {
    // 글을 다듬으면 끝의 빈 항목은 "-" 만 남는다
    const list = /^-( |$)/.test(line) ? 'bullet' : line[0] === NUMBER ? 'number' : undefined;
    const body = list ? line.slice(list === 'bullet' ? 2 : 1) : line;
    const runs: Run[] = [];
    let now: Omit<Run, 'text'> = {};
    for (const part of body.split(
      /(\uFDD7[^\uFDD0-\uFDEF]*\uFDD8|\uFDE1[\uFDE2-\uFDE9]{8}|[\uFDD0-\uFDEF])/,
    )) {
      if (part === BOLD) now = { ...now, bold: !now.bold };
      else if (part === UNDERLINE) now = { ...now, underline: !now.underline };
      else if (Object.values(COLORS).includes(part))
        now = { ...now, color: toggled(COLORS, part, now.color) };
      else if (part.length > 1 && part[0] === CUSTOM) {
        const color = customColor(part);
        now = { ...now, color: color === now.color ? undefined : color };
      } else if (Object.values(SIZES).includes(part))
        now = { ...now, size: toggled(SIZES, part, now.size) };
      else if (part.length > 1 && part[0] === LINK) {
        const url = part.slice(1, -1);
        now = { ...now, url: isLinkUrl(url) ? url : undefined };
      } else if (part === LINK_END) now = { ...now, url: undefined };
      else if (part && !/^[\uFDD0-\uFDEF]$/.test(part)) runs.push({ ...now, text: part });
    }
    return { list, runs };
  });

const formatRuns = (runs: Run[]) => {
  let value = '';
  let last: Run = { text: '' };
  for (const run of [...runs, { text: '' } as Run]) {
    const linkChanged = run.url !== last.url;
    if (linkChanged && last.url) value += LINK_END;
    if (!run.bold !== !last.bold) value += BOLD;
    if (!run.underline !== !last.underline) value += UNDERLINE;
    // 끌 때는 켤 때의 표시를 한 번 더 넣는다. 색은 끄고 켠다. 새 색을 모르는 옛 화면에서 앞의 색이 번지지 않는다
    if (run.color !== last.color)
      value += (last.color ? colorMark(last.color) : '') + (run.color ? colorMark(run.color) : '');
    if (run.size !== last.size) value += SIZES[(run.size ?? last.size)!];
    if (linkChanged && run.url) value += LINK + run.url + LINK_TEXT;
    value += run.text;
    last = run;
  }
  return value;
};

export const formatRichText = (lines: Line[]) =>
  lines
    .map(({ list, runs }) => {
      const prefix = list === 'bullet' ? '- ' : list === 'number' ? NUMBER : '';
      const texts = runs.map((run) => ({ ...run, text: run.text.replace(/[\uFDD0-\uFDEF]/g, '') }));
      return prefix + formatRuns(texts.filter(({ text }) => text));
    })
    .join('\n');

/** 보이는 글자만. 글자 수를 셀 때 쓴다 */
export const plainText = (value: string) =>
  parseRichText(value)
    .map(({ runs }) => runs.map(({ text }) => text).join(''))
    .join('\n');

// 뒤에 붙은 한글 조사와 문장 부호는 주소가 아니다. 한글이 든 주소는 한글 앞까지만 링크가 된다
const AUTO_LINK = /https?:\/\/[!-~]*[A-Za-z0-9/#&_=%+-]/g;

/** 주소는 link 가 true 인 조각으로 나눈다 */
export const splitLinks = (text: string) => {
  const parts: { text: string; link: boolean }[] = [];
  let from = 0;
  for (const { 0: url, index } of text.matchAll(AUTO_LINK)) {
    if (index! > from) parts.push({ text: text.slice(from, index), link: false });
    parts.push({ text: url, link: true });
    from = index! + url.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), link: false });
  return parts;
};
