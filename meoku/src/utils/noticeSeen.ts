import { formatDate } from './dateUtils';

// 새 공지 점 (BR-NOTICE-0008): 그 브라우저에 식당별로 마지막으로 본 가장 큰 공지 번호를 기억한다
export const seenKey = (addressCode: string) => `noticeSeen:${addressCode}`;
const keyOf = seenKey;

const NEW_DAYS = 3;

/** NEW 꼬리표: 올린 날부터 3일 동안(올린 날 포함). 봤는지와 상관없다. createdDate 는 'YYYY-MM-DD' */
export const isNewNotice = (createdDate: string, today = new Date()) => {
  const oldest = new Date(today);
  oldest.setDate(oldest.getDate() - (NEW_DAYS - 1));
  return createdDate >= formatDate(oldest);
};

/** 처음 온 사람은 0. 저장소를 못 쓰는 환경에서도 터지지 않는다 */
export const readSeen = (addressCode: string): number => {
  try {
    return Number(localStorage.getItem(keyOf(addressCode))) || 0;
  } catch {
    return 0;
  }
};

/** 더 큰 번호만 남긴다. 최신 글이 지워져도 줄지 않는다 */
export const writeSeen = (addressCode: string, noticeId: number) => {
  try {
    if (noticeId > readSeen(addressCode))
      localStorage.setItem(keyOf(addressCode), String(noticeId));
  } catch {
    // 기억하지 못하면 다음에 점이 다시 켜질 뿐이다
  }
};
