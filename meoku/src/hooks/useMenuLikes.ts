// 식단표의 메뉴 좋아요. 메인 코너의 첫 메뉴에만 붙는다 (REQ-0012, BR-COMMUNITY-0014)
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMenuLikes, fetchMyMenuLikes, likeMenu } from '../api/communityApi';
import { BoardDay, isReady, MenuLikes, showName } from '../components/menu/WeekMenuBoard';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { isMainCorner } from '../utils/menuSections';
import { useMemberAction } from './useCommunity';
import { useLike } from './useLike';

const likedMenuIds = (boardDays: BoardDay[]) => {
  const ids = boardDays.filter(isReady).flatMap((day) =>
    (day.menuDetailsList ?? []).filter(isMainCorner).flatMap((detail) => {
      const first = (detail.subBridgeList ?? []).find((item) => showName(item.menuItemName).trim());
      return first?.menuItemId != null ? [Number(first.menuItemId)] : [];
    }),
  );
  return [...new Set(ids)].sort((a, b) => a - b);
};

export const useMenuLikes = (boardDays: BoardDay[]) => {
  const { addressCode } = useRestaurant().restaurant;
  const queryClient = useQueryClient();
  const { memberId, canTry, check, loginNeeded, openLogin, closeLogin } = useMemberAction();
  const press = useLike();
  const ids = likedMenuIds(boardDays);

  const queryKey = ['menuLikes', addressCode];
  const countsKey = [...queryKey, 'counts'];
  const mineKey = [...queryKey, 'mine', memberId];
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

  const toggle = (menuItemId: number) => {
    if (!check()) return;
    press({
      id: `${memberId}:${addressCode}:menu:${menuItemId}`,
      queryKey,
      read: () => ({
        count:
          queryClient.getQueryData<Record<string, number>>([...countsKey, ids])?.[menuItemId] ?? 0,
        liked: Boolean(queryClient.getQueryData<number[]>([...mineKey, ids])?.includes(menuItemId)),
      }),
      // 같은 메뉴가 나오는 다른 주도 같이 바꾼다
      show: ({ count, liked }) => {
        queryClient.setQueriesData<Record<string, number>>(
          { queryKey: countsKey },
          (old) => old && { ...old, [menuItemId]: count },
        );
        queryClient.setQueriesData<number[]>({ queryKey: mineKey }, (old = []) => {
          const others = old.filter((id) => id !== menuItemId);
          return liked ? [...others, menuItemId] : others;
        });
      },
      send: (liked) => likeMenu(addressCode, menuItemId, liked),
      onExpired: openLogin,
    });
  };

  // 지금 상태를 알기 전에는 누를 수 없다. 내가 누른 것을 못 불러왔으면 안 누른 것으로 본다
  const loaded = !counts.isPending && (memberId === undefined || !mine.isPending);
  const likes: MenuLikes = {
    get: (menuItemId) => ({
      count: counts.data?.[menuItemId] ?? 0,
      liked: memberId !== undefined && Boolean(mine.data?.includes(menuItemId)),
    }),
    toggle: canTry && loaded ? toggle : undefined,
  };
  return {
    /** 수를 못 불러오면 하트 없이 식단만 보인다 */
    likes: counts.isError && !counts.data ? undefined : likes,
    loginNeeded,
    closeLogin,
  };
};
