import { css } from '@emotion/react';
import Navbar from '../../components/Navbar';
import Weather from '../../components/Weather';
import Day from '../../components/Day';
import LunchTime from '../../components/LunchTime';
import LunchBtn from '../../components/LunchBtn';
import { useQuery } from '@tanstack/react-query';
import { fetchMenuTags } from '../../api/menuApi';
import { PublicRestaurant } from '../../api/publicApi';
import { useWeekBoard } from '../../hooks/useWeekBoard';
import RestaurantNameButton from '../../components/restaurant/RestaurantNameButton';
import { useNavigate } from 'react-router-dom';
import { tagData } from '../../type/type';
import WeekMenu from '../../components/menu/WeekMenu';
import { toMealSections } from '../../utils/menuSections';
import FloatingButton from '../../components/FloatingButton';
import ErrorNotice from '../../components/common/ErrorNotice';
import SectionLabel from '../../components/common/SectionLabel';

interface MainPageProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이면 식당 이름을 보여주고 누르면 검색으로 간다 */
  showRestaurantName: boolean;
}

const MainPage = ({ restaurant, showRestaurantName }: MainPageProps) => {
  const navigate = useNavigate();
  const { boardDays, meals, isError, refetch } = useWeekBoard(restaurant);
  // 날씨·배식 안내는 첫 식당만 [확정]
  const isFirst = restaurant.firstRestaurantYn === 'Y';

  // NEW 태그: 메인 코너마다 앞 2줄만 확인한다 (기존 화면과 같은 범위)
  const tagTargetIds = boardDays.flatMap((day) =>
    toMealSections(day.menuDetailsList ?? [])
      .flatMap(({ main }) => main)
      .flatMap((detail) =>
        (detail.subBridgeList ?? [])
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
      <Navbar />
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
        {isFirst && (
          <div
            css={css`
              display: flex;
              align-items: center;
              position: absolute;
              left: 10px;
            `}
          >
            <Weather />
          </div>
        )}
        <Day time={'점심'} showLabel={false} />
        {isFirst && (
          <div
            css={css`
              display: flex;
              align-items: center;
              position: absolute;
              right: 10px;
              /* 날씨(min-width: 428px)와 폭을 맞춰야 주차를 기준으로 좌우 안쪽 끝이
               대칭이 된다. 배식순서 324px + 공유 104px = 428px 이라 지금은 빈틈
               없이 맞고, min-width 는 둘 중 하나가 좁아질 때를 위한 하한이다. */
              min-width: 428px;
              justify-content: space-between;
            `}
          >
            <LunchTime />
            <LunchBtn />
          </div>
        )}
      </div>
      {showRestaurantName && (
        <RestaurantNameButton
          name={restaurant.restaurantName}
          onClick={() => navigate('/restaurants')}
        />
      )}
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
        <WeekMenu
          days={boardDays}
          meals={meals}
          template={restaurant.template}
          newTagIds={newTagIds}
        />
      )}
      <FloatingButton />
    </div>
  );
};

export default MainPage;
