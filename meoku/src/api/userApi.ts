import axiosInstance from './axiosConfig';
import { MyAccount } from '../type/restaurant';

export const fetchMyAccount = async (): Promise<MyAccount> => {
  const response = await axiosInstance.get<MyAccount>('/user/me');
  return response.data;
};

export const checkDuplicateId = async (id: string) => {
  const response = await axiosInstance.post(`/auth/checkDuplicateId?checkedId=${id}`);
  return response.data;
};

export const signUpApi = async (id: string, password: string, sex: string, age: string) => {
  const response = await axiosInstance.post('/auth/signup', {
    id,
    password,
    sex,
    age,
  });
  return response.data;
};
