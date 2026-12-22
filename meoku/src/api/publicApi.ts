// 이용자 화면용 공개 API (로그인 없이)
import axiosInstance from './axiosConfig';
import { TemplateContent } from '../type/restaurant';

export interface PublicRestaurant {
  restaurantName: string;
  addressCode: string;
  /** 기본 템플릿 내용: 식사·요일·코너 */
  template: TemplateContent | null;
  /** 날씨·배식 안내를 보여줄 첫 식당인가 */
  firstRestaurantYn: 'Y' | 'N';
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
