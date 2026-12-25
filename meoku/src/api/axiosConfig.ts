import axios, { InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { changePending } from './pendingRequests';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
});

/** POST 지만 조회이거나 뒤에서 도는 요청. 로딩을 띄우지 않는다 */
const QUIET_POSTS = [
  '/meokumenu/weekdaysmenu',
  '/meokumenu/searchMenuTag',
  '/auth/refreshAccessToken',
  '/auth/checkDuplicateId',
];
const showsLoading = (config?: InternalAxiosRequestConfig) =>
  Boolean(config) &&
  config?.method !== 'get' &&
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
    // sessionStorage에서 accessToken 값을 가져옴
    const token = sessionStorage.getItem('access_token');
    // 토큰 갱신처럼 부르는 쪽이 직접 넣은 헤더는 덮어쓰지 않는다
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export const clearTokens = () => {
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('refresh_token');
};

// 동시에 여러 요청이 401이어도 갱신은 한 번만 하고 결과를 나눠 쓴다
let refreshing: Promise<string> | null = null;

const refreshAccessToken = async (refreshToken: string): Promise<string> => {
  // 기다리는 사이 로그아웃하거나 다른 계정으로 로그인했으면 그 상태를 건드리지 않는다
  const isSameSession = () => sessionStorage.getItem('refresh_token') === refreshToken;
  try {
    const response = await axiosInstance.post('/auth/refreshAccessToken', '', {
      headers: { Authorization: `Bearer ${refreshToken}` },
    });
    if (!isSameSession()) throw new Error('로그인 상태가 바뀌어 요청을 멈췄습니다.');
    sessionStorage.setItem('access_token', response.data.access_token);
    sessionStorage.setItem('refresh_token', response.data.refresh_token);
    return response.data.access_token;
  } catch (error) {
    // 시간 초과·네트워크 오류·5xx 는 다시 시도하면 될 수 있으므로 로그인을 유지해 입력 내용을 지킨다
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const rejected = status !== undefined && status >= 400 && status < 500;
    if (rejected && isSameSession()) {
      clearTokens();
      window.location.href = '/login';
    }
    throw error;
  }
};

//401 에러 발생 시 refresh token으로 access token 갱신
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 무한루프 방지
    if (originalRequest.url.includes('/auth/refreshAccessToken')) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = sessionStorage.getItem('refresh_token');

      if (refreshToken) {
        refreshing ??= refreshAccessToken(refreshToken).finally(() => {
          refreshing = null;
        });
        const newAccessToken = await refreshing;
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
