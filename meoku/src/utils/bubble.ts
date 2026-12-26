// 먹구 말풍선 문구 (BR-NOTICE-0011): 한 줄 14자, 2줄. 서버(NoticeService)와 DB 칸(29자)의 제한과 같아야 한다
import { PublicNotice } from '../api/publicApi';
import { isEnded, seoulToday } from './noticeEnd';

export const BUBBLE_LINE = 14;
const BUBBLE_LINES = 2;
/** 말풍선의 글 자리. 글꼴이 없어 맑은 고딕으로 보여도 한글 14자(196)가 들어간다 */
export const BUBBLE_TEXT_WIDTH = 200;

/** 화면에 보일 폭을 잰다. 글자 수가 맞아도 넓은 그림 글자만 늘어놓으면 넘칠 수 있다 */
const measure = (() => {
  let context: CanvasRenderingContext2D | null = null;
  return (line: string) => {
    context ??= document.createElement('canvas').getContext('2d');
    if (!context) return 0;
    context.font = `500 14px ${getComputedStyle(document.body).fontFamily}`;
    return context.measureText(line).width;
  };
})();

type Measure = (line: string) => number;
const fits = (line: string, width: Measure) =>
  line.length <= BUBBLE_LINE && width(line) <= BUBBLE_TEXT_WIDTH;

/** 첫 줄이 넘치면 뒤를 둘째 줄로 넘긴다. 낱말이 잘리지 않게 띄어쓰기에서 먼저 나눠 본다. 안 들어가면 null */
const wrap = (text: string, width: Measure): string | null => {
  const lines = text.split('\n');
  if (lines.length > BUBBLE_LINES) return null;
  const [first, second = ''] = lines;
  if (fits(first, width)) return fits(second, width) ? text : null;
  const chars = [...first];
  let end = chars.length;
  while (!fits(chars.slice(0, end).join(''), width)) end -= 1;
  const cut = chars.slice(0, end).join('').length;
  const space = first.lastIndexOf(' ', cut);
  const splits = [
    ...(space > 0 ? [[first.slice(0, space), first.slice(space + 1)]] : []),
    [first.slice(0, cut), first.slice(cut)],
  ];
  for (const [head, rest] of splits) {
    if (fits(rest + second, width)) return `${head}\n${rest}${second}`;
  }
  return null;
};

/** 줄바꿈 하나로 맞추고, 보이지 않는 제어 글자는 띄어쓰기로 바꾼다 */
const clean = (text: string) =>
  text.replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[^\P{Cc}\n]/gu, ' ');

export interface BubbleInput {
  text: string;
  /** 커서 자리 */
  caret: number;
  /** 다 들어가지 못한 글이 있다 */
  cut: boolean;
}

/** 방금 넣은 글(prev → next)을 들어가는 만큼만 남긴다. 이미 있던 글은 지우지 않는다 */
export const fitBubble = (
  prev: string,
  raw: string,
  rawCaret: number,
  width: Measure = measure,
): BubbleInput => {
  const next = clean(raw);
  const caret = clean(raw.slice(0, rawCaret)).length;
  // 커서 뒤는 있던 글이다. 앞에서부터 같은 데까지를 빼면 넣은 글이 남는다
  const tail = prev.endsWith(next.slice(caret)) ? next.slice(caret) : '';
  const body = next.slice(0, next.length - tail.length);
  const kept = prev.slice(0, prev.length - tail.length);
  let start = 0;
  while (start < body.length && start < kept.length && body[start] === kept[start]) start += 1;
  // 앞 절반이 같은 이모지로 바꿀 때 반으로 쪼개지 않는다
  if (/[\ud800-\udbff]/.test(body[start - 1] ?? '')) start -= 1;
  const head = body.slice(0, start);
  const inserted = [...body.slice(start)];
  // 두 줄(29자)보다 긴 뒤쪽은 어차피 들어가지 않는다
  for (let n = Math.min(inserted.length, BUBBLE_LINE * BUBBLE_LINES + 1); n >= 0; n -= 1) {
    const added = head + inserted.slice(0, n).join('');
    const text = wrap(added + tail, width);
    if (text === null) continue;
    // 줄을 넘기며 자리가 바뀌어도 커서는 넣은 글 바로 뒤에 둔다
    return {
      text,
      caret: tail ? text.length - tail.length : text.length,
      cut: n < inserted.length,
    };
  }
  return { text: prev, caret: Math.min(caret, prev.length), cut: true };
};

/** 제목이 말풍선에 다 들어가면 그 글, 아니면 빈 글 */
export const bubbleOfTitle = (title: string) => {
  const { text, cut } = fitBubble('', title, title.length);
  return cut ? '' : text;
};

type Bubble = Pick<PublicNotice, 'noticeId' | 'bubbleText' | 'endDate'>;
// 닫은 말풍선은 그 브라우저에서 다시 뜨지 않는다. 문구가 바뀌었거나 끝난 공지를 다시 올리면 뜬다 (BR-NOTICE-0013)
const closedKey = (noticeId: number) => `noticeBubbleClosed:${noticeId}`;

export const isBubbleClosed = ({ noticeId, bubbleText }: Bubble) => {
  try {
    const closed = JSON.parse(localStorage.getItem(closedKey(noticeId)) ?? 'null');
    return closed?.bubbleText === bubbleText && !isEnded(closed.endDate, seoulToday());
  } catch {
    return false;
  }
};

export const rememberBubbleClosed = ({ noticeId, bubbleText, endDate }: Bubble) => {
  try {
    localStorage.setItem(closedKey(noticeId), JSON.stringify({ bubbleText, endDate }));
  } catch {
    // 기억하지 못하면 다음에 다시 뜰 뿐이다
  }
};
