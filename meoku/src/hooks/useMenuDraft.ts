// 메뉴 등록의 임시 저장을 쓰고, 다시 열 때 이어서 적을지 묻는다 (REQ-0016, BR-MENU-0030)
import { useEffect, useRef, useState } from 'react';
import { getLoginMark } from '../api/session';
import {
  draftKeyOf,
  DraftPlace,
  FoundDraft,
  latestDraft,
  MenuDraft,
  OPEN_KEY,
  parseDraftKey,
  readDraft,
  removeDraft,
  removeExpiredDrafts,
  writeDraft,
} from '../utils/menuDraft';
import { removeOldPhotos, removePhoto } from '../utils/photoStore';

type DraftContent = Omit<MenuDraft, 'savedAt'>;

/** 보던 날과 코너. 코너를 모르면 그날까지만 */
export interface MenuPlace {
  menuDate: string;
  cornerIndex: number | null;
}

interface OpenPlace extends DraftPlace {
  place: MenuPlace | null;
}

/** 같은 창에서 새로고침했거나 카메라에서 돌아왔으면 보던 자리. 아니면 null */
export const readOpenPlace = (userId: string, restaurantId: number): OpenPlace | null => {
  try {
    const open: OpenPlace | null = JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? 'null');
    return open?.userId === userId && open.restaurantId === restaurantId ? open : null;
  } catch {
    return null;
  }
};

const writeOpenPlace = (open: OpenPlace | null) => {
  try {
    if (open) sessionStorage.setItem(OPEN_KEY, JSON.stringify(open));
    else sessionStorage.removeItem(OPEN_KEY);
  } catch {
    // 저장이 막혀 있으면 새로고침한 뒤 묻는다
  }
};

const contentKey = ({ templateId, meals, days }: DraftContent) =>
  JSON.stringify({ templateId, meals, days });

/** 못 올린 사진의 파일을 지운다. 다른 탭의 임시 저장이 쓰고 있으면 둔다 */
export const dropPhoto = (id: string) => {
  try {
    const used = Object.keys(localStorage).some(
      (key) => parseDraftKey(key) && localStorage.getItem(key)?.includes(id),
    );
    if (used) return;
  } catch {
    // 저장이 막혀 있으면 다른 탭의 임시 저장도 없다
  }
  removePhoto(id);
};

/** 저장소에 있는 것이 key 의 내용일 때만 지운다. 다르면 같은 주를 연 다른 탭이 쓴 것이다 */
const dropDraft = (place: DraftPlace, key: string) => {
  const stored = readDraft(place);
  if (stored && contentKey(stored) === key) removeDraft(place).forEach(dropPhoto);
};

interface MenuDraftOptions {
  userId: string;
  restaurantId: number;
  /** 열려 있는 주의 월요일 */
  monday: string;
  /** 화면을 열 때의 readOpenPlace */
  open: OpenPlace | null;
  /** 지금 적은 내용. 식단을 아직 깔지 않았으면 null */
  content: DraftContent | null;
}

export const useMenuDraft = ({ userId, restaurantId, monday, open, content }: MenuDraftOptions) => {
  const find = (week: string): FoundDraft | null => {
    const at = { userId, restaurantId, monday: week };
    const draft = readDraft(at);
    return draft && { ...at, draft };
  };

  const [mark] = useState(getLoginMark);
  // asking: 이어서 적을지 묻는 중, resuming: 이어서 적기로 했고 그 주의 식단을 기다리는 중.
  // 둘 중 하나라도 있으면 아직 화면에 없는 내용이라 임시 저장을 쓰지도 지우지도 않는다
  const [{ asking, resuming }, setFound] = useState<{
    asking: FoundDraft | null;
    resuming: FoundDraft | null;
  }>(() => {
    removeExpiredDrafts().forEach(dropPhoto);
    removeOldPhotos();
    return open
      ? { asking: null, resuming: find(open.monday) }
      : { asking: latestDraft(userId, restaurantId), resuming: null };
  });
  const [savedAt, setSavedAt] = useState(resuming?.draft.savedAt ?? null);
  const [place, setPlace] = useState(open?.place ?? null);
  // 이 화면이 마지막으로 쓰거나 이어받은 내용. 저장소의 것이 이와 다르면 다른 탭이 쓴 것이다
  const written = useRef(resuming && contentKey(resuming.draft));
  // 등록을 마쳤지만 아직 새로 읽지 못한 내용. 다시 저장하지 않는다
  const registered = useRef<string | null>(null);

  const latest = useRef({ monday, content });
  latest.current = { monday, content: asking || resuming ? null : content };

  const flush = () => {
    const now = latest.current;
    // 로그아웃하거나 다른 계정으로 바뀐 뒤 되살아나지 않게 한다
    if (!now.content || getLoginMark() !== mark) return;
    const at = { userId, restaurantId, monday: now.monday };
    if (now.content.days.length === 0) {
      registered.current = null;
      if (written.current === null) return;
      dropDraft(at, written.current);
      written.current = null;
      setSavedAt(null);
      return;
    }
    const key = contentKey(now.content);
    if (key === registered.current) return;
    registered.current = null; // 한 번 달라졌으면 끝. 나중에 같은 내용을 다시 적어도 저장한다
    const stored = readDraft(at);
    if (stored && key === written.current && contentKey(stored) === key) {
      setSavedAt(stored.savedAt);
      return;
    }
    const time = writeDraft(at, now.content);
    if (time !== null) written.current = key;
    setSavedAt(time);
  };

  // 쉬지 않고 적어도 500ms마다 저장되게, 기다리는 중이면 새로 세지 않는다
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const key = latest.current.content && contentKey(latest.current.content);
  useEffect(() => {
    if (key === null || timer.current !== undefined) return;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      flush();
    }, 500);
  }, [key]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    // 다른 탭이 같은 주의 임시 저장을 덮거나 지우면 이 탭의 것은 남아 있지 않다. 탭이 가려질 때 다시 쓴다
    const onStorage = (e: StorageEvent) => {
      const at = { userId, restaurantId, monday: latest.current.monday };
      if (e.key !== null && e.key !== draftKeyOf(at)) return;
      const stored = readDraft(at);
      const mine = stored && contentKey(stored) === written.current;
      setSavedAt(mine ? stored.savedAt : null);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('storage', onStorage);
      clearTimeout(timer.current);
      timer.current = undefined;
      flush();
      // 앱 안에서 다른 화면으로 나갔다 돌아오면 묻는다. 새로고침은 여기를 지나지 않는다
      writeOpenPlace(null);
    };
  }, []);

  useEffect(() => {
    writeOpenPlace(asking ? null : { userId, restaurantId, monday, place });
  }, [asking, monday, place]);

  return {
    asking,
    resuming,
    /** 임시 저장한 때. 적은 것이 없거나 저장이 막혔으면 null */
    savedAt,
    place,
    rememberPlace: (menuDate: string, cornerIndex: number | null) =>
      setPlace((prev) =>
        prev?.menuDate === menuDate && prev.cornerIndex === cornerIndex
          ? prev
          : { menuDate, cornerIndex },
      ),
    /** 다른 주를 열 때. 보던 주를 저장하고, 열 주에 남은 것이 있으면 묻는다 */
    openWeek: (week: string) => {
      flush();
      written.current = null;
      setSavedAt(null);
      setPlace(null);
      setFound({ asking: find(week), resuming: null });
    },
    resume: (found: FoundDraft) => {
      written.current = contentKey(found.draft);
      setSavedAt(found.draft.savedAt);
      setFound({ asking: null, resuming: found });
    },
    /** 되살린 내용을 화면에 깔았다 */
    resumed: () => setFound({ asking: null, resuming: null }),
    /** 등록한 날을 임시 저장에서 뺀다. 새로 읽지 못해도 자기가 등록한 것을 충돌로 알리지 않게 한다 */
    markRegistered: (dates: string[]) => {
      const now = latest.current.content;
      if (!now || getLoginMark() !== mark) return;
      const at = { userId, restaurantId, monday };
      const rest = { ...now, days: now.days.filter(({ menuDate }) => !dates.includes(menuDate)) };
      registered.current = contentKey(now);
      if (rest.days.length === 0) {
        if (written.current !== null) dropDraft(at, written.current);
        written.current = null;
        setSavedAt(null);
        return;
      }
      const time = writeDraft(at, rest);
      if (time !== null) written.current = contentKey(rest);
      setSavedAt(time);
    },
    /** 다른 주의 것을 버렸으면, 열려 있는 주에 남은 것을 이어서 묻는다 */
    discard: (found: FoundDraft) => {
      dropDraft(found, contentKey(found.draft));
      setFound({ asking: found.monday === monday ? null : find(monday), resuming: null });
    },
  };
};
