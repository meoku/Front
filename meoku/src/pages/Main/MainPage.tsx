import { css } from '@emotion/react';
import Navbar from '../../components/Navbar';
import Day from '../../components/Day';
import LunchBtn from '../../components/LunchBtn';
import { useQuery } from '@tanstack/react-query';
import { fetchMenuTags } from '../../api/menuApi';
import { PublicRestaurant } from '../../api/publicApi';
import { useWeekBoard } from '../../hooks/useWeekBoard';
import RestaurantName from '../../components/restaurant/RestaurantName';
import { tagData } from '../../type/type';
import WeekMenu from '../../components/menu/WeekMenu';
import { toMealSections } from '../../utils/menuSections';
import FloatingButton from '../../components/FloatingButton';
import ErrorNotice from '../../components/common/ErrorNotice';
import SectionLabel from '../../components/common/SectionLabel';
import BriefingBox from '../../components/guide/BriefingBox';
import OriginNote from '../../components/guide/OriginNote';
import SiteFooter from '../../components/guide/SiteFooter';
import Dim from '../../components/common/Dim';
import Loading from '../../components/common/Loading';
import NoticeBell from '../../components/notice/NoticeBell';
import NoticeSheet from '../../components/notice/NoticeSheet';
import { useNotices } from '../../hooks/useNotices';
import WeatherBox from '../../components/guide/WeatherBox';
import { hasTemperature, useWeather } from '../../hooks/useWeather';
import { ReactNode } from 'react';
import { mondayOf, sheetsForWeek } from '../../utils/briefing';

/** 관리자 "메인 화면"(SCR-NOTICE-0006): 고칠 곳만 또렷하고 나머지는 흐리며 눌리지 않는다 */
export interface MainEdit {
  /** 메뉴 등록과 같은 식당별 조회로 식단표를 그린다 (비공개 식당도 보이게) */
  restaurantId: number;
  /** 화면을 연 날. 그 주를 보인다 */
  date: Date;
  briefing: ReactNode;
  origin: ReactNode;
  /** 맨 윗줄 나팔 자리 */
  bell: ReactNode;
}

interface MainPageProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
  edit?: MainEdit;
}

const MainPage = ({ restaurant, canSwitch, edit }: MainPageProps) => {
  const { date, boardDays, meals, isLoading, isError, refetch } = useWeekBoard(restaurant, edit);
  const editing = Boolean(edit);
  // 고치기 화면은 공지를 이용자처럼 보지 않는다
  const notices = useNotices(restaurant.addressCode, !editing);
  const weather = useWeather(restaurant.addressCode);
  // 기온이 없거나 못 불러오면 자리만 비우고 배너의 출처도 숨긴다
  const showWeather = hasTemperature(weather);
  // 보는 주 순서로 돌린다 (BR-NOTICE-0003)
  const briefing = sheetsForWeek(restaurant.briefing ?? [], mondayOf(date));

  // NEW 태그: 메인 코너마다 앞 2줄만 확인한다 (기존 화면과 같은 범위)
  const tagTargetIds = boardDays.flatMap((day) =>
    toMealSections(day.menuDetailsList ?? [])
      .flatMap(({ main }) => main)
      .flatMap((detail) =>
        (detail.subBridgeList ?? [])
          // 빈 줄을 뺀 차례로 앞 2줄 (audit 72, 서버와 같은 기준)
          .filter((item) => item.menuItemName?.trim())
          .slice(0, 2)
          .flatMap((item) => (item.menuItemId != null ? [Number(item.menuItemId)] : [])),
      ),
  );
  const { data: tagData } = useQuery({
    queryKey: ['menuTags', tagTargetIds],
    queryFn: () => fetchMenuTags(tagTargetIds),
    enabled: tagTargetIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  const newTagIds: number[] = (tagData ?? []).flatMap((tag: tagData) =>
    tag.menuItemId != null ? [tag.menuItemId] : [],
  );
  return (
    <div
      css={css`
        width: 100%;
        min-width: 1240px;
      `}
    >
      {isLoading && <Loading />}
      <Navbar bell={edit?.bell ?? <NoticeBell notices={notices} />} dim={editing}>
        <RestaurantName restaurant={restaurant} canSwitch={canSwitch} />
      </Navbar>
      <div
        css={css`
          display: flex;
          justify-content: center;
          align-items: center;
          // margin-top: 1.25rem;
          height: 96px;
          flex-wrap: nowrap;
          position: relative;
          width: 100%;
          max-width: 1200px;
          margin: 1.25rem auto 10px;
        `}
      >
        <div
          css={css`
            position: absolute;
            left: 10px;
            display: flex;
            align-items: center;
          `}
        >
          <Dim on={editing}>{weather && showWeather && <WeatherBox weather={weather} />}</Dim>
        </div>
        <Dim on={editing}>
          <Day time={'점심'} showLabel={false} showArrows={!editing} fixedDate={edit?.date} />
        </Dim>
        <div
          css={css`
            display: flex;
            align-items: center;
            position: absolute;
            right: 10px;
            /* 왼쪽 날씨 자리(428)와 폭을 맞춰 주차가 가운데에 온다 */
            min-width: 428px;
            justify-content: space-between;
          `}
        >
          {/* 없거나 못 불러오면 자리만 비운다 (BR-NOTICE-0004) */}
          {edit?.briefing ??
            (briefing.length > 0 ? (
              <BriefingBox sheets={briefing} />
            ) : (
              <div
                css={css`
                  width: 324px;
                `}
              />
            ))}
          <Dim on={editing}>
            <LunchBtn addressCode={restaurant.addressCode} />
          </Dim>
        </div>
      </div>
      {/* 못 불러오면 고치기 화면에서도 [다시 시도]를 누를 수 있다 */}
      {isError ? (
        <>
          <SectionLabel>{meals[0]}</SectionLabel>
          <div
            css={css`
              display: flex;
              justify-content: center;
              margin-top: 10px;
            `}
          >
            <ErrorNotice onRetry={() => refetch()} />
          </div>
        </>
      ) : (
        <Dim on={editing}>
          <WeekMenu
            days={boardDays}
            meals={meals}
            template={restaurant.template}
            newTagIds={newTagIds}
          />
        </Dim>
      )}
      {edit?.origin ?? <OriginNote rows={restaurant.origin} date={restaurant.originUpdatedDate} />}
      <SiteFooter dim={editing} weatherSource={showWeather} />
      {notices.view?.kind === 'list' && <NoticeSheet notices={notices} />}
      {!editing && <FloatingButton />}
    </div>
  );
};

export default MainPage;
