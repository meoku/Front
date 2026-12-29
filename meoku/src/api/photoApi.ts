// 메뉴 등록의 코너 사진
import { isAxiosError } from 'axios';
import axiosInstance from './axiosConfig';

const UPLOAD_TIMEOUT = 30000;
/** 저절로 다시 보내기 전에 기다리는 시간 */
const RESEND_AFTER = [1000, 3000];

/** 다시 보내면 될 수 있는 실패(인터넷 끊김, 시간 초과, 5xx). 4xx 는 다시 보내도 같다 */
export const canResend = (error: unknown) =>
  isAxiosError(error) && (!error.response || error.response.status >= 500);

/** 올린 사진의 주소. canResend 인 실패는 두 번 더 보내 보고 던진다 */
export const uploadPhoto = async (restaurantId: number, photo: Blob): Promise<string> => {
  for (let tries = 0; ; tries++) {
    try {
      const { data } = await axiosInstance.post<{ url: string }>(
        `/restaurants/${restaurantId}/photos`,
        photo,
        { headers: { 'Content-Type': 'image/jpeg' }, timeout: UPLOAD_TIMEOUT },
      );
      return data.url;
    } catch (error) {
      if (!canResend(error) || tries >= RESEND_AFTER.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, RESEND_AFTER[tries]));
    }
  }
};

export interface UsedPhoto {
  url: string;
  menuDate: string;
  /** 그날 그 코너의 메뉴 */
  menus: string[];
}

export interface CornerPhotos {
  cornerName: string;
  /** 최근 날짜부터 12장 */
  photos: UsedPhoto[];
}

/** 전에 올린 사진. 코너 이름마다 */
export const fetchCornerPhotos = async (restaurantId: number): Promise<CornerPhotos[]> => {
  const response = await axiosInstance.get<CornerPhotos[]>(
    `/restaurants/${restaurantId}/menus/photos`,
  );
  return Array.isArray(response.data) ? response.data : [];
};
