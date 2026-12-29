// 메뉴 등록의 코너 사진
import { isAxiosError } from 'axios';
import axiosInstance from './axiosConfig';

const UPLOAD_TIMEOUT = 30000;
/** 저절로 다시 보내기 전에 기다리는 시간 */
const RESEND_AFTER = [1000, 3000];

/** 저절로 다시 보낼 실패(인터넷 끊김, 5xx). 4xx 는 다시 보내도 같고, 시간 초과는 이미 30초를 기다렸다 */
const canResend = (error: unknown) =>
  isAxiosError(error) &&
  (error.response ? error.response.status >= 500 : error.code !== 'ECONNABORTED');

/** 올리지 못한 까닭. 서버가 우리말 문장을 주면 그대로 쓴다 */
export const uploadFailure = (error: unknown): string => {
  if (!navigator.onLine) return '인터넷 연결을 확인해 주세요.';
  const retryLater = '지금은 사진을 올릴 수 없어요. 잠시 뒤 다시 올려 주세요.';
  if (!isAxiosError(error) || !error.response) return retryLater;
  const { status, data } = error.response;
  if (status === 401) return '다시 로그인해 주세요.';
  // 서버 앞단이 주는 오류는 HTML 이거나 영어다
  if (typeof data === 'string' && /^[^<]*[가-힣][^<]*$/.test(data))
    return data.replace(/^사진을 올리지 못했어요\.\s*/, '');
  if (status === 403) return '이 식당에 사진을 올릴 권한이 없어요.';
  return retryLater;
};

/** 같은 사진을 다시 보내도 또 막힌다(열 수 없는 사진, 너무 큰 사진, 권한 없음) */
export const isRefused = (error: unknown) =>
  isAxiosError(error) && [400, 403, 413].includes(error.response?.status ?? 0);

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
