import { clearDrafts } from '../hooks/useDraft';
import axiosInstance from './axiosConfig';
import { clearSession, inAuthOrder, setAccessToken, startSession } from './session';

interface LoginResult {
  access_token: string;
  nickname: string;
}

export const login = (id: string, password: string, keep: boolean) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult>('/auth/login', { id, password, keep });
    startSession(data.access_token);
  });

/** 비밀번호를 바꾸면 새 토큰을 준다. 다른 기기의 로그인은 끊긴다 */
export const changePassword = (currentPassword: string, newPassword: string) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult>('/auth/password', {
      currentPassword,
      newPassword,
    });
    setAccessToken(data.access_token);
  });

/** 화면은 바로 로그아웃하고, 쿠키는 뒤에서 지운다 */
export const logout = () => {
  clearSession();
  clearDrafts();
  // shortcut: 인터넷이 끊겨 있으면 쿠키가 남는다(화면은 비로그인). 공용 PC 사용이 문제가 되면 다음에 열 때 다시 지운다
  inAuthOrder(() => axiosInstance.post('/auth/logout')).catch(() => {});
};
