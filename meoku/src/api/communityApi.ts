// 이용자 게시판과 메뉴 제안
import axiosInstance from './axiosConfig';

export type PostKind = 'BOARD' | 'SUGGESTION';

export type AnswerStatus = 'REVIEWING' | 'PLANNED' | 'DIFFICULT';

/** 제안의 종류: 앵콜 요청, 새 메뉴 제안 */
export type SuggestionType = 'ENCORE' | 'NEW_MENU';

/** 메뉴가 마지막으로 나온 날('YYYY-MM-DD')과 식사, 코너 */
export interface LastServed {
  date: string;
  meal: string;
  corner: string;
}

/** 앵콜로 청하는 메뉴 */
export interface ServedMenu {
  menuItemId: number;
  name: string;
  /** 고른 뒤에 나온 식단이 모두 지워졌으면 null */
  lastServed: LastServed | null;
}

export interface Post {
  postId: number;
  kind: PostKind;
  title: string;
  /** 게시판 목록에는 없다 */
  content: string | null;
  /** 탈퇴했으면 null */
  nickname: string | null;
  /** '2026-10-01T12:48' */
  createdDate: string;
  edited: boolean;
  likeCount: number;
  commentCount: number;
  restaurantAnswered: boolean;
  mine: boolean;
  liked: boolean;
  reported: boolean;
  /** 내 글이 숨겨졌을 때만 */
  hidden: 'ADMIN' | 'REPORT' | null;
  answerStatus: AnswerStatus | null;
  answerText: string | null;
  /** 제안에만 있다 */
  suggestionType: SuggestionType | null;
  /** 앵콜에만 있다 */
  menuItemId: number | null;
  lastServed: LastServed | null;
}

export interface PostPage {
  items: Post[];
  hasMore: boolean;
  /** 인기순에 더 있을 때만. 다음 요청의 after */
  next?: string | null;
}

/** 회원은 내 글 표시가 있는 회원용 주소로, 아니면 로그인 없이 보는 주소로 조회한다 */
const postsPath = (addressCode: string, member: boolean) =>
  member
    ? `/community/${encodeURIComponent(addressCode)}/posts`
    : `/public/restaurants/${encodeURIComponent(addressCode)}/posts`;

/** 20개씩. cursor 는 최신순이면 앞서 받은 마지막 글 번호(before), 인기순이면 서버가 준 next(after) */
export const fetchPosts = async (
  addressCode: string,
  member: boolean,
  kind: PostKind,
  popular: boolean,
  suggestionType?: SuggestionType,
  cursor?: number | string,
): Promise<PostPage> => {
  const response = await axiosInstance.get<PostPage>(postsPath(addressCode, member), {
    params: {
      kind,
      suggestionType,
      ...(popular ? { sort: 'popular', after: cursor } : { before: cursor }),
    },
  });
  return response.data;
};

export const fetchPost = async (
  addressCode: string,
  member: boolean,
  postId: number,
): Promise<Post> => {
  const response = await axiosInstance.get<Post>(`${postsPath(addressCode, member)}/${postId}`);
  return response.data;
};

/** 오늘까지 나온 메뉴를 이름으로 찾는다. 20개까지 */
export const fetchServedMenus = async (addressCode: string, word: string): Promise<ServedMenu[]> =>
  (
    await axiosInstance.get<ServedMenu[]>(
      `/community/${encodeURIComponent(addressCode)}/served-menus`,
      { params: { q: word } },
    )
  ).data;

export interface PostText {
  title: string;
  content: string;
  /** 제안의 종류와 앵콜로 청하는 메뉴. 앵콜의 title 은 서버가 메뉴 이름으로 넣는다 */
  suggestionType?: SuggestionType;
  menuItemId?: number;
}

export const writePost = async (
  addressCode: string,
  kind: PostKind,
  text: PostText,
): Promise<Post> =>
  (await axiosInstance.post<Post>(postsPath(addressCode, true), { kind, ...text })).data;

export const editPost = async (
  addressCode: string,
  postId: number,
  text: PostText,
): Promise<Post> =>
  (await axiosInstance.put<Post>(`${postsPath(addressCode, true)}/${postId}`, text)).data;

export const deletePost = async (addressCode: string, postId: number): Promise<void> => {
  await axiosInstance.delete(`${postsPath(addressCode, true)}/${postId}`);
};

export interface Comment {
  commentId: number;
  /** 대댓글이면 첫 단 댓글 */
  parentId: number | null;
  /** 탈퇴했거나 식당 댓글이면 null */
  nickname: string | null;
  /** 식당 관리자로 쓴 댓글 */
  restaurant: boolean;
  content: string | null;
  createdDate: string | null;
  edited: boolean;
  mine: boolean;
  reported: boolean;
  hidden: 'ADMIN' | 'REPORT' | null;
  /** 볼 수 없는 댓글인데 대댓글이 남아 자리만 있다 */
  gone: boolean;
  replies: Comment[];
}

export interface CommentPage {
  items: Comment[];
  hasMore: boolean;
}

/** 오래된 순, 첫 단 20개씩. after 는 앞서 받은 마지막 첫 단 댓글 번호 */
export const fetchComments = async (
  addressCode: string,
  member: boolean,
  postId: number,
  after?: number,
): Promise<CommentPage> =>
  (
    await axiosInstance.get<CommentPage>(`${postsPath(addressCode, member)}/${postId}/comments`, {
      params: { after },
    })
  ).data;

const commentPath = (addressCode: string, commentId: number) =>
  `/community/${encodeURIComponent(addressCode)}/comments/${commentId}`;

export const writeComment = async (
  addressCode: string,
  postId: number,
  content: string,
  parentId?: number,
): Promise<void> => {
  await axiosInstance.post(`${postsPath(addressCode, true)}/${postId}/comments`, {
    content,
    parentId,
  });
};

export const editComment = async (
  addressCode: string,
  commentId: number,
  content: string,
): Promise<void> => {
  await axiosInstance.put(commentPath(addressCode, commentId), { content });
};

export const deleteComment = async (addressCode: string, commentId: number): Promise<void> => {
  await axiosInstance.delete(commentPath(addressCode, commentId));
};

export type ReportReason = 'ABUSE' | 'AD' | 'PRIVACY' | 'ETC';

export const reportPost = async (
  addressCode: string,
  postId: number,
  reason: ReportReason,
): Promise<void> => {
  await axiosInstance.post(`${postsPath(addressCode, true)}/${postId}/reports`, { reason });
};

export const reportComment = async (
  addressCode: string,
  commentId: number,
  reason: ReportReason,
): Promise<void> => {
  await axiosInstance.post(`${commentPath(addressCode, commentId)}/reports`, { reason });
};

export interface LikeResult {
  likeCount: number;
  liked: boolean;
}

/** 두 번 보내도 결과가 같다 */
const sendLike = async (url: string, liked: boolean, params?: CornerKey): Promise<LikeResult> =>
  (await axiosInstance.request<LikeResult>({ url, method: liked ? 'put' : 'delete', params })).data;

/** 코너 하나. 코너 번호는 식단을 저장할 때 다른 코너에 다시 쓰이므로 날짜('YYYY-MM-DD')·식사·이름으로 가리킨다 */
export interface CornerKey {
  menuDate: string;
  mealName: string;
  cornerName: string;
}

export const likeCorner = (addressCode: string, corner: CornerKey, liked: boolean) =>
  sendLike(`/community/${encodeURIComponent(addressCode)}/corner-likes`, liked, corner);

/** 코너마다 추천 수. 0인 코너는 없다. 14일까지 */
export const fetchCornerLikes = async (addressCode: string, from: string, to: string) =>
  (
    await axiosInstance.get<(CornerKey & { likeCount: number })[]>(
      `/public/restaurants/${encodeURIComponent(addressCode)}/corner-likes`,
      { params: { from, to } },
    )
  ).data;

/** 내가 추천한 코너 */
export const fetchMyCornerLikes = async (addressCode: string, from: string, to: string) =>
  (
    await axiosInstance.get<CornerKey[]>(
      `/community/${encodeURIComponent(addressCode)}/corner-likes`,
      { params: { from, to } },
    )
  ).data;

/** 오늘까지 나온 적 있는 메뉴만. recentCount 는 최근 3개월에 나온 횟수 */
export const fetchMenuHistory = async (addressCode: string, menuItemIds: number[]) =>
  (
    await axiosInstance.get<{ menuItemId: number; recentCount: number }[]>(
      `/public/restaurants/${encodeURIComponent(addressCode)}/menu-history`,
      { params: { menuItemIds: menuItemIds.join() } },
    )
  ).data;

export const likePost = (addressCode: string, postId: number, liked: boolean) =>
  sendLike(`${postsPath(addressCode, true)}/${postId}/like`, liked);

export const likeMenu = (addressCode: string, menuItemId: number, liked: boolean) =>
  sendLike(`/community/${encodeURIComponent(addressCode)}/menu-likes/${menuItemId}`, liked);

/** 메뉴 번호는 한 번에 200개까지라 넘으면 나눠 부른다 */
const getMenuLikes = async <T>(url: string, menuItemIds: number[]): Promise<T[]> => {
  const chunks: number[][] = [];
  for (let i = 0; i < menuItemIds.length; i += 200) chunks.push(menuItemIds.slice(i, i + 200));
  return Promise.all(
    chunks.map(
      async (chunk) =>
        (await axiosInstance.get<T>(url, { params: { menuItemIds: chunk.join() } })).data,
    ),
  );
};

/** 메뉴 번호마다 좋아요 수. 0은 없다 */
export const fetchMenuLikes = async (
  addressCode: string,
  menuItemIds: number[],
): Promise<Record<string, number>> =>
  Object.assign(
    {},
    ...(await getMenuLikes<Record<string, number>>(
      `/public/restaurants/${encodeURIComponent(addressCode)}/menu-likes`,
      menuItemIds,
    )),
  );

/** 내가 좋아요한 메뉴. 날짜는 'YYYY-MM-DD' */
export interface LikedMenu {
  addressCode: string;
  restaurantName: string;
  menuItemId: number;
  menuItemName: string;
  likeCount: number;
  /** 오늘부터 다음 주까지 가운데 가장 가까운 날과 식사 */
  nextDate: string | null;
  nextMeal: string | null;
  lastDate: string | null;
}

/** 식당을 가리지 않고 모두. 앞으로 나올 것이 먼저다 */
export const fetchLikedMenus = async (): Promise<LikedMenu[]> =>
  (await axiosInstance.get<LikedMenu[]>('/community/my-menu-likes')).data;

/** 내가 누른 메뉴 번호 */
export const fetchMyMenuLikes = async (
  addressCode: string,
  menuItemIds: number[],
): Promise<number[]> =>
  (
    await getMenuLikes<number[]>(
      `/community/${encodeURIComponent(addressCode)}/menu-likes`,
      menuItemIds,
    )
  ).flat();
