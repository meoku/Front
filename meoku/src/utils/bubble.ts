// 먹구 말풍선 (BR-NOTICE-0011): 공지의 제목과 내용이 그대로 나온다. 읽기 좋은 길이의 공지만 켤 수 있다
import { PublicNotice } from '../api/publicApi';
import { isEnded, seoulToday } from './noticeEnd';
import { plainText } from './richText';

export const BUBBLE_MAX = 80;
export const BUBBLE_LINES = 5;
/** 말풍선의 글 자리 */
export const BUBBLE_TEXT_WIDTH = 200;
/** 서버의 말풍선 칸에 켰다는 표시로 넣는 말. 예전 화면과, 내용이 길어 못 보일 때는 이 말이 나온다 */
export const BUBBLE_ON = '새 공지가 있어요';

/** 말풍선으로 알리기에 길면 안내 문장 */
export const bubbleProblem = (content: string) => {
  const text = plainText(content).trim();
  if (text.length > BUBBLE_MAX) return `말풍선으로 알리려면 ${BUBBLE_MAX}자까지 쓸 수 있어요.`;
  if (text.split('\n').length > BUBBLE_LINES)
    return `말풍선으로 알리려면 ${BUBBLE_LINES}줄까지 쓸 수 있어요.`;
  return undefined;
};

type Bubble = Pick<PublicNotice, 'noticeId' | 'title' | 'content' | 'bubbleText' | 'endDate'>;
// 닫은 말풍선은 그 브라우저에서 다시 뜨지 않는다. 보이는 글이 바뀌었거나 끝난 공지를 다시 올리면 뜬다 (BR-NOTICE-0013)
const closedKey = (noticeId: number) => `noticeBubbleClosed:${noticeId}`;

/** 이용자가 보는 글. 내용이 긴 예전 말풍선은 그때 적은 두 줄이다 */
const shownText = ({ title, content, bubbleText }: Bubble) =>
  bubbleProblem(content) ? bubbleText : `${title}\n${content}`;

export const isSameBubble = (a: Bubble, b: Bubble) =>
  a.noticeId === b.noticeId && shownText(a) === shownText(b);

export const isBubbleClosed = (bubble: Bubble) => {
  try {
    const closed = JSON.parse(localStorage.getItem(closedKey(bubble.noticeId)) ?? 'null');
    // bubbleText 는 두 줄만 보이던 때에 닫은 기록
    const text = closed?.text ?? closed?.bubbleText;
    return text === shownText(bubble) && !isEnded(closed.endDate, seoulToday());
  } catch {
    return false;
  }
};

export const rememberBubbleClosed = (bubble: Bubble) => {
  try {
    localStorage.setItem(
      closedKey(bubble.noticeId),
      JSON.stringify({ text: shownText(bubble), endDate: bubble.endDate }),
    );
  } catch {
    // 기억하지 못하면 다음에 다시 뜰 뿐이다
  }
};
