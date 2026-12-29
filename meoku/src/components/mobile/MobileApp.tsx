import styled from '@emotion/styled';
import { formatDate, getWeekOfMonth } from '../../utils/dateUtils';
import { useEffect, useRef } from 'react';
import { css } from '@emotion/react';
import Slider from 'react-slick';
import { useRecoilState } from 'recoil';
import { selectedDayState } from '../../store/atoms/time';
import { TextB20 } from '../common/Text';
import WeekArrow from '../common/WeekArrow';
import MobileTopBar from './MobileTopBar';
import { PublicRestaurant } from '../../api/publicApi';
import { useNewTagIds } from '../../hooks/useNewTagIds';
import { useWeekBoard } from '../../hooks/useWeekBoard';
import RestaurantName from '../restaurant/RestaurantName';
import RestaurantTabs from '../restaurant/RestaurantTabs';
import { CornerActions } from '../menu/CornerBox';
import MobileMealMenu from './MobileMealMenu';
import ErrorNotice from '../common/ErrorNotice';
import MobileBriefing from '../guide/MobileBriefing';
import OriginNote from '../guide/OriginNote';
import SiteFooter from '../guide/SiteFooter';
import { MobileBell } from '../notice/NoticeBell';
import NoticeSheet from '../notice/NoticeSheet';
import Loading from '../common/Loading';
import { useNotices } from '../../hooks/useNotices';
import { MobileWeather } from '../guide/WeatherBox';
import { hasTemperature, useWeather } from '../../hooks/useWeather';
import { mondayOf, sheetsForWeek } from '../../utils/briefing';
import Dim from '../common/Dim';
import type { MainEdit } from '../../pages/Main/MainPage';

// 화면 높이를 머리 → 요일 → 하루 식단 순서로 나눈다. 하루 식단 스크롤이 화면 맨 아래까지 닿는다
const PageContainer = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const ContentWrapper = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
`;

const DayArea = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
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
/** 보이는 크기는 38 그대로 두고 누르는 곳만 44로 넓힌다 */
const dayTouchCss = css`
  position: relative;
  &::before {
    content: '';
    position: absolute;
    inset: -3px;
  }
`;
const MobileDayBtn = styled.div`
  ${dayTouchCss};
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
  ${dayTouchCss};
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
  ${dayTouchCss};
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
  flex: 1;
  min-height: 0;
  /* 옆으로 밀기 틀의 칸들도 남은 높이를 다 쓴다 */
  .slick-slider,
  .slick-list,
  .slick-track,
  .slick-slide,
  .slick-slide > div,
  .slick-slide > div > div {
    height: 100%;
  }
`;

const SliderContent = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
  > * {
    flex-shrink: 0;
  }
  /* 옆으로 밀기는 요일만 바꾼다. slick 의 같은 설정은 따로 스크롤되는 이 칸까지 닿지 않아, 브라우저가 뒤로 가기로 받는다 */
  touch-action: pan-y;
  -webkit-overflow-scrolling: touch;
`;

interface MobileAppProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
  corners?: CornerActions;
  /** 관리자의 미리보기: 화면을 고정하거나 옆으로 밀지 않고 하루를 쭉 펴며, 고칠 곳 말고는 흐리고 눌리지 않는다 */
  edit?: MainEdit;
}

/** 맨 윗줄에서 나팔(고칠 곳) 말고는 흐리고 눌리지 않게 */
const dimTopBarCss = css`
  & > div:first-of-type > :not([data-guide-hot]) {
    opacity: 0.38;
  }
`;
const dimTopBar = (box: HTMLDivElement | null) =>
  box
    ?.querySelectorAll(':scope > div:first-of-type > :not([data-guide-hot])')
    .forEach((part) => part.setAttribute('inert', ''));

const MobileApp = ({ restaurant, canSwitch, corners, edit }: MobileAppProps) => {
  const { date, setDate, columns, boardDays, meals, isLoading, isError, refetch } = useWeekBoard(
    restaurant,
    edit,
  );
  const editing = Boolean(edit);
  const newTagIds = useNewTagIds(boardDays);
  const [selectedIso, setSelectedIso] = useRecoilState(selectedDayState);
  const sliderRef = useRef<Slider | null>(null);
  const sliderBoxRef = useRef<HTMLDivElement>(null);
  // 안 보이는 날(복제한 날 포함)의 좋아요·원산지·배너로는 초점이 가지 않는다. 넘기는 동안에도 보이게 inert 로 막는다
  const syncHiddenDays = () =>
    sliderBoxRef.current
      ?.querySelectorAll('.slick-slide')
      .forEach((slide) =>
        slide
          .querySelectorAll('[data-day-part]')
          .forEach((part) =>
            part.toggleAttribute('inert', !slide.classList.contains('slick-current')),
          ),
      );
  useEffect(syncHiddenDays);
  // 고치기 화면은 공지를 이용자처럼 보지 않는다
  const notices = useNotices(restaurant.addressCode, !editing);
  const weather = useWeather(restaurant.addressCode);

  const today = formatDate(new Date());
  const pickedIndex = columns.findIndex(({ iso }) => iso === selectedIso);
  const todayIndex = columns.findIndex(({ iso }) => iso === today);
  const nextIndex = columns.findIndex(({ iso }) => iso > today);
  const defaultIndex =
    todayIndex >= 0 ? todayIndex : nextIndex >= 0 ? nextIndex : columns.length - 1;
  // 미리보기는 요일을 못 바꾸므로 이용자 화면에서 골라 둔 날을 따르지 않는다
  const selectedIndex = !editing && pickedIndex >= 0 ? pickedIndex : defaultIndex;

  const selectDay = (index: number) => {
    setSelectedIso(columns[index].iso);
    sliderRef?.current?.slickGoTo(index);
  };

  const goThisWeek = () => {
    const now = new Date();
    // 이미 이번 주면 식단 칸이 다시 만들어지지 않으므로 기본 날로 직접 넘긴다. 켜 둔 채 자정이 지났으면 아래에서 다시 만든다
    if (today === formatDate(now) && mondayOf(date) === mondayOf(now)) {
      selectDay(defaultIndex);
      return;
    }
    setDate(now);
    setSelectedIso(null);
  };

  // 원산지·배너는 하루 식단 맨 아래에 있다. 식단을 못 불러와도 보인다
  const bottom = (
    <div
      data-day-part
      css={css`
        display: flex;
        flex: 1 0 auto;
        flex-direction: column;
      `}
    >
      {edit?.origin ?? (
        <OriginNote rows={restaurant.origin} date={restaurant.originUpdatedDate} mobile />
      )}
      {/* 식단이 짧아도 배너는 화면 맨 아래까지 닿는다 */}
      <div
        css={css`
          margin-top: auto;
        `}
      >
        <SiteFooter mobile dim={editing} weatherSource={hasTemperature(weather)} />
      </div>
    </div>
  );

  const settings = {
    // 요일 점은 배너와 겹쳐 없앤다. 요일은 위 요일 버튼과 옆으로 밀기로 바꾼다
    dots: false,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    initialSlide: selectedIndex,
    slidesToScroll: 1,
    // 넘어가는 중에 다른 요일을 눌러도 그 요일로 간다. 기본값은 무시해서 버튼과 식단이 어긋난다
    waitForAnimate: false,
    afterChange: syncHiddenDays,
    beforeChange: (_: number, next: number) => {
      if (columns[next]) setSelectedIso(columns[next].iso);
    },
  };
  const topBar = (
    <MobileTopBar
      addressCode={restaurant.addressCode}
      bell={edit?.bell ?? <MobileBell notices={notices} />}
    >
      <RestaurantName restaurant={restaurant} canSwitch={canSwitch} mobile />
    </MobileTopBar>
  );

  return (
    <PageContainer
      css={
        edit &&
        css`
          position: static;
          overflow: visible;
        `
      }
    >
      {edit ? (
        <div ref={dimTopBar} css={dimTopBarCss}>
          {topBar}
        </div>
      ) : (
        topBar
      )}
      <Dim on={editing}>
        <RestaurantTabs restaurant={restaurant} current="menu" mobile />
      </Dim>
      <ContentWrapper
        css={
          edit &&
          css`
            overflow: visible;
            /* 메인 게시판의 꼬리표가 설 자리. 탭 줄이 없는 식당은 맨 윗줄에 가린다 */
            padding-top: 16px;
          `
        }
      >
        <MobileHeader>
          {/* 기온이 없거나 못 불러오면 자리만 비운다 */}
          {/* 흐리게 묶은 상자도 좁은 화면에서 원래 칸처럼 줄어든다 */}
          <Dim
            on={editing}
            css={css`
              min-width: 0;
            `}
          >
            <MobileSideBtn>{weather && <MobileWeather weather={weather} />}</MobileSideBtn>
          </Dim>
          <Dim on={editing}>
            <MobileDay>
              <WeekArrow
                onClick={() => {
                  // 지난 주는 기본 규칙대로 마지막 운영일이 골라진다 (기존: 금요일)
                  setDate(new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000));
                  setSelectedIso(null);
                }}
              />
              <div onClick={goThisWeek}>
                <TextB20
                  css={css`
                    color: var(--color_01);
                    white-space: nowrap;
                    cursor: pointer;
                  `}
                >
                  {getWeekOfMonth(date)}
                </TextB20>
              </div>
              <WeekArrow
                next
                onClick={() => {
                  // 다음 주는 기본 규칙대로 첫 운영일이 골라진다 (기존: 월요일)
                  setDate(new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000));
                  setSelectedIso(null);
                }}
              />
            </MobileDay>
          </Dim>
          <MobileSideBtn>
            {/* 없거나 못 불러오면 자리만 비운다 (BR-NOTICE-0004) */}
            {edit?.briefing ?? (
              <MobileBriefing sheets={sheetsForWeek(restaurant.briefing ?? [], mondayOf(date))} />
            )}
          </MobileSideBtn>
        </MobileHeader>
        <DayArea>
          <Dim on={editing}>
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
          </Dim>
          {isError ? (
            <SliderContent
              css={css`
                flex: 1;
                height: auto;
                min-height: 0;
              `}
            >
              <div
                css={css`
                  padding: 12px 16px 0;
                `}
              >
                <ErrorNotice onRetry={() => refetch()} />
              </div>
              {bottom}
            </SliderContent>
          ) : edit ? (
            <>
              <Dim on>
                {meals.map((meal, mealIndex) => (
                  <MobileMealMenu
                    key={meal}
                    day={boardDays[selectedIndex]}
                    meal={meal}
                    first={mealIndex === 0}
                    newTagIds={newTagIds}
                    corners={corners}
                  />
                ))}
              </Dim>
              {bottom}
            </>
          ) : (
            <SliderContainer ref={sliderBoxRef}>
              {/* 주·요일 수나 오늘이 바뀌면 다시 만들어 고른 날에서 시작한다 */}
              <Slider
                key={[today, ...columns.map(({ iso }) => iso)].join()}
                {...settings}
                ref={sliderRef}
              >
                {boardDays.map((day, index) => (
                  <div key={`menu-slide-${index}`}>
                    <SliderContent>
                      <div data-day-part>
                        {meals.map((meal, mealIndex) => (
                          <MobileMealMenu
                            key={meal}
                            day={day}
                            meal={meal}
                            first={mealIndex === 0}
                            newTagIds={newTagIds}
                            corners={corners}
                          />
                        ))}
                      </div>
                      {bottom}
                    </SliderContent>
                  </div>
                ))}
              </Slider>
            </SliderContainer>
          )}
        </DayArea>
      </ContentWrapper>
      {isLoading && <Loading clickThrough={!editing} />}
      {notices.view && <NoticeSheet notices={notices} mobile />}
    </PageContainer>
  );
};
export default MobileApp;
