// 열어 둔 코너의 상세 창. 창에서 로그인하러 가면 주소에 적어 두었다가 돌아와서 다시 연다 (REQ-0002, REQ-0005)
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSetRecoilState } from 'recoil';
import { CornerKey } from '../api/communityApi';
import { isReady } from '../components/menu/WeekMenuBoard';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import timeState, { selectedDayState } from '../store/atoms/time';
import { formatDate } from '../utils/dateUtils';
import { toMealSections } from '../utils/menuSections';
import { weekDates } from '../utils/menuWeek';
import { useWeekBoard } from './useWeekBoard';

const toDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const fromSearch = (search: string): CornerKey | null => {
  const params = new URLSearchParams(search);
  const menuDate = params.get('date') ?? '';
  const mealName = params.get('meal');
  const cornerName = params.get('corner');
  // 2월 31일처럼 없는 날짜도 거른다
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(menuDate) && formatDate(toDate(menuDate)) === menuDate;
  return valid && mealName && cornerName ? { menuDate, mealName, cornerName } : null;
};

export const useCornerDetail = ({
  date,
  boardDays,
  isLoading,
  isError,
}: ReturnType<typeof useWeekBoard>) => {
  const { notify } = useRestaurant();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const setDate = useSetRecoilState(timeState);
  const setSelectedIso = useSetRecoilState(selectedDayState);
  const [corner, setCorner] = useState(() => fromSearch(search));
  const week = weekDates(date);

  // 돌아온 주소는 한 번만 쓴다. 남겨 두면 창을 닫고 새로고침해도 또 열린다
  useEffect(() => {
    if (!search) return;
    if (corner) {
      if (!week.includes(corner.menuDate)) setDate(toDate(corner.menuDate));
      setSelectedIso(corner.menuDate);
    }
    navigate(pathname, { replace: true });
  }, []);

  const day = corner && boardDays.find(({ iso }) => iso === corner.menuDate);
  const detail =
    day && isReady(day)
      ? toMealSections(day.menuDetailsList ?? [])
          .find(({ name }) => name === corner.mealName)
          ?.all.find(({ menuDetailsName }) => menuDetailsName === corner.cornerName)
      : undefined;
  const inWeek = corner !== null && week.includes(corner.menuDate);
  const arrived = useRef(false);
  const wasShown = useRef(false);
  useEffect(() => {
    if (!corner) return;
    // 이름이 바뀌었거나 지워진 코너면 식단표만 보인다. 보던 창이 닫힐 때만 까닭을 알린다
    const removed = inWeek && !detail && !isLoading && !isError;
    if (removed && wasShown.current) notify('식단에서 빠진 코너예요.');
    wasShown.current = Boolean(detail);
    // 그 주에 왔다가 다른 주로 넘어갔으면 돌아와도 열지 않는다
    if (removed || (!inWeek && arrived.current)) setCorner(null);
    arrived.current ||= inWeek;
  }, [corner, inWeek, detail, isLoading, isError]);

  return {
    shown: corner && detail ? { corner, detail } : null,
    open: setCorner,
    close: () => setCorner(null),
    /** 창을 연 채 로그인하러 가면 돌아올 주소 */
    returnTo: corner
      ? `${pathname}?${new URLSearchParams({
          date: corner.menuDate,
          meal: corner.mealName,
          corner: corner.cornerName,
        })}`
      : undefined,
  };
};
