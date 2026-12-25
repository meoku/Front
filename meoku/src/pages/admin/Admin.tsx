// Admin.tsx — SCR-MENU-0007 메뉴 등록. 템플릿과 같은 날 카드에 등록 안 한 날은 템플릿 빈칸, 등록한 날은 저장된 내용을 깐다.
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useRecoilState } from 'recoil';
import {
  deleteMenuData,
  fetchRestaurantMenus,
  uploadMenuData,
  uploadMenuFile,
} from '../../api/menuApi';
import { changePending } from '../../api/pendingRequests';
import { fetchTemplates } from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import Coach, { useCoach } from '../../components/admin/Coach';
import { ConfirmBubble } from '../../components/admin/CornerControls';
import DayCard, { dayCardIconButtonCss } from '../../components/admin/DayCard';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import StickerPopover from '../../components/admin/StickerPopover';
import Toast from '../../components/admin/Toast';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import InputToolbar from '../../components/admin/InputToolbar';
import TemplateSelect from '../../components/admin/TemplateSelect';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import WeekMenu from '../../components/menu/WeekMenu';
import { toBoardDays } from '../../components/menu/WeekMenuBoard';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import timeState from '../../store/atoms/time';
import { RestaurantTemplate } from '../../type/restaurant';
import { adminMenu } from '../../type/type';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { formatDate, getWeekOfMonth } from '../../utils/dateUtils';
import {
  blankCorner,
  buildWeek,
  dayLabelOf,
  fromInputDay,
  InputWeek,
  normalizeDay,
  templateDay,
  toInputWeek,
  toUploadPayload,
  weekDates,
  weekMealNames,
} from '../../utils/menuWeek';
import { addMeal, removeMealEverywhere } from '../../utils/template';

const SHORT_DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const md = (menuDate: string) => `${Number(menuDate.slice(5, 7))}/${Number(menuDate.slice(8, 10))}`;

/** 화면에 나온 날의 처음~끝: 12/21~25, 달이 바뀌면 12/28~1/2 */
const weekRange = (menuDates: string[]) => {
  if (menuDates.length === 0) return '';
  const first = md(menuDates[0]);
  const last = md(menuDates[menuDates.length - 1]);
  if (first === last) return first;
  return `${first}~${first.split('/')[0] === last.split('/')[0] ? last.split('/')[1] : last}`;
};

interface MenuInputProps {
  restaurantId: number;
  templates: RestaurantTemplate[];
  showPhotoUpload: boolean;
  onUnsavedChange: (unsaved: boolean) => void;
}

// 다른 주·다른 템플릿으로 갈 때는 화면을 통째로 다시 깔고, 하루를 지웠을 때는 그날만 다시 깐다
type ResetMode = 'all' | { dates: string[] } | null;

const MenuInput = ({
  restaurantId,
  templates,
  showPhotoUpload,
  onUnsavedChange,
}: MenuInputProps) => {
  const coach = useCoach('menu-input');
  const [date, setDate] = useRecoilState(timeState);
  const [weekDate, setWeekDate] = useState(date);
  const [pendingDate, setPendingDate] = useState<Date | null>(null);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [pendingTemplateId, setPendingTemplateId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [isLoading, setIsLoading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [confirmUpload, setConfirmUpload] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [week, setWeek] = useState<InputWeek>({ meals: [], days: [] });
  const [editMealId, setEditMealId] = useState<number | null>(null);
  const [deletingDay, setDeletingDay] = useState<string | null>(null);
  const [sticker, setSticker] = useState<{ day: string; index: number } | null>(null);
  const [failed, setFailed] = useState(false);
  // 화면의 알림은 늘 하나다. 잠깐 뜨는 알림(toast)이 있으면 그것을, 없으면 충돌 알림(conflict)을 보인다
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    done?: boolean;
    go?: () => void;
  } | null>(null);
  // 다른 사람이 먼저 고쳤을 때의 알림. [새로 불러오기]를 누를 때까지 남는다 (audit 74)
  const [conflict, setConflict] = useState<string | null>(null);
  const notice = toast ?? (conflict ? { id: 0, text: conflict, reload: true } : null);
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
    setPendingDate(null);
    setConflict(null);
    setFailed(false);
  };

  // 주 이동은 전역 날짜를 바꾼다. 저장 안 한 내용이 있으면 확인한 뒤에 따라간다
  useEffect(() => {
    if (weekDates(date)[0] === dates[0]) return;
    if (unsaved) setPendingDate(date);
    else moveWeek(date);
  }, [date]);

  const changeTemplate = (id: number) => {
    resetAll();
    setTemplateId(id);
    setPendingTemplateId(null);
  };

  const showDay = (menuDate: string) => {
    const card = document.querySelector(`[data-day="${menuDate}"]`);
    card?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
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
        go: target ? () => showDay(target) : undefined,
      });
      return;
    }
    setConfirmUpload(true);
  };

  const postMenuData = async () => {
    setConfirmUpload(false);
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
    setDeletingDay(null);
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
    setConfirmReset(false);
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

  const postMenuFile = async () => {
    if (!selectedFile) {
      setToast({ id: Date.now(), text: '파일이 선택되지 않았습니다.' });
      return;
    }
    setIsLoading(true);
    try {
      const result: adminMenu[] = await uploadMenuFile(selectedFile);
      // 사진 인식 결과는 월요일부터 순서대로 온다(지금과 같음). 그 주 날짜로 맞춰 해당 날을 덮는다
      const recognized = result
        .slice(0, 7)
        .map((day, i) => normalizeDay({ ...day, menuDate: dates[i] }));
      const days = dates.flatMap((menuDate) => {
        const day =
          recognized.find((d) => d.menuDate === menuDate) ??
          current.find((d) => d.menuDate === menuDate);
        return day ? [day] : [];
      });
      setWeek(toInputWeek(days, mealNames));
    } catch {
      setToast({ id: Date.now(), text: '파일 업로드 실패' });
    } finally {
      setIsLoading(false);
    }
  };

  const updateDay = (menuDate: string, patch: Partial<InputWeek['days'][number]>) => {
    setFailed(false);
    setWeek((prev) => ({
      ...prev,
      days: prev.days.map((day) => (day.menuDate === menuDate ? { ...day, ...patch } : day)),
    }));
  };

  const dayArr = current.map(({ menuDate }) => [...dayLabelOf(menuDate), menuDate]) as [
    string,
    number,
    string,
  ][];
  // 메인 화면과 같은 함수·컴포넌트로 그린다 (지금 입력 중인 값 기준)
  const previewDays = toBoardDays(dayArr, current, () => false);
  // 미리보기의 NEW: 식당별 조회 응답에 실린 태그로 그린다(비공개 식당은 공개 태그 조회가 빈 결과다)
  const today = formatDate(new Date());
  // 이용자 화면과 같은 기준: 메인 코너의 앞 2줄(빈 줄을 뺀 차례)만 (audit 72)
  const previewNewIds = current.flatMap((day) =>
    (day.menuDetailsList ?? [])
      .filter((detail) => detail.mainMealYn === 'Y')
      .flatMap((detail) =>
        detail.subBridgeList
          .filter((row) => row.menuItemName?.trim())
          .slice(0, 2)
          .flatMap(({ menuItemId, subMenuTagList }) =>
            subMenuTagList?.some(
              (tag) =>
                tag.menuTagName === 'NEW' &&
                (tag.tagEndDate == null || formatDate(new Date(tag.tagEndDate)) >= today),
            )
              ? [Number(menuItemId)]
              : [],
          ),
      ),
  );

  return (
    <>
      {saved.isFetching && <Loading />}
      <InputToolbar
        date={weekDate}
        week={getWeekOfMonth(weekDate)}
        rangeOf={(day) => weekRange(buildWeek(day, [], template).map(({ menuDate }) => menuDate))}
        range={weekRange(
          // 옮겨 갈 주를 불러오는 동안 화면은 옛 주라, 새 주의 날(등록한 날·운영 요일)로 쓴다
          current.some(({ menuDate }) => dates.includes(menuDate))
            ? current.map(({ menuDate }) => menuDate)
            : buildWeek(weekDate, saved.data ?? [], template).map(({ menuDate }) => menuDate),
        )}
        onPrev={() => setDate(new Date(weekDate.getTime() - 7 * 86400000))}
        onNext={() => setDate(new Date(weekDate.getTime() + 7 * 86400000))}
        onPickWeek={setDate}
        onReset={() => setConfirmReset(true)}
        canReset={!isLoading && (registered || unsaved)}
        onGuide={coach.start}
        onPreview={() => setIsPreviewOpen(true)}
        onRegister={askUpload}
        // 무엇이든 바뀌면 켜진다. 처음 깔린 그대로면 꺼진다
        canRegister={!isLoading && (unsaved || failed)}
        editing={editing}
        registering={posting.current && isLoading}
        template={
          // 등록한 날이 있는 주는 그 템플릿으로 깔린 것이므로 바꿀 수 없다 (BR-MENU-0016)
          <TemplateSelect
            locked={registered}
            lockReason="등록한 날이 있는 주는 템플릿을 바꿀 수 없어요."
            options={templates}
            value={template.templateId}
            onChange={(id) => {
              if (unsaved) setPendingTemplateId(id);
              else changeTemplate(id);
            }}
          />
        }
      />
      {showPhotoUpload && (
        <div
          css={css`
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 12px 40px 0;
          `}
        >
          <input
            type="file"
            accept="*.pdf image/*"
            onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])}
          />
          <AdminButton type="button" small onClick={postMenuFile}>
            사진 전송
          </AdminButton>
        </div>
      )}
      {saved.isError && !saved.data ? (
        <div
          css={css`
            display: flex;
            justify-content: center;
            padding: 28px 20px;
          `}
        >
          <ErrorNotice onRetry={() => saved.refetch()} />
        </div>
      ) : (
        <div
          css={css`
            overflow-x: auto;
          `}
        >
          <div
            css={css`
              display: flex;
              align-items: flex-start;
              gap: 12px;
              width: max-content;
              min-width: 100%;
              box-sizing: border-box;
              /* 오른쪽 20: 카드 다섯 장이 1368 안에 들어가 가로 스크롤이 안 생긴다 */
              padding: 28px 20px 40px 40px;
            `}
          >
            {week.days.map((day, index) => {
              const [name] = dayLabelOf(day.menuDate);
              const short =
                SHORT_DAYS[
                  ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'].indexOf(
                    name,
                  )
                ];
              const tag = isRegistered(day.menuDate)
                ? changedDates.includes(day.menuDate)
                  ? '고침'
                  : '등록됨'
                : null;
              return (
                <div
                  key={day.menuDate}
                  data-day={day.menuDate}
                  data-coach={index === 0 ? 'input-day' : undefined}
                >
                  <DayCard
                    mode="input"
                    label={name}
                    meals={week.meals}
                    corners={day.corners}
                    errors={[]}
                    editMealId={editMealId}
                    onEditMealDone={() => setEditMealId(null)}
                    onCornersChange={(corners) => updateDay(day.menuDate, { corners })}
                    onMealsChange={(meals) => {
                      setFailed(false);
                      setWeek((prev) => ({ ...prev, meals }));
                    }}
                    onAddMeal={() => {
                      const next = addMeal(week);
                      setEditMealId(next.meals[next.meals.length - 1].id);
                      setWeek(next);
                    }}
                    onRemoveMeal={(mealId) => {
                      setFailed(false);
                      setWeek((prev) => removeMealEverywhere(prev, mealId));
                    }}
                    mealHasText={(mealId) =>
                      week.days.some((d) =>
                        d.corners.some(
                          (c) => c.mealId === mealId && c.lines.some((line) => line.trim()),
                        ),
                      )
                    }
                    cornerExtra={(cornerIndex) => {
                      const detail = day.corners[cornerIndex].detail;
                      const value = detail?.dailyMenuCategory ?? null;
                      return (
                        <>
                          <AdminButton
                            type="button"
                            small
                            aria-expanded={
                              sticker?.day === day.menuDate && sticker.index === cornerIndex
                            }
                            data-sticker-chip
                            onClick={() =>
                              setSticker(
                                sticker?.day === day.menuDate && sticker.index === cornerIndex
                                  ? null
                                  : { day: day.menuDate, index: cornerIndex },
                              )
                            }
                            css={css`
                              height: 26px;
                              padding: 0 7px;
                              font-size: 12px;
                            `}
                          >
                            {value ?? '스티커'}
                          </AdminButton>
                          {sticker?.day === day.menuDate && sticker.index === cornerIndex && (
                            <StickerPopover
                              value={value}
                              title={day.corners[cornerIndex].cornerName}
                              onClose={() => setSticker(null)}
                              onApply={(next) => {
                                setSticker(null);
                                updateDay(day.menuDate, {
                                  corners: day.corners.map((corner, i) =>
                                    i === cornerIndex
                                      ? {
                                          ...corner,
                                          detail: {
                                            ...(corner.detail ??
                                              blankCorner('', 1, '', corner.mainMealYn === 'Y', 0)),
                                            dailyMenuCategory: next,
                                          },
                                        }
                                      : corner,
                                  ),
                                });
                              }}
                            />
                          )}
                        </>
                      );
                    }}
                    bodyOverride={
                      day.holiday ? (
                        <p
                          css={css`
                            padding: 28px 0;
                            font-size: 15px;
                            font-weight: var(--font_weight_bold);
                            text-align: center;
                            color: var(--color_05);
                          `}
                        >
                          공휴일
                        </p>
                      ) : undefined
                    }
                    head={
                      <div
                        css={css`
                          display: flex;
                          align-items: center;
                          width: 100%;
                          padding: 0 6px 0 16px;
                        `}
                      >
                        <span>
                          {short} {md(day.menuDate)}
                        </span>
                        {tag && (
                          <span
                            css={css`
                              box-sizing: border-box;
                              display: inline-flex;
                              align-items: center;
                              height: 20px;
                              margin-left: 8px;
                              padding: 0 6px;
                              border: 1px solid
                                ${tag === '고침' ? 'var(--color_06)' : 'var(--color_03)'};
                              border-radius: 5px;
                              background: ${tag === '고침'
                                ? 'var(--color_06)'
                                : 'var(--background_color_02)'};
                              font-size: 11px;
                              font-weight: var(--font_weight_bold);
                              color: ${tag === '고침'
                                ? 'var(--background_color_02)'
                                : 'var(--color_05)'};
                            `}
                          >
                            {tag}
                          </span>
                        )}
                        <span
                          css={css`
                            display: flex;
                            align-items: center;
                            gap: 6px;
                            margin-left: auto;
                          `}
                        >
                          <ToggleSwitch
                            label={`${name} 공휴일`}
                            checked={day.holiday}
                            onToggle={(holiday) => updateDay(day.menuDate, { holiday })}
                          />
                          <button
                            type="button"
                            aria-label={`${name} 식단 삭제`}
                            onClick={() => setDeletingDay(day.menuDate)}
                            css={[
                              dayCardIconButtonCss,
                              css`
                                width: 28px;
                                height: 28px;
                              `,
                            ]}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </span>
                        {deletingDay === day.menuDate && (
                          <ConfirmBubble
                            label={`${name} 식단 삭제 확인`}
                            title={`${name} 식단을 삭제할까요?`}
                            description={
                              isRegistered(day.menuDate) ? '등록한 식단도 지워져요.' : undefined
                            }
                            confirmText="삭제"
                            top={44}
                            side="right"
                            onCancel={() => setDeletingDay(null)}
                            onConfirm={() => removeDay(day.menuDate)}
                          />
                        )}
                      </div>
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
      {coach.open && week.days.length > 0 && (
        <Coach
          onClose={coach.finish}
          steps={[
            {
              target: () => document.querySelector('[data-coach="input-day"] section'),
              place: 'right',
              title: '템플릿대로 빈칸이 만들어졌어요',
              body: <p>메뉴만 적고 [등록하기]를 눌러요. 안 적은 날은 등록되지 않아요.</p>,
            },
            {
              target: () => document.querySelector('[data-coach="input-day"] [data-meal]'),
              place: 'right',
              title: '이번 주만 다르면 카드에서 바로 고쳐요',
              body: (
                <p>
                  코너, 메뉴 줄, 식사를 템플릿 화면과 똑같이 고칠 수 있어요. 여기서 고친 틀은 이번
                  주에만 쓰이고 템플릿은 그대로예요.
                </p>
              ),
            },
          ]}
        />
      )}
      {notice && (
        <Toast
          key={notice.id}
          persist={'reload' in notice}
          done={'done' in notice && notice.done}
          hasAction={'go' in notice && Boolean(notice.go)}
          onClose={() => setToast(null)}
          // 도구 줄을 가리지 않게 그 아래에 뜬다
          css={css`
            top: 152px;
          `}
        >
          {notice.text}
          {'reload' in notice && (
            <button type="button" onClick={() => setConfirmReload(true)}>
              새로 불러오기
            </button>
          )}
          {'go' in notice && notice.go && (
            <button
              type="button"
              onClick={() => {
                notice.go?.();
                setToast(null);
              }}
            >
              그 자리 보기
            </button>
          )}
        </Toast>
      )}
      {isPreviewOpen && (
        // 메인 화면과 같은 WeekMenuBoard 로 지금 입력 중인 내용을 그린다
        <div
          role="dialog"
          aria-label="식단 미리보기"
          onClick={() => setIsPreviewOpen(false)}
          css={css`
            position: fixed;
            inset: 0;
            z-index: 1000;
            overflow: auto;
            background: rgba(0, 0, 0, 0.5);
          `}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            css={css`
              width: max-content;
              margin: 40px auto;
              padding: 20px 30px 40px;
              border-radius: 12px;
              background: var(--background_color_01);
            `}
          >
            <div
              css={css`
                display: flex;
                justify-content: flex-end;
              `}
            >
              <AdminButton type="button" small onClick={() => setIsPreviewOpen(false)}>
                닫기
              </AdminButton>
            </div>
            <WeekMenu days={previewDays} newTagIds={previewNewIds} />
          </div>
        </div>
      )}
      {confirmUpload && (
        <AdminDialog
          title={editing ? '수정할까요?' : '등록할까요?'}
          description={
            !editing && changedDates.some(isRegistered)
              ? '등록한 날을 고친 내용도 저장돼요.'
              : undefined
          }
          confirmText={editing ? '수정하기' : '등록하기'}
          onCancel={() => setConfirmUpload(false)}
          onConfirm={postMenuData}
        />
      )}
      {confirmReset && (
        <AdminDialog
          title={`${getWeekOfMonth(weekDate)} 식단을 초기화할까요?`}
          description={
            registered
              ? `등록한 ${saved.data?.length}일치 식단이 지워지고 빈칸으로 돌아가요. 이용자 화면에서도 바로 사라지고, 되돌릴 수 없어요.`
              : '적은 내용이 지워지고 템플릿 빈칸으로 돌아가요.'
          }
          confirmText="초기화"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={resetWeek}
        />
      )}
      {confirmReload && (
        <AdminDialog
          title="새로 불러올까요?"
          description="이번 주에 적은 내용이 지워지고 저장된 식단으로 바뀌어요."
          confirmText="새로 불러오기"
          onCancel={() => setConfirmReload(false)}
          onConfirm={async () => {
            setConfirmReload(false);
            setConflict(null);
            setFailed(false);
            resetAll();
            await saved.refetch();
          }}
        />
      )}
      {pendingDate && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="다른 주로 넘어가면 이번 주에 입력한 내용이 사라져요."
          confirmText="버리고 이동"
          cancelText="이번 주에 남기"
          onCancel={() => {
            setPendingDate(null);
            setDate(weekDate);
          }}
          onConfirm={() => moveWeek(pendingDate)}
        />
      )}
      {pendingTemplateId !== null && (
        <AdminDialog
          title="템플릿을 바꿀까요?"
          description="이번 주에 입력한 내용이 지워져요."
          confirmText="바꾸기"
          onCancel={() => setPendingTemplateId(null)}
          onConfirm={() => changeTemplate(pendingTemplateId)}
        />
      )}
    </>
  );
};

/** 템플릿을 한 번도 저장하지 않았을 때 (BR-MENU-0019, design-spec.md 6절) */
const TemplateFirst = ({ search }: { search: string }) => {
  const navigate = useNavigate();
  return (
    <>
      {/* 도구 줄은 같은 자리에 흐리게 잠가 둔다 */}
      <InputToolbar
        locked
        date={new Date()}
        week={getWeekOfMonth(new Date())}
        range=""
        canRegister={false}
        template={
          <TemplateSelect
            locked
            tabIndex={-1}
            options={[{ templateId: 0, templateName: '템플릿' }]}
            value={0}
          />
        }
      />
      <div
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 72px 20px 88px;
        `}
      >
        <h1
          css={css`
            font-size: var(--font_size_24);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          템플릿을 먼저 저장해 주세요
        </h1>
        <AdminButton
          type="button"
          primary
          onClick={() => navigate(`/admin/template${search}`)}
          css={css`
            height: 50px;
          `}
        >
          템플릿 만들러 가기
        </AdminButton>
      </div>
    </>
  );
};

interface MenuInputAreaProps {
  onUnsavedChange: (unsaved: boolean) => void;
}

const MenuInputArea = ({ onUnsavedChange }: MenuInputAreaProps) => {
  const { me, ownId, restaurantId, search } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    enabled: restaurantId !== undefined,
    refetchOnWindowFocus: false,
  });

  // 최고 관리자가 식당 번호 없이 오면 식당 관리에서 고른다
  if (restaurantId === undefined) return <Navigate to="/admin/restaurants" replace />;
  if (data) {
    if (data.length === 0) return <AdminNotice message="아직 템플릿이 없어요." />;
    // 최고 관리자도 쓰므로 /user/me 대신 템플릿 목록의 savedYn 을 본다
    if (!data.some(({ savedYn }) => savedYn === 'Y')) return <TemplateFirst search={search} />;
    return (
      <MenuInput
        key={restaurantId}
        restaurantId={restaurantId}
        templates={data}
        showPhotoUpload={Boolean(me && isAdmin(me))}
        onUnsavedChange={onUnsavedChange}
      />
    );
  }
  if (!error) return <Loading />;
  return (
    <RestaurantQueryError
      error={error}
      ownId={ownId}
      restaurantId={restaurantId}
      onRetry={refetch}
    />
  );
};

const Admin = () => {
  const [unsaved, setUnsaved] = useState(false);
  const blocker = useLeaveGuard(unsaved);

  return (
    <div
      css={css`
        min-height: 100vh;
      `}
    >
      <AdminHeader unsaved={unsaved} />
      <MenuInputArea onUnsavedChange={setUnsaved} />
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이 화면을 나가면 입력한 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </div>
  );
};

export default Admin;
