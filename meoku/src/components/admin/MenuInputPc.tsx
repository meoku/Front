// 메뉴 등록의 PC 화면 (SCR-MENU-0007). 상태와 저장은 useMenuInput 이 한다
import { css } from '@emotion/react';
import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { uploadMenuFile } from '../../api/menuApi';
import type { MenuInput } from '../../hooks/useMenuInput';
import { RestaurantTemplate } from '../../type/restaurant';
import { adminMenu } from '../../type/type';
import { formatDate, getWeekOfMonth, md, weekRange } from '../../utils/dateUtils';
import {
  buildWeek,
  dayLabelOf,
  InputCorner,
  normalizeDay,
  patchDetail,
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
import { stickerOnCss } from './adminStyles';
import AdminDialog from './AdminDialog';
import Coach, { useCoach } from './Coach';
import { ConfirmBubble } from './CornerControls';
import DayCard, { trashButtonCss } from './DayCard';
import InputToolbar from './InputToolbar';
import OffKindPicker from './OffKindPicker';
import PhotoFit from './PhotoFit';
import PhotoPopover, { PhotoButton } from './PhotoPopover';
import StickerPopover from './StickerPopover';
import TemplateSelect from './TemplateSelect';
import Toast from './Toast';

const SHORT_DAYS = ['월', '화', '수', '목', '금', '토', '일'];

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
    removeMenuLine,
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
    conflict,
    dialog,
    photos,
    reusable,
    savedAt,
  } = input;
  const coach = useCoach('menu-input');
  const [selectedFile, setSelectedFile] = useState<File>();
  const [recognizing, setRecognizing] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  // 새 식사는 모든 요일에 생기지만 이름 칸은 누른 요일에만 연다
  const [editMeal, setEditMeal] = useState<{ id: number; day: string } | null>(null);
  const [deletingDay, setDeletingDay] = useState<string | null>(null);
  // 코너의 작은 창(스티커·사진)은 한 번에 하나만 열린다
  const [popover, setPopover] = useState<{
    kind: 'sticker' | 'photo';
    day: string;
    index: number;
    /** 사진 창에서 [바꾸기]를 누름 */
    changing?: boolean;
  } | null>(null);
  /** 맞추는 중인 사진. 고른 파일이거나 전에 올린 사진의 주소 */
  const [fitting, setFitting] = useState<{
    menuDate: string;
    cornerIndex: number;
    photo: Blob | string;
  } | null>(null);
  const fittingCorner = week.days.find(({ menuDate }) => menuDate === fitting?.menuDate)?.corners[
    fitting?.cornerIndex ?? -1
  ];
  const fileRef = useRef<HTMLInputElement>(null);
  const menuFileRef = useRef<HTMLInputElement>(null);
  const filePlace = useRef<{ menuDate: string; cornerIndex: number } | null>(null);

  // 코너 밖에 파일을 놓아도 브라우저가 그 파일을 열지 않게 한다
  useEffect(() => {
    const block = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      if ((e.target as Element).matches?.('input[type="file"]')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, []);

  const pickFile = (menuDate: string, cornerIndex: number) => {
    filePlace.current = { menuDate, cornerIndex };
    fileRef.current?.click();
  };

  const dropFiles = (menuDate: string, cornerIndex: number, files: FileList) => {
    setPopover(null);
    if (files.length > 1) notify('사진은 코너마다 한 장씩 넣어 주세요.');
    else if (files[0]) setFitting({ menuDate, cornerIndex, photo: files[0] });
  };

  // 전에 올린 사진은 사이드 코너에서만 고른다. 못 불러왔으면 창에서 알린다
  const reuseOf = (corner: InputCorner) => {
    const side = corner.mainMealYn === 'N';
    const used =
      (side &&
        reusable.data?.find(({ cornerName }) => cornerName === corner.cornerName.trim())?.photos) ||
      [];
    const failed = side && reusable.isError && !reusable.data;
    return { used, failed, any: failed || used.length > 0 };
  };

  const showPlace = ({
    menuDate,
    cornerIndex,
  }: {
    menuDate: string;
    cornerIndex: number | null;
  }) => {
    const card = document.querySelector(`[data-day="${menuDate}"]`);
    const target = card?.querySelector(`[data-corner="${cornerIndex}"]`) ?? card;
    target?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    const inputs = [...(target?.querySelectorAll('input') ?? [])];
    const wrong =
      inputs.find(({ ariaInvalid }) => ariaInvalid === 'true') ??
      inputs.find(({ value }) => !value.trim()) ??
      inputs[0];
    wrong?.focus({ preventScroll: true });
  };

  // 등록이 막히면 문제가 있는 코너로 간다. [등록하기]를 누른 때뿐이라 적는 중에는 움직이지 않는다
  useEffect(() => {
    if (notice?.place) showPlace(notice.place);
  }, [notice?.id]);

  const postMenuFile = async () => {
    if (!selectedFile) {
      notify('파일을 먼저 골라 주세요.');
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
      notify('파일을 올리지 못했어요. 다시 시도해 주세요.');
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
        savedAt={savedAt}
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
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          // 같은 파일을 다시 골라도 되게 비운다
          e.target.value = '';
          setPopover(null);
          if (file && filePlace.current) setFitting({ ...filePlace.current, photo: file });
        }}
      />
      {fitting && (
        <PhotoFit
          photo={fitting.photo}
          cornerName={fittingCorner?.cornerName.trim() || '새 코너'}
          onClose={() => setFitting(null)}
          onDone={(photo, frame) => {
            setFitting(null);
            photos.put(fitting, photo, frame);
          }}
        />
      )}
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
            ref={menuFileRef}
            type="file"
            accept="*.pdf image/*"
            hidden
            onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])}
          />
          <AdminButton type="button" small onClick={() => menuFileRef.current?.click()}>
            파일 선택
          </AdminButton>
          {selectedFile && (
            <span
              css={css`
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                font-size: var(--font_size_14);
                color: var(--color_05);
              `}
            >
              {selectedFile.name}
            </span>
          )}
          <AdminButton type="button" small onClick={postMenuFile}>
            파일 올리기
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
            /* 카드 아래의 빈 곳까지 상자라, 짧은 날의 사진·스티커 창이 상자를 넘쳐 스크롤 막대를 만들지 않는다 */
            min-height: calc(100vh - 141px);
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
              /* 닫을 때까지 남는 알림(top 152, 두 줄까지)이 날 카드 머리를 가리지 않게 비운다 */
              ${conflict && 'padding-top: 84px;'}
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
                    editMealId={editMeal?.day === day.menuDate ? editMeal.id : null}
                    onEditMealDone={() => setEditMeal(null)}
                    onCornersChange={(corners) => updateDay(day.menuDate, { corners })}
                    onMealsChange={(meals) => setWeek((prev) => ({ ...prev, meals }))}
                    onAddMeal={() => {
                      const next = addMeal(week);
                      setEditMeal({
                        id: next.meals[next.meals.length - 1].id,
                        day: day.menuDate,
                      });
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
                    onRemoveLine={(cornerIndex, lineIndex) =>
                      removeMenuLine(day.menuDate, cornerIndex, lineIndex)
                    }
                    onCornerFiles={(cornerIndex, files) =>
                      dropFiles(day.menuDate, cornerIndex, files)
                    }
                    cornerExtra={(cornerIndex) => {
                      const corner = day.corners[cornerIndex];
                      const place = { menuDate: day.menuDate, cornerIndex };
                      const value = corner.detail?.dailyMenuCategory ?? null;
                      const photo = photos.stateOf(corner);
                      const hasPhoto = photo.state !== 'none';
                      const name = corner.cornerName.trim() || '새 코너';
                      const open =
                        popover?.day === day.menuDate && popover.index === cornerIndex
                          ? popover
                          : null;
                      const reuse = reuseOf(corner);
                      const openAs = (kind: 'sticker' | 'photo') =>
                        setPopover(
                          open?.kind === kind
                            ? null
                            : { kind, day: day.menuDate, index: cornerIndex },
                        );
                      return (
                        <>
                          <AdminButton
                            type="button"
                            small
                            aria-expanded={open?.kind === 'sticker'}
                            data-sticker-chip
                            title={value ?? undefined}
                            onClick={() => openAs('sticker')}
                            css={css`
                              flex: 0 1 auto;
                              min-width: 0;
                              height: 26px;
                              padding: 0 7px;
                              font-size: 12px;
                              ${value && stickerOnCss}
                            `}
                          >
                            <span
                              css={css`
                                overflow: hidden;
                                text-overflow: ellipsis;
                              `}
                            >
                              {value || '스티커'}
                            </span>
                          </AdminButton>
                          {open?.kind === 'sticker' && (
                            <StickerPopover
                              menuDate={day.menuDate}
                              value={value}
                              title={corner.cornerName}
                              onClose={() => setPopover(null)}
                              onApply={(next) => {
                                setPopover(null);
                                updateCorner(
                                  day.menuDate,
                                  cornerIndex,
                                  patchDetail(corner, { dailyMenuCategory: next }),
                                );
                              }}
                            />
                          )}
                          <PhotoButton
                            label={`${name} 사진`}
                            url={photo.url}
                            expanded={open?.kind === 'photo'}
                            onClick={() => {
                              if (hasPhoto || reuse.any) return openAs('photo');
                              setPopover(null);
                              pickFile(day.menuDate, cornerIndex);
                            }}
                          />
                          {open?.kind === 'photo' && (
                            <PhotoPopover
                              key={String(open.changing)} // [바꾸기]를 누르면 새로 열어 자리와 초점을 다시 잡는다
                              title={name}
                              current={hasPhoto && !open.changing ? photo : null}
                              used={reuse.used}
                              usedFailed={reuse.failed}
                              onClose={() => setPopover(null)}
                              onPickFile={() => pickFile(day.menuDate, cornerIndex)}
                              onChange={() => {
                                if (reuse.any) setPopover({ ...open, changing: true });
                                else pickFile(day.menuDate, cornerIndex);
                              }}
                              onRemove={() => {
                                setPopover(null);
                                photos.remove(place);
                              }}
                              onUse={(url) => {
                                setPopover(null);
                                setFitting({ ...place, photo: url });
                              }}
                            />
                          )}
                        </>
                      );
                    }}
                    bodyOverride={
                      day.holiday ? (
                        <OffKindPicker
                          day={name}
                          closed={day.closed}
                          onChange={(closed) => updateDay(day.menuDate, { closed })}
                        />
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
                          <span
                            aria-hidden="true"
                            css={css`
                              font-size: var(--font_size_12);
                              white-space: nowrap;
                              color: var(--color_05);
                            `}
                          >
                            휴일
                          </span>
                          <ToggleSwitch
                            label={`${name} 휴일`}
                            checked={day.holiday}
                            // 껐다 켜면 공휴일부터
                            onToggle={(holiday) =>
                              updateDay(day.menuDate, { holiday, closed: false })
                            }
                          />
                          <button
                            type="button"
                            aria-label={`${name} 식단 삭제`}
                            onClick={() => setDeletingDay(day.menuDate)}
                            css={[
                              trashButtonCss,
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
                              isRegistered(day.menuDate)
                                ? '이용자 화면에서도 바로 사라져요.'
                                : undefined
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
              title: '이번 주만 다르면 여기서 바로 고쳐요',
              body: (
                <p>코너, 메뉴 줄, 식사를 바꿀 수 있어요. 이번 주만 바뀌고 템플릿은 그대로예요.</p>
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
          hasAction={Boolean(notice.action)}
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
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setIsPreviewOpen(false)}
                css={css`
                  width: 44px;
                  height: 44px;
                  /* 다른 창처럼 모서리에서 6 */
                  margin: -14px -24px 0 0;
                  padding: 4px;
                  border: 0;
                  background: none;
                  cursor: pointer;
                `}
              >
                <img src="/icClose.svg" alt="" width={36} height={36} />
              </button>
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
