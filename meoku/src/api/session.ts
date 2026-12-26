import { useSyncExternalStore } from 'react';

// 로그인 상태를 읽고 쓰는 곳은 여기뿐이다.
// 접근 토큰은 메모리에만 두고, 갱신 토큰은 서버가 HttpOnly 쿠키로 준다(화면은 읽을 수 없다).
// 표시는 비밀이 아니다. 로그인할 때마다 값이 달라 다른 탭이 로그아웃·계정 바뀜을 알아챈다
const MARK = 'loginMark';

let accessToken: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const getAccessToken = () => accessToken;
export const getLoginMark = () => localStorage.getItem(MARK);
export const isLoggedIn = () => getLoginMark() !== null;

/** 이 탭이 마지막으로 본 표시. 지금 표시와 다르면 다른 탭에서 로그인이 바뀐 것이다 */
let seenMark = getLoginMark();

/**
 * 로그인 쿠키를 바꾸는 요청을 모든 탭에서 한 번에 하나만, 부른 순서대로 보낸다.
 * 겹치면 늦게 온 응답이 다른 계정의 쿠키를 덮는다. https가 아닌 주소에는 이 기능이 없어 그냥 보낸다
 */
export const inAuthOrder = <T>(task: () => Promise<T>): Promise<T> =>
  navigator.locks ? navigator.locks.request('auth', task) : task();

/** 로그인했다 */
export const startSession = (token: string) => {
  accessToken = token;
  seenMark = `${Date.now()}-${Math.random()}`;
  localStorage.setItem(MARK, seenMark);
  notify();
};

/** 같은 로그인에서 토큰만 새로 받았다 */
export const setAccessToken = (token: string) => {
  accessToken = token;
};

export const clearSession = () => {
  accessToken = null;
  seenMark = null;
  localStorage.removeItem(MARK);
  notify();
};

/** 다른 탭에서 로그아웃하거나 로그인하면 부른다 */
export const onOtherTabLogin = (listener: () => void) => {
  const check = () => {
    if (getLoginMark() === seenMark) return;
    seenMark = getLoginMark();
    accessToken = null;
    notify();
    listener();
  };
  window.addEventListener('storage', check);
  // 뒤로 가기로 되살아난 화면은 그사이의 storage 이벤트를 받지 못한다
  window.addEventListener('pageshow', check);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** 로그인했는지. 로그인하거나 풀리면 화면이 다시 그려진다 */
export const useHasSession = () => useSyncExternalStore(subscribe, isLoggedIn);
