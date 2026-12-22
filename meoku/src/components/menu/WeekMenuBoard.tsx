// 주간 식단 표 (PC). 메인 화면과 관리자 미리보기가 같이 쓴다.
// 요일 = 열, 구역(메인/사이드) = 행. CSS grid subgrid 로 같은 구역 높이를 모든 요일이 공유한다.
// 구역 안 메뉴가 1개면 구역 전체를 쓰고(특식), 여러 개면 나눠 쓴다.
import { css } from '@emotion/react';
import { TextB16, TextB20, TextR16 } from '../common/Text';
import { BoardDetail, toMealSections } from '../../utils/menuSections';
import icNewTag from '../../assets/icNewTag.svg';

export interface BoardDay {
  dayWeek?: string;
  day: number | string;
  isToday: boolean;
  holidayFg?: string | null;
  menuDetailsList?: BoardDetail[];
  /** 템플릿상 그날 운영하는 식사. 없으면 모든 식사를 운영하는 날로 본다 */
  meals?: string[];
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

// 메인 구역 메뉴 칸 높이: 1개 = 구역 전체(병합), 2개 = 기존 한식/일품 높이, 3개 이상 = 균등 분할
const mainHeights = (count: number, main: (typeof LAYOUT)['lunch']['main']) => {
  if (count <= 1) return [main.total];
  if (count === 2) return main.twoHeights;
  const each = Math.floor((main.total - main.gap * (count - 1)) / count);
  return Array(count).fill(each);
};

export const showName = (value?: string | null) => (value === 'N/A' ? '' : (value ?? ''));

interface DayMenu {
  menuDate?: string;
  holidayFg?: string | null;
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
      background-color: #e2b04a;
      color: #3a2804;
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
}) => {
  const compact = width <= 152;
  const items = (detail.subBridgeList ?? []).filter((item) => showName(item.menuItemName).trim());
  return (
    <>
      <TextB20
        css={css`
          margin-top: ${side && !isFirstBlock ? 20 : 0}px;
        `}
      >
        {showName(detail.menuDetailsName)}
      </TextB20>
      {items.map((item, index) => {
        const isFirst = index === 0;
        const isLast = index === items.length - 1;
        // NEW 는 메인 코너의 앞 2줄(빈 줄을 뺀 차례)에만 (audit 72). 사이드 블록은 newTagIds 가 비어 온다
        const isNew =
          index < 2 && item.menuItemId != null && newTagIds.includes(Number(item.menuItemId));
        return (
          <TextR16
            key={`${item.menuItemId ?? 'item'}-${index}`}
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
                      ? Math.round((bigFontSize(showName(item.menuItemName), compact) - 18) / 2) + 3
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
        );
      })}
    </>
  );
};

// 메인 메뉴 칸: 기존처럼 폭 242 상자 안에 [제목·메뉴·구분선]을 가운데 정렬.
// 병합 칸은 구분선을 칸 맨 아래(옆 요일 일품 구분선과 같은 높이)에 두고 메뉴만 가운데 정렬한다.
const MainBlock = ({
  height,
  merged,
  hrGap,
  children,
}: {
  height: number;
  merged: boolean;
  hrGap: number;
  children: JSX.Element;
}) => (
  <div
    css={css`
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      align-self: center;
      width: 100%;
      min-height: ${height}px;
      flex: ${merged ? 1 : '0 0 auto'};
    `}
  >
    {merged ? (
      <>
        <div
          css={css`
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
          `}
        >
          {children}
        </div>
        <hr
          css={css`
            margin: ${hrGap}px 0 13px;
            width: 88%;
            border: none;
            border-top: var(--border_default);
          `}
        />
      </>
    ) : (
      <>
        {children}
        <hr
          css={css`
            margin-top: ${hrGap}px;
            width: 88%;
            border: none;
            border-top: var(--border_default);
          `}
        />
      </>
    )}
  </div>
);

const WeekMenuBoard = ({
  days,
  meal,
  layout: layoutName,
  width = 220,
  newTagIds = [],
}: WeekMenuBoardProps) => {
  const layout = LAYOUT[layoutName];
  // 하루의 이 식사 [메인, 사이드]. 준비 안 된 날은 null
  const sectionsByDay = days.map((day) => {
    if (!isReady(day)) return null;
    const section = toMealSections(day.menuDetailsList ?? []).find(({ name }) => name === meal);
    return section ? [section.main, section.side] : [[], []];
  });
  // 그 주에 메뉴가 가장 많은 날보다 적은 날의 메인 구역 = 병합 표시
  const maxMainCount = Math.max(0, ...sectionsByDay.map((s) => s?.[0].length ?? 0));

  return (
    <div
      css={css`
        display: grid;
        grid-template-columns: repeat(${days.length}, ${width}px);
        grid-template-rows: 44px ${layout.rows};
        column-gap: 20px;
        justify-content: center;
        margin-top: 10px;
      `}
    >
      {days.map((day, dayIndex) => {
        const sections = sectionsByDay[dayIndex];
        const mealDetails = sections ? sections.flat() : [];
        // 그날 이 식사가 없음: 등록한 날에 이 식사 칸이 없거나, 등록 전인데 템플릿상 운영하지 않음
        const closed = sections
          ? mealDetails.length === 0
          : day.holidayFg !== 'Y' && day.meals !== undefined && !day.meals.includes(meal);
        const sticker = mealDetails
          .find((d) => d.dailyMenuCategory?.trim())
          ?.dailyMenuCategory?.trim();
        return (
          <div
            key={dayIndex}
            css={css`
              position: relative;
              display: grid;
              grid-row: 1 / span 3;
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
            {sections && !closed ? (
              sections.map((rowDetails, rowIndex) => (
                <div
                  key={rowIndex}
                  css={css`
                    display: flex;
                    flex-direction: column;
                    gap: ${rowIndex === 0 ? layout.main.gap : 0}px;
                    padding: ${rowIndex === 0 ? layout.main.padding : layout.side.padding};
                  `}
                >
                  {rowIndex === 0 ? (
                    rowDetails.map((detail, blockIndex, blocks) => {
                      const merged = blocks.length === 1 && maxMainCount > 1;
                      return (
                        <MainBlock
                          key={blockIndex}
                          height={mainHeights(blocks.length, layout.main)[blockIndex]}
                          merged={merged}
                          hrGap={layout.main.hrGap}
                        >
                          <MenuItems
                            detail={detail}
                            merged={merged}
                            side={false}
                            isFirstBlock={blockIndex === 0}
                            isLastBlock={blockIndex === blocks.length - 1}
                            firstItemGap={12}
                            isToday={day.isToday}
                            newTagIds={newTagIds}
                            width={width}
                          />
                        </MainBlock>
                      );
                    })
                  ) : (
                    <div
                      css={css`
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        ${layout.side.box}
                      `}
                    >
                      {rowDetails.map((detail, blockIndex, blocks) => (
                        <MenuItems
                          key={blockIndex}
                          detail={detail}
                          merged={false}
                          side
                          isFirstBlock={blockIndex === 0}
                          isLastBlock={blockIndex === blocks.length - 1}
                          firstItemGap={layout.side.firstItemGap}
                          isToday={day.isToday}
                          newTagIds={[]}
                          width={width}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div
                css={css`
                  grid-row: 2 / span 2;
                  display: flex;
                  justify-content: center;
                  align-items: center;
                `}
              >
                <TextB20
                  css={css`
                    color: ${closed ? 'var(--color_04)' : 'inherit'};
                  `}
                >
                  {closed ? '운영 없음' : day.holidayFg === 'Y' ? '공휴일' : '준비중입니다.'}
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
