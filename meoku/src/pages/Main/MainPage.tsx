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

interface MainPageProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
}

const MainPage = ({ restaurant, canSwitch }: MainPageProps) => {
  const { boardDays, meals, isError, refetch } = useWeekBoard(restaurant);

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
      <Navbar>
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
        <Day time={'점심'} showLabel={false} />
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
          {/* 식당 게시판 자리 (R-0104). 지금 배식 안내와 같은 자리·크기의 빈 상자 */}
          <div
            css={css`
              box-sizing: border-box;
              width: 285px;
              height: 96px;
              border: var(--border_default);
              border-radius: var(--radius_widget);
              background: var(--background_color_02);
              box-shadow: var(--shadow_card);
            `}
          />
          <LunchBtn addressCode={restaurant.addressCode} />
        </div>
      </div>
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
