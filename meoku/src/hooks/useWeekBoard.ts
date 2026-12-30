import { useQuery } from '@tanstack/react-query';
import { useRecoilState } from 'recoil';
import { fetchMenuData, fetchRestaurantMenus } from '../api/menuApi';
import { PublicRestaurant } from '../api/publicApi';
import { toBoardDays } from '../components/menu/WeekMenuBoard';
import timeState from '../store/atoms/time';
import { firstMenu } from '../type/type';
import { boardColumns, weekMeals } from '../utils/boardColumns';
import { formatDate } from '../utils/dateUtils';
import { weekDates } from '../utils/menuWeek';
import { defaultMenuData } from '../utils/defaultMenuData';
import { failOffline } from './useCommunity';

/**
 * 이용자 식단표 한 주: 식단 조회 + 열(요일) + 행(식사). PC·모바일 공용.
 * admin 을 주면 관리 화면처럼 식당별로 조회하고(메뉴 등록과 같은 캐시) 그 날짜의 주를 보인다
 */
export const useWeekBoard = (
  restaurant: PublicRestaurant,
  admin?: { restaurantId: number; date: Date },
) => {
  const [shownDate, setDate] = useRecoilState(timeState);
  const restaurantId = admin?.restaurantId;
  const date = admin?.date ?? shownDate;
  const formattedDate = formatDate(date);
  const monday = weekDates(date)[0];
  const publicQuery = useQuery({
    queryKey: ['menuData', restaurant.addressCode, formattedDate],
    queryFn: () => fetchMenuData({ date: formattedDate, addressCode: restaurant.addressCode }),
    placeholderData: defaultMenuData,
    staleTime: 5 * 60 * 1000,
    enabled: restaurantId === undefined,
  });
  const adminQuery = useQuery({
    queryKey: ['restaurantMenus', restaurantId, monday],
    queryFn: () => fetchRestaurantMenus(restaurantId as number, monday),
    enabled: restaurantId !== undefined,
    ...failOffline,
  });
  const query = restaurantId === undefined ? publicQuery : adminQuery;
  const menus = (query.data ?? []) as (firstMenu & { menuDate?: string })[];
  /** 이 주의 식단을 아직 못 받았다 */
  const isLoading = query.isPlaceholderData || query.isLoading;
  const columns = boardColumns(date, restaurant.template, menus);
  // 요일 칸마다 그날 식단을 날짜로 찾아 붙인다 (서버는 월~일 중 등록된 날만 준다)
  const boardDays = toBoardDays(
    columns.map(({ dayWeek, day }) => [dayWeek, day]),
    menus,
    () => false,
  ).map((day, i) => ({
    ...day,
    isToday: columns[i].isToday,
    iso: columns[i].iso,
    meals: columns[i].meals,
    loading: isLoading,
  }));
  const meals = weekMeals(restaurant.template, boardDays);
  return {
    date,
    setDate,
    columns,
    boardDays,
    meals,
    isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
};
