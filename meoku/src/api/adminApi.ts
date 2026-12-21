// 최고 관리자 전용 API
import axiosInstance from './axiosConfig';

export interface AdminRestaurant {
  restaurantId: number;
  restaurantName: string;
  addressCode: string;
  publicYn: 'Y' | 'N';
  templateCount: number;
  templateSaved: boolean;
  lastMenuDate: string | null;
}

export const fetchAdminRestaurants = async (): Promise<AdminRestaurant[]> => {
  const response = await axiosInstance.get<AdminRestaurant[]>('/admin/restaurants');
  return Array.isArray(response.data) ? response.data : [];
};

export const adminRestaurantsQuery = {
  queryKey: ['adminRestaurants'],
  queryFn: fetchAdminRestaurants,
};
