import { css } from '@emotion/react';
import Navbar from '../../components/Navbar';
import Weather from '../../components/Weather';
import Day from '../../components/Day';
import LunchTime from '../../components/LunchTime';
import LunchBtn from '../../components/LunchBtn';
import { useRecoilState } from 'recoil';
import timeState from '../../store/atoms/time';
import { useQuery } from '@tanstack/react-query';
import { calculateDayArr, formatDate } from '../../utils/dateUtils';
import { fetchMenuData, fetchMenuTags } from '../../api/menuApi';
import { defaultMenuData } from '../../utils/defaultMenuData';
import { firstMenu, tagData } from '../../type/type';
import { toBoardDays } from '../../components/menu/WeekMenuBoard';
import WeekMenu from '../../components/menu/WeekMenu';
import { SECTION, toSections } from '../../utils/menuSections';
import FloatingButton from '../../components/FloatingButton';
import ErrorNotice from '../../components/common/ErrorNotice';
import SectionLabel from '../../components/common/SectionLabel';

const MainPage = () => {
  const [date] = useRecoilState(timeState);
  const formattedDate = formatDate(date);

  const {
    data: menuData,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['menuData', formattedDate],
    queryFn: () => fetchMenuData({ date: formattedDate }),
    placeholderData: defaultMenuData,
    staleTime: 5 * 60 * 1000,
  });

  const dayArr: [string | undefined, number][] = calculateDayArr(date);
  const boardDays = toBoardDays(
    dayArr,
    menuData as firstMenu[] | undefined,
    (day) => day == new Date().getDate() && date.getMonth() == new Date().getMonth(),
  );

  // NEW 태그: 메인 구역 메뉴마다 앞 2줄만 확인한다 (기존 화면과 같은 범위)
  const tagTargetIds = boardDays.flatMap((day) => {
    const sections = toSections(day.menuDetailsList ?? []);
    return [...sections[SECTION.LUNCH_MAIN], ...sections[SECTION.DINNER_MAIN]].flatMap((detail) =>
      (detail.subBridgeList ?? [])
        .slice(0, 2)
        .flatMap((item) => (item.menuItemId != null ? [Number(item.menuItemId)] : [])),
    );
  });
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
        <Day time={'점심'} showLabel={false} />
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
      </div>
      {isError ? (
        <>
          <SectionLabel>점심</SectionLabel>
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
        <WeekMenu days={boardDays} newTagIds={newTagIds} />
      )}
      <FloatingButton />
    </div>
  );
};

export default MainPage;
