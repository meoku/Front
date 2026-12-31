// 메뉴 등록의 휴대폰 화면 (SCR-MENU-0007). 하루씩 보여 주고 저장은 PC와 같다. 상태와 저장은 useMenuInput 이 한다
import { css } from '@emotion/react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDate, getWeekOfMonth, md, weekRange } from '../../../utils/dateUtils';
import { buildWeek, dayLabelOf, InputDay, toUploadPayload } from '../../../utils/menuWeek';
import { cornerOrder } from '../../../utils/template';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import ToggleSwitch from '../../common/ToggleSwitch';
import { tagCss } from '../../community/communityStyles';
import AdminDialog from '../AdminDialog';
import { ERROR, stickerOnCss } from '../adminStyles';
import type { MenuInputViewProps } from '../MenuInputPc';
import OffKindPicker from '../OffKindPicker';
import TemplateSelect from '../TemplateSelect';
import Toast from '../Toast';
import WeekPicker from '../WeekPicker';
import CornerEditor from './CornerEditor';
import { bottomBarCss, bottomNoteCss, bottomSpaceCss, contentCss } from './mobileStyles';
import PhotoFailed from './PhotoFailed';
import PhotoSlot from './PhotoSlot';

const nameOf = (menuDate: string) => dayLabelOf(menuDate)[0];
/** '목 10/1' */
const shortOf = (menuDate: string) => `${nameOf(menuDate)[0]} ${md(menuDate)}`;

const hasMenu = (day: InputDay) =>
  day.corners.some(({ lines }) => lines.some((line) => line.trim()));

const NO_CORNER = '코너가 없어요. PC에서 추가해 주세요.';

const emptyCss = css`
  margin: 0;
  padding: 28px 16px;
  font-size: 15px;
  text-align: center;
  word-break: keep-all;
  color: var(--color_05);
`;

const squareButtonCss = css`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02);
  color: var(--color_05);
  cursor: pointer;
`;

const dayRowCss = css`
  position: sticky;
  z-index: 5;
  top: 0;
  display: flex;
  gap: 4px;
  padding: 8px 16px;
  background: var(--background_color_01);
  & > button {
    position: relative;
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 48px;
    padding: 0;
    border: var(--border_default);
    border-radius: 10px;
    background: var(--background_color_02);
    font-family: inherit;
    font-size: 13px;
    line-height: 17px;
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
    white-space: nowrap;
    cursor: pointer;
  }
  & > button[aria-pressed='true'] {
    border-color: var(--color_06);
    background: var(--color_06);
    color: var(--background_color_02);
  }
  & i {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color_01);
  }
  & i[data-failed] {
    top: 3px;
    right: 3px;
    width: 14px;
    height: 14px;
    background: ${ERROR};
    font-size: 11px;
    font-style: normal;
    line-height: 14px;
    color: #fff;
  }
`;

const mealCss = css`
  display: flex;
  align-items: center;
  height: 32px;
  margin: 0;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--color_06);
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--background_color_02);
  section ~ & {
    margin-top: 8px;
  }
`;

const cornerCss = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 96px;
  column-gap: 12px;
  align-items: start;
  padding: 12px;
  border: 1px solid var(--color_03);
  border-radius: 12px;
  background: var(--background_color_02);
`;

const cornerButtonCss = css`
  display: block;
  min-width: 0;
  min-height: 72px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  text-align: left;
  color: #000;
  cursor: pointer;
  & > span {
    display: block;
    font-size: 15px;
    line-height: 22px;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
`;

const MenuInputMobile = ({ input, templates }: MenuInputViewProps) => {
  const {
    saved,
    weekDate,
    dates,
    template,
    week,
    current,
    changedDates,
    isRegistered,
    registered,
    editing,
    unsaved,
    sending,
    registering,
    canRegister,
    updateDay,
    askUpload,
    removeDay,
    changeTemplate,
    movePrev,
    moveNext,
    pickWeek,
    notice,
    conflict,
    closeNotice,
    dialog,
    savedAt,
    place,
    rememberPlace,
  } = input;
  const [deletingDay, setDeletingDay] = useState<string | null>(null);
  const dayLine = useRef<HTMLDivElement>(null);
  // 옮겨 간 주를 못 불러오면 화면의 값은 옛 주의 것이라, 적는 길을 모두 막는다
  const loadFailed = saved.isError && !saved.data;

  // 보던 날은 place 한 곳에 둔다. 새로고침해도 남고, 주를 옮기면 비워져 오늘(없으면 첫 요일)이 된다
  const today = formatDate(new Date());
  const day =
    week.days.find(({ menuDate }) => menuDate === place?.menuDate) ??
    week.days.find(({ menuDate }) => menuDate === today) ??
    week.days[0];
  const openCorner =
    day && !day.holiday && place?.menuDate === day.menuDate ? place.cornerIndex : null;
  const editorOpen = !loadFailed && openCorner !== null && Boolean(day.corners[openCorner]);
  const nextDay = day && week.days[week.days.indexOf(day) + 1];
  const showNext =
    !loadFailed &&
    Boolean(
      nextDay?.corners.length &&
        !nextDay.holiday &&
        !hasMenu(nextDay) &&
        (day.holiday || hasMenu(day)),
    );

  const goTo = (menuDate: string, cornerIndex: number | null) => {
    rememberPlace(menuDate, cornerIndex);
    window.scrollTo(0, 0);
  };

  // 등록이 막히면 문제가 있는 코너를 바로 연다. 못 올린 사진은 그날 화면에 안내와 버튼이 있다
  const blocked = notice?.place;
  const blockedCorner = week.days.find(({ menuDate }) => menuDate === blocked?.menuDate)?.corners[
    blocked?.cornerIndex ?? -1
  ];
  const blockedPhoto =
    blockedCorner && input.photos.stateOf(blockedCorner).state === 'failed'
      ? blockedCorner.detail?.menuDetailsImgUrl
      : null;
  useEffect(() => {
    if (blocked) goTo(blocked.menuDate, blockedPhoto ? null : blocked.cornerIndex);
  }, [notice?.id]);
  useEffect(() => {
    // 그날 화면이 그려져 있을 때만 있다
    if (blockedPhoto)
      document
        .querySelector(`[data-photo-failed="${blockedPhoto}"]`)
        ?.scrollIntoView({ block: 'center' });
  }, [notice?.id, place?.menuDate]);

  // 다른 사람이 먼저 고쳤다는 알림은 주 줄 아래에 있어, 내려가 있으면 올려 보인다
  useEffect(() => {
    if (conflict) window.scrollTo(0, 0);
  }, [conflict?.id]);

  // 확인 창에는 실제로 저장되는 날을 적는다
  const uploadDays =
    dialog?.kind === 'upload'
      ? toUploadPayload(
          current.filter(({ menuDate }) => changedDates.includes(menuDate)),
          current.map(({ menuDate }) => menuDate).filter(isRegistered),
        )
          .payload.map(({ menuDate }) => shortOf(menuDate))
          .join(', ')
      : '';

  return (
    <div css={bottomSpaceCss}>
      {saved.isFetching && <Loading />}
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 16px 0;
        `}
      >
        <button type="button" aria-label="이전 주" onClick={movePrev} css={squareButtonCss}>
          <ChevronLeft size={20} aria-hidden />
        </button>
        <WeekPicker
          date={weekDate}
          week={getWeekOfMonth(weekDate)}
          range={weekRange(
            // 옮겨 갈 주를 불러오는 동안 화면은 옛 주라, 새 주의 날로 쓴다
            current.some(({ menuDate }) => dates.includes(menuDate))
              ? current.map(({ menuDate }) => menuDate)
              : buildWeek(weekDate, saved.data ?? [], template).map(({ menuDate }) => menuDate),
          )}
          rangeOf={(date) =>
            weekRange(buildWeek(date, [], template).map(({ menuDate }) => menuDate))
          }
          onPick={pickWeek}
        />
        <button type="button" aria-label="다음 주" onClick={moveNext} css={squareButtonCss}>
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      {conflict && (
        <div
          key={conflict.id}
          role="alert"
          css={css`
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 8px 16px 0;
            padding: 12px;
            border: 1px solid ${ERROR};
            border-radius: 10px;
            background: var(--background_color_02);
            font-size: 15px;
            line-height: 1.5;
            word-break: keep-all;
          `}
        >
          <span
            css={css`
              flex: 1;
            `}
          >
            {conflict.text}
          </span>
          {conflict.action && (
            <button
              type="button"
              onClick={conflict.action.run}
              css={css`
                flex: none;
                height: 48px;
                padding: 0 12px;
                border: 1px solid var(--color_06);
                border-radius: 10px;
                background: none;
                font-family: inherit;
                font-size: var(--font_size_14);
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
                cursor: pointer;
              `}
            >
              {conflict.action.label}
            </button>
          )}
        </div>
      )}
      {loadFailed ? (
        <div
          css={css`
            display: flex;
            justify-content: center;
            padding: 28px 16px;
          `}
        >
          <ErrorNotice onRetry={() => saved.refetch()} />
        </div>
      ) : (
        <>
          {/* 등록한 날이 있는 주는 그 템플릿으로 깔린 것이라 바꿀 수 없다 (BR-MENU-0016). 하나뿐이면 고를 것이 없다 */}
          {saved.data && !registered && templates.length > 1 && (
            <div
              css={css`
                padding: 8px 16px 0;
              `}
            >
              <TemplateSelect
                options={templates}
                value={template.templateId}
                onChange={changeTemplate}
              />
            </div>
          )}
          {day && (
            <>
              <div role="group" aria-label="요일" css={dayRowCss}>
                {week.days.map(({ menuDate }) => {
                  const changed = changedDates.includes(menuDate);
                  const noPhoto = input.photos.failedDates.includes(menuDate);
                  return (
                    <button
                      key={menuDate}
                      type="button"
                      aria-pressed={menuDate === day.menuDate}
                      aria-label={`${nameOf(menuDate)} ${md(menuDate)}${
                        changed ? ', 작성 중' : ''
                      }${noPhoto ? ', 사진 업로드 실패 있음' : ''}`}
                      onClick={() => {
                        rememberPlace(menuDate, null);
                        // 내려가 있으면 날 줄이 요일 줄 바로 아래에 오게 올린다
                        dayLine.current?.scrollIntoView({ block: 'nearest' });
                      }}
                    >
                      <span>{nameOf(menuDate)[0]}</span>
                      <span>{md(menuDate)}</span>
                      {(changed || noPhoto) && (
                        <i data-failed={noPhoto || undefined}>{noPhoto && '!'}</i>
                      )}
                    </button>
                  );
                })}
              </div>
              <div
                css={[
                  contentCss,
                  css`
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                  `,
                ]}
              >
                <div
                  ref={dayLine}
                  css={css`
                    display: flex;
                    align-items: center;
                    height: 48px;
                    /* 붙어 있는 요일 줄의 높이 */
                    scroll-margin-top: 64px;
                  `}
                >
                  <b
                    css={css`
                      font-size: var(--font_size_16);
                      font-weight: var(--font_weight_bold);
                      color: #000;
                    `}
                  >
                    {shortOf(day.menuDate)}
                  </b>
                  {isRegistered(day.menuDate) && (
                    <span
                      css={css`
                        margin-left: 8px;
                        font-size: var(--font_size_14);
                        color: var(--color_05);
                      `}
                    >
                      {changedDates.includes(day.menuDate) ? '고침' : '등록됨'}
                    </span>
                  )}
                  <div
                    css={css`
                      display: flex;
                      align-items: center;
                      margin-left: auto;
                      font-size: var(--font_size_14);
                      color: var(--color_05);
                    `}
                  >
                    <label
                      htmlFor="menu-holiday"
                      css={css`
                        display: flex;
                        align-items: center;
                        height: 48px;
                        padding-right: 8px;
                      `}
                    >
                      휴일
                    </label>
                    <ToggleSwitch
                      id="menu-holiday"
                      label={`${nameOf(day.menuDate)} 휴일`}
                      checked={day.holiday}
                      // 껐다 켜면 공휴일부터
                      onToggle={(holiday) => updateDay(day.menuDate, { holiday, closed: false })}
                    />
                  </div>
                  {isRegistered(day.menuDate) && (
                    <button
                      type="button"
                      aria-label={`${nameOf(day.menuDate)} 식단 삭제`}
                      onClick={() => setDeletingDay(day.menuDate)}
                      css={[
                        squareButtonCss,
                        css`
                          margin-left: 16px;
                          color: ${ERROR};
                        `,
                      ]}
                    >
                      <Trash2 size={20} aria-hidden />
                    </button>
                  )}
                </div>
                {day.holiday ? (
                  <OffKindPicker
                    day={nameOf(day.menuDate)}
                    closed={day.closed}
                    onChange={(closed) => updateDay(day.menuDate, { closed })}
                  />
                ) : day.corners.length === 0 ? (
                  <p css={emptyCss}>{NO_CORNER}</p>
                ) : (
                  week.meals.flatMap((meal) => {
                    const corners = cornerOrder(day.corners, meal.id);
                    if (corners.length === 0) return [];
                    return [
                      <h2 key={`meal-${meal.id}`} css={mealCss}>
                        {meal.name}
                      </h2>,
                      ...corners.map(({ corner, index }) => {
                        const title = `${meal.name} ${corner.cornerName}`;
                        const sticker = corner.detail?.dailyMenuCategory;
                        const lines = corner.lines.filter((line) => line.trim());
                        return (
                          <section
                            key={`${day.menuDate}-${index}`}
                            aria-label={title}
                            css={cornerCss}
                          >
                            <button
                              type="button"
                              onClick={() => rememberPlace(day.menuDate, index)}
                              css={cornerButtonCss}
                            >
                              <span
                                css={css`
                                  && {
                                    display: flex;
                                    align-items: center;
                                    gap: 8px;
                                    height: 24px;
                                    margin-bottom: 4px;
                                  }
                                `}
                              >
                                <b
                                  css={css`
                                    min-width: 0;
                                    overflow: hidden;
                                    text-overflow: ellipsis;
                                    white-space: nowrap;
                                    font-size: var(--font_size_16);
                                    font-weight: var(--font_weight_bold);
                                  `}
                                >
                                  {corner.cornerName}
                                </b>
                                <span
                                  css={css`
                                    flex: none;
                                    font-size: var(--font_size_14);
                                    color: var(--color_05);
                                  `}
                                >
                                  {corner.mainMealYn === 'Y' ? '메인' : '사이드'}
                                </span>
                                <ChevronRight
                                  size={16}
                                  aria-hidden
                                  css={css`
                                    flex: none;
                                    margin-left: -4px;
                                    color: var(--color_04);
                                  `}
                                />
                              </span>
                              {sticker && (
                                <span>
                                  <span
                                    css={[
                                      tagCss,
                                      css`
                                        display: inline-block;
                                        max-width: 100%;
                                        overflow: hidden;
                                        text-overflow: ellipsis;
                                        white-space: nowrap;
                                        vertical-align: top;
                                        box-sizing: border-box;
                                        padding: 0 8px;
                                        border-radius: 10px;
                                      `,
                                      stickerOnCss,
                                    ]}
                                  >
                                    {sticker}
                                  </span>
                                </span>
                              )}
                              {lines.length === 0 ? (
                                <span
                                  css={css`
                                    color: var(--color_05);
                                  `}
                                >
                                  메뉴 적기
                                </span>
                              ) : (
                                lines.map((line, i) => <span key={i}>{line}</span>)
                              )}
                            </button>
                            <PhotoSlot input={input} menuDate={day.menuDate} cornerIndex={index} />
                            <PhotoFailed
                              input={input}
                              menuDate={day.menuDate}
                              cornerIndex={index}
                              css={css`
                                grid-column: 1 / -1;
                                margin-top: 12px;
                              `}
                            />
                          </section>
                        );
                      }),
                    ];
                  })
                )}
              </div>
            </>
          )}
          {!day && saved.data && <p css={emptyCss}>{NO_CORNER}</p>}
        </>
      )}
      <div data-bottom-bar css={bottomBarCss}>
        {sending && <p css={bottomNoteCss}>사진을 다 올리면 등록할 수 있어요</p>}
        {!sending && unsaved && savedAt !== null && (
          <p css={bottomNoteCss}>임시 저장됨 {new Date(savedAt).toTimeString().slice(0, 5)}</p>
        )}
        {showNext && (
          <button
            type="button"
            onClick={() => {
              const [first] = week.meals.flatMap(({ id }) => cornerOrder(nextDay.corners, id));
              goTo(nextDay.menuDate, first?.index ?? null);
            }}
          >
            {nameOf(nextDay.menuDate)} 메뉴 적기
          </button>
        )}
        <button
          type="button"
          data-primary
          aria-disabled={loadFailed || !canRegister || registering}
          onClick={() => !loadFailed && canRegister && !registering && askUpload()}
        >
          {registering ? '등록 중' : editing ? '수정하기' : '등록하기'}
        </button>
      </div>
      {editorOpen && (
        <CornerEditor
          input={input}
          menuDate={day.menuDate}
          cornerIndex={openCorner}
          onMove={(cornerIndex) => rememberPlace(day.menuDate, cornerIndex)}
          onClose={() => rememberPlace(day.menuDate, null)}
        />
      )}
      {/* 충돌 알림은 주 줄 아래 상자에 있어 겹쳐 띄우지 않는다 */}
      {/* 코너 적기는 알림을 스스로 띄운다 */}
      {notice && !notice.persist && !editorOpen && (
        <Toast key={notice.id} done={notice.done} onClose={closeNotice}>
          {notice.text}
        </Toast>
      )}
      {deletingDay && (
        <AdminDialog
          title={`${nameOf(deletingDay)} 식단을 삭제할까요?`}
          description="이용자 화면에서도 바로 사라져요."
          confirmText="삭제"
          danger
          onCancel={() => setDeletingDay(null)}
          onConfirm={() => {
            setDeletingDay(null);
            removeDay(deletingDay);
          }}
        />
      )}
      {dialog && (
        <AdminDialog
          {...dialog}
          key={dialog.kind}
          description={
            uploadDays
              ? [uploadDays, dialog.description].filter(Boolean).join('. ')
              : dialog.description
          }
        />
      )}
    </div>
  );
};

export default MenuInputMobile;
