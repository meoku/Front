// 관리 화면의 이용자 의견
import axiosInstance from './axiosConfig';
import { AnswerStatus, Post, PostKind, ReportReason, SuggestionType } from './communityApi';

export interface CommunitySettings {
  boardYn: 'Y' | 'N';
  suggestionYn: 'Y' | 'N';
}

const path = (restaurantId: number) => `/restaurants/${restaurantId}/community`;

export const fetchCommunitySettings = async (restaurantId: number): Promise<CommunitySettings> =>
  (await axiosInstance.get<CommunitySettings>(`${path(restaurantId)}/settings`)).data;

export const saveCommunitySettings = async (
  restaurantId: number,
  settings: CommunitySettings,
): Promise<CommunitySettings> =>
  (await axiosInstance.put<CommunitySettings>(`${path(restaurantId)}/settings`, settings)).data;

export type HiddenBy = 'MANAGER' | 'ADMIN' | 'REPORT';

export interface ReasonCount {
  reason: ReportReason;
  count: number;
}

/** 처리할 신고 하나. 댓글이면 commentId 가 있다 */
export interface Report {
  postId: number;
  kind: PostKind;
  commentId: number | null;
  text: string;
  hiddenBy: HiddenBy | null;
  reports: ReasonCount[];
}

export const fetchReports = async (restaurantId: number): Promise<Report[]> =>
  (await axiosInstance.get<Report[]>(`${path(restaurantId)}/reports`)).data;

/** 처리할 신고. 맨 윗줄 메뉴의 점과 [신고] 탭이 같은 값을 본다 */
export const reportsQuery = (restaurantId?: number) => ({
  queryKey: ['adminCommunity', restaurantId, 'reports'],
  queryFn: () => fetchReports(restaurantId as number),
  networkMode: 'always' as const, // 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보인다
  refetchOnReconnect: true,
  enabled: restaurantId !== undefined,
});

/** [문제없음]: 다시 보이고, 고치기 전에는 더 신고해도 숨지 않는다. 읽은 내용을 보내 그사이 고친 글이면 409 */
export const clearPostReports = async (
  restaurantId: number,
  { postId, title, content }: AdminPost,
): Promise<void> => {
  await axiosInstance.put(`${path(restaurantId)}/posts/${postId}/cleared`, { title, content });
};

export const clearCommentReports = async (
  restaurantId: number,
  { commentId, content }: AdminComment,
): Promise<void> => {
  await axiosInstance.put(`${path(restaurantId)}/comments/${commentId}/cleared`, { content });
};

/** 관리 화면의 글. locked 면 최고 관리자가 숨긴 것이라 title·content·nickname 이 null 이다 */
export interface AdminPost extends Omit<Post, 'title'> {
  title: string | null;
  hiddenBy: HiddenBy | null;
  locked: boolean;
  /** 처리할 신고. 처리했거나 없으면 비어 있다 */
  reports: ReasonCount[];
}

export const fetchAdminPosts = async (
  restaurantId: number,
  kind: PostKind,
  suggestionType?: SuggestionType,
  before?: number,
): Promise<{ items: AdminPost[]; hasMore: boolean }> =>
  (
    await axiosInstance.get(`${path(restaurantId)}/posts`, {
      params: { kind, suggestionType, before },
    })
  ).data;

export const fetchAdminPost = async (restaurantId: number, postId: number): Promise<AdminPost> =>
  (await axiosInstance.get<AdminPost>(`${path(restaurantId)}/posts/${postId}`)).data;

export const setPostHidden = async (
  restaurantId: number,
  postId: number,
  hidden: boolean,
): Promise<AdminPost> =>
  (await axiosInstance.put<AdminPost>(`${path(restaurantId)}/posts/${postId}/hidden`, { hidden }))
    .data;

/** 제안에 답한다. text 는 비울 수 있다 */
export const answerPost = async (
  restaurantId: number,
  postId: number,
  status: AnswerStatus,
  text: string,
): Promise<void> => {
  await axiosInstance.put(`${path(restaurantId)}/posts/${postId}/answer`, { status, text });
};

/** locked 면 최고 관리자가 숨긴 것, gone 이면 지워서 자리만 남은 것이라 내용이 없다 */
export interface AdminComment {
  commentId: number;
  parentId: number | null;
  nickname: string | null;
  restaurant: boolean;
  content: string | null;
  createdDate: string;
  edited: boolean;
  gone: boolean;
  hiddenBy: HiddenBy | null;
  locked: boolean;
  /** 처리할 신고. 처리했거나 없으면 비어 있다 */
  reports: ReasonCount[];
  replies: AdminComment[];
}

export const fetchAdminComments = async (
  restaurantId: number,
  postId: number,
): Promise<AdminComment[]> =>
  (await axiosInstance.get<AdminComment[]>(`${path(restaurantId)}/posts/${postId}/comments`)).data;

/** 식당 댓글의 글자 수. 회원 댓글은 300자다 (BR-COMMUNITY-0004) */
export const RESTAURANT_COMMENT_MAX = 500;

/** "식당 관리자"로 단다 */
export const writeRestaurantComment = async (
  restaurantId: number,
  postId: number,
  content: string,
  parentId?: number,
): Promise<void> => {
  await axiosInstance.post(`${path(restaurantId)}/posts/${postId}/comments`, { content, parentId });
};

export const editRestaurantComment = async (
  restaurantId: number,
  commentId: number,
  content: string,
): Promise<void> => {
  await axiosInstance.put(`${path(restaurantId)}/comments/${commentId}`, { content });
};

export const deleteRestaurantComment = async (
  restaurantId: number,
  commentId: number,
): Promise<void> => {
  await axiosInstance.delete(`${path(restaurantId)}/comments/${commentId}`);
};

export const setCommentHidden = async (
  restaurantId: number,
  commentId: number,
  hidden: boolean,
): Promise<void> => {
  await axiosInstance.put(`${path(restaurantId)}/comments/${commentId}/hidden`, { hidden });
};

/** 메뉴 반응의 코너 한 줄. firstMenu 는 첫 메뉴, menuCount 는 메뉴 수 */
export interface CornerReaction {
  menuDate: string;
  mealName: string;
  cornerName: string;
  firstMenu: string | null;
  menuCount: number;
  likeCount: number;
}

/** 한 명이라도 추천한 코너. 식단표 차례 */
export const fetchCornerReactions = async (restaurantId: number, from: string, to: string) =>
  (
    await axiosInstance.get<CornerReaction[]>(`${path(restaurantId)}/corner-reactions`, {
      params: { from, to },
    })
  ).data;

/** 메뉴 반응의 메뉴 한 줄. 나온 횟수와 마지막 날은 오늘까지 */
export interface MenuReaction {
  menuItemId: number;
  menuItemName: string;
  likeCount: number;
  servedCount: number;
  lastDate: string | null;
}

/** 좋아요가 많은 순 100개 */
export const fetchMenuReactions = async (restaurantId: number) =>
  (await axiosInstance.get<MenuReaction[]>(`${path(restaurantId)}/menu-reactions`)).data;
