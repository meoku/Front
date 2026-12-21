import axiosInstance from './axiosConfig';
import { MyAccount } from '../type/restaurant';

interface LoginResponse {
  access_token: string;
  refresh_token: string;
}

export const loginCheckApi = async (id: string, password: string): Promise<LoginResponse> => {
  const response = await axiosInstance.post<LoginResponse>('/auth/login', {
    id,
    password,
  });
  return response.data;
};

/** 비밀번호를 바꾸면 새 토큰을 준다. 이전 갱신 토큰은 더 쓸 수 없다 */
export const changePassword = async (
  currentPassword: string,
  newPassword: string,
): Promise<LoginResponse> => {
  const response = await axiosInstance.put<LoginResponse>('/user/password', {
    currentPassword,
    newPassword,
  });
  return response.data;
};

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
