// 코너 맛있어요. 식단표의 엄지 (REQ-0001, BR-COMMUNITY-0019)
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CornerKey, fetchCornerLikes, fetchMyCornerLikes, likeCorner } from '../api/communityApi';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { formatDate } from '../utils/dateUtils';
import { weekDates } from '../utils/menuWeek';
import { isNotFound, useMemberAction } from './useCommunity';
import { Like, useLike } from './useLike';

export interface CornerLike {
  /** 못 불러왔으면 없다 */
  count?: number;
  liked: boolean;
  /** 내가 누른 것을 아직 모르면 없다. 누를 수 없는 사람에게는 까닭을 알린다 */
  onToggle?: () => void;
}

const idOf = ({ menuDate, mealName, cornerName }: CornerKey) =>
  [menuDate, mealName, cornerName].join('\n');

/** 보는 주의 맛있어요. 코너를 넘기면 그 코너의 엄지를 준다. 없으면 엄지를 그리지 않는다 */
export const useCornerLikes = (
  { memberId, canTry, blocked, run, openLogin }: ReturnType<typeof useMemberAction>,
  date: Date,
) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const queryClient = useQueryClient();
  const press = useLike(notify);
  const week = weekDates(date);
  const [from, to] = [week[0], week[6]];

  const queryKey = ['cornerLikes', addressCode, from];
  const countsKey = [...queryKey, 'counts'];
  const mineKey = [...queryKey, 'mine', memberId];
  const counts = useQuery({
    queryKey: countsKey,
    queryFn: async () =>
      Object.fromEntries(
        (await fetchCornerLikes(addressCode, from, to)).map((row) => [idOf(row), row.likeCount]),
      ),
  });
  const mine = useQuery({
    queryKey: mineKey,
    queryFn: async () => (await fetchMyCornerLikes(addressCode, from, to)).map(idOf),
    enabled: memberId !== undefined && canTry,
  });

  const toggle = (corner: CornerKey, current: Like) => {
    const id = idOf(corner);
    run(() =>
      press({
        id: `${memberId}:${addressCode}:corner:${id}`,
        queryKeys: [queryKey],
        current,
        show: ({ count, liked }) => {
          queryClient.setQueryData<Record<string, number>>(
            countsKey,
            (old) => old && { ...old, [id]: count },
          );
          queryClient.setQueryData<string[]>(mineKey, (old) => {
            const others = old?.filter((other) => other !== id);
            return liked ? others && [...others, id] : others;
          });
        },
        send: (liked) =>
          likeCorner(addressCode, corner, liked).catch((error) => {
            // 보는 사이 식단에서 빠졌다. 식단을 새로 읽는다
            if (isNotFound(error))
              queryClient.invalidateQueries({ queryKey: ['menuData', addressCode] });
            throw error;
          }),
        onExpired: openLogin,
      }),
    );
  };

  const onPress = (corner: CornerKey, current: Like) => {
    if (blocked) return () => notify(`${blocked}.`);
    // 내가 누른 것을 알기 전에는 누를 수 없다
    if (!canTry || counts.isPending || (memberId !== undefined && mine.isPending)) return undefined;
    if (!counts.data || (memberId !== undefined && !mine.data))
      return () => {
        notify('불러오지 못했어요. 다시 눌러 주세요.');
        if (!counts.data) counts.refetch();
        if (memberId !== undefined && !mine.data) mine.refetch();
      };
    return () => toggle(corner, current);
  };

  return (corner: CornerKey): CornerLike | undefined => {
    // 앞날의 코너에는 맛있어요가 없다
    if (corner.menuDate > formatDate(new Date())) return undefined;
    const id = idOf(corner);
    const count = counts.data && (counts.data[id] ?? 0);
    const liked = memberId !== undefined && Boolean(mine.data?.includes(id));
    return { count, liked, onToggle: onPress(corner, { count: count ?? 0, liked }) };
  };
};
