// 주간 식단 표 (PC). 메인 화면과 관리자 미리보기가 같이 쓴다.
// 요일 = 열, n번째 칸 = 행. CSS grid subgrid 로 같은 위치의 칸 높이를 모든 요일이 공유한다.
// 하루만 끼어든 특식은 바로 아래 코너와 한 칸을 써서 다른 요일과 줄이 맞는다(toCornerCells).
// 코너는 관리자가 놓은 차례대로 그린다(audit 77). 메인은 크게, 사이드는 작게.
import { css } from '@emotion/react';
import { Fragment } from 'react';
import { TextB16, TextB20, TextR16 } from '../common/Text';
import {
  BoardDetail,
  CornerCell,
  isMainCorner,
  toCornerCells,
  toMealSections,
} from '../../utils/menuSections';
import { offName } from '../../utils/menuWeek';
import icNewTag from '../../assets/icNewTag.svg';
import { CornerActions, CornerOpenButton, CornerTitle } from './CornerBox';
import { STICKER_GOLD, STICKER_TEXT } from './stickerColor';

export interface BoardDay {
  dayWeek?: string;
  day: number | string;
  isToday: boolean;
  /** 'YYYY-MM-DD'. 이용자 식단표에만 있다 */
  iso?: string;
  holidayFg?: string | null;
  restaurantOpenFg?: string | null;
  menuDetailsList?: BoardDetail[];
  /** 템플릿상 그날 운영하는 식사. 없으면 모든 식사를 운영하는 날로 본다 */
  meals?: string[];
  /** 아직 불러오는 중이라 등록했는지 모른다 */
  loading?: boolean;
}

export type MealLayout = 'lunch' | 'dinner';

interface WeekMenuBoardProps {
  days: BoardDay[];
  /** 식사 이름 */
  meal: string;
  /** 메인 코너가 2개 이상이면 지금 점심 크기, 1개면 지금 저녁 크기 */
  layout: MealLayout;
  /** 열 폭. 5일 이하 220, 6일 180, 7일 152 */
  width?: number;
  newTagIds?: number[];
  /** 없으면 코너가 눌리지 않고 엄지도 없다 */
  corners?: CornerActions;
}

// 기존 DailyMenu / DailyDinnerMenu 치수를 그대로 쓴다 (운영 화면 www.meoku.info 와 픽셀 비교함).
// 점심 메인: 위 20 + 한식 186 + 간격 10 + 일품 176 = 392 / 점심 사이드: 위 10 + 174
// 석식 메인: 200 / 석식 사이드: 위 10 + 60 + 아래 10
const LAYOUT = {
  lunch: {
    rows: 'minmax(392px, auto) minmax(184px, auto)',
    main: { padding: '20px 0 0', gap: 10, total: 372, twoHeights: [186, 176], hrGap: 20 },
    side: { padding: '10px 0 0', box: 'min-height: 174px;', firstItemGap: 12 },
    cardMarginBottom: 0,
  },
  dinner: {
    rows: 'minmax(200px, auto) minmax(80px, auto)',
    main: { padding: '0', gap: 0, total: 200, twoHeights: [100, 100], hrGap: 16 },
    // shortcut: 기존처럼 높이 60 고정(내용이 넘쳐도 그대로). 석식 사이드 줄이 늘면 min-height 로 바꾼다.
    side: { padding: '10px 0 10px', box: 'height: 60px;', firstItemGap: 8 },
    cardMarginBottom: 30,
  },
};

export const showName = (value?: string | null) => (value === 'N/A' ? '' : (value ?? ''));

interface DayMenu {
  menuDate?: string;
  holidayFg?: string | null;
  restaurantOpenFg?: string | null;
  menuDetailsList?: BoardDetail[];
}

// 메인·관리자 미리보기 공용: 요일 칸마다 그날 식단을 날짜(일)로 찾아 붙인다.
// 서버는 식단 있는 날만 주므로 순서로 붙이면 요일이 밀린다. menuDate 가 없는 기본값만 순서로 둔다.
export const toBoardDays = (
  dayArr: [string | undefined, number, ...unknown[]][],
  menus: DayMenu[] | undefined,
  isToday: (day: number) => boolean,
): BoardDay[] => {
  const list = menus ?? [];
  const byDate = list.some((menu) => menu?.menuDate);
  return dayArr.map(([dayWeek, day], index) => {
    const menu = byDate ? list.find((m) => Number(m?.menuDate?.slice(8, 10)) === day) : list[index];
    return {
      dayWeek,
      day,
      isToday: isToday(day),
      holidayFg: menu?.holidayFg,
      restaurantOpenFg: menu?.restaurantOpenFg,
      menuDetailsList: menu?.menuDetailsList,
    };
  });
};

// 메뉴 줄이 하나도 안 적힌 날은 준비중 (관리자 화면의 빈 기본 틀도 메인과 똑같이 준비중으로 보인다)
export const isReady = (day: BoardDay) =>
  day.holidayFg === 'N' &&
  (day.menuDetailsList ?? []).some((detail) =>
    (detail.subBridgeList ?? []).some((item) => showName(item.menuItemName).trim()),
  );

// 디자인 5-1: 특식 메인 요리 글자 크기 (7자 이하 28 / 8~9자 24 / 10자 이상 18)
const bigFontSize = (name: string, compact = false) => {
  const size = name.length <= 7 ? 28 : name.length <= 9 ? 24 : 18;
  // 7일 열(폭 152)이면 한 단계 줄인다
  return compact ? ({ 28: 24, 24: 18, 18: 16 }[size] ?? size) : size;
};

// top/right: PC 는 카드 밖으로 걸치게(-20/-16), 모바일은 카드 안쪽에 둔다
export const Sticker = ({
  text,
  top = -20,
  right = -16,
}: {
  text: string;
  top?: number;
  right?: number;
}) => (
  <div
    role="img"
    aria-label={text}
    css={css`
      position: absolute;
      top: ${top}px;
      right: ${right}px;
      z-index: 1;
      display: flex;
      justify-content: center;
      align-items: center;
      width: 56px;
      height: 56px;
      padding: 6px;
      box-sizing: border-box;
      border-radius: 50%;
      background-color: ${STICKER_GOLD};
      color: ${STICKER_TEXT};
      font-size: 11.5px;
      font-weight: bold;
      line-height: 1.2;
      text-align: center;
      word-break: keep-all;
      transform: rotate(8deg);
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    `}
  >
    {text}
  </div>
);

const MenuItems = ({
  detail,
  merged,
  side,
  isFirstBlock,
  isLastBlock,
  firstItemGap,
  isToday,
  newTagIds,
  width,
  menuDate,
  mealName,
  corners,
  inset,
}: {
  detail: BoardDetail;
  merged: boolean;
  side: boolean;
  isFirstBlock: boolean;
  isLastBlock: boolean;
  firstItemGap: number;
  isToday: boolean;
  newTagIds: number[];
  width: number;
  menuDate?: string;
  mealName: string;
  corners?: CornerActions;
  /** 누르는 칸이 이 상자에서 벗어나는 만큼 */
  inset: string;
}) => {
  const compact = width <= 152;
  const items = (detail.subBridgeList ?? []).filter((item) => showName(item.menuItemName).trim());
  const corner = { detail, menuDate, mealName, actions: corners };
  return (
    <>
      <CornerOpenButton {...corner} inset={inset} />
      <CornerTitle {...corner} width={width}>
        <TextB20
          css={css`
            margin-top: ${side && !isFirstBlock ? 20 : 0}px;
          `}
        >
          {showName(detail.menuDetailsName)}
        </TextB20>
      </CornerTitle>
      {items.map((item, index) => {
        const isFirst = index === 0;
        const isLast = index === items.length - 1;
        // NEW 는 메인 코너의 앞 2줄(빈 줄을 뺀 차례)에만 (audit 72). 사이드 블록은 newTagIds 가 비어 온다
        const isNew =
          index < 2 && item.menuItemId != null && newTagIds.includes(Number(item.menuItemId));
        return (
          <Fragment key={`${item.menuItemId ?? 'item'}-${index}`}>
            <TextR16
              css={css`
                margin-top: ${isFirst ? firstItemGap : 6}px;
                max-width: ${isNew ? width - 52 : width - 24}px;
                text-align: center;
                word-break: keep-all;
                overflow-wrap: anywhere;
                ${side && isLastBlock && isLast ? 'margin-bottom: 30px;' : ''}
                ${merged && isFirst
                  ? `font-size: ${bigFontSize(showName(item.menuItemName), compact)}px; font-weight: bold; line-height: 1.35;`
                  : ''}
              color: ${isToday && isFirst && !side ? 'var(--color_01)' : 'inherit'};
              `}
            >
              <span
                css={css`
                  position: relative;
                `}
              >
                {isNew && (
                  <img
                    css={css`
                      position: absolute;
                      top: ${merged && isFirst
                        ? Math.round((bigFontSize(showName(item.menuItemName), compact) - 18) / 2) +
                          3
                        : 1}px;
                      left: -20px;
                    `}
                    src={icNewTag}
                    alt="New Tag"
                  />
                )}
                {showName(item.menuItemName)}
              </span>
            </TextR16>
          </Fragment>
        );
      })}
    </>
  );
};

/** 끼어든 코너 하나 */
const extraCss = css`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

// 메인 메뉴 칸: 기존처럼 폭 242 상자 안에 [제목·메뉴·구분선]을 가운데 정렬.
interface Placed {
  detail: BoardDetail;
  /** 같은 칸 위쪽에 먼저 그리는 끼어든 코너 */
  extras: BoardDetail[];
  main: boolean;
  /** 0부터. 같은 위치(n번째 코너)끼리 같은 줄 */
  row: number;
  span: number;
  /** 특식: 메인 코너가 1개뿐인 날, 그 칸이 다른 날 메인 줄들을 합친 높이를 쓴다 */
  merged: boolean;
}

// 하루의 이 식사 코너를 관리자가 놓은 차례대로 줄에 놓는다 (audit 77)
const placeCorners = (
  list: CornerCell<BoardDetail>[],
  maxMain: number,
  canMerge: boolean,
): Placed[] => {
  const mains = list.filter(({ detail }) => isMainCorner(detail)).length;
  // 특식 병합: 메인이 1개뿐이고 맨 위에 있을 때만. 메인을 섞어 놓은 날은 병합하지 않는다
  const mergeFirst = canMerge && mains === 1 && maxMain > 1 && isMainCorner(list[0].detail);
  return list.map(({ detail, extras }, i) => ({
    detail,
    extras,
    main: isMainCorner(detail),
    row: mergeFirst && i > 0 ? i + maxMain - 1 : i,
    span: mergeFirst && i === 0 ? maxMain : 1,
    merged: mergeFirst && i === 0,
  }));
};

const WeekMenuBoard = ({
  days,
  meal,
  layout: layoutName,
  width = 220,
  newTagIds = [],
  corners,
}: WeekMenuBoardProps) => {
  const layout = LAYOUT[layoutName];
  // 하루의 이 식사 코너(차례 그대로). 준비 안 된 날은 null
  const cornersByDay = days.map((day) =>
    isReady(day)
      ? (toMealSections(day.menuDetailsList ?? []).find(({ name }) => name === meal)?.all ?? [])
      : null,
  );
  const cells = toCornerCells(cornersByDay.map((list) => list ?? []));
  const listByDay = cornersByDay.map((list, i) => list && cells[i]);
  const isMainCell = ({ detail }: CornerCell<BoardDetail>) => isMainCorner(detail);
  const maxMain = Math.max(0, ...listByDay.map((list) => list?.filter(isMainCell).length ?? 0));
  // 특식 병합은 모든 날이 메인을 위에 모아 둔 주에서만 한다(지금 화면과 같은 경우).
  // 메인·사이드를 섞어 놓은 주는 합칠 줄이 메인 줄이 아니므로 병합하지 않고 차례대로 그린다
  const mainsFirst = listByDay.every(
    (list) =>
      !list || list.every((cell, i) => isMainCell(cell) === i < list.filter(isMainCell).length),
  );
  const placedByDay = listByDay.map((list) =>
    list ? placeCorners(list, maxMain, mainsFirst) : null,
  );
  // 줄 수: 가장 긴 날 (같은 위치끼리 높이를 맞춘다)
  const rowCount = Math.max(
    1,
    ...placedByDay.map((placed) => (placed ?? []).reduce((n, p) => Math.max(n, p.row + p.span), 0)),
  );
  // 메인 칸 높이: 지금 한식/일품 높이. 그 주 메인이 1개뿐이면 지금처럼 전체
  const mainHeight = (row: number, merged: boolean) =>
    merged || maxMain <= 1
      ? layout.main.total
      : row === 0
        ? layout.main.twoHeights[0]
        : layout.main.twoHeights[1];

  return (
    <div
      css={css`
        display: grid;
        grid-template-columns: repeat(${days.length}, ${width}px);
        grid-template-rows: 44px repeat(${rowCount}, auto);
        column-gap: 20px;
        justify-content: center;
        margin-top: 10px;
      `}
    >
      {days.map((day, dayIndex) => {
        const placed = placedByDay[dayIndex];
        // 그날 이 식사가 없음: 등록한 날에 이 식사 칸이 없거나, 등록 전인데 템플릿상 운영하지 않음
        const closed = placed
          ? placed.length === 0
          : day.holidayFg !== 'Y' && day.meals !== undefined && !day.meals.includes(meal);
        const sticker = (placed ?? [])
          .flatMap(({ detail, extras }) => [...extras, detail])
          .find((d) => d.dailyMenuCategory?.trim())
          ?.dailyMenuCategory?.trim();
        return (
          <div
            key={dayIndex}
            css={css`
              position: relative;
              display: grid;
              grid-row: 1 / span ${rowCount + 1};
              grid-template-rows: subgrid;
              grid-template-columns: minmax(
                0,
                1fr
              ); /* 메뉴 상자(폭 242)가 카드 폭 220 을 넓히지 않게 */
              min-width: 0;
              box-shadow: var(--shadow_card);
              border: var(--border_default);
              border-radius: var(--radius_card);
              background-color: var(--background_color_02);
              margin-bottom: ${layout.cardMarginBottom}px;
            `}
          >
            {sticker && <Sticker text={sticker} />}
            <div
              css={css`
                display: flex;
                justify-content: center;
                align-items: center;
                background-color: ${day.isToday ? 'var(--color_01)' : 'var(--color_02)'};
                border-radius: var(--radius_card_inner) var(--radius_card_inner) 0 0;
              `}
            >
              <TextB16
                css={css`
                  color: ${day.isToday ? '#ffffff' : 'black'};
                `}
              >{`${day.dayWeek}(${day.day})`}</TextB16>
            </div>
            {placed && !closed ? (
              placed.map(({ detail, extras, main, row, span, merged }, index) => (
                // 칸은 그 줄 높이를 다 쓰고(같은 순번끼리 요일 높이가 같음) 메뉴는 칸 가운데,
                // 코너 사이 구분선은 칸 맨 아래라 요일끼리 같은 높이에 그어진다
                <div
                  key={index}
                  css={css`
                    grid-row: ${row + 2} / span ${span};
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    padding-top: ${row === 0 ? (main ? 20 : 10) : main ? layout.main.gap : 10}px;
                    ${layoutName === 'dinner' && row === 0 && main && extras.length === 0
                      ? 'padding-top: 0;'
                      : ''}
                  `}
                >
                  {extras.map((extra, i) => (
                    <Fragment key={i}>
                      <div css={extraCss}>
                        <MenuItems
                          detail={extra}
                          merged={false}
                          side={!isMainCorner(extra)}
                          isFirstBlock
                          isLastBlock={false}
                          firstItemGap={12}
                          isToday={day.isToday}
                          newTagIds={isMainCorner(extra) ? newTagIds : []}
                          width={width}
                          menuDate={day.iso}
                          mealName={meal}
                          corners={corners}
                          inset="-4px 8px"
                        />
                      </div>
                      <hr
                        css={css`
                          width: 88%;
                          margin: 16px 0;
                          border: none;
                          border-top: 1px dashed var(--color_03);
                        `}
                      />
                    </Fragment>
                  ))}
                  <div
                    css={css`
                      position: relative;
                      display: flex;
                      flex: 1;
                      flex-direction: column;
                      justify-content: center;
                      align-items: center;
                      width: 100%;
                      min-height: ${main && extras.length === 0
                        ? mainHeight(row, merged)
                        : layoutName === 'dinner'
                          ? 60
                          : 0}px;
                    `}
                  >
                    <MenuItems
                      detail={detail}
                      merged={merged}
                      side={!main}
                      isFirstBlock
                      isLastBlock={index === placed.length - 1}
                      firstItemGap={main ? 12 : layout.side.firstItemGap}
                      isToday={day.isToday}
                      newTagIds={main ? newTagIds : []}
                      width={width}
                      menuDate={day.iso}
                      mealName={meal}
                      corners={corners}
                      inset={[
                        // 저녁 첫 칸은 요일 머리에 붙어 있고, 마지막 칸은 카드 끝까지 내려온다
                        `${main ? (layoutName === 'dinner' && row === 0 ? 6 : 0) : -4}px`,
                        `${width < 220 ? 4 : 8}px`,
                        `${index === placed.length - 1 ? 8 : main ? 0 : -4}px`,
                      ].join(' ')}
                    />
                  </div>
                  {index < placed.length - 1 && (
                    <hr
                      css={css`
                        width: 88%;
                        margin: ${main ? layout.main.hrGap : 10}px 0 0;
                        border: none;
                        border-top: var(--border_default);
                      `}
                    />
                  )}
                </div>
              ))
            ) : (
              <div
                css={css`
                  grid-row: 2 / span ${rowCount};
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  min-height: ${layoutName === 'lunch' ? 576 : 280}px;
                `}
              >
                <TextB20
                  css={css`
                    color: ${closed ? 'var(--color_04)' : 'inherit'};
                  `}
                >
                  {closed
                    ? '운영 없음'
                    : day.holidayFg === 'Y'
                      ? offName(day.restaurantOpenFg)
                      : day.loading
                        ? ''
                        : '준비중입니다.'}
                </TextB20>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WeekMenuBoard;
