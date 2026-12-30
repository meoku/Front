// 목록의 [더보기]: 보인 개수와 키보드 초점
import { useEffect, useRef, useState } from 'react';
import { PAGE_SIZE, shownCount } from '../utils/list';

/** 다 받아 둔 목록을 20개씩 보인다. at 번째(없으면 -1)까지는 늘 보이고, 보인 수는 줄지 않는다 */
export const useShown = (at = -1) => {
  const [count, setCount] = useState(PAGE_SIZE);
  const shown = shownCount(count, at);
  if (shown !== count) setCount(shown);
  return {
    shown,
    showMore: () => setCount(shown + PAGE_SIZE),
    showTo: (index: number) => setCount((prev) => shownCount(prev, index)),
  };
};

/** 마지막이라 [더보기]가 사라지면 새로 나온 첫 항목에 초점을 둔다. 돌려준 함수는 누를 때 부른다 */
export const useMoreFocus = (selector: string, hasMore: boolean) => {
  const before = useRef<Set<Element>>();
  useEffect(() => {
    const seen = before.current;
    if (!seen) return;
    const added = [...document.querySelectorAll<HTMLElement>(selector)].find((el) => !seen.has(el));
    if (!added && hasMore) return;
    before.current = undefined;
    // 그사이 다른 곳으로 옮긴 초점은 두고 온다
    if (hasMore || document.activeElement !== document.body) return;
    // 마지막 쪽이 이미 본 것뿐이면 맨 끝 항목
    const target = added ?? [...document.querySelectorAll<HTMLElement>(selector)].at(-1);
    if (!target) return;
    if (!target.matches('a, button')) target.tabIndex = -1;
    target.focus({ preventScroll: !added });
  });
  return () => {
    before.current = new Set(document.querySelectorAll(selector));
  };
};
