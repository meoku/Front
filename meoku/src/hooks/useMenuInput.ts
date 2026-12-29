// 메뉴 등록 한 주의 상태와 저장 (SCR-MENU-0007). PC와 모바일 화면이 같이 쓴다
import { useQuery } from '@tanstack/react-query';
import { SetStateAction, useEffect, useRef, useState } from 'react';
import { useRecoilState } from 'recoil';
import { deleteMenuData, fetchRestaurantMenus, uploadMenuData } from '../api/menuApi';
import { changePending } from '../api/pendingRequests';
import timeState from '../store/atoms/time';
import { RestaurantTemplate } from '../type/restaurant';
import { getErrorMessage, getErrorStatus } from '../utils/apiError';
import { getWeekOfMonth } from '../utils/dateUtils';
import {
  buildWeek,
  fromInputDay,
  InputWeek,
  InputDay,
  templateDay,
  toInputWeek,
  toUploadPayload,
  weekDates,
  weekMealNames,
} from '../utils/menuWeek';

interface MenuInputOptions {
  restaurantId: number;
  templates: RestaurantTemplate[];
  onUnsavedChange: (unsaved: boolean) => void;
}

/** 알림의 [그 자리 보기]가 갈 곳. 코너를 모르면 그날까지만 */
interface MenuPlace {
  menuDate: string;
  cornerIndex: number | null;
}

interface MenuNotice {
  id: number;
  text: string;
  done?: boolean;
  /** 저절로 사라지지 않는다 */
  persist?: boolean;
  action?: { label: string; run: () => void };
  place?: MenuPlace;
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
  cancelText?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// 다른 주·다른 템플릿으로 갈 때는 화면을 통째로 다시 깔고, 하루를 지웠을 때는 그날만 다시 깐다
type ResetMode = 'all' | { dates: string[] } | null;

export const useMenuInput = ({ restaurantId, templates, onUnsavedChange }: MenuInputOptions) => {
  const [date, setDate] = useRecoilState(timeState);
  const [weekDate, setWeekDate] = useState(date);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [week, setWeek] = useState<InputWeek>({ meals: [], days: [] });
  const [failed, setFailed] = useState(false);
  // 화면의 알림은 늘 하나다. 잠깐 뜨는 알림(toast)이 있으면 그것을, 없으면 충돌 알림(conflict)을 보인다
  const [toast, setToast] = useState<MenuNotice | null>(null);
  // 다른 사람이 먼저 고쳤을 때의 알림. [새로 불러오기]를 누를 때까지 남는다 (audit 74)
  const [conflict, setConflict] = useState<string | null>(null);
  const notice: MenuNotice | null =
    toast ??
    (conflict
      ? {
          id: 0,
          text: conflict,
          persist: true,
          action: { label: '새로 불러오기', run: () => setOpenDialog({ kind: 'reload' }) },
        }
      : null);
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
    refetchOnWindowFocus: false,
  });

  // 그 주의 식사 이름: 등록한 날이 있으면 등록된 이름 (audit 81)
  const mealNames = weekMealNames(saved.data ?? [], template.content.meals);
  const base = saved.data ? buildWeek(weekDate, saved.data, template) : null;
  const baseWeek = base ? toInputWeek(base, mealNames) : null;
  const baseKey = JSON.stringify(base);
  const [syncedKey, setSyncedKey] = useState<string | null>(null);

  // 날마다 서버 모양으로 바꿔 깔린 내용과 비교한다
  const current = week.days.map((day) => fromInputDay(day, week.meals));
  const original = baseWeek ? baseWeek.days.map((day) => fromInputDay(day, baseWeek.meals)) : [];
  const isRegistered = (menuDate: string) =>
    Boolean(saved.data?.some((d) => d.menuDate === menuDate));
  const changedDates =
    syncedKey === baseKey
      ? current
          .filter((day) => {
            const before = original.find((d) => d.menuDate === day.menuDate);
            return !before || JSON.stringify(day) !== JSON.stringify(before);
          })
          .map(({ menuDate }) => menuDate)
      : [];
  const unsaved = changedDates.length > 0;
  const registered = (saved.data ?? []).length > 0;
  // 이미 등록한 주면 [수정하기]. 새로 등록할 날을 바꾸면 [등록하기]
  const editing = unsaved ? changedDates.every(isRegistered) : registered;

  useEffect(() => {
    if (!base || !baseWeek) return;
    const mode = resetMode.current;
    resetMode.current = null;
    setSyncedKey(baseKey);
    setWeek((prev) => {
      if (mode === 'all' || mode === null || prev.days.length === 0) return baseWeek;
      // 지우거나 저장한 날만 새로 깔고 나머지 날의 고친 내용은 남긴다
      const days = prev.days.map((day) =>
        mode.dates.includes(day.menuDate)
          ? (base.find((d) => d.menuDate === day.menuDate) ?? fromInputDay(day, prev.meals))
          : fromInputDay(day, prev.meals),
      );
      return toInputWeek(days, mealNames);
    });
  }, [baseKey, resetTick]);

  useEffect(() => {
    onUnsavedChange(unsaved);
    return () => onUnsavedChange(false);
  }, [unsaved, onUnsavedChange]);

  const resetAll = () => {
    resetMode.current = 'all';
    setResetTick((tick) => tick + 1);
  };

  const moveWeek = (next: Date) => {
    resetAll();
    setTemplateId(null);
    setWeekDate(next);
    setOpenDialog(null);
    setConflict(null);
    setFailed(false);
  };

  // 주 이동은 전역 날짜를 바꾼다. 저장 안 한 내용이 있으면 확인한 뒤에 따라간다
  useEffect(() => {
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
    const { payload, error, menuDate } = uploadPayload();
    const target = menuDate ?? changedDates[0];
    if (error || payload.length === 0) {
      setToast({
        id: Date.now(),
        text: error ?? '메뉴를 한 줄 이상 적어야 등록할 수 있어요.',
        place: target ? { menuDate: target, cornerIndex: null } : undefined,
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
      if (skipped) {
        const [, m, d] = skipped.menuDate.split('-').map(Number);
        setConflict(`${m}월 ${d}일 식단은 다른 사람이 먼저 등록해서 저장하지 않았어요.`);
      } else {
        setConflict(null);
        // 보낸 날만 저장된 내용으로 바꾸고, 메뉴를 아직 안 적은 날의 바꾼 틀은 남긴다
        resetMode.current = { dates: savedDates };
        setToast({ id: Date.now(), text: '저장 완료됐습니다', done: true });
      }
      await saved.refetch();
    } catch (err) {
      setFailed(true);
      if (getErrorStatus(err) === 409) {
        const found = getErrorMessage(err, '').match(/(\d+)월 (\d+)일/);
        const first = changedDates.find(isRegistered) ?? changedDates[0];
        const [m, d] = found
          ? [found[1], found[2]]
          : [Number(first.slice(5, 7)), Number(first.slice(8, 10))];
        setConflict(
          `${m}월 ${d}일 식단을 다른 사람이 먼저 고쳤어요. 새로 불러온 뒤 다시 고쳐 주세요.`,
        );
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
      const blank = templateDay(menuDate, template) ?? current.find((d) => d.menuDate === menuDate);
      if (!blank) return;
      const days = current.map((day) => (day.menuDate === menuDate ? blank : day));
      setWeek(toInputWeek(days, mealNames));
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
        setConflict(
          `${Number(menuDate.slice(5, 7))}월 ${Number(menuDate.slice(8, 10))}일 식단을 다른 사람이 먼저 고쳤어요. 새로 불러온 뒤 다시 고쳐 주세요.`,
        );
      } else {
        setToast({ id: Date.now(), text: getErrorMessage(err, '메뉴 삭제에 실패했습니다.') });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 이 주의 등록한 날을 모두 지우고 템플릿 빈칸으로 되돌린다
  const resetWeek = async () => {
    setOpenDialog(null);
    if (posting.current) return;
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
        setConflict('다른 사람이 먼저 고친 날이 있어요. 새로 불러온 뒤 다시 초기화해 주세요.');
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

  // 저장하지 못한 뒤에도 고치면 그 표시를 지운다
  const editWeek = (next: SetStateAction<InputWeek>) => {
    setFailed(false);
    setWeek(next);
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

  const closeDialog = () => setOpenDialog(null);
  const toDialog = (open: OpenDialog): MenuDialog => {
    switch (open.kind) {
      case 'upload':
        return {
          kind: open.kind,
          title: editing ? '수정할까요?' : '등록할까요?',
          description:
            !editing && changedDates.some(isRegistered)
              ? '등록한 날을 고친 내용도 저장돼요.'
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
            : '적은 내용이 지워지고 템플릿 빈칸으로 돌아가요.',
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
          title: '저장하지 않은 내용이 있어요',
          description: '다른 주로 넘어가면 이번 주에 입력한 내용이 사라져요.',
          confirmText: '버리고 이동',
          cancelText: '이번 주에 남기',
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
          description: '이번 주에 입력한 내용이 지워져요.',
          confirmText: '바꾸기',
          onCancel: closeDialog,
          onConfirm: () => applyTemplate(open.templateId),
        };
    }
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
    // 무엇이든 바뀌면 켜진다. 처음 깔린 그대로면 꺼진다
    canRegister: !isLoading && (unsaved || failed),
    canReset: !isLoading && (registered || unsaved),
    setWeek: editWeek,
    updateDay,
    updateCorner,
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
    notify: (text: string) => setToast({ id: Date.now(), text }),
    closeNotice: () => setToast(null),
    dialog: openDialog && toDialog(openDialog),
  };
};

export type MenuInput = ReturnType<typeof useMenuInput>;
