// 메뉴 등록 한 주의 상태와 저장 (SCR-MENU-0007). PC와 모바일 화면이 같이 쓴다
import { useQuery } from '@tanstack/react-query';
import { SetStateAction, useEffect, useRef, useState } from 'react';
import { useRecoilState } from 'recoil';
import { deleteMenuData, fetchRestaurantMenus, uploadMenuData } from '../api/menuApi';
import { changePending } from '../api/pendingRequests';
import timeState from '../store/atoms/time';
import { RestaurantTemplate } from '../type/restaurant';
import type { adminMenu } from '../type/type';
import { getErrorMessage, getErrorStatus } from '../utils/apiError';
import { getWeekOfMonth } from '../utils/dateUtils';
import { readDraft } from '../utils/menuDraft';
import {
  buildWeek,
  fromInputDay,
  InputWeek,
  InputDay,
  matchMeals,
  templateDay,
  restoreDraft,
  toInputWeek,
  toUploadPayload,
  weekDates,
  weekMealNames,
} from '../utils/menuWeek';
import { objectJosa } from '../utils/josa';
import { cornerOrder, MAX_LINES, removeLine, restoreLine } from '../utils/template';
import { useCornerPhotos } from './useCornerPhotos';
import { MenuPlace, readOpenPlace, useMenuDraft } from './useMenuDraft';

interface MenuInputOptions {
  userId: string;
  restaurantId: number;
  templates: RestaurantTemplate[];
  /** kept: 임시 저장돼 있어 화면을 나가도 남는다 */
  onUnsavedChange: (unsaved: boolean, kept: boolean) => void;
}

interface MenuNotice {
  id: number;
  text: string;
  done?: boolean;
  /** 저절로 사라지지 않는다 */
  persist?: boolean;
  action?: { label: string; run: () => void };
  /** 등록을 막은 코너. 화면이 바로 보여 준다 */
  place?: MenuPlace;
  /** [되돌리기]가 되살릴 줄. 그 코너가 없어지거나 줄이 가득 차면 알림도 사라진다 */
  removedId?: number;
}

type OpenDialog =
  | { kind: 'upload' | 'reload' | 'reset' }
  | { kind: 'week'; date: Date }
  | { kind: 'template'; templateId: number };

/** 열린 확인 창 하나. kind 말고는 AdminDialog 에 그대로 넘긴다 */
interface MenuDialog {
  kind: OpenDialog['kind'];
  title: string;
  description?: string;
  confirmText: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 이어서 적기 창. kind 말고는 ResumeDialog 에 그대로 넘긴다 */
interface ResumeMenuDialog {
  kind: 'resume';
  monday: string;
  savedAt: number;
  onDiscard: () => void;
  onResume: () => void;
}

/** 화면에 깐 식단. 고친 날과 그사이 다른 사람이 고친 날을 여기에 견주어 찾는다 */
interface LaidWeek {
  key: string;
  days: adminMenu[];
  /** 고치던 내용을 남겼는데 서버의 그날은 다른 사람이 바꾼 날 */
  stale: string[];
}

const changedIn = (days: adminMenu[], laid: adminMenu[]) =>
  days.filter((day) => {
    const before = laid.find((d) => d.menuDate === day.menuDate);
    return !before || JSON.stringify(day) !== JSON.stringify(before);
  });

/** 코너를 보이는 차례(식사 차례)로 놓는다. 다시 깔거나 되살려도 보던 코너의 번호가 그대로다 */
const inMealOrder = (week: InputWeek): InputWeek => ({
  ...week,
  days: week.days.map((day) => ({
    ...day,
    corners: week.meals.flatMap(({ id }) =>
      cornerOrder(day.corners, id).map(({ corner }) => corner),
    ),
  })),
});

const toDays = ({ days, meals }: InputWeek) => days.map((day) => fromInputDay(day, meals));

/**
 * 서버의 주에 적던 날(kept)을 덮은 주와, 고쳤는지 견줄 기준(laidDays).
 * 적던 날의 식사 때문에 다른 날에 빈 식사가 생길 수 있어, 그 날들은 깔린 모습 그대로를 기준으로 삼는다
 */
const layOver = (
  base: adminMenu[],
  baseWeek: InputWeek,
  kept: adminMenu[],
  meals: string[],
  templateMeals: string[],
) => {
  const { week, conflicts } = restoreDraft(
    // 등록 안 한 날은 version 이 없다
    base.map((day) => (day.version ? day : matchMeals(day, kept, templateMeals))),
    kept,
    meals,
  );
  const laidWeek = inMealOrder(week);
  const isKept = ({ menuDate }: adminMenu) => kept.some((day) => day.menuDate === menuDate);
  return {
    week: laidWeek,
    laidDays: [
      ...toDays(baseWeek).filter(isKept),
      ...toDays(laidWeek).filter((day) => !isKept(day)),
    ],
    conflicts,
  };
};

const RESET_CONFLICT = '다른 사람이 먼저 고친 날이 있어요. 새로 불러온 뒤 다시 초기화해 주세요.';

/** 'YYYY-MM-DD' 의 그날 0시 */
const toDate = (menuDate: string) => new Date(`${menuDate}T00:00`);

const conflictText = (month: number | string, day: number | string) =>
  `${month}월 ${day}일 식단을 다른 사람이 먼저 고쳤어요. 새로 불러온 뒤 다시 고쳐 주세요.`;
const conflictTextOf = (menuDate: string) =>
  conflictText(Number(menuDate.slice(5, 7)), Number(menuDate.slice(8, 10)));

/** 임시 저장돼 있을 때 화면이나 주를 떠나는 확인 창의 말 */
export const KEPT_TEXT = {
  title: '등록하지 않은 내용이 있어요',
  description: '적은 내용은 이 기기에 7일 동안 저장돼요.',
};

// 다른 주·다른 템플릿으로 갈 때는 화면을 통째로 다시 깔고, 하루를 지웠을 때는 그날만 다시 깐다
type ResetMode = 'all' | { dates: string[] } | null;

export const useMenuInput = ({
  userId,
  restaurantId,
  templates,
  onUnsavedChange,
}: MenuInputOptions) => {
  const [date, setDate] = useRecoilState(timeState);
  // 새로고침했으면 보던 주부터 연다
  const [open] = useState(() => readOpenPlace(userId, restaurantId));
  const [weekDate, setWeekDate] = useState(() => (open ? toDate(open.monday) : date));
  const [templateId, setTemplateId] = useState<number | null>(() =>
    open ? (readDraft(open)?.templateId ?? null) : null,
  );
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [week, setWeek] = useState<InputWeek>({ meals: [], days: [] });
  const [failed, setFailed] = useState(false);
  // 화면의 알림은 늘 하나다. 잠깐 뜨는 알림(toast)이 있으면 그것을, 없으면 충돌 알림(conflict)을 보인다
  const [toast, setToast] = useState<MenuNotice | null>(null);
  // 다른 사람이 먼저 고쳤을 때의 알림. [새로 불러오기]를 누를 때까지 남는다 (audit 74)
  const [conflict, setConflict] = useState<MenuNotice | null>(null);
  const showConflict = (text: string) =>
    setConflict({
      id: Date.now(),
      text,
      persist: true,
      action: { label: '새로 불러오기', run: () => setOpenDialog({ kind: 'reload' }) },
    });
  const canRestore = ({ removedId }: MenuNotice) =>
    !removedId ||
    week.days.some(({ corners }) =>
      corners.some(({ removed, lines }) => removed?.id === removedId && lines.length < MAX_LINES),
    );
  const notice = toast && canRestore(toast) ? toast : conflict;
  // 되돌릴 수 없게 된 알림이 나중에 다시 뜨지 않게 비운다
  useEffect(() => {
    if (toast && !canRestore(toast)) setToast(null);
  }, [week]);
  const resetMode = useRef<ResetMode>('all');
  const [resetTick, setResetTick] = useState(0);

  const dates = weekDates(weekDate);
  const template =
    templates.find((t) => t.templateId === templateId) ??
    templates.find((t) => t.defaultYn === 'Y') ??
    templates[0];

  const saved = useQuery({
    queryKey: ['restaurantMenus', restaurantId, dates[0]],
    queryFn: () => fetchRestaurantMenus(restaurantId, dates[0]),
    // 끊긴 채 다른 주로 가면 기다리지 않고 오류로 끝낸다. 기다리는 동안 앞 주에 적은 것이 사라진다
    networkMode: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // 그 주의 식사 이름: 등록한 날이 있으면 등록된 이름 (audit 81)
  const mealNames = weekMealNames(saved.data ?? [], template.content.meals);
  const base = saved.data ? buildWeek(weekDate, saved.data, template) : null;
  const baseWeek = base ? inMealOrder(toInputWeek(base, mealNames)) : null;
  const baseKey = JSON.stringify(base);
  const [laid, setLaid] = useState<LaidWeek | null>(null);
  const synced = base !== null && laid?.key === baseKey;

  // 날마다 서버 모양으로 바꿔 깔린 내용과 비교한다
  const current = toDays(week);
  const isRegistered = (menuDate: string) =>
    Boolean(saved.data?.some((d) => d.menuDate === menuDate));
  const changed = synced ? changedIn(current, laid.days) : [];
  const changedDates = changed.map(({ menuDate }) => menuDate);
  const unsaved = changedDates.length > 0;
  const registered = (saved.data ?? []).length > 0;
  // 이미 등록한 주면 [수정하기]. 새로 등록할 날을 바꾸면 [등록하기]
  const editing = unsaved ? changedDates.every(isRegistered) : registered;

  // 저장하지 못한 뒤에도 고치면 그 표시를 지운다
  const editWeek = (next: SetStateAction<InputWeek>) => {
    setFailed(false);
    setWeek(next);
  };

  const { photos, reusable, sending, unstored } = useCornerPhotos({
    restaurantId,
    week,
    setWeek: editWeek,
    savedDays: saved.data ?? [],
    notify: (next) => setToast({ id: Date.now(), ...next }),
  });

  const draft = useMenuDraft({
    userId,
    restaurantId,
    monday: dates[0],
    open,
    content: synced
      ? {
          templateId: template.templateId,
          meals: week.meals.map(({ name }) => name),
          days: changed,
        }
      : null,
  });
  const savedAt = unstored ? null : draft.savedAt;
  const kept = savedAt !== null;

  useEffect(() => {
    if (!base || !baseWeek) return;
    const mode = resetMode.current;
    resetMode.current = null;
    // 스스로 다시 까는 날이 아니면 고치던 날은 옛 version 그대로 남긴다. 저장할 때 서버가 막는다 (R-0229)
    const relay = (prev: InputWeek) => {
      const kept =
        mode === 'all' || !laid
          ? []
          : changedIn(toDays(prev), laid.days).filter(
              ({ menuDate }) => !mode?.dates.includes(menuDate),
            );
      if (kept.length === 0) return { week: baseWeek, laidDays: toDays(baseWeek), kept };
      const meals = prev.meals.map(({ name }) => name);
      return { ...layOver(base, baseWeek, kept, meals, template.content.meals), kept };
    };
    const versionIn = (days: adminMenu[] | undefined, menuDate: string) =>
      days?.find((day) => day.menuDate === menuDate)?.version;
    const { laidDays, kept } = relay(week);
    setLaid({
      key: baseKey,
      days: laidDays,
      stale: kept
        .map(({ menuDate }) => menuDate)
        .filter(
          (menuDate) =>
            laid?.stale.includes(menuDate) ||
            versionIn(laid?.days, menuDate) !== versionIn(base, menuDate),
        ),
    });
    setWeek((prev) => relay(prev).week);
  }, [baseKey, resetTick]);

  // 이어서 적기: 그 주의 식단을 새로 받은 뒤 임시 저장한 날을 덮는다
  useEffect(() => {
    if (!draft.resuming || !base || !baseWeek || saved.isFetching) return;
    const { days, meals } = draft.resuming.draft;
    const {
      week: restored,
      laidDays,
      conflicts,
    } = layOver(base, baseWeek, days, meals, template.content.meals);
    setLaid({ key: baseKey, days: laidDays, stale: conflicts });
    setWeek(restored);
    if (conflicts.length > 0) {
      showConflict(conflictTextOf(conflicts[0]));
      // 휴대폰의 코너 적기가 다시 열리면 알림이 그 뒤에 가린다. 충돌한 날의 하루 화면을 보인다
      draft.rememberPlace(conflicts[0], null);
    }
    draft.resumed();
  }, [draft.resuming, baseKey, saved.isFetching]);

  useEffect(() => {
    onUnsavedChange(unsaved, kept);
    return () => onUnsavedChange(false, false);
  }, [unsaved, kept, onUnsavedChange]);

  const resetAll = () => {
    resetMode.current = 'all';
    setResetTick((tick) => tick + 1);
  };

  const moveWeek = (next: Date) => {
    draft.openWeek(weekDates(next)[0]);
    resetAll();
    setTemplateId(null);
    setWeekDate(next);
    setOpenDialog(null);
    setConflict(null);
    setToast((shown) => (shown?.removedId ? null : shown));
    setFailed(false);
  };

  // 새로고침해 보던 주로 열었으면 전역 날짜도 그 주로 맞춘다
  useEffect(() => {
    if (open) setDate(weekDate);
  }, []);

  // 주 이동은 전역 날짜를 바꾼다. 저장 안 한 내용이 있으면 확인한 뒤에 따라간다
  const followedDate = useRef(date);
  useEffect(() => {
    if (date === followedDate.current) return;
    followedDate.current = date;
    if (weekDates(date)[0] === dates[0]) return;
    if (unsaved) setOpenDialog({ kind: 'week', date });
    else moveWeek(date);
  }, [date]);

  const applyTemplate = (id: number) => {
    resetAll();
    setTemplateId(id);
    setOpenDialog(null);
  };

  const changeTemplate = (id: number) => {
    if (unsaved) setOpenDialog({ kind: 'template', templateId: id });
    else applyTemplate(id);
  };

  // 같은 순간 여러 번 눌러도 한 번만 보낸다
  const posting = useRef(false);

  // 고친 날만 그날 내용 전체(version 포함)를 보낸다. 서버가 바뀐 줄만 고친다
  const uploadPayload = () =>
    toUploadPayload(
      current.filter(({ menuDate }) => changedDates.includes(menuDate)),
      (saved.data ?? []).map(({ menuDate }) => menuDate),
    );

  // 무엇이든 바뀌면 누를 수 있다. 빠진 것이 있으면 묻기 전에 어디인지 알려 준다
  const askUpload = () => {
    const { payload, error, menuDate, cornerAt } = uploadPayload();
    const target = menuDate ?? changedDates[0];
    // cornerAt 은 보낼 차례(식사 차례)라 화면의 코너 번호로 바꾼다
    const corners = week.days.find((day) => day.menuDate === target)?.corners ?? [];
    const shown = week.meals.flatMap(({ id }) => cornerOrder(corners, id));
    const cornerIndex = cornerAt === undefined ? null : (shown[cornerAt]?.index ?? null);
    if (error || payload.length === 0) {
      setToast({
        id: Date.now(),
        text: error ?? '메뉴를 한 줄 이상 적어야 등록할 수 있어요.',
        place: target ? { menuDate: target, cornerIndex } : undefined,
      });
      return;
    }
    setOpenDialog({ kind: 'upload' });
  };

  const postMenuData = async () => {
    setOpenDialog(null);
    if (posting.current) return;
    const { payload } = uploadPayload();
    try {
      posting.current = true;
      setIsLoading(true);
      const result = await uploadMenuData(restaurantId, payload);
      // 서버는 다른 사람이 먼저 등록한 빈 날을 저장하지 않고 응답의 저장 목록에서 뺀다
      const savedDates: string[] = (result?.SavedDateList ?? []).map((d: string) => d.slice(0, 10));
      const skipped = payload.find(({ menuDate }) => !savedDates.includes(menuDate));
      setFailed(Boolean(skipped));
      // 보낸 날만 저장된 내용으로 바꾸고, 저장하지 않은 날의 적은 내용과 바꾼 틀은 남긴다
      resetMode.current = { dates: savedDates };
      if (skipped) {
        const [, m, d] = skipped.menuDate.split('-').map(Number);
        showConflict(
          `${m}월 ${d}일 식단은 다른 사람이 먼저 등록했어요. 새로 불러온 뒤 다시 적어 주세요.`,
        );
      } else {
        setConflict(null);
      }
      draft.markRegistered(savedDates);
      reusable.refetch();
      await saved.refetch();
      // 로딩이 걷힐 때 함께 알린다
      if (!skipped) setToast({ id: Date.now(), text: '저장 완료됐습니다', done: true });
    } catch (err) {
      setFailed(true);
      if (getErrorStatus(err) === 409) {
        const found = getErrorMessage(err, '').match(/(\d+)월 (\d+)일/);
        const first = changedDates.find(isRegistered) ?? changedDates[0];
        showConflict(found ? conflictText(found[1], found[2]) : conflictTextOf(first));
      } else {
        setToast({
          id: Date.now(),
          text: getErrorMessage(err, '등록하지 못했어요. 다시 시도해 주세요.'),
        });
      }
    } finally {
      posting.current = false;
      setIsLoading(false);
    }
  };

  const removeDay = async (menuDate: string) => {
    if (!isRegistered(menuDate)) {
      // 등록 안 한 날은 템플릿 빈칸으로 돌린다
      const blank = templateDay(menuDate, template);
      if (!blank) return;
      const others = current.filter((day) => day.menuDate !== menuDate);
      const { week: next } = restoreDraft(
        [matchMeals(blank, others, template.content.meals)],
        others,
        week.meals.map(({ name }) => name),
      );
      setWeek(inMealOrder(next));
      return;
    }
    // 화면에 없는 다른 사람의 내용을 모르고 지우지 않게 한다
    if (laid?.stale.includes(menuDate)) {
      showConflict(conflictTextOf(menuDate));
      return;
    }
    const version = saved.data?.find((d) => d.menuDate === menuDate)?.version;
    try {
      setIsLoading(true);
      await deleteMenuData(restaurantId, menuDate, version);
      resetMode.current = { dates: [menuDate] };
      await saved.refetch();
      setResetTick((tick) => tick + 1);
      setToast({ id: Date.now(), text: '삭제 완료됐습니다', done: true });
    } catch (err) {
      setFailed(true);
      if (getErrorStatus(err) === 409) {
        showConflict(conflictTextOf(menuDate));
      } else {
        setToast({
          id: Date.now(),
          text: getErrorMessage(err, '식단을 삭제하지 못했어요. 다시 시도해 주세요.'),
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 이 주의 등록한 날을 모두 지우고 템플릿 빈칸으로 되돌린다
  const resetWeek = async () => {
    setOpenDialog(null);
    if (posting.current) return;
    if (laid?.stale.some(isRegistered)) {
      showConflict(RESET_CONFLICT);
      return;
    }
    const removed: string[] = [];
    posting.current = true;
    setIsLoading(true);
    changePending(1); // 하루씩 지우는 사이사이에 로딩이 깜빡이지 않게 끝까지 잡아 둔다
    try {
      for (const { menuDate, version } of saved.data ?? []) {
        await deleteMenuData(restaurantId, menuDate, version);
        removed.push(menuDate);
      }
      resetAll();
      if (removed.length > 0) await saved.refetch();
      setConflict(null);
      setFailed(false);
      setToast({ id: Date.now(), text: '초기화 완료됐습니다', done: true });
    } catch (err) {
      // 이미 지운 날만 빈칸으로 바꾸고 나머지 날은 화면에 그대로 둔다
      if (removed.length > 0) {
        resetMode.current = { dates: removed };
        await saved.refetch();
      }
      if (getErrorStatus(err) === 409) {
        showConflict(RESET_CONFLICT);
      } else {
        setToast({
          id: Date.now(),
          text: getErrorMessage(err, '초기화하지 못했어요. 다시 시도해 주세요.'),
        });
      }
    } finally {
      changePending(-1);
      posting.current = false;
      setIsLoading(false);
    }
  };

  const updateDay = (menuDate: string, patch: Partial<InputDay>) =>
    editWeek((prev) => ({
      ...prev,
      days: prev.days.map((day) => (day.menuDate === menuDate ? { ...day, ...patch } : day)),
    }));

  // 늦게 온 결과가 그사이 고친 다른 칸을 덮지 않게 지금 값의 그 코너만 바꾼다
  const updateCorner = (
    menuDate: string,
    cornerIndex: number,
    patch: Partial<InputDay['corners'][number]>,
  ) =>
    editWeek((prev) => ({
      ...prev,
      days: prev.days.map((day) =>
        day.menuDate === menuDate
          ? {
              ...day,
              corners: day.corners.map((corner, i) =>
                i === cornerIndex ? { ...corner, ...patch } : corner,
              ),
            }
          : day,
      ),
    }));

  const undoRemoveLine = (id: number) => {
    setToast(null);
    editWeek((prev) => ({
      ...prev,
      days: prev.days.map((day) => ({
        ...day,
        corners: day.corners.map((corner) =>
          corner.removed?.id === id
            ? { ...corner, ...restoreLine(corner, corner.removed), removed: undefined }
            : corner,
        ),
      })),
    }));
  };

  /** 메뉴 줄의 ×. 적어 둔 메뉴를 지웠으면 [되돌리기]를 띄운다 */
  const removeMenuLine = (menuDate: string, cornerIndex: number, at: number) => {
    const corner = week.days.find((day) => day.menuDate === menuDate)?.corners[cornerIndex];
    if (!corner) return;
    const text = corner.lines[at];
    const name = text.trim();
    if (!name) {
      const { removed } = corner;
      return updateCorner(menuDate, cornerIndex, {
        ...removeLine(corner, at),
        // 앞의 빈 줄이 빠지면 되살릴 자리도 한 칸 앞이다
        removed: removed && at < removed.at ? { ...removed, at: removed.at - 1 } : removed,
      });
    }
    const id = Date.now();
    updateCorner(menuDate, cornerIndex, {
      ...removeLine(corner, at),
      removed: { id, at, text, data: corner.lineData?.[at] },
    });
    setToast({
      id,
      text: `${name}${objectJosa(name)} 삭제했어요`,
      done: true,
      action: { label: '되돌리기', run: () => undoRemoveLine(id) },
      removedId: id,
    });
  };

  const closeDialog = () => setOpenDialog(null);
  const toDialog = (open: OpenDialog): MenuDialog => {
    switch (open.kind) {
      case 'upload':
        return {
          kind: open.kind,
          title: editing ? '수정할까요?' : '등록할까요?',
          description:
            !editing && changedDates.some(isRegistered)
              ? '이미 등록한 날도 고친 대로 바뀌어요.'
              : undefined,
          confirmText: editing ? '수정하기' : '등록하기',
          onCancel: closeDialog,
          onConfirm: postMenuData,
        };
      case 'reset':
        return {
          kind: open.kind,
          title: `${getWeekOfMonth(weekDate)} 식단을 초기화할까요?`,
          description: registered
            ? `등록한 ${saved.data?.length}일치 식단이 지워지고 빈칸으로 돌아가요. 이용자 화면에서도 바로 사라지고, 되돌릴 수 없어요.`
            : '적은 내용이 모두 지워져요.',
          confirmText: '초기화',
          danger: true,
          onCancel: closeDialog,
          onConfirm: resetWeek,
        };
      case 'reload':
        return {
          kind: open.kind,
          title: '새로 불러올까요?',
          description: '이번 주에 적은 내용이 지워지고 저장된 식단으로 바뀌어요.',
          confirmText: '새로 불러오기',
          onCancel: closeDialog,
          onConfirm: async () => {
            setOpenDialog(null);
            setConflict(null);
            setFailed(false);
            resetAll();
            await saved.refetch();
          },
        };
      case 'week':
        return {
          kind: open.kind,
          ...(kept
            ? { ...KEPT_TEXT, confirmText: '나가기' }
            : {
                title: '등록하지 않은 내용이 있어요',
                description: '다른 주로 넘어가면 이번 주에 적은 내용이 사라져요.',
                confirmText: '저장 안 하고 나가기',
              }),
          onCancel: () => {
            setOpenDialog(null);
            setDate(weekDate);
          },
          onConfirm: () => moveWeek(open.date),
        };
      case 'template':
        return {
          kind: open.kind,
          title: '템플릿을 바꿀까요?',
          description: '이번 주에 적은 내용이 지워져요.',
          confirmText: '바꾸기',
          onCancel: closeDialog,
          onConfirm: () => applyTemplate(open.templateId),
        };
    }
  };

  const { asking } = draft;
  const resumeDialog: ResumeMenuDialog | null = asking && {
    kind: 'resume',
    monday: asking.monday,
    savedAt: asking.draft.savedAt,
    onDiscard: () => draft.discard(asking),
    onResume: () => {
      if (asking.monday !== dates[0]) {
        const next = toDate(asking.monday);
        moveWeek(next);
        // 전역 날짜가 먼저 바뀌어도 위의 주 이동을 다시 하지 않게 한다
        followedDate.current = next;
        setDate(next);
      }
      setTemplateId(asking.draft.templateId);
      draft.resume(asking);
    },
  };

  return {
    saved,
    weekDate,
    dates,
    template,
    mealNames,
    week,
    current,
    changedDates,
    isRegistered,
    registered,
    editing,
    unsaved,
    isLoading,
    registering: posting.current && isLoading,
    /** 올리는 중인 사진이 있어 등록할 수 없다 */
    sending,
    // 무엇이든 바뀌면 켜진다. 처음 깔린 그대로면 꺼진다
    canRegister: !isLoading && !sending && (unsaved || failed),
    canReset: !isLoading && (registered || unsaved),
    setWeek: editWeek,
    updateDay,
    updateCorner,
    removeMenuLine,
    askUpload,
    postMenuData,
    removeDay,
    askReset: () => setOpenDialog({ kind: 'reset' }),
    resetWeek,
    changeTemplate,
    movePrev: () => setDate(new Date(weekDate.getTime() - 7 * 86400000)),
    moveNext: () => setDate(new Date(weekDate.getTime() + 7 * 86400000)),
    pickWeek: setDate,
    notice,
    /** 충돌 알림만. 잠깐 뜨는 알림이 notice 를 차지한 동안에도 남아 있다 */
    conflict,
    notify: (text: string) => setToast({ id: Date.now(), text }),
    closeNotice: () => setToast(null),
    /** 이어서 적기 창(resume)은 Admin.tsx 가 PC와 휴대폰에 함께 띄운다 */
    dialog: resumeDialog ?? (openDialog && toDialog(openDialog)),
    photos,
    reusable,
    savedAt,
    place: draft.place,
    rememberPlace: draft.rememberPlace,
  };
};

export type MenuInput = Omit<ReturnType<typeof useMenuInput>, 'dialog'> & {
  dialog: MenuDialog | null;
};
