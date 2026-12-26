import axiosInstance from './axiosConfig';
import { MyAccount } from '../type/restaurant';

export const fetchMyAccount = async (): Promise<MyAccount> => {
  const response = await axiosInstance.get<MyAccount>('/user/me');
  return response.data;
};
