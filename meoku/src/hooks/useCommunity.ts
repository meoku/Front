// 이용자 게시판과 메뉴 제안 조회. 식당과 보는 사람마다 따로 담는다
import { InfiniteData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  fetchComments,
  fetchPost,
  fetchPosts,
  likePost,
  Post,
  PostKind,
  PostPage,
  SuggestionType,
} from '../api/communityApi';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { getErrorStatus } from '../utils/apiError';
import { useLike } from './useLike';
import { useMember } from './useMember';

export const isNotFound = (error: unknown) => getErrorStatus(error) === 404;
// 404 는 다시 물어도 같으므로 바로 안내한다
const retry = (count: number, error: unknown) => !isNotFound(error) && count < 1;

/** 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보이고, 다시 이어지면 저절로 읽는다 */
export const failOffline = { networkMode: 'always', refetchOnReconnect: true } as const;

/** 지금 보는 사람. 로그인 상태를 확인하는 동안은 조회를 기다린다 */
const useViewer = () => {
  const { status, me } = useMember();
  const member = status === 'member';
  return { ready: status !== 'loading', member, viewer: member ? me?.id : 'guest' };
};

/** 404 면 식당이 게시판을 껐을 수 있다. 식당 정보를 다시 읽으면 탭이 없어지고 식단표로 간다 */
const useRecheckRestaurant = (addressCode: string, error: unknown) => {
  const queryClient = useQueryClient();
  const notFound = isNotFound(error);
  useEffect(() => {
    if (notFound) queryClient.invalidateQueries({ queryKey: ['publicRestaurant', addressCode] });
  }, [notFound, addressCode, queryClient]);
};

export const postKey = (addressCode: string, postId: number, viewer?: string) => [
  'community',
  addressCode,
  'post',
  postId,
  viewer,
];

export const usePosts = (
  addressCode: string,
  kind: PostKind,
  popular = false,
  type?: SuggestionType,
) => {
  const { ready, member, viewer } = useViewer();
  // 보는 사람은 맨 뒤에 둔다. usePostLike 가 마지막 값으로 고른다
  const queryKey = [
    'community',
    addressCode,
    'posts',
    kind,
    popular ? 'popular' : 'recent',
    type ?? 'all',
    viewer,
  ];
  const shownKey = useRef('');
  shownKey.current = queryKey.join();
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPosts(addressCode, member, kind, popular, type, pageParam),
    initialPageParam: undefined as number | string | undefined,
    getNextPageParam: ({ items, hasMore, next }) => {
      if (!hasMore) return undefined;
      return popular ? (next ?? undefined) : items[items.length - 1]?.postId;
    },
    // 순서나 종류를 바꾸면 새 목록이 올 때까지 보던 것을 둔다. 다른 사람이 보던 것은 쓰지 않는다
    placeholderData: (shown, before) =>
      before?.queryKey[1] === addressCode &&
      before.queryKey.at(-1) === viewer &&
      shown?.pages[0].items.length
        ? shown
        : undefined,
    enabled: ready,
    retry,
    ...failOffline,
  });
  useRecheckRestaurant(addressCode, query.error);
  /** [더보기]. 좋아요(useLike)가 받던 다음 쪽을 멈추면 새 쪽 없이 끝나므로 다시 받는다 */
  const fetchMore = async () => {
    const size = query.data?.pages.length;
    for (let tries = 0; tries < 5; tries += 1) {
      const result = await query.fetchNextPage({ cancelRefetch: false });
      // 그사이 순서나 종류를 바꿨으면 그만둔다. 결과는 지금 보는 목록의 것이다
      if (shownKey.current !== queryKey.join()) return;
      if (result.isError || !result.hasNextPage || result.data?.pages.length !== size) return;
    }
  };
  return { ...query, fetchMore };
};

export const usePost = (addressCode: string, postId: number) => {
  const { ready, member, viewer } = useViewer();
  const query = useQuery({
    queryKey: postKey(addressCode, postId, viewer),
    queryFn: () => fetchPost(addressCode, member, postId),
    enabled: ready && Number.isInteger(postId),
    retry,
    ...failOffline,
  });
  useRecheckRestaurant(addressCode, query.error);
  return query;
};

/** 글의 좋아요를 누르거나 취소한다. onExpired: 누르는 사이에 로그인이 풀렸다 */
export const usePostLike = (addressCode: string, onExpired: () => void) => {
  const queryClient = useQueryClient();
  const { viewer } = useViewer();
  const press = useLike(useRestaurant().notify);

  return ({ postId, likeCount, liked: wasLiked }: Post) => {
    const queryKey = postKey(addressCode, postId, viewer);
    const listKey = ['community', addressCode, 'posts'];
    return press({
      id: `${viewer}:${addressCode}:post:${postId}`,
      queryKeys: [queryKey, listKey],
      current: { count: likeCount, liked: wasLiked },
      show: ({ count, liked }) => {
        const change = (post: Post) =>
          post.postId === postId ? { ...post, likeCount: count, liked } : post;
        queryClient.setQueryData<Post>(queryKey, (post) => post && change(post));
        queryClient.setQueriesData<InfiniteData<PostPage>>(
          {
            queryKey: listKey,
            predicate: (query) => query.queryKey.at(-1) === viewer,
          },
          (data) =>
            data && {
              ...data,
              pages: data.pages.map((page) => ({ ...page, items: page.items.map(change) })),
            },
        );
      },
      send: (liked) => likePost(addressCode, postId, liked),
      onExpired,
    });
  };
};

export const useComments = (addressCode: string, postId: number) => {
  const { ready, member, viewer } = useViewer();
  return useInfiniteQuery({
    queryKey: ['community', addressCode, 'comments', postId, viewer],
    queryFn: ({ pageParam }) => fetchComments(addressCode, member, postId, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: ({ items, hasMore }) =>
      hasMore ? items[items.length - 1]?.commentId : undefined,
    enabled: ready,
    retry,
    ...failOffline,
  });
};

/**
 * 이 식당에서 쓰기·좋아요·신고를 할 수 있는지 (BR-COMMUNITY-0001).
 * canTry 면 버튼을 보인다. run(일)은 바로 할 수 있으면 하고, 아니면 로그인 안내나 내 식당 고르기 창을 띄운다.
 */
export const useMemberAction = () => {
  const { restaurant, pickRestaurant } = useRestaurant();
  const { status, me, isMyRestaurant } = useMember();
  const [loginNeeded, setLoginNeeded] = useState(false);
  const mine = isMyRestaurant(restaurant.addressCode);
  // 내 식당이 없거나 비공개가 된 회원은 다시 고르면 쓸 수 있다
  const noRestaurant = status === 'member' && me?.myRestaurant?.publicYn !== 'Y';

  return {
    status,
    noRestaurant,
    pickRestaurant,
    /** 바로 쓸 수 있는 내 식당 회원의 아이디 */
    writer: mine ? me?.id : undefined,
    /** 내 식당이 아니어도 전에 쓴 것은 고칠 수 있다 (BR-COMMUNITY-0010) */
    memberId: status === 'member' ? me?.id : undefined,
    canTry: status === 'guest' || mine || noRestaurant,
    /** 버튼을 보여도 누를 수 없는 까닭 */
    blocked:
      status === 'admin'
        ? '관리자 계정으로는 누를 수 없어요'
        : status === 'member' && !mine && !noRestaurant
          ? '내 식당에서만 누를 수 있어요'
          : undefined,
    run: (action: () => void) => {
      if (mine) action();
      else if (status === 'guest') setLoginNeeded(true);
      else if (noRestaurant) pickRestaurant(action);
    },
    loginNeeded,
    openLogin: () => setLoginNeeded(true),
    closeLogin: () => setLoginNeeded(false),
  };
};
