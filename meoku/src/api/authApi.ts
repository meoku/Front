import { clearDrafts } from '../hooks/useDraft';
import { Available } from './adminApi';
import { consentText } from '../legal/consents';
import axiosInstance from './axiosConfig';
import { MyAccount } from '../type/restaurant';
import { RestaurantSearchItem } from './publicApi';
import { clearSession, inAuthOrder, setAccessToken, startSession } from './session';
import { showFlash } from '../utils/flash';
import { clearMenuDrafts } from '../utils/menuDraft';

/** 서버가 네이버·카카오를 기다리는 시간(최대 20초)보다 길게. 먼저 포기하면 끝난 일을 실패로 알린다 */
const SOCIAL_TIMEOUT = 25000;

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
  consentVersion: consentText.version,
});

export interface SignUpForm {
  id: string;
  password: string;
  emailToken: string;
}

/** 소셜로 처음 온 사람: 계정 정보 대신 가입용 토큰을 낸다 */
export interface SocialSignUpForm {
  signupToken: string;
}

/** 가입하면 바로 로그인된다. 틀린 칸이 있으면 400과 { field, message } */
export const signUp = (account: SignUpForm | SocialSignUpForm, profile: Profile, keep = true) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult>('/auth/signup', {
      ...account,
      ...toProfileRequest(profile),
      termsAgreed: true,
      over14: true,
      keep,
    });
    startSession(data.access_token);
  });

export interface SocialProvider {
  provider: 'naver' | 'kakao';
  /** redirect_uri 와 state 를 붙여 연다 */
  authorizeUrl: string;
}

export const fetchSocialProviders = async () =>
  (await axiosInstance.get<SocialProvider[]>('/auth/social-providers')).data;

interface SocialLoginForm {
  provider: string;
  code: string;
  state: string;
  redirectUri: string;
  keep: boolean;
}

/** 회원이면 로그인하고, 처음이면 가입할 때 낼 토큰을 돌려준다 */
export const socialLogin = (form: SocialLoginForm) =>
  inAuthOrder(async () => {
    const { data } = await axiosInstance.post<LoginResult | { signupToken: string }>(
      '/auth/social-login',
      form,
      { timeout: SOCIAL_TIMEOUT },
    );
    if ('signupToken' in data) return data.signupToken;
    startSession(data.access_token);
    return undefined;
  });

/** 방금 서버가 빈 이름이라고 준 것. 다시 묻지 않는다 */
let offered = '';

export const fetchNewNickname = async () => {
  const { data } = await axiosInstance.get<{ nickname?: string; nicknames?: string[] }>(
    '/auth/nickname',
  );
  // shortcut: 여러 개를 주던 서버도 받는다. 서버가 모두 새 코드로 바뀌면 nicknames 를 지운다
  offered = data.nickname ?? data.nicknames![0];
  return offered;
};

export const checkAvailable = async (
  type: 'id' | 'nickname',
  value: string,
): Promise<Available> => {
  if (type === 'nickname' && value === offered) {
    offered = '';
    return { available: true };
  }
  return (await axiosInstance.get<Available>('/auth/available', { params: { type, value } })).data;
};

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

/** 메일의 링크를 아직 쓸 수 있는지. 쓰지는 않는다 */
export const checkResetLink = (token: string) =>
  axiosInstance.post('/auth/password-reset-check', { token });

export const resetPassword = (token: string, newPassword: string) =>
  axiosInstance.post('/auth/password-reset', { token, newPassword });

export const profileOf = (me: MyAccount): Profile => ({
  nickname: me.nickname,
  restaurant: me.myRestaurant && {
    restaurantName: me.myRestaurant.restaurantName,
    addressCode: me.myRestaurant.addressCode,
  },
  // 동의를 받기 전에 저장된 값은 다시 보내지 않는다 (서버가 거절한다)
  ageRange: me.optionalConsent && me.overseasConsent ? me.ageRange : null,
  sex: me.optionalConsent && me.overseasConsent ? me.sex : null,
  optionalConsent: me.optionalConsent,
  overseasConsent: me.overseasConsent,
});

/** 바뀐 내 정보를 돌려준다 */
export const updateProfile = async (profile: Profile) =>
  (await axiosInstance.put<MyAccount>('/user/me', toProfileRequest(profile))).data;

/** 이어서 logout 을 부른다. 결과 창은 그 뒤에 띄워야 로그아웃 알림이 덮지 않는다 */
export const withdraw = (password?: string) =>
  axiosInstance.delete('/user/me', { data: { password }, timeout: SOCIAL_TIMEOUT });

/** 화면은 바로 로그아웃하고 알림을 띄운다. 쿠키는 뒤에서 지운다 */
export const logout = () => {
  clearSession();
  clearDrafts();
  clearMenuDrafts();
  showFlash('로그아웃했어요');
  // shortcut: 인터넷이 끊겨 있으면 쿠키가 남는다(화면은 비로그인). 공용 PC 사용이 문제가 되면 다음에 열 때 다시 지운다
  inAuthOrder(() => axiosInstance.post('/auth/logout')).catch(() => {});
};
