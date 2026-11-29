import axiosInstance from './axiosConfig';
import { adminMenu, firstMenu } from '../type/type';
import { DefaultAdminData } from '../utils/defaultAdminData';
import { defaultMenuData } from '../utils/defaultMenuData';
import { DefaultAllAdminDataDaily } from '../utils/defaultAdminDataDaily';

interface RequestData {
  date: string;
}

export const fetchMenuData = async ({ date }: RequestData): Promise<firstMenu[]> => {
  const response = await axiosInstance.post('/meokumenu/weekdaysmenu', {
    date,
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

// 모바일 전용: 모바일 화면은 아직 칸 위치([0]~[5])로 그리므로, 메뉴 5개(특식 날)면
// 2번째 자리에 빈 칸을 끼워 "단일메뉴" 자리를 비운다. 캐시를 건드리지 않게 복사해서 만든다.
// shortcut: 모바일을 WeekMenuBoard 처럼 구역 기반으로 바꾸면 지운다.
export const padSingleMenuDay = (weekMenu: firstMenu[]): firstMenu[] =>
  weekMenu.map((day) =>
    day?.menuDetailsList?.length === 5
      ? {
          ...day,
          menuDetailsList: [
            day.menuDetailsList[0],
            [] as unknown as firstMenu['menuDetailsList'][number],
            ...day.menuDetailsList.slice(1),
          ],
        }
      : day,
  );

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

//menuFetch(only admin)
export const fetchAdminMenuData = async (
  { date }: RequestData,
  sendFileState: boolean,
  dayArr: [string | undefined, number, string][],
  fileData?: File,
): Promise<adminMenu[]> => {
  const response = await axiosInstance.post('/meokumenu/weekdaysmenu', {
    date,
  });
  if (sendFileState === true) {
    // fileData 에는 사진 전송 결과(주간 식단 데이터)가 들어 있다
    return fileData as unknown as adminMenu[];
  }
  const saved: adminMenu[] = Array.isArray(response.data) ? response.data : [];
  if (saved.length === 0) {
    return DefaultAdminData(dayArr) as adminMenu[];
  }
  // 서버는 식단이 있는 날만 준다. 순서대로 두면 요일이 밀려 다른 날짜로 저장되므로 날짜로 맞추고 빈 날은 기본 틀로 채운다.
  return dayArr.map(
    ([, , menuDate]) =>
      saved.find((menu) => menu.menuDate === menuDate) ?? DefaultAllAdminDataDaily(menuDate),
  );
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
export const uploadMenuData = async (data: adminMenu[]) => {
  const response = await axiosInstance.post('/meokumenu/WeekMenuUpload', data);

  return response.data;
};

export const deleteMenuData = async (date: string) => {
  const response = await axiosInstance.post('/meokumenu/deleteMenuData', {
    date,
  });

  return response;
};
