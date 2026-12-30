// 공지 글자색을 직접 고를 때: 읽을 수 있는 색인지, 이 기기에서 최근에 쓴 색
import { Color, isColor } from './richText';

const RECENT_KEY = 'noticeRecentColors';
const MAX_RECENT = 10;
/** 흰 바탕과의 대비. 흔한 주황·하늘색은 되고 흰색·노랑처럼 안 보이는 색만 막는다 */
const MIN_CONTRAST = 2;

const luminance = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(color.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** #rrggbb 가 흰 바탕에서 보이는가 */
export const isVisibleColor = (color: string) => 1.05 / (luminance(color) + 0.05) >= MIN_CONTRAST;

export const loadRecentColors = (): Color[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isColor).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
};

export const rememberColor = (color: Color) => {
  try {
    const rest = loadRecentColors().filter((other) => other !== color);
    localStorage.setItem(RECENT_KEY, JSON.stringify([color, ...rest].slice(0, MAX_RECENT)));
  } catch {
    // 기억하지 못하면 최근 색에 안 보일 뿐이다
  }
};
