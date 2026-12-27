// 메뉴의 또 먹고 싶어요. 메뉴 상세에서 누른다 (REQ-0003, BR-COMMUNITY-0020)
import { QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMenuLikes, fetchMyMenuLikes, likeMenu } from '../api/communityApi';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { useMemberAction } from './useCommunity';
import { Like, useLike } from './useLike';

const keysOf = (addressCode: string, memberId?: string) => {
  const queryKey = ['menuLikes', addressCode];
  return {
    queryKey,
    countsKey: [...queryKey, 'counts'],
    mineKey: [...queryKey, 'mine', memberId],
  };
};

/** 또 먹고 싶은 메뉴 화면의 조회 */
export const likedMenusKey = (memberId?: string) => ['myMenuLikes', memberId];

/** 담아 둔 하트를 바꾼다. 같은 메뉴가 나오는 다른 코너도 같이 바뀐다 */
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
  // 아직 불러오는 중인 것은 건드리지 않는다
  queryClient.setQueriesData<number[]>(
    { queryKey: mineKey, predicate: ({ state }) => state.status !== 'pending' },
    (old = []) => {
      const others = old.filter((id) => id !== menuItemId);
      return liked ? [...others, menuItemId] : others;
    },
  );
};

/** 보고 있는 메뉴들의 또 먹고 싶어요 */
export const useMenuLikes = (
  { memberId, canTry, blocked, run, openLogin }: ReturnType<typeof useMemberAction>,
  ids: number[],
) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const queryClient = useQueryClient();
  const press = useLike(notify);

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
  const onPress = (menuItemId: number) => {
    if (blocked) return () => notify(`${blocked}.`);
    if (!canTry || !loaded) return undefined;
    if (!counts.data)
      return () => {
        notify('불러오지 못했어요. 다시 눌러 주세요.');
        counts.refetch();
      };
    return () => toggle(menuItemId);
  };
  return {
    get,
    /** 누르면 할 일. 누를 수 없는 사람에게는 까닭을 알리고, 아직 불러오는 중이면 없다 */
    onPress,
    /** 수를 알고 있다 */
    counted: counts.data !== undefined,
  };
};
