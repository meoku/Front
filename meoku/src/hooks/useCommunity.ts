// 이용자 게시판과 메뉴 제안 조회. 식당과 보는 사람마다 따로 담는다
import { InfiniteData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchComments,
  fetchPost,
  fetchPosts,
  likePost,
  Post,
  PostKind,
  PostPage,
} from '../api/communityApi';
import { useRestaurant } from '../pages/Restaurant/RestaurantGate';
import { getErrorStatus } from '../utils/apiError';
import { rememberReturnTo } from '../utils/returnTo';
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

export const usePosts = (addressCode: string, kind: PostKind, popular = false) => {
  const { ready, member, viewer } = useViewer();
  const query = useInfiniteQuery({
    queryKey: ['community', addressCode, 'posts', kind, popular ? 'popular' : 'recent', viewer],
    queryFn: ({ pageParam }) => fetchPosts(addressCode, member, kind, popular, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: ({ items, hasMore }) =>
      hasMore ? items[items.length - 1]?.postId : undefined,
    enabled: ready,
    retry,
    ...failOffline,
  });
  useRecheckRestaurant(addressCode, query.error);
  return query;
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
 * canTry 면 버튼을 보인다. check() 는 바로 할 수 있으면 true, 아니면 이유를 화면에 띄우고 false 를 준다.
 */
export const useMemberAction = () => {
  const navigate = useNavigate();
  const { restaurant, notify } = useRestaurant();
  const { status, me, isMyRestaurant } = useMember();
  const [loginNeeded, setLoginNeeded] = useState(false);
  const mine = isMyRestaurant(restaurant.addressCode);
  // 내 식당이 없거나 비공개가 된 회원은 다시 고르면 쓸 수 있다
  const noRestaurant = status === 'member' && me?.myRestaurant?.publicYn !== 'Y';

  const pickRestaurant = () => {
    rememberReturnTo();
    navigate('/me');
  };

  return {
    status,
    noRestaurant,
    pickRestaurant,
    /** 바로 쓸 수 있는 내 식당 회원의 아이디 */
    writer: mine ? me?.id : undefined,
    /** 내 식당이 아니어도 전에 쓴 것은 고칠 수 있다 (BR-COMMUNITY-0010) */
    memberId: status === 'member' ? me?.id : undefined,
    canTry: status === 'guest' || mine || noRestaurant,
    check: () => {
      if (mine) return true;
      if (status === 'guest') setLoginNeeded(true);
      else if (noRestaurant)
        notify('내 식당을 골라야 할 수 있어요.', false, {
          label: '내 정보로',
          onClick: pickRestaurant,
        });
      return false;
    },
    loginNeeded,
    openLogin: () => setLoginNeeded(true),
    closeLogin: () => setLoginNeeded(false),
  };
};
