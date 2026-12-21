import styled from '@emotion/styled';
import { formatDate, getWeekOfMonth } from '../../utils/dateUtils';
import { useRef, useState } from 'react';
import { css } from '@emotion/react';
import { Link, useNavigate } from 'react-router-dom';
import icHamburger from '/icHamburger.svg';
import icNav from '../../assets/icNav.svg';
import leftarrow from '../../assets/leftarrow.svg';
import Slider from 'react-slick';
import { TextB20, TextR16 } from '../common/Text';
import rightarrow from '../../assets/rightarrow.svg';
import MobileModal from './MobileModal';
import MobileTimeBanner from './MobileTimeBanner';
import { useQuery } from '@tanstack/react-query';
import { PublicRestaurant } from '../../api/publicApi';
import { useWeekBoard } from '../../hooks/useWeekBoard';
import RestaurantNameButton from '../restaurant/RestaurantNameButton';
import MobileMealMenu from './MobileMealMenu';
import { fetchWeatherData } from '../../api/weatherApi';
import { getWeatherImg } from '../../utils/weatherUtils';
import MobileFloatingButton from './MobileFloatingButton';
import ErrorNotice from '../common/ErrorNotice';

const MobileMain = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100vw;
  border-bottom: 1px solid rgba(0, 0, 0, 0.2);
  background-color: var(--background_color_02);
  height: 44px;
  position: relative;
  z-index: 50;
`;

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
const MobileWeather = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  width: 90px;
  height: 44px;
  background-color: var(--color_02);
  border-radius: 6px;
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
const NavigationMenu = styled.div<NavigationMenuProps>`
  position: absolute;
  top: 44px;
  left: 0;
  width: 100%;
  background-color: var(--background_color_02);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  transition: max-height 0.3s ease-in-out;
  overflow: hidden;
  max-height: ${({ isOpen }) => (isOpen ? '500px' : '0')};
  z-index: 2;
  padding: 10px 0 10px 0;
`;
const MenuItem = styled.div`
  padding: 10px 0 10px 42px;
  /* border-bottom: 1px solid #f0f0f0; */

  a {
    text-decoration: none;
    color: #000;
    font-size: var(--font_size_18);
  }
`;
interface NavigationMenuProps {
  isOpen: boolean;
}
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
  /** 공개 식당이 여러 곳이면 식당 이름을 보여주고 누르면 검색으로 간다 */
  showRestaurantName: boolean;
}

const MobileApp = ({ restaurant, showRestaurantName }: MobileAppProps) => {
  const navigate = useNavigate();
  const { date, setDate, columns, boardDays, meals, isError, refetch } = useWeekBoard(restaurant);
  // 날씨·배식 안내는 첫 식당만 [확정]
  const isFirst = restaurant.firstRestaurantYn === 'Y';
  // 고른 날(날짜). null 이면 기본 규칙: 오늘 → 그 주 다음 운영일 → 마지막 운영일
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHamOpen, setIsHamOpen] = useState(false);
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

  const { data: weatherData } = useQuery({
    queryKey: ['data'],
    queryFn: () => fetchWeatherData(),
  });
  const openModal = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };
  const toggleHamburger = () => {
    setIsHamOpen(!isHamOpen);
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
      <MobileMain>
        <Link to="/">
          <img
            css={css`
              display: flex;
              justify-content: center;
              align-items: center;
              width: 148px;
              height: 32px;
              white-space: nowrap;
              position: relative;
              left: 10px;
            `}
            src={icNav}
            alt="image"
          />
        </Link>
        <img
          css={css`
            display: flex;
            justify-content: center;
            align-items: center;
            white-space: nowrap;
            position: relative;
            right: 10px;
          `}
          onClick={() => {
            toggleHamburger();
          }}
          src={icHamburger}
          alt="image"
        />
      </MobileMain>
      {isHamOpen && (
        <>
          <div
            css={css`
              position: fixed;
              top: 0;
              left: 0;
              width: 100%;
              height: 100%;
              background-color: rgba(0, 0, 0, 0.6);
              z-index: 1;
            `}
            onClick={toggleHamburger}
          />
          <NavigationMenu isOpen={isHamOpen}>
            <MenuItem>
              <TextR16>구내식당표</TextR16>
              {/* <Link to="/menu1">구내식당표</Link> */}
            </MenuItem>
            <MenuItem>
              <TextR16>맛집리스트</TextR16>
              {/* <Link to="/menu2">맛집리스트</Link> */}
            </MenuItem>
            <MenuItem>
              <TextR16>AI 추천</TextR16>
              {/* <Link to="/menu3">AI 추천</Link> */}
            </MenuItem>
          </NavigationMenu>
        </>
      )}
      <ContentWrapper>
        {showRestaurantName && (
          <RestaurantNameButton
            name={restaurant.restaurantName}
            onClick={() => navigate('/restaurants')}
          />
        )}
        <MobileHeader>
          {isFirst ? (
            <MobileWeather>
              <img
                src={`${
                  weatherData?.data?.responseBody?.precipitationType == '0'
                    ? getWeatherImg(false, weatherData?.data?.responseBody?.skyCondition)
                    : getWeatherImg(true, weatherData?.data?.responseBody?.precipitationType)
                }`}
                css={css`
                  width: 25.626px; // 수정 요구 필요
                  height: 27.222px;
                  padding: 2.5px 3.258px 2.278px 3.116px;
                `}
              />
              <div
                css={css`
                  display: flex;
                  flex-direction: column;
                  justify-content: center;
                  align-items: center;
                  margin-left: 1px;
                `}
              >
                <h1
                  css={css`
                    color: var(--color_06);
                    text-align: right;
                    font-size: 23px;
                    font-style: normal;
                    font-weight: 400;
                    line-height: normal;
                    padding-left: 1px;
                  `}
                >
                  {`${
                    weatherData?.data?.responseBody?.temperature
                      ? weatherData?.data?.responseBody?.temperature + '˚'
                      : ''
                  }`}
                </h1>
                <h1
                  css={css`
                    color: var(--color_06);
                    text-align: right;
                    font-size: 7px;
                    font-style: normal;
                    font-weight: 400;
                    line-height: normal;
                  `}
                >
                  서울특별시
                </h1>
              </div>
            </MobileWeather>
          ) : (
            <div
              css={css`
                width: 90px;
              `}
            />
          )}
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
            {/* <img src={icMonth} alt="arrowImg" /> */}
            {/* <img src={icShare} alt="arrowImg" /> */}
            {isFirst && isModalOpen && <MobileModal closeModal={closeModal} />}
            {isFirst && <MobileTimeBanner onClick={openModal} />}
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
