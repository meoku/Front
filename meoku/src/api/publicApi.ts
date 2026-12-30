// 이용자 화면용 공개 API (로그인 없이)
import axiosInstance from './axiosConfig';
import { TemplateContent } from '../type/restaurant';
import { BriefingSheet, OriginItem } from '../utils/briefing';

export interface PublicRestaurant {
  restaurantName: string;
  addressCode: string;
  /** 기본 템플릿 내용: 식사·요일·코너 */
  template: TemplateContent | null;
  /** 날씨·메인 게시판을 보여줄 첫 식당인가 */
  firstRestaurantYn: 'Y' | 'N';
  /** 메인 게시판. 비었으면 없음 */
  briefing?: BriefingSheet[];
  /** 원산지. 비었으면 없음 */
  origin?: OriginItem[];
  /** 원산지 수정 날짜 '2026-12-25' */
  originUpdatedDate?: string;
  /** 이용자 게시판을 켰는가 */
  boardYn?: 'Y' | 'N';
  /** 메뉴 제안을 켰는가 */
  suggestionYn?: 'Y' | 'N';
}

export interface RestaurantSearchItem {
  restaurantName: string;
  addressCode: string;
}

export const fetchPublicRestaurant = async (addressCode: string): Promise<PublicRestaurant> => {
  const response = await axiosInstance.get<PublicRestaurant>(
    `/public/restaurants/${encodeURIComponent(addressCode)}`,
  );
  return response.data;
};

/** 공개 식당이 딱 1곳일 때만 그 식당, 아니면 404 */
export const fetchOnlyRestaurant = async (): Promise<PublicRestaurant> => {
  const response = await axiosInstance.get<PublicRestaurant>('/public/restaurants/only');
  return response.data;
};

export const searchRestaurants = async (name: string): Promise<RestaurantSearchItem[]> => {
  const response = await axiosInstance.get<RestaurantSearchItem[]>('/public/restaurants', {
    params: { name },
  });
  return Array.isArray(response.data) ? response.data : [];
};

export interface PublicNotice {
  noticeId: number;
  title: string;
  content: string;
  /** Y 면 목록 맨 위에 고정 */
  pinnedYn: 'Y' | 'N';
  /** Y 면 먹구 말풍선으로도 알린다. 한 식당에 한 공지만 있다 */
  bubbleYn: 'Y' | 'N';
  /** 이날까지 보인다 '2026-12-31'. 없으면 계속 게시 */
  endDate?: string;
  /** '2026-12-25' */
  createdDate: string;
}

/** 끝나지 않은 공지만. 고정한 공지가 먼저, 그 안에서 최신순으로 100개. 말풍선 공지는 100개 밖이어도 온다 */
export const fetchPublicNotices = async (addressCode: string): Promise<PublicNotice[]> => {
  const response = await axiosInstance.get<PublicNotice[]>(
    `/public/restaurants/${encodeURIComponent(addressCode)}/notices`,
  );
  return Array.isArray(response.data) ? response.data : [];
};

/** 모르는 값은 필드가 없다. 위치를 안 정했으면 {}, 오늘 값이 없으면 locationName 만 */
export interface PublicWeather {
  locationName?: string;
  temperature?: number;
  minTemperature?: number;
  maxTemperature?: number;
  /** 기상청 코드 문자열 */
  skyCondition?: string;
  precipitationType?: string;
  feelsLikeTemperature?: number;
  uvIndex?: number;
}

export const fetchPublicWeather = async (addressCode: string): Promise<PublicWeather> => {
  const response = await axiosInstance.get<PublicWeather>(
    `/public/restaurants/${encodeURIComponent(addressCode)}/weather`,
  );
  return response.data ?? {};
};
