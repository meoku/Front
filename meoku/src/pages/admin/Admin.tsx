// Admin.tsx — SCR-MENU-0007 메뉴 등록. 등록 안 한 날은 기본 템플릿, 등록한 날은 저장된 내용을 깐다.
import InputMenus from '../../components/InputMenu';
import { css } from '@emotion/react';
import Day from '../../components/Day';
import { useQuery } from '@tanstack/react-query';
import { useRecoilState } from 'recoil';
import timeState from '../../store/atoms/time';
import { adminMenu, adminMenuDetails } from '../../type/type';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import ErrorNotice from '../../components/common/ErrorNotice';
import { fetchRestaurantMenus, uploadMenuData, uploadMenuFile } from '../../api/menuApi';
import { fetchTemplates } from '../../api/restaurantApi';
import { toBoardDays } from '../../components/menu/WeekMenuBoard';
import WeekMenu from '../../components/menu/WeekMenu';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import RestaurantPicker from '../../components/admin/RestaurantPicker';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminGuide from '../../components/admin/TemplateGuide';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { RestaurantTemplate } from '../../type/restaurant';
import { getErrorMessage } from '../../utils/apiError';
import { formatDate } from '../../utils/dateUtils';
import {
  buildWeek,
  dayLabelOf,
  normalizeDay,
  restoreMealCorners,
  toUploadPayload,
  weekDates,
} from '../../utils/menuWeek';

const orangeButton = css`
  background-color: orange;
  margin-right: 10px;
`;

interface MenuInputProps {
  restaurantId: number;
  templates: RestaurantTemplate[];
  templateSearch: string;
  showPhotoUpload: boolean;
  onUnsavedChange: (unsaved: boolean) => void;
}

// 다른 주·다른 템플릿으로 갈 때는 화면을 통째로 다시 깔고, 그 밖의 다시 조회는 고친 날을 지킨다
type ResetMode = 'all' | { date: string } | null;

const MenuInput = ({
  restaurantId,
  templates,
  templateSearch,
  showPhotoUpload,
  onUnsavedChange,
}: MenuInputProps) => {
  const [date, setDate] = useRecoilState(timeState);
  const [weekDate, setWeekDate] = useState(date);
  const [pendingDate, setPendingDate] = useState<Date | null>(null);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [pendingTemplateId, setPendingTemplateId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [isLoading, setIsLoading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [menuData, setMenuData] = useState<adminMenu[]>([]);
  const resetMode = useRef<ResetMode>('all');
  const previousBase = useRef<adminMenu[] | null>(null);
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

  const base = saved.data ? buildWeek(weekDate, saved.data, template) : null;
  const baseKey = JSON.stringify(base);
  // 새 주·새 템플릿 내용이 화면에 깔리기 전 한 번의 그리기에서는 비교하지 않는다
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  const unsaved = base !== null && syncedKey === baseKey && JSON.stringify(menuData) !== baseKey;

  useEffect(() => {
    if (!base) return;
    const mode = resetMode.current;
    const before = previousBase.current;
    resetMode.current = null;
    previousBase.current = base;
    setSyncedKey(baseKey);
    const same = (a: adminMenu, b: adminMenu) => JSON.stringify(a) === JSON.stringify(b);
    setMenuData((prev) =>
      mode === 'all' || !before
        ? base
        : base.map((day) => {
            const mine = prev.find((d) => d.menuDate === day.menuDate);
            const old = before.find((d) => d.menuDate === day.menuDate);
            const edited = mine && old && !same(mine, old);
            return edited && !(mode && mode.date === day.menuDate) ? mine : day;
          }),
    );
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
  };

  // 주 이동 화살표(Day)는 전역 날짜를 바로 바꾼다. 저장 안 한 내용이 있으면 확인한 뒤에 따라간다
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

  // 같은 순간 여러 번 눌러도 한 번만 보낸다
  const posting = useRef(false);

  const postMenuData = async () => {
    if (posting.current) return;
    // 등록한 날은 고친 것만 보낸다. 서버가 덮어쓰지 않으므로 그대로 보내면 매번 '바뀌지 않음' 안내가 뜬다
    const changed = menuData.filter((day) => {
      const original = base?.find((d) => d.menuDate === day.menuDate);
      const isRegistered = saved.data?.some((d) => d.menuDate === day.menuDate);
      return !isRegistered || JSON.stringify(day) !== JSON.stringify(original);
    });
    const { payload, error } = toUploadPayload(changed);
    if (error) {
      alert(error);
      return;
    }
    if (payload.length === 0) {
      alert('등록할 메뉴가 없습니다. 메뉴를 적은 날만 등록됩니다.');
      return;
    }
    try {
      posting.current = true;
      setIsLoading(true);
      const result = await uploadMenuData(restaurantId, payload);
      resetAll();
      await saved.refetch();
      // 서버는 이미 등록된 날을 덮어쓰지 않고 응답의 저장 목록에서 뺀다("2099-03-02 00:00:00.0" 형식)
      const savedDates: string[] = (result?.SavedDateList ?? []).map((d: string) => d.slice(0, 10));
      const skipped = payload.filter(({ menuDate }) => !savedDates.includes(menuDate));
      alert(
        skipped.length === 0
          ? '저장성공'
          : `${savedDates.length > 0 ? '저장성공\n' : ''}이미 등록된 날은 바뀌지 않았습니다: ${skipped
              .map(({ menuDate }) => {
                const [dayWeek, day] = dayLabelOf(menuDate);
                return `${dayWeek}(${day})`;
              })
              .join(', ')}\n고치려면 그 날 식단을 삭제한 뒤 다시 등록해 주세요.`,
      );
    } catch (error) {
      console.error('Failed to post data:', error);
      alert(getErrorMessage(error, '저장실패'));
    } finally {
      posting.current = false;
      setIsLoading(false);
    }
  };

  const postMenuFile = async () => {
    if (!selectedFile) {
      alert('파일이 선택되지 않았습니다.');
      return;
    }
    setIsLoading(true);
    try {
      const result: adminMenu[] = await uploadMenuFile(selectedFile);
      // 사진 인식 결과는 월요일부터 순서대로 온다(지금과 같음). 그 주 날짜로 맞춰 해당 날을 덮는다
      const recognized = result
        .slice(0, 7)
        .map((day, i) => normalizeDay({ ...day, menuDate: dates[i] }));
      setMenuData((prev) =>
        dates.flatMap((menuDate) => {
          const day =
            recognized.find((d) => d.menuDate === menuDate) ??
            prev.find((d) => d.menuDate === menuDate);
          return day ? [day] : [];
        }),
      );
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('파일 업로드 실패');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const dayArr = menuData.map(({ menuDate }) => [...dayLabelOf(menuDate), menuDate]) as [
    string,
    number,
    string,
  ][];
  // 메인 화면과 같은 함수·컴포넌트로 그린다 (지금 입력 중인 값 기준)
  const previewDays = toBoardDays(dayArr, menuData, () => false);
  const registered = (saved.data ?? []).length > 0;
  // 미리보기의 NEW: 식당별 조회 응답에 실린 태그로 그린다(비공개 식당은 공개 태그 조회가 빈 결과다)
  const today = formatDate(new Date());
  const previewNewIds = menuData.flatMap((day) =>
    (day.menuDetailsList ?? []).flatMap((detail) =>
      detail.subBridgeList.flatMap(({ menuItemId, subMenuTagList }) =>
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
    <div
      css={css`
        position: relative;
      `}
    >
      {(isLoading || saved.isFetching) && <Loading />}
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
                justify-content: space-between;
                align-items: center;
              `}
            >
              <b>미리보기 (저장 전)</b>
              <button type="button" onClick={() => setIsPreviewOpen(false)}>
                닫기
              </button>
            </div>
            <WeekMenu days={previewDays} newTagIds={previewNewIds} />
          </div>
        </div>
      )}
      <div
        css={css`
          display: flex;
          justify-content: center;
          margin-top: 1.25rem;
          height: 96px;
        `}
      >
        <Day time="" showLabel={false} />
      </div>
      {/* 화면이 요일 수보다 좁으면 가로 스크롤, 넓으면 가운데 정렬 */}
      <div
        css={css`
          overflow-x: auto;
        `}
      >
        <div
          css={css`
            width: max-content;
            min-width: 100%;
            margin: 0 auto;
          `}
        >
          <div
            css={css`
              display: flex;
              justify-content: center;
              align-items: center;
              margin: 20px 10px;
            `}
          >
            {showPhotoUpload && (
              <>
                <input type="file" accept="*.pdf image/*" onChange={handleFileChange} />
                <button
                  css={orangeButton}
                  onClick={() => {
                    if (confirm('사진을 전송 하시겠습니까?')) {
                      postMenuFile();
                    }
                  }}
                >
                  사진 전송
                </button>
              </>
            )}
            {/* 등록한 날이 있는 주는 그 템플릿으로 깔린 것이므로 바꿀 수 없다 */}
            {!registered && (
              <label
                css={css`
                  margin-right: 10px;
                `}
              >
                템플릿{' '}
                <select
                  value={template.templateId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    if (unsaved) setPendingTemplateId(id);
                    else changeTemplate(id);
                  }}
                >
                  {templates.map((t) => (
                    <option key={t.templateId} value={t.templateId}>
                      {t.templateName}
                      {t.defaultYn === 'Y' ? ' (기본)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Link
              to={`/admin/template${templateSearch}`}
              data-guide="input-template"
              css={[
                orangeButton,
                css`
                  padding: 1px 6px;
                  color: #000;
                  font-size: 13.33px;
                `,
              ]}
            >
              템플릿 수정
            </Link>
            <button css={orangeButton} onClick={() => setIsPreviewOpen(true)}>
              미리보기
            </button>
            <button
              css={css`
                background-color: orange;
              `}
              onClick={() => {
                if (confirm('등록 하시겠습니까?')) {
                  postMenuData();
                }
              }}
            >
              등록하기
            </button>
          </div>
          {saved.isError && !saved.data ? (
            <ErrorNotice onRetry={() => saved.refetch()} />
          ) : (
            <div
              css={css`
                display: flex;
                justify-content: center;
                align-items: flex-start;
                padding-bottom: 20px;
              `}
            >
              {menuData.map((day, index) => {
                const [dayWeek, dayNum] = dayLabelOf(day.menuDate);
                return (
                  <div
                    key={day.menuDate}
                    data-day={day.menuDate}
                    data-guide={index === 0 ? 'input-day' : undefined}
                  >
                    <InputMenus
                      menuData={day}
                      dayWeek={dayWeek}
                      day={dayNum}
                      restaurantId={restaurantId}
                      registered={Boolean(saved.data?.some((d) => d.menuDate === day.menuDate))}
                      templateMeals={template.content.meals}
                      restoreMeal={(mealName): adminMenuDetails[] =>
                        restoreMealCorners(day.menuDate, mealName, template)
                      }
                      onDeleted={(menuDate) => {
                        resetMode.current = { date: menuDate };
                        setResetTick((tick) => tick + 1);
                        saved.refetch();
                      }}
                      onChange={(updatedMenu) =>
                        setMenuData((prev) =>
                          prev.map((other) =>
                            other.menuDate === updatedMenu.menuDate ? updatedMenu : other,
                          ),
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {menuData.length > 0 && (
        <AdminGuide
          storageKey="menuInputGuideHidden"
          label="메뉴 등록 안내"
          steps={[
            {
              title: '기본 템플릿이 깔려 있어요',
              text: '메뉴만 적고 [등록하기]를 눌러요.',
              target: 'input-day',
              beside: true,
            },
            {
              title: '여기서 바꾼 코너는 이번 주에만 적용돼요',
              text: '템플릿은 [템플릿 수정]에서 바꿔요.',
              target: 'input-template',
            },
          ]}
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
    </div>
  );
};

const MenuInputArea = ({ onUnsavedChange }: { onUnsavedChange: (unsaved: boolean) => void }) => {
  const { me, ownId, restaurantId, search } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    enabled: restaurantId !== undefined,
    refetchOnWindowFocus: false,
  });

  if (restaurantId === undefined) return <RestaurantPicker />;
  if (data) {
    if (data.length === 0) return <AdminNotice message="아직 템플릿이 없어요." />;
    return (
      <MenuInput
        key={restaurantId}
        restaurantId={restaurantId}
        templates={data}
        templateSearch={search}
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
        min-height: 1200px;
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
