import { useSyncExternalStore } from 'react';

// 로그인 토큰을 읽고 쓰는 곳은 여기뿐이다. 보관하는 곳이 바뀌어도 다른 파일은 고치지 않는다
const ACCESS = 'access_token';
const REFRESH = 'refresh_token';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const getAccessToken = () => sessionStorage.getItem(ACCESS);
export const getRefreshToken = () => sessionStorage.getItem(REFRESH);

export const setSession = (accessToken: string, refreshToken: string) => {
  sessionStorage.setItem(ACCESS, accessToken);
  sessionStorage.setItem(REFRESH, refreshToken);
  notify();
};

export const clearSession = () => {
  sessionStorage.removeItem(ACCESS);
  sessionStorage.removeItem(REFRESH);
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** 로그인 토큰이 있는지. 로그인하거나 풀리면 화면이 다시 그려진다 */
export const useHasSession = () => useSyncExternalStore(subscribe, () => getAccessToken() !== null);
