// 최고 관리자 전용 API
import axiosInstance from './axiosConfig';

export interface AdminRestaurant {
  restaurantId: number;
  restaurantName: string;
  addressCode: string;
  publicYn: 'Y' | 'N';
  templateCount: number;
  templateSaved: boolean;
  /** 마지막으로 등록한 식단 날짜. 없으면 null */
  lastMenuDate: string | number | null;
}

/** 식당 등록·계정 추가·비밀번호 초기화 응답. 임시 비밀번호는 이때 한 번만 온다 */
export interface ManagerAccount {
  userId?: number;
  managerId?: string;
  addressCode?: string;
  temporaryPassword?: string;
  /** 관리자 목록에서 쓰는 아이디 */
  id?: string;
}

export const fetchAdminRestaurants = async (): Promise<AdminRestaurant[]> => {
  const response = await axiosInstance.get<AdminRestaurant[]>('/admin/restaurants');
  return Array.isArray(response.data) ? response.data : [];
};

export const adminRestaurantsQuery = {
  queryKey: ['adminRestaurants'],
  queryFn: fetchAdminRestaurants,
  // 머리와 화면이 같이 보므로 여기서 정한다. 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보인다
  networkMode: 'always' as const,
  refetchOnReconnect: true, // 위 값을 정하면 기본이 꺼짐이 된다
};

/** 중복 확인 결과. 저장할 때 서버가 한 번 더 확인한다 */
export interface Available {
  available: boolean;
}

/** 서버와 같은 식당 이름 길이 (BR-RESTAURANT-0004) */
export const RESTAURANT_NAME_MAX = 50;

export const checkRestaurantName = async (restaurantName: string): Promise<Available> => {
  const response = await axiosInstance.get<Available>('/admin/restaurants/check-name', {
    params: { restaurantName },
  });
  return response.data;
};

export const checkManagerId = async (managerId: string): Promise<Available> => {
  const response = await axiosInstance.get<Available>('/admin/restaurants/check-manager-id', {
    params: { managerId },
  });
  return response.data;
};

export const createRestaurant = async (
  restaurantName: string,
  managerId: string,
): Promise<ManagerAccount> => {
  const response = await axiosInstance.post<ManagerAccount>('/admin/restaurants', {
    restaurantName,
    managerId,
  });
  return response.data;
};

export const changeRestaurantPublic = async (restaurantId: number, publicYn: 'Y' | 'N') => {
  await axiosInstance.put(`/admin/restaurants/${restaurantId}/public`, { publicYn });
};

export const fetchManagers = async (restaurantId: number): Promise<ManagerAccount[]> => {
  const response = await axiosInstance.get<ManagerAccount[]>(
    `/admin/restaurants/${restaurantId}/managers`,
  );
  return Array.isArray(response.data) ? response.data : [];
};

export const addManager = async (
  restaurantId: number,
  managerId: string,
): Promise<ManagerAccount> => {
  const response = await axiosInstance.post<ManagerAccount>(
    `/admin/restaurants/${restaurantId}/managers`,
    { managerId },
  );
  return response.data;
};

export const resetManagerPassword = async (
  restaurantId: number,
  userId: number,
): Promise<ManagerAccount> => {
  const response = await axiosInstance.post<ManagerAccount>(
    `/admin/restaurants/${restaurantId}/managers/${userId}/password-reset`,
  );
  return response.data;
};
