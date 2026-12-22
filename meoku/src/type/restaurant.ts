export interface MyAccount {
  id: string;
  roles: string[];
  restaurant: {
    restaurantId: number;
    restaurantName: string;
    /** 공개 여부. 머리의 "비공개" 꼬리표에 쓴다 */
    publicYn?: 'Y' | 'N';
  } | null;
  passwordChangeYn: 'Y' | 'N';
  templateSaved: boolean;
}

export interface TemplateCorner {
  mealName: string;
  cornerName: string;
  /** Y 메인, N 사이드 */
  mainMealYn: 'Y' | 'N';
  /** 메뉴 줄 수 1~20. 없으면 서버가 메인 5, 사이드 2로 채운다 */
  menuCount?: number;
}

export interface TemplateDay {
  /** 1(월) ~ 7(일) */
  dayOfWeek: number;
  corners: TemplateCorner[];
}

export interface TemplateContent {
  /** 식사 이름. 배열 순서가 화면 순서 */
  meals: string[];
  days: TemplateDay[];
}

export interface RestaurantTemplate {
  templateId: number;
  templateName: string;
  defaultYn: 'Y' | 'N';
  /** Y면 관리자가 저장한 적이 있다 */
  savedYn?: 'Y' | 'N';
  content: TemplateContent;
}
