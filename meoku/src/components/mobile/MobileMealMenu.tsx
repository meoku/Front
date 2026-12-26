// 모바일 하루 한 끼(점심/저녁). PC 와 같은 공용 규칙(구역 나누기·준비중 판단·스티커)을 쓰고, 칸 모양은 기존 모바일 그대로.
// 저장된 메뉴 칸과 적힌 줄만 그린다.
import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { TextB16, TextB20, TextR16 } from '../common/Text';
import { isMainCorner, toMealSections } from '../../utils/menuSections';
import icNewTag from '../../assets/icNewTag.svg';
import LikeButton from '../community/LikeButton';
import { BoardDay, MenuLikes, Sticker, isReady, showName } from '../menu/WeekMenuBoard';

const MobileMainDiv = styled.div`
  display: flex;
  justify-content: center;
`;

const MobileMainMenuDiv = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 80%;
  border-radius: var(--radius_mobile);
  background-color: var(--background_color_02);
  box-shadow: var(--shadow_card);
  border: var(--border_default);
  box-sizing: border-box;
  margin: 0.4rem auto;
  padding: 1rem 0;
`;

interface MobileMealMenuProps {
  day: BoardDay;
  /** 식사 이름 */
  meal: string;
  /** 그 주 식단표의 첫 식사인가 */
  first: boolean;
  /** NEW 가 붙은 메뉴 번호 */
  newTagIds: number[];
  /** 없으면 하트를 그리지 않는다 */
  likes?: MenuLikes;
}

const MobileMealMenu = ({ day, meal, first, newTagIds, likes }: MobileMealMenuProps) => {
  const label = meal;
  const section = isReady(day)
    ? toMealSections(day.menuDetailsList ?? []).find(({ name }) => name === meal)
    : undefined;
  // 관리자가 놓은 코너 차례대로 쌓는다 (audit 77)
  const details = section ? section.all : [];
  // 그날 이 식사가 없음: 등록한 날에 이 식사 칸이 없거나, 등록 전인데 템플릿상 운영하지 않음
  const closed = isReady(day)
    ? details.length === 0
    : day.holidayFg !== 'Y' && day.meals !== undefined && !day.meals.includes(meal);

  if (!isReady(day) && !closed) {
    // 준비중/공휴일 카드는 첫 식사 자리에만 하나 (기존과 같음)
    if (!first) return null;
    return (
      <MobileMainDiv>
        <div
          css={css`
            margin: 12px 9px 0;
            width: 80%;
            box-shadow: var(--shadow_card);
            border: var(--border_default);
            box-sizing: border-box;
            border-radius: var(--radius_card);
            background-color: var(--background_color_02);
          `}
        >
          <div
            css={css`
              display: flex;
              justify-content: center;
              align-items: center;
              height: 44px;
              background-color: var(--color_05);
              color: var(--background_color_02);
              border-radius: var(--radius_card_inner) var(--radius_card_inner) 0 0;
            `}
          >
            <TextB16>{`${day.dayWeek}(${day.day})`}</TextB16>
          </div>
          <div
            css={css`
              display: flex;
              justify-content: center;
              align-items: center;
              height: 576px;
              color: var(--color_05);
            `}
          >
            <TextB20>
              {day.holidayFg === 'Y' ? '공휴일' : day.loading ? '' : '준비중입니다.'}
            </TextB20>
          </div>
        </div>
      </MobileMainDiv>
    );
  }

  const sticker = details.find((d) => d.dailyMenuCategory?.trim())?.dailyMenuCategory?.trim();

  return (
    <>
      <MobileMainDiv>
        <div
          css={css`
            display: flex;
            justify-content: space-between;
            align-items: center;
            width: 80%;
            height: 38px;
            margin-top: 12px;
            padding: 0 1.2rem;
            box-sizing: border-box;
            border-radius: var(--radius_mobile);
            background-color: ${day.isToday ? 'var(--color_01)' : 'var(--color_05)'};
            color: var(--background_color_02);
          `}
        >
          <TextB16>{`${day.dayWeek}(${day.day})`}</TextB16>
          <TextB16>{label}</TextB16>
        </div>
      </MobileMainDiv>
      {closed && (
        <MobileMainDiv>
          <div
            css={css`
              box-sizing: border-box;
              width: 80%;
              margin: 0.4rem auto;
              padding: 14px 0;
              border: 1px dashed var(--color_03);
              border-radius: var(--radius_mobile);
              background: var(--background_color_01);
              text-align: center;
              color: var(--color_04);
            `}
          >
            <TextB16>운영 없음</TextB16>
          </div>
        </MobileMainDiv>
      )}
      {details.map((detail, index) => {
        const items = (detail.subBridgeList ?? []).filter((item) =>
          showName(item.menuItemName).trim(),
        );
        return (
          <MobileMainDiv key={index}>
            <MobileMainMenuDiv>
              {index === 0 && sticker && <Sticker text={sticker} />}
              <TextB16
                css={css`
                  margin-bottom: 0.5rem;
                `}
              >
                {showName(detail.menuDetailsName)}
              </TextB16>
              {items.map((item, itemIndex) => {
                // NEW 는 메인 코너의 앞 2줄에만 (audit 72, PC 와 같은 기준)
                const isNew =
                  isMainCorner(detail) &&
                  itemIndex < 2 &&
                  item.menuItemId != null &&
                  newTagIds.includes(Number(item.menuItemId));
                const likeId =
                  isMainCorner(detail) && itemIndex === 0 && item.menuItemId != null
                    ? Number(item.menuItemId)
                    : undefined;
                const showLike = likes && likeId !== undefined;
                return (
                  <TextR16
                    key={`${item.menuItemId ?? 'item'}-${itemIndex}`}
                    css={css`
                      margin-top: 0.5rem;
                      ${showLike
                        ? 'position: relative; align-self: stretch;'
                        : isNew
                          ? 'max-width: calc(100% - 52px);'
                          : ''}
                      text-align: center;
                    `}
                  >
                    <>
                      <span
                        css={css`
                          position: relative;
                          /* 오른쪽 하트 자리(50)와 겹치지 않게 양옆을 비운다 */
                          ${showLike
                            ? 'display: inline-block; max-width: min(200px, calc(100% - 104px));'
                            : ''}
                        `}
                      >
                        {isNew && (
                          <img
                            src={icNewTag}
                            alt="NEW"
                            css={css`
                              position: absolute;
                              top: -1px;
                              left: -22px;
                              max-width: none;
                            `}
                          />
                        )}
                        {showName(item.menuItemName)}
                      </span>
                      {showLike && (
                        <LikeButton
                          name={showName(item.menuItemName)}
                          {...likes.get(likeId)}
                          onToggle={likes.toggle && (() => likes.toggle?.(likeId))}
                          variant="menu"
                        />
                      )}
                    </>
                  </TextR16>
                );
              })}
            </MobileMainMenuDiv>
          </MobileMainDiv>
        );
      })}
    </>
  );
};

export default MobileMealMenu;
