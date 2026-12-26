import { rememberShownDay } from '../store/atoms/time';
import { SocialProvider } from '../api/authApi';

// 소셜 로그인은 다른 사이트에 다녀오므로 탭에 보관한다
const REQUEST_KEY = 'socialRequest';
/** index.html 이 돌아온 주소의 값을 여기로 옮긴다 */
const RESULT_KEY = 'socialResult';
const SIGNUP_KEY = 'socialSignup';
/** 서버가 주는 가입용 토큰의 수명 */
const SIGNUP_LIFE = 30 * 60 * 1000;

const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
};

export type SocialName = SocialProvider['provider'];
export const SOCIAL_LABELS: Record<SocialName, string> = { naver: '네이버', kakao: '카카오' };
export const redirectUriOf = (provider: string) => `${window.location.origin}/login/${provider}`;

interface SocialRequest {
  provider: SocialName;
  /** 내가 시작한 로그인인지 돌아왔을 때 확인하는 값 */
  state: string;
  keep: boolean;
  /** 누른 화면. 취소하면 여기로 돌아온다 */
  from: string;
}

/** 같은 탭에서 그 회사의 로그인 화면으로 간다 */
export const startSocial = ({ provider, authorizeUrl }: SocialProvider, keep: boolean) => {
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  const request: SocialRequest = { provider, state, keep, from: window.location.pathname };
  sessionStorage.setItem(REQUEST_KEY, JSON.stringify(request));
  rememberShownDay();
  const query = new URLSearchParams({ redirect_uri: redirectUriOf(provider), state });
  window.location.href = `${authorizeUrl}&${query}`;
};

/** 돌아온 결과. 한 번 읽으면 지운다 */
export const takeSocialResult = (provider: string) => {
  const request = read<SocialRequest>(REQUEST_KEY);
  const query = new URLSearchParams(sessionStorage.getItem(RESULT_KEY) ?? '');
  sessionStorage.removeItem(REQUEST_KEY);
  sessionStorage.removeItem(RESULT_KEY);
  const code = query.get('code');
  const from = request?.from ?? '/login';
  if (!request || request.provider !== provider || query.get('state') !== request.state) {
    return { type: 'failed', from } as const;
  }
  if (query.get('error') === 'access_denied') return { type: 'cancelled', from } as const;
  if (!code) return { type: 'failed', from } as const;
  return { type: 'code', from, code, state: request.state, keep: request.keep } as const;
};

/** 처음 온 사람이 가입을 마칠 때까지 쓰는 것. 새로고침해도 30분 안이면 이어 간다 */
export interface SocialSignup {
  provider: SocialName;
  signupToken: string;
  keep: boolean;
  expires: number;
}

export const saveSocialSignup = (signup: Omit<SocialSignup, 'expires'>) =>
  sessionStorage.setItem(
    SIGNUP_KEY,
    JSON.stringify({ ...signup, expires: Date.now() + SIGNUP_LIFE }),
  );
export const getSocialSignup = () => read<SocialSignup>(SIGNUP_KEY);
export const isExpired = ({ expires }: SocialSignup) => expires <= Date.now();
export const clearSocialSignup = () => sessionStorage.removeItem(SIGNUP_KEY);
