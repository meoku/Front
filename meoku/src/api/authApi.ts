import { Available } from './adminApi';
import axiosInstance from './axiosConfig';
import { MyAccount } from '../type/restaurant';
import { RestaurantSearchItem } from './publicApi';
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

/** 정보 입력. 가입과 내 정보가 같이 쓴다 */
export interface Profile {
  nickname: string;
  restaurant: RestaurantSearchItem | null;
  /** 안 골랐으면 null */
  ageRange: string | null;
  sex: 'M' | 'F' | null;
  optionalConsent: boolean;
  overseasConsent: boolean;
}

const toProfileRequest = ({ restaurant, ...profile }: Profile) => ({
  ...profile,
  restaurantAddressCode: restaurant?.addressCode,
});

export interface SignUpForm {
  id: string;
  password: string;
  emailToken: string;
}

/** 가입하면 바로 로그인된다. 틀린 칸이 있으면 400과 { field, message } */
export const signUp = (account: SignUpForm, profile: Profile) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult>('/auth/signup', {
      ...account,
      ...toProfileRequest(profile),
      termsAgreed: true,
      over14: true,
      keep: true,
    });
    startSession(data.access_token);
  });

export const fetchNewNickname = async () =>
  (await axiosInstance.get<{ nickname: string }>('/auth/nickname')).data.nickname;

export const checkAvailable = async (type: 'id' | 'nickname', value: string) =>
  (await axiosInstance.get<Available>('/auth/available', { params: { type, value } })).data;

export const sendEmailCode = (email: string) => axiosInstance.post('/auth/email-code', { email });

/** 맞으면 가입할 때 낼 토큰 */
export const checkEmailCode = async (email: string, code: string) =>
  (await axiosInstance.post<{ emailToken: string }>('/auth/email-code-check', { email, code })).data
    .emailToken;

/** 비밀번호를 바꾸면 새 토큰을 준다. 다른 기기의 로그인은 끊긴다 */
export const changePassword = (currentPassword: string, newPassword: string) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult>('/auth/password', {
      currentPassword,
      newPassword,
    });
    setAccessToken(data.access_token);
  });

/** 가입된 이메일이면 아이디와 링크를 보낸다. 아니어도 똑같이 성공한다 */
export const sendFindMail = (email: string) => axiosInstance.post('/auth/find', { email });

export const resetPassword = (token: string, newPassword: string) =>
  axiosInstance.post('/auth/password-reset', { token, newPassword });

/** 바뀐 내 정보를 돌려준다 */
export const updateProfile = async (profile: Profile) =>
  (await axiosInstance.put<MyAccount>('/user/me', toProfileRequest(profile))).data;

/** 이어서 logout 을 부른다 */
export const withdraw = (password?: string) =>
  axiosInstance.delete('/user/me', { data: { password } });

/** 화면은 바로 로그아웃하고, 쿠키는 뒤에서 지운다 */
export const logout = () => {
  clearSession();
  // shortcut: 인터넷이 끊겨 있으면 쿠키가 남는다(화면은 비로그인). 공용 PC 사용이 문제가 되면 다음에 열 때 다시 지운다
  inAuthOrder(() => axiosInstance.post('/auth/logout')).catch(() => {});
};
