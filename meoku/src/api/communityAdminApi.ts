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
