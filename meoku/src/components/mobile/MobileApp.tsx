import styled from '@emotion/styled';
import { formatDate, getWeekOfMonth } from '../../utils/dateUtils';
import { useRef, useState } from 'react';
import { css } from '@emotion/react';
import leftarrow from '../../assets/leftarrow.svg';
import Slider from 'react-slick';
import { TextB20 } from '../common/Text';
import rightarrow from '../../assets/rightarrow.svg';
import MobileTopBar from './MobileTopBar';
import { PublicRestaurant } from '../../api/publicApi';
import { useWeekBoard } from '../../hooks/useWeekBoard';
import RestaurantName from '../restaurant/RestaurantName';
import MobileMealMenu from './MobileMealMenu';
import MobileFloatingButton from './MobileFloatingButton';
import ErrorNotice from '../common/ErrorNotice';

const PageContainer = styled.div`
  height: 100vh;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const ContentWrapper = styled.div`
  height: 100%;
  overflow: hidden;
`;

const MobileHeader = styled.div`
  display: flex;
  justify-content: space-around;
  align-items: center;
  width: 100vw;
  margin-top: 12px;
`;
const MobileDay = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
`;
const MobileSideBtn = styled.div`
  display: flex;
  justify-content: space-around;
  align-items: center;
  width: 90px;
`;
const MobileDays = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 8px;
`;
const MobileDayBtn = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 38px;
  height: 38px;
  background-color: var(--color_02);
  border-radius: var(--radius_mobile);
  margin: 6px 6px;
  box-shadow: var(--shadow_button_mobile);
`;
const MobileDayBtnSelected = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 38px;
  height: 38px;
  background-color: var(--color_04);
  color: var(--background_color_02);
  border-radius: var(--radius_mobile);
  margin: 6px 6px;
  box-shadow: var(--shadow_button_mobile);
`;
const MobileDayBtnSelectedToday = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 38px;
  height: 38px;
  background-color: var(--color_01);
  color: var(--background_color_02);
  border-radius: var(--radius_mobile);
  margin: 6px 6px;
  box-shadow: var(--shadow_button_mobile);
`;
const SliderContainer = styled.div`
  position: relative;
  height: 100%;
`;

const SliderContent = styled.div`
  max-height: calc(100vh - 180px);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
`;

interface MobileAppProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
}

const MobileApp = ({ restaurant, canSwitch }: MobileAppProps) => {
  const { date, setDate, columns, boardDays, meals, isError, refetch } = useWeekBoard(restaurant);
  // 고른 날(날짜). null 이면 기본 규칙: 오늘 → 그 주 다음 운영일 → 마지막 운영일
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const sliderRef = useRef<Slider | null>(null);

  const today = formatDate(new Date());
  const pickedIndex = columns.findIndex(({ iso }) => iso === selectedIso);
  const todayIndex = columns.findIndex(({ iso }) => iso === today);
  const nextIndex = columns.findIndex(({ iso }) => iso > today);
  const selectedIndex =
    pickedIndex >= 0
      ? pickedIndex
      : todayIndex >= 0
        ? todayIndex
        : nextIndex >= 0
          ? nextIndex
          : columns.length - 1;

  const selectDay = (index: number) => {
    setSelectedIso(columns[index].iso);
    sliderRef?.current?.slickGoTo(index);
  };

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    initialSlide: selectedIndex,
    slidesToScroll: 1,
    beforeChange: (_: number, next: number) => {
      if (columns[next]) setSelectedIso(columns[next].iso);
    },
  };
  return (
    <PageContainer>
      <MobileTopBar>
        <RestaurantName restaurant={restaurant} canSwitch={canSwitch} mobile />
      </MobileTopBar>
      <ContentWrapper>
        <MobileHeader>
          {/* 날씨 자리는 비워 둔다 */}
          <MobileSideBtn />
          <MobileDay>
            <img
              src={leftarrow}
              alt="arrowImg"
              onClick={() => {
                // 지난 주는 기본 규칙대로 마지막 운영일이 골라진다 (기존: 금요일)
                setDate(new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000));
                setSelectedIso(null);
              }}
            />
            <div
              onClick={() => {
                setDate(new Date());
                setSelectedIso(null);
              }}
            >
              <TextB20
                css={css`
                  color: var(--color_01);
                  cursor: pointer;
                `}
              >
                {getWeekOfMonth(date)}
              </TextB20>
            </div>
            <img
              src={rightarrow}
              alt="arrowImg"
              onClick={() => {
                // 다음 주는 기본 규칙대로 첫 운영일이 골라진다 (기존: 월요일)
                setDate(new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000));
                setSelectedIso(null);
              }}
            />
          </MobileDay>
          <MobileSideBtn>
            {/* 식당 게시판 자리 (R-0104). 지금 배식 띠와 같은 크기의 빈 상자 */}
            <div
              css={css`
                width: 92px;
                height: 48px;
                border-radius: var(--radius_mobile_sm);
                background: var(--color_02);
              `}
            />
          </MobileSideBtn>
        </MobileHeader>
        <div>
          <MobileDays>
            {columns.map((column, index) => {
              const DayButton =
                index !== selectedIndex
                  ? MobileDayBtn
                  : column.isToday
                    ? MobileDayBtnSelectedToday
                    : MobileDayBtnSelected;
              return (
                <DayButton
                  key={column.iso}
                  role="button"
                  aria-pressed={index === selectedIndex}
                  aria-label={column.dayWeek}
                  onClick={() => selectDay(index)}
                  // 요일이 6개 이상이면 버튼 사이를 좁혀 한 줄에 넣는다
                  css={
                    columns.length > 5 &&
                    css`
                      margin: 6px 3px;
                    `
                  }
                >
                  {column.dayWeek.charAt(0)}
                </DayButton>
              );
            })}
          </MobileDays>
          {isError ? (
            <div
              css={css`
                padding: 0 16px;
              `}
            >
              <ErrorNotice onRetry={() => refetch()} />
            </div>
          ) : (
            <SliderContainer>
              {/* 주·요일 수가 바뀌면 다시 만들어 고른 날에서 시작한다 */}
              <Slider key={columns.map(({ iso }) => iso).join()} {...settings} ref={sliderRef}>
                {boardDays.map((day, index) => (
                  <div key={`menu-slide-${index}`}>
                    <SliderContent>
                      {meals.map((meal, mealIndex) => (
                        <MobileMealMenu key={meal} day={day} meal={meal} first={mealIndex === 0} />
                      ))}
                    </SliderContent>
                  </div>
                ))}
              </Slider>
            </SliderContainer>
          )}
        </div>
      </ContentWrapper>
      <MobileFloatingButton />
    </PageContainer>
  );
};
export default MobileApp;
