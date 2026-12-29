// 메뉴 등록의 임시 저장 (REQ-0016, BR-MENU-0030). 이 기기에 계정, 식당, 주마다 따로 둔다.
// 저장이 막힌 브라우저에서는 오류 없이 빈손으로 끝난다
import type { adminMenu } from '../type/type';
import { formatDate, getWeekOfMonth } from './dateUtils';
import { PENDING_PHOTO } from './menuWeek';

const PREFIX = 'menuDraft:';
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

/** sessionStorage 의 키. 있으면 같은 창에서 새로고침한 것이라 묻지 않고 이어서 적는다 */
export const OPEN_KEY = 'menuDraft:open';

export interface DraftPlace {
  userId: string;
  restaurantId: number;
  /** 그 주의 월요일 'YYYY-MM-DD' */
  monday: string;
}

export interface MenuDraft {
  /** 저장한 때 (Date.now) */
  savedAt: number;
  templateId: number;
  /** 식사 이름 차례 */
  meals: string[];
  /** 바뀐 날만. fromInputDay 모양이고 그날을 연 때의 version 이 들어 있다 */
  days: adminMenu[];
}

export interface FoundDraft extends DraftPlace {
  draft: MenuDraft;
}

export const draftKeyOf = ({ userId, restaurantId, monday }: DraftPlace) =>
  `${PREFIX}${userId}:${restaurantId}:${monday}`;

/** 임시 저장의 키가 아니면 null. 식당 번호와 날짜를 뒤에서부터 떼므로 아이디에 ':' 이 있어도 된다 */
export const parseDraftKey = (key: string): DraftPlace | null => {
  const match = /^menuDraft:(.+):(\d+):(\d{4}-\d{2}-\d{2})$/.exec(key);
  return match && { userId: match[1], restaurantId: Number(match[2]), monday: match[3] };
};

/** 깨진 값이면 null */
export const parseDraft = (raw: string | null): MenuDraft | null => {
  try {
    const draft = JSON.parse(raw ?? 'null');
    const valid =
      Number.isFinite(draft?.savedAt) && Array.isArray(draft.meals) && Array.isArray(draft.days);
    return valid ? draft : null;
  } catch {
    return null;
  }
};

export const isExpired = (savedAt: number, now: number) => now - savedAt >= KEEP_MS;

/** 아직 못 올린 사진의 'pending:…' 값. photoStore 의 id 와 같다 */
export const pendingPhotosOf = (days: adminMenu[]): string[] =>
  days.flatMap(({ menuDetailsList }) =>
    (menuDetailsList ?? []).flatMap(({ menuDetailsImgUrl }) =>
      menuDetailsImgUrl?.startsWith(PENDING_PHOTO) ? [menuDetailsImgUrl] : [],
    ),
  );

/** '14:20' */
export const savedTimeText = (savedAt: number) => {
  const date = new Date(savedAt);
  return [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
};

/** '10월 1주, 어제 14:20까지 적었어요.' */
export const resumeText = (monday: string, savedAt: number, now: number) => {
  const [y, m, d] = monday.split('-').map(Number);
  const saved = new Date(savedAt);
  const today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const savedDate = formatDate(saved);
  const day =
    savedDate === formatDate(today)
      ? '오늘'
      : savedDate === formatDate(yesterday)
        ? '어제'
        : `${saved.getMonth() + 1}월 ${saved.getDate()}일`;
  return `${getWeekOfMonth(new Date(y, m - 1, d))}, ${day} ${savedTimeText(savedAt)}까지 적었어요.`;
};

const storedPlaces = (): DraftPlace[] => {
  try {
    return Object.keys(localStorage).flatMap((key) => parseDraftKey(key) ?? []);
  } catch {
    return [];
  }
};

/**
 * 저장한 때를 돌려준다. 저장이 막혔거나 자리가 없으면 null.
 * 부르기 전에 연 때의 로그인 표시(getLoginMark)와 같은지 본다. 로그아웃한 뒤 되살아나지 않게
 */
export const writeDraft = (
  place: DraftPlace,
  content: Omit<MenuDraft, 'savedAt'>,
): number | null => {
  const draft: MenuDraft = { savedAt: Date.now(), ...content };
  try {
    localStorage.setItem(draftKeyOf(place), JSON.stringify(draft));
    return draft.savedAt;
  } catch {
    return null;
  }
};

export const readDraft = (place: DraftPlace): MenuDraft | null => {
  try {
    return parseDraft(localStorage.getItem(draftKeyOf(place)));
  } catch {
    return null;
  }
};

/** 그 주의 것만 지운다. 함께 지울 사진(photoStore 의 id)을 돌려준다 */
export const removeDraft = (place: DraftPlace): string[] => {
  const photos = pendingPhotosOf(readDraft(place)?.days ?? []);
  try {
    localStorage.removeItem(draftKeyOf(place));
  } catch {
    // 저장이 막혀 있으면 지울 것도 없다
  }
  return photos;
};

/** 이 계정이 이 식당에 남긴 것 중 가장 최근 것 */
export const latestDraft = (userId: string, restaurantId: number): FoundDraft | null =>
  storedPlaces()
    .filter((place) => place.userId === userId && place.restaurantId === restaurantId)
    .flatMap((place) => {
      const draft = readDraft(place);
      return draft ? [{ ...place, draft }] : [];
    })
    .sort((a, b) => b.draft.savedAt - a.draft.savedAt)[0] ?? null;

/** 로그아웃 전에 물을지. 식당과 주를 가리지 않고 이 계정의 것이 있는지 본다 */
export const hasDraft = (userId: string) =>
  storedPlaces().some((place) => {
    const draft = place.userId === userId && readDraft(place);
    return !!draft && !isExpired(draft.savedAt, Date.now());
  });

/** 7일이 지났거나 깨진 것을 계정을 가리지 않고 지운다. 함께 지울 사진(photoStore 의 id)을 돌려준다 */
export const removeExpiredDrafts = (now = Date.now()): string[] =>
  storedPlaces().flatMap((place) => {
    const draft = readDraft(place);
    return draft && !isExpired(draft.savedAt, now) ? [] : removeDraft(place);
  });

/** 로그아웃할 때 부른다. 이 기기의 임시 저장과 못 올린 사진을 모두 지운다 */
export const clearMenuDrafts = () => {
  storedPlaces().forEach(removeDraft);
  try {
    sessionStorage.removeItem(OPEN_KEY);
    indexedDB.deleteDatabase('meoku-photo');
  } catch {
    // 저장이 막혀 있으면 지울 것도 없다
  }
};
