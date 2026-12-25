// 관리 화면의 게시판·제안
import axiosInstance from './axiosConfig';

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
