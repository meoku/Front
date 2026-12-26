import axiosInstance from './axiosConfig';
import { Available } from './adminApi';
import { RestaurantTemplate } from '../type/restaurant';
import { BriefingSheet, OriginItem } from '../utils/briefing';
import { PublicNotice } from './publicApi';

export const fetchTemplates = async (restaurantId: number): Promise<RestaurantTemplate[]> => {
  const response = await axiosInstance.get<RestaurantTemplate[]>(
    `/restaurants/${restaurantId}/templates`,
  );
  return response.data;
};

export const saveTemplate = async (
  restaurantId: number,
  { templateId, templateName, content }: RestaurantTemplate,
): Promise<RestaurantTemplate> => {
  const response = await axiosInstance.put<RestaurantTemplate>(
    `/restaurants/${restaurantId}/templates/${templateId}`,
    { templateName, content },
  );
  return response.data;
};

/** sourceTemplateId 의 저장된 내용을 복사해 만든다 */
export const createTemplate = async (
  restaurantId: number,
  templateName: string,
  sourceTemplateId: number,
): Promise<RestaurantTemplate> => {
  const response = await axiosInstance.post<RestaurantTemplate>(
    `/restaurants/${restaurantId}/templates`,
    { templateName, sourceTemplateId },
  );
  return response.data;
};

export const setDefaultTemplate = async (restaurantId: number, templateId: number) => {
  await axiosInstance.put(`/restaurants/${restaurantId}/templates/${templateId}/default`);
};

export const deleteTemplate = async (restaurantId: number, templateId: number) => {
  await axiosInstance.delete(`/restaurants/${restaurantId}/templates/${templateId}`);
};

export interface RestaurantInfo {
  restaurantName: string;
  addressCode: string;
}

export const fetchRestaurantInfo = async (restaurantId: number): Promise<RestaurantInfo> => {
  const response = await axiosInstance.get<RestaurantInfo>(`/restaurants/${restaurantId}`);
  return response.data;
};

export const restaurantInfoQuery = (restaurantId: number) => ({
  queryKey: ['restaurantInfo', restaurantId],
  queryFn: () => fetchRestaurantInfo(restaurantId),
});

/** 이름을 바꿀 때의 중복 확인. 지금 이름은 쓸 수 있다고 나온다 */
export const checkNewRestaurantName = async (
  restaurantId: number,
  restaurantName: string,
): Promise<Available> => {
  const response = await axiosInstance.get<Available>(`/restaurants/${restaurantId}/name/check`, {
    params: { restaurantName },
  });
  return response.data;
};

export const changeRestaurantName = async (restaurantId: number, restaurantName: string) => {
  await axiosInstance.put(`/restaurants/${restaurantId}/name`, { restaurantName });
};

export interface RestaurantGuide {
  briefing: BriefingSheet[];
  origin: OriginItem[];
  originUpdatedDate?: string;
  /** 메인 게시판의 version. 저장한 적이 없으면 없음. 받은 그대로 돌려준다 */
  version?: string;
  /** 원산지의 version. 저장한 적이 없으면 없음 (audit 30) */
  originVersion?: string;
}

export const fetchGuide = async (restaurantId: number): Promise<RestaurantGuide> => {
  const response = await axiosInstance.get<RestaurantGuide>(`/restaurants/${restaurantId}/guide`);
  return {
    ...response.data,
    briefing: response.data.briefing ?? [],
    origin: response.data.origin ?? [],
  };
};

/** 보낸 것만 바꾼다. 게시판은 version, 원산지는 originVersion 이 다르면 409 */
export const saveGuide = async (
  restaurantId: number,
  body: {
    version?: string;
    originVersion?: string;
    briefing?: BriefingSheet[];
    origin?: OriginItem[];
  },
): Promise<RestaurantGuide> => {
  const response = await axiosInstance.put<RestaurantGuide>(
    `/restaurants/${restaurantId}/guide`,
    body,
  );
  return {
    ...response.data,
    briefing: response.data.briefing ?? [],
    origin: response.data.origin ?? [],
  };
};

/** 공지에서 관리자가 적는 것 */
export interface NoticeDraft extends Pick<PublicNotice, 'title' | 'content' | 'pinnedYn'> {
  /** 빈 글이면 말풍선을 내린다 */
  bubbleText: string;
  /** 빈 글이면 계속 게시 */
  endDate: string;
}

export interface AdminNotice extends PublicNotice {
  /** 받은 그대로 돌려준다 */
  version: string;
}

/** 이용자에게 보이는 고정이 먼저, 나머지는 끝난 것도 함께 최신순 전부 */
export const fetchNotices = async (restaurantId: number): Promise<AdminNotice[]> => {
  const response = await axiosInstance.get<AdminNotice[]>(`/restaurants/${restaurantId}/notices`);
  return Array.isArray(response.data) ? response.data : [];
};

export const createNotice = async (restaurantId: number, body: NoticeDraft): Promise<AdminNotice> =>
  (await axiosInstance.post<AdminNotice>(`/restaurants/${restaurantId}/notices`, body)).data;

/** version 이 다르면 409, 없으면 404 */
export const updateNotice = async (
  restaurantId: number,
  noticeId: number,
  body: NoticeDraft & { version: string },
): Promise<AdminNotice> =>
  (await axiosInstance.put<AdminNotice>(`/restaurants/${restaurantId}/notices/${noticeId}`, body))
    .data;

export const deleteNotice = async (restaurantId: number, noticeId: number, version: string) => {
  await axiosInstance.delete(`/restaurants/${restaurantId}/notices/${noticeId}`, {
    params: { version },
  });
};

export interface RestaurantLocation {
  locationCode?: string;
  locationName?: string;
  /** 검색 결과의 전체 이름 (시도 시군구 동) */
  fullName?: string;
}

/** 정하지 않았으면 {} */
export const fetchLocation = async (restaurantId: number): Promise<RestaurantLocation> =>
  (await axiosInstance.get<RestaurantLocation>(`/restaurants/${restaurantId}/location`)).data ?? {};

/** 띄어쓰기를 무시하고 최대 10개 */
export const searchLocations = async (
  restaurantId: number,
  q: string,
): Promise<RestaurantLocation[]> => {
  const response = await axiosInstance.get<RestaurantLocation[]>(
    `/restaurants/${restaurantId}/location/search`,
    { params: { q } },
  );
  return Array.isArray(response.data) ? response.data : [];
};

/** null 이면 지운다. 없는 코드는 400 */
export const saveLocation = async (
  restaurantId: number,
  locationCode: string | null,
): Promise<RestaurantLocation> =>
  (
    await axiosInstance.put<RestaurantLocation>(`/restaurants/${restaurantId}/location`, {
      locationCode,
    })
  ).data ?? {};
