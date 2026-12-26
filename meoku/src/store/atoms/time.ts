import { atom } from 'recoil';
import { formatDate } from '../../utils/dateUtils';

// 소셜 로그인은 다른 사이트에 다녀와 화면이 처음부터 다시 열린다. 떠날 때 적어 둔 주와 요일을 한 번만 되살린다 (R-0158)
const KEY = 'shownDay';
const today = () => formatDate(new Date());

const takeSaved = (): { date: string; iso: string | null } | null => {
  const text = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  try {
    const value = JSON.parse(text ?? 'null');
    return value?.savedOn === today() && !Number.isNaN(Date.parse(value.date)) ? value : null;
  } catch {
    return null;
  }
};
const saved = takeSaved();

const shown = { date: saved ? new Date(saved.date) : new Date(), iso: saved?.iso ?? null };

/** 로그인하러 떠나기 전에 부른다 */
export const rememberShownDay = () =>
  sessionStorage.setItem(KEY, JSON.stringify({ ...shown, savedOn: today() }));

/** 보고 있는 주 */
const timeState = atom<Date>({
  key: 'timeState',
  default: shown.date,
  effects: [
    ({ onSet }) =>
      onSet((date) => {
        shown.date = date;
      }),
  ],
});

/** 모바일에서 고른 날(날짜). null 이면 기본 규칙: 오늘 → 그 주 다음 운영일 → 마지막 운영일 */
export const selectedDayState = atom<string | null>({
  key: 'selectedDayState',
  default: shown.iso,
  effects: [
    ({ onSet }) =>
      onSet((iso) => {
        shown.iso = iso;
      }),
  ],
});

export default timeState;
