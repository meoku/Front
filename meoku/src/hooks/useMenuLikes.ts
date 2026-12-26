// 식단표의 메뉴 좋아요. 메인 코너의 첫 메뉴에만 붙는다 (REQ-0012, BR-COMMUNITY-0014)
import { QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMenuLikes, fetchMyMenuLikes, likeMenu } from '../api/communityApi';
import { BoardDay, isReady, MenuLikes, showName } from '../components/menu/WeekMenuBoard';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { isMainCorner } from '../utils/menuSections';
import { useMemberAction } from './useCommunity';
import { Like, useLike } from './useLike';

/** 식단표의 메뉴 하트와 [내가 좋아요한 메뉴]. 메뉴 상세 화면(R-0105)을 만들 때 true 로 바꿔 함께 연다 */
export const MENU_LIKES_OPEN: boolean = false;

const likedMenuIds = (boardDays: BoardDay[]) => {
  const ids = boardDays.filter(isReady).flatMap((day) =>
    (day.menuDetailsList ?? []).filter(isMainCorner).flatMap((detail) => {
      const first = (detail.subBridgeList ?? []).find((item) => showName(item.menuItemName).trim());
      return first?.menuItemId != null ? [Number(first.menuItemId)] : [];
    }),
  );
  return [...new Set(ids)].sort((a, b) => a - b);
};

const keysOf = (addressCode: string, memberId?: string) => {
  const queryKey = ['menuLikes', addressCode];
  return {
    queryKey,
    countsKey: [...queryKey, 'counts'],
    mineKey: [...queryKey, 'mine', memberId],
  };
};

/** 내가 좋아요한 메뉴 화면의 조회 */
export const likedMenusKey = (memberId?: string) => ['myMenuLikes', memberId];

/** 식단표에 담아 둔 하트를 바꾼다. 같은 메뉴가 나오는 다른 주도 같이 바뀐다 */
export const showMenuLike = (
  queryClient: QueryClient,
  addressCode: string,
  memberId: string | undefined,
  menuItemId: number,
  { count, liked }: Like,
) => {
  const { countsKey, mineKey } = keysOf(addressCode, memberId);
  queryClient.setQueriesData<Record<string, number>>(
    { queryKey: countsKey },
    (old) => old && { ...old, [menuItemId]: count },
  );
  // 아직 불러오는 중인 주는 건드리지 않는다
  queryClient.setQueriesData<number[]>(
    { queryKey: mineKey, predicate: ({ state }) => state.status !== 'pending' },
    (old = []) => {
      const others = old.filter((id) => id !== menuItemId);
      return liked ? [...others, menuItemId] : others;
    },
  );
};

export const useMenuLikes = (boardDays: BoardDay[]) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const queryClient = useQueryClient();
  const { memberId, canTry, run, loginNeeded, openLogin, closeLogin } = useMemberAction();
  const press = useLike(notify);
  // 숨긴 동안에는 하트 수도 부르지 않는다
  const ids = MENU_LIKES_OPEN ? likedMenuIds(boardDays) : [];

  const { queryKey, countsKey, mineKey } = keysOf(addressCode, memberId);
  const counts = useQuery({
    queryKey: [...countsKey, ids],
    queryFn: () => fetchMenuLikes(addressCode, ids),
    enabled: ids.length > 0,
  });
  const mine = useQuery({
    queryKey: [...mineKey, ids],
    queryFn: () => fetchMyMenuLikes(addressCode, ids),
    enabled: memberId !== undefined && ids.length > 0,
  });

  const get = (menuItemId: number) => ({
    count: counts.data?.[menuItemId] ?? 0,
    liked: memberId !== undefined && Boolean(mine.data?.includes(menuItemId)),
  });
  const toggle = (menuItemId: number) => {
    run(() =>
      press({
        id: `${memberId}:${addressCode}:menu:${menuItemId}`,
        queryKeys: [queryKey, likedMenusKey(memberId)],
        current: get(menuItemId),
        show: (like) => showMenuLike(queryClient, addressCode, memberId, menuItemId, like),
        send: (liked) => likeMenu(addressCode, menuItemId, liked),
        onExpired: openLogin,
      }),
    );
  };

  // 지금 상태를 알기 전에는 누를 수 없다. 내가 누른 것을 못 불러왔으면 안 누른 것으로 본다
  const loaded = !counts.isPending && (memberId === undefined || !mine.isPending);
  const likes: MenuLikes = {
    get,
    toggle: canTry && loaded ? toggle : undefined,
  };
  return {
    /** 수를 못 불러오면 하트 없이 식단만 보인다 */
    likes: !MENU_LIKES_OPEN || (counts.isError && !counts.data) ? undefined : likes,
    loginNeeded,
    closeLogin,
  };
};
