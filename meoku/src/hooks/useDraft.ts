import { useState } from 'react';

const PREFIX = 'draft:';

/** 로그아웃할 때 부른다. 로그인이 저절로 풀린 때는 부르지 않는다(쓰던 글을 이어 쓰게) */
export const clearDrafts = () =>
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => sessionStorage.removeItem(key));

export const savedDraft = (key: string) => sessionStorage.getItem(PREFIX + key);

/**
 * 쓰던 글을 이 브라우저 탭에 지켜 둔다 (REQ-0015). 나갔다 오거나, 새 버전 새로고침이나 로그인 풀림 뒤에 되살아난다.
 * key 에는 쓰는 사람의 아이디를 넣는다. key 가 바뀌면 화면을 새로 그려야 한다.
 */
export const useDraft = (key: string, initial = '') => {
  const [value, setState] = useState(() => sessionStorage.getItem(PREFIX + key) ?? initial);
  const setValue = (next: string) => {
    setState(next);
    if (next === initial) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, next);
  };
  const clear = () => sessionStorage.removeItem(PREFIX + key);
  return [value, setValue, clear] as const;
};
