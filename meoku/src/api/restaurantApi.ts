import axiosInstance from './axiosConfig';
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
