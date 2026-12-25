// 관리 화면의 게시판·제안
import axiosInstance from './axiosConfig';
import { Post, PostKind } from './communityApi';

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

/** 관리 화면의 글. locked 면 최고 관리자가 숨긴 것이라 title·content·nickname 이 null 이다 */
export interface AdminPost extends Omit<Post, 'title'> {
  title: string | null;
  hiddenBy: HiddenBy | null;
  locked: boolean;
}

export const fetchAdminPosts = async (
  restaurantId: number,
  kind: PostKind,
  before?: number,
): Promise<{ items: AdminPost[]; hasMore: boolean }> =>
  (await axiosInstance.get(`${path(restaurantId)}/posts`, { params: { kind, before } })).data;

export const fetchAdminPost = async (restaurantId: number, postId: number): Promise<AdminPost> =>
  (await axiosInstance.get<AdminPost>(`${path(restaurantId)}/posts/${postId}`)).data;

export const setPostHidden = async (
  restaurantId: number,
  postId: number,
  hidden: boolean,
): Promise<AdminPost> =>
  (await axiosInstance.put<AdminPost>(`${path(restaurantId)}/posts/${postId}/hidden`, { hidden }))
    .data;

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
  replies: AdminComment[];
}

export const fetchAdminComments = async (
  restaurantId: number,
  postId: number,
): Promise<AdminComment[]> =>
  (await axiosInstance.get<AdminComment[]>(`${path(restaurantId)}/posts/${postId}/comments`)).data;

/** 식당 이름으로 단다 */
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
