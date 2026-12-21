import axiosInstance from './axiosConfig';
import { Available } from './adminApi';
import { RestaurantTemplate } from '../type/restaurant';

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
