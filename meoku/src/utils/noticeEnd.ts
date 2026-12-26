// 공지 종료일 (BR-NOTICE-0012): 그날 밤 12시(한국 시간)까지 보인다. 날짜는 모두 'YYYY-MM-DD', 빈 글이면 계속 게시
import { dotDate } from './briefing';

/** PC의 시간대와 상관없이 한국의 오늘. 서버도 한국 날짜로 정한다 */
export const seoulToday = (now = new Date()) =>
  new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);

export const isEnded = (endDate: string | undefined, today: string) =>
  Boolean(endDate) && (endDate as string) < today;

/** 달과 날이 넘치면 다음 달로 넘어간다 (Date.UTC 와 같다) */
export const ymd = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

export const partsOf = (date: string) => date.split('-').map(Number) as [number, number, number];

export const addDays = (date: string, days: number) => {
  const [y, m, d] = partsOf(date);
  return ymd(y, m, d + days);
};

/** 한 달 뒤의 전날. 없는 날(2월 31일)이면 그달의 마지막 날 */
export const addMonth = (date: string) => {
  const [y, m, d] = partsOf(date);
  const lastDay = partsOf(ymd(y, m + 2, 0))[2];
  return d > lastDay ? ymd(y, m + 1, lastDay) : ymd(y, m + 1, d - 1);
};

/** 고를 수 있는 마지막 날: 오늘을 포함해 1년. 2월 29일이면 2월 27일이다 (서버의 plusYears 와 같다) */
export const lastEndDate = (today: string) => {
  const [y, m, d] = partsOf(today);
  return m === 2 && d === 29 ? `${y + 1}-02-27` : ymd(y + 1, m, d - 1);
};

/** 올해가 아니면 연도를 붙인다 */
export const endLabel = (endDate: string, today: string) => {
  if (!endDate) return '계속 게시';
  const [y, m, d] = partsOf(endDate);
  const day = y === partsOf(today)[0] ? `${m}월 ${d}일` : dotDate(endDate);
  return `${day}${isEnded(endDate, today) ? '에 끝남' : '까지'}`;
};
