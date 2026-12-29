// 메뉴 등록의 PC 화면 (SCR-MENU-0007). 상태와 저장은 useMenuInput 이 한다
import { css } from '@emotion/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { uploadMenuFile } from '../../api/menuApi';
import type { MenuInput } from '../../hooks/useMenuInput';
import { RestaurantTemplate } from '../../type/restaurant';
import { adminMenu } from '../../type/type';
import { formatDate, getWeekOfMonth } from '../../utils/dateUtils';
import {
  blankCorner,
  buildWeek,
  dayLabelOf,
  normalizeDay,
  toInputWeek,
} from '../../utils/menuWeek';
import { addMeal, removeMealEverywhere } from '../../utils/template';
import ErrorNotice from '../common/ErrorNotice';
import Loading from '../common/Loading';
import ToggleSwitch from '../common/ToggleSwitch';
import { tagCss, themeTagCss } from '../community/communityStyles';
import WeekMenu from '../menu/WeekMenu';
import { toBoardDays } from '../menu/WeekMenuBoard';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';
import Coach, { useCoach } from './Coach';
import { ConfirmBubble } from './CornerControls';
import DayCard, { dayCardIconButtonCss } from './DayCard';
import InputToolbar from './InputToolbar';
import StickerPopover from './StickerPopover';
import TemplateSelect from './TemplateSelect';
import Toast from './Toast';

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

export interface MenuInputViewProps {
  input: MenuInput;
  templates: RestaurantTemplate[];
  showPhotoUpload: boolean;
}

const MenuInputPc = ({ input, templates, showPhotoUpload }: MenuInputViewProps) => {
  const {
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
    registering,
    canRegister,
    canReset,
    setWeek,
    updateDay,
    updateCorner,
    askUpload,
    removeDay,
    askReset,
    changeTemplate,
    movePrev,
    moveNext,
    pickWeek,
    notice,
    notify,
    closeNotice,
    dialog,
  } = input;
  const coach = useCoach('menu-input');
  const [selectedFile, setSelectedFile] = useState<File>();
  const [recognizing, setRecognizing] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [editMealId, setEditMealId] = useState<number | null>(null);
  const [deletingDay, setDeletingDay] = useState<string | null>(null);
  const [sticker, setSticker] = useState<{ day: string; index: number } | null>(null);

  const showDay = (menuDate: string) => {
    const card = document.querySelector(`[data-day="${menuDate}"]`);
    card?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  };

  const postMenuFile = async () => {
    if (!selectedFile) {
      notify('파일이 선택되지 않았습니다.');
      return;
    }
    setRecognizing(true);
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
      notify('파일 업로드 실패');
    } finally {
      setRecognizing(false);
    }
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
        onPrev={movePrev}
        onNext={moveNext}
        onPickWeek={pickWeek}
        onReset={askReset}
        canReset={canReset && !recognizing}
        onGuide={coach.start}
        onPreview={() => setIsPreviewOpen(true)}
        onRegister={askUpload}
        canRegister={canRegister && !recognizing}
        editing={editing}
        registering={registering}
        template={
          // 등록한 날이 있는 주는 그 템플릿으로 깔린 것이므로 바꿀 수 없다 (BR-MENU-0016)
          <TemplateSelect
            locked={registered}
            lockReason="등록한 날이 있는 주는 템플릿을 바꿀 수 없어요."
            options={templates}
            value={template.templateId}
            onChange={changeTemplate}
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
                    onMealsChange={(meals) => setWeek((prev) => ({ ...prev, meals }))}
                    onAddMeal={() => {
                      const next = addMeal(week);
                      setEditMealId(next.meals[next.meals.length - 1].id);
                      setWeek(next);
                    }}
                    onRemoveMeal={(mealId) => setWeek((prev) => removeMealEverywhere(prev, mealId))}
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
                                const corner = day.corners[cornerIndex];
                                updateCorner(day.menuDate, cornerIndex, {
                                  detail: {
                                    ...(corner.detail ??
                                      blankCorner('', 1, '', corner.mainMealYn === 'Y', 0)),
                                    dailyMenuCategory: next,
                                  },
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
                            css={[
                              tag === '고침' ? themeTagCss : tagCss,
                              css`
                                margin-left: 8px;
                                font-size: var(--font_size_12);
                              `,
                            ]}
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
                            onConfirm={() => {
                              setDeletingDay(null);
                              removeDay(day.menuDate);
                            }}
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
          persist={notice.persist}
          done={notice.done}
          hasAction={Boolean(notice.place || notice.action)}
          onClose={closeNotice}
          // 도구 줄을 가리지 않게 그 아래에 뜬다
          css={css`
            top: 152px;
          `}
        >
          {notice.text}
          {notice.action && (
            <button type="button" onClick={notice.action.run}>
              {notice.action.label}
            </button>
          )}
          {notice.place && (
            <button
              type="button"
              onClick={() => {
                if (notice.place) showDay(notice.place.menuDate);
                closeNotice();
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
      {dialog && <AdminDialog {...dialog} key={dialog.kind} />}
    </>
  );
};

export default MenuInputPc;
