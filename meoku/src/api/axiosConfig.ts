import axios, { InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { changePending } from './pendingRequests';
import {
  clearSession,
  getAccessToken,
  getLoginMark,
  inAuthOrder,
  isLoggedIn,
  setAccessToken,
} from './session';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
});

/** POST 지만 조회이거나 뒤에서 도는 요청. 로딩을 띄우지 않는다 */
const QUIET_POSTS = [
  '/meokumenu/weekdaysmenu',
  '/meokumenu/searchMenuTag',
  '/auth/refreshAccessToken',
  '/auth/logout',
  '/auth/email-code-check',
];
/** 좋아요와 이용자 의견의 스위치는 화면을 먼저 바꾸고, 코너 사진은 화면이 따로 알리므로 로딩을 띄우지 않는다 */
const INSTANT_URL = /\/(like|menu-likes\/\d+|corner-likes|community\/settings|photos)$/;
const showsLoading = (config?: InternalAxiosRequestConfig) =>
  Boolean(config) &&
  config?.method !== 'get' &&
  !INSTANT_URL.test(config?.url ?? '') &&
  !QUIET_POSTS.some((url) => config?.url?.startsWith(url));

// 다른 인터셉터보다 먼저 등록해, 토큰 갱신을 기다리는 동안에도 짝이 맞게 센다
axiosInstance.interceptors.request.use((config) => {
  if (showsLoading(config)) changePending(1);
  return config;
});
axiosInstance.interceptors.response.use(
  (response) => {
    if (showsLoading(response.config)) changePending(-1);
    return response;
  },
  (error) => {
    if (showsLoading(error?.config)) changePending(-1);
    return Promise.reject(error);
  },
);

// 요청 인터셉터 추가
axiosInstance.interceptors.request.use(
  (config) => {
    // 로그인 쿠키는 먹구 주소에서만 오가므로 이 요청들은 같은 주소로 보내 서버로 중계한다 (vercel.json, vite.config.ts)
    if (config.url?.startsWith('/auth/')) config.baseURL = '/api/v1';
    const token = getAccessToken();
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// 동시에 여러 요청이 401이어도 갱신은 한 번만 하고 결과를 나눠 쓴다
let refreshing: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  // 기다리는 사이 로그아웃하거나 다른 계정으로 로그인했으면 그 상태를 건드리지 않는다
  const mark = getLoginMark();
  const isSameSession = () => getLoginMark() === mark;
  try {
    return await inAuthOrder(async () => {
      if (!isSameSession()) throw new Error('로그인 상태가 바뀌어 요청을 멈췄습니다.');
      const response = await axiosInstance.post('/auth/refreshAccessToken');
      if (!isSameSession()) throw new Error('로그인 상태가 바뀌어 요청을 멈췄습니다.');
      setAccessToken(response.data.access_token);
      return response.data.access_token;
    });
  } catch (error) {
    // 시간 초과·네트워크 오류·5xx·요청이 너무 많음(429)은 다시 시도하면 될 수 있으므로 로그인을 유지해 입력 내용을 지킨다
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const rejected = status !== undefined && status >= 400 && status < 500 && status !== 429;
    // 관리자 화면은 ProtectedRoute 가 로그인 화면으로 보내고, 이용자 화면은 보던 자리에서 비로그인으로 바뀐다
    if (rejected && isSameSession()) clearSession();
    throw error;
  }
};

// 접근 토큰이 없거나 만료돼 401이면 쿠키로 갱신한 뒤 한 번 더 보낸다
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const canRetry = originalRequest && !originalRequest._retry && isLoggedIn();
    // /auth 의 401은 쿠키를 쓸 수 없다는 뜻이라 갱신해도 같다
    if (error.response?.status !== 401 || !canRetry || originalRequest.url.startsWith('/auth/')) {
      return Promise.reject(error);
    }
    originalRequest._retry = true;
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    originalRequest.headers['Authorization'] = `Bearer ${await refreshing}`;
    return axiosInstance(originalRequest);
  },
);

export default axiosInstance;
