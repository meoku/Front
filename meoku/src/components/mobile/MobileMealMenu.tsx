// 모바일 하루 한 끼(점심/저녁). PC 와 같은 공용 규칙(구역 나누기·준비중 판단·스티커)을 쓰고, 칸 모양은 기존 모바일 그대로.
// 저장된 메뉴 칸과 적힌 줄만 그린다.
import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { TextB16, TextB20, TextR16 } from '../common/Text';
import { SECTION, toSections } from '../../utils/menuSections';
import { BoardDay, Sticker, isReady, showName } from '../menu/WeekMenuBoard';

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

const MEAL = {
  lunch: { label: '점심', sections: [SECTION.LUNCH_MAIN, SECTION.LUNCH_SIDE] },
  dinner: { label: '저녁', sections: [SECTION.DINNER_MAIN, SECTION.DINNER_SIDE] },
};

interface MobileMealMenuProps {
  day: BoardDay;
  meal: 'lunch' | 'dinner';
}

const MobileMealMenu = ({ day, meal }: MobileMealMenuProps) => {
  const { label, sections: mealSections } = MEAL[meal];

  if (!isReady(day)) {
    // 준비중/공휴일 카드는 점심 자리에만 하나 (기존과 같음)
    if (meal === 'dinner') return null;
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
            <TextB20>{day.holidayFg === 'Y' ? '공휴일' : '준비중입니다.'}</TextB20>
          </div>
        </div>
      </MobileMainDiv>
    );
  }

  const sections = toSections(day.menuDetailsList ?? []);
  const details = mealSections.flatMap((s) => sections[s]);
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
              {items.map((item, itemIndex) => (
                <TextR16
                  key={`${item.menuItemId ?? 'item'}-${itemIndex}`}
                  css={css`
                    margin-top: 0.5rem;
                    text-align: center;
                  `}
                >
                  {showName(item.menuItemName)}
                </TextR16>
              ))}
            </MobileMainMenuDiv>
          </MobileMainDiv>
        );
      })}
    </>
  );
};

export default MobileMealMenu;
