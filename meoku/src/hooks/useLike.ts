// 좋아요 누르기. 글과 메뉴가 같이 쓴다 (BR-COMMUNITY-0011)
import { QueryKey, useQueryClient } from '@tanstack/react-query';
import { LikeResult } from '../api/communityApi';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { getErrorMessage, getErrorStatus } from '../utils/apiError';

export interface Like {
  count: number;
  liked: boolean;
}

interface LikeTarget {
  /** 누른 사람과 누른 것의 이름. 이름이 같으면 한 번에 하나만 보낸다 */
  id: string;
  /** 이 좋아요가 담긴 조회 */
  queryKey: QueryKey;
  read: () => Like;
  /** 담아 둔 조회 결과를 모두 바꾼다 */
  show: (like: Like) => void;
  send: (liked: boolean) => Promise<LikeResult>;
  /** 누르는 사이에 로그인이 풀렸다 */
  onExpired: () => void;
}

/** 보내는 중인 것마다 마지막으로 누른 상태. 화면을 옮겨도 이어지게 밖에 둔다 */
const wanted = new Map<string, boolean>();

/** 화면을 먼저 바꾸고 보낸다. 응답 전에 또 누르면 마지막 상태만 보내고, 실패하면 저장된 상태로 되돌린다 */
export const useLike = () => {
  const queryClient = useQueryClient();
  const { notify } = useRestaurant();

  return async ({ id, queryKey, read, show, send, onExpired }: LikeTarget) => {
    // 누르기 전에 떠난 조회가 늦게 와서 옛 수로 덮지 않게 멈추고, 저장한 뒤 다시 읽는다
    const refetching = queryClient.isFetching({ queryKey }) > 0;
    queryClient.cancelQueries({ queryKey });

    let saved = read();
    const liked = !saved.liked;
    show({ liked, count: Math.max(0, saved.count + (liked ? 1 : -1)) });
    const sending = wanted.has(id);
    wanted.set(id, liked);
    if (sending) return;

    try {
      for (let next = liked; next !== saved.liked; next = wanted.get(id) as boolean) {
        saved = { liked: next, count: (await send(next)).likeCount };
      }
    } catch (error) {
      if (getErrorStatus(error) === 401) onExpired();
      else notify(getErrorMessage(error, '좋아요를 저장하지 못했어요. 다시 시도해 주세요.'));
    }
    wanted.delete(id);
    show(saved);
    if (refetching) queryClient.invalidateQueries({ queryKey });
  };
};
