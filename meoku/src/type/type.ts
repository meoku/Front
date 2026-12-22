export interface menuDetail {
  detailedMenuId: number;
  dailyMenuId: number;
  dailyMenuDate: null;
  dailyMenuCategory: null;
  mainMenuYn: string;
  detailedMenuName: string;
  detailedMenuImgUrl: null;
  mainMenuId: number;
  mainMenuName: string | null;
  menu1DetailId: number;
  menu1Name: string | null;
  menu2DetailId: number;
  menu2Name: string | null;
  menu3DetailId: number;
  menu3Name: string | null;
  menu4DetailId: number;
  menu4Name: string | null;
  menu5DetailId: number;
  menu5Name: string | null;
  menu6DetailId: number;
  menu6Name: null;
  createdDate: null;
  createdBy: null;
  updatedDate: null;
  updatedBy: null;
  menuDetailDTOList: null;
}

export interface dailyMenu {
  menuDetailsList: menuDetail[];
  dailyMenuId: null | number | string;
  date: string;
  holidayFg: string;
  restaurantOpenFg: string;
  createdDate: null;
  createdBy: null;
  updatedDate: null;
  updatedBy: null;
  detailedMenuList: menuDetail[];
}
//메인에서 컴포넌트로 데이터 넘길 때
export type firstMenu = {
  createdDate?: null | Date;
  createdBy?: null | string;
  dailyMenuId?: null | string;
  date?: string | Date;
  menuDetailsList: menuDTO[];
  holidayFg: string;
  restaurantOpenFg?: string;
  updatedDate?: null | Date;
  updatedBy?: null | string;
};
export interface menuDTO {
  createdBy: null;
  createdDate: null;
  dailyMenuCategory: string | null; // 스티커 문구
  mainMealYn?: string | null; // 메인 Y / 사이드 N, 화면 구역 판정에 쓴다
  mealName?: string | null; // 식사 이름(점심·저녁 등)
  mealOrder?: number | null; // 식사 순서, 1부터
  dailyMenuDate: null;
  dailyMenuId: number;
  detailedMenuId: number;
  detailedMenuImgUrl: null;
  detailedMenuName: string;
  menuDetailsName: string;
  mainMenuId: number;
  mainMenuName: string;
  mainMenuYn: string;
  menu1DetailId: number;
  menu1Name: string;
  menu2DetailId: number;
  menu2Name: string;
  menu3DetailId: number;
  menu3Name: string;
  menu4DetailId: number;
  menu4Name: string;
  menu5DetailId: number;
  menu5Name: string;
  menu6DetailId: number;
  menu6Name: string;
  updatedBy: null;
  updatedDate: null;
  subBridgeList: menu[];
}
export interface mainDailyMenuTime {
  dayWeek: string | undefined;
  day: number;
  menuData?: firstMenu;
  isToday: boolean;
}

export interface menu {
  bridgeId: number;
  mainMenuYn: string;
  menuItemName: string;
  menuItemId: number;
}

export interface adminMenu {
  dailyMenuId: number | null;
  holidayFg: string | null;
  menuDate: string;
  menuDetailsList?: adminMenuDetails[];
  restaurantOpenFn?: string;
  restaurantOpenFg?: string | null;
  /** 등록한 날을 고칠 때 받은 그대로 돌려보낸다 (S0026) */
  version?: string;
}

export interface adminMenuDetails {
  dailyMenuCategory: string | null;
  dailyMenuDate: string | null;
  dailyMenuId: null;
  mainMealYn: string | null;
  mealName?: string | null;
  mealOrder?: number | null;
  menuDetailsId: number | null;
  menuDetailsImgUrl: string | null;
  menuDetailsName: string | null;
  subBridgeList: bridgeData[];
}

export interface bridgeData {
  bridgeId: number | null;
  mainMenuYn: string | null;
  menuDetailsId: number | string | null;
  menuItemId: number | string | null;
  menuItemName: string | undefined;
  submenuDetails: string | null;
  submenuItem: string | null;
  // 끝나지 않은 태그(NEW 등). 식단 조회 응답에 들어 있다
  subMenuTagList?: { menuTagName: string; tagEndDate?: string | number | null }[];
}

export interface tagData {
  calories?: null | number;
  frequencyCnt: number;
  likesCnt?: null | number;
  menuItemId?: number;
  menuItemName?: string;
  recentMenuDetailsId?: number;
  recentMenuDetailsUrl?: null | string;
  subBridegeList: [];
  subMenuTageList: {
    menuTagId: number;
    menuTagName: string;
    tagEndDate: string | Date;
  }[];
}
