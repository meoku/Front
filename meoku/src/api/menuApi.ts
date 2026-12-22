import axiosInstance from './axiosConfig';
import { adminMenu, firstMenu } from '../type/type';
import { defaultMenuData } from '../utils/defaultMenuData';

interface RequestData {
  date: string;
  /** 식당 주소 코드. 없으면 공개 식당이 1곳일 때만 그 식당 */
  addressCode?: string;
}

export const fetchMenuData = async ({ date, addressCode }: RequestData): Promise<firstMenu[]> => {
  const response = await axiosInstance.post('/meokumenu/weekdaysmenu', {
    date,
    ...(addressCode ? { addressCode } : {}),
  });
  const weekMenu = Array.isArray(response.data) ? response.data : [];

  // 식단이 등록되지 않은 주차는 서버가 빈 배열을 준다.
  // 그대로 흘려보내면 화면에 카드가 하나도 안 그려지므로, "준비중입니다" 가
  // 뜨는 기본 5칸으로 바꿔준다. (관리자용 fetchAdminMenuData 와 같은 처리)
  if (weekMenu.length === 0) {
    return defaultMenuData.map((day) => ({ ...day, menuDetailsList: [] }));
  }

  return weekMenu;
};

// 메뉴 항목 id 목록 중 NEW 태그가 붙은 것 조회
export const fetchMenuTags = async (menuIdList: number[]) => {
  const response = await axiosInstance.post('/meokumenu/searchMenuTag', { menuIdList });
  return response.data;
};

export const fetchTagData = async (
  menu1?: number,
  menu2?: number,
  menu3?: number,
  menu4?: number,
) => {
  const response = await axiosInstance.post('/meokumenu/searchMenuTag', {
    menuIdList: [menu1, menu2, menu3, menu4],
  });
  return response.data;
};

// 메뉴 등록 화면: 그 주 월~일 중 등록된 날만 온다
export const fetchRestaurantMenus = async (
  restaurantId: number,
  date: string,
): Promise<adminMenu[]> => {
  const response = await axiosInstance.get<adminMenu[]>(`/restaurants/${restaurantId}/menus`, {
    params: { date },
  });
  return Array.isArray(response.data) ? response.data : [];
};

//uploadMenuFile(only admin)
export const uploadMenuFile = async (selectedFile: File) => {
  const formData = new FormData();
  formData.append('menuFile', selectedFile);

  const response = await axiosInstance.post(
    '/meokumenu/MenuImageUploadAndReturnMenuData',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  return response.data;
};

// 메뉴 데이터를 서버에 저장하는 API 호출 함수(only admin)
export const uploadMenuData = async (restaurantId: number, data: adminMenu[]) => {
  const response = await axiosInstance.post('/meokumenu/WeekMenuUpload', data, {
    params: { restaurantId },
  });

  return response.data;
};

/** version 을 주면 그사이 다른 사람이 그날을 바꿨을 때 409 */
export const deleteMenuData = async (restaurantId: number, date: string, version?: string) => {
  const response = await axiosInstance.post(
    '/meokumenu/deleteMenuData',
    { date, version },
    { params: { restaurantId } },
  );

  return response;
};
