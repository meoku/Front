// 창을 연 채 뒤로 가기를 하면 화면을 떠나지 않고 창만 닫힌다.
// 창이 열려 있는 동안 같은 주소를 한 칸 더 쌓아 둔다(표시). 이 칸은 라우터가 모르게 여기서만 다룬다.
// 라우터보다 먼저 popstate 를 받아야 하므로 main.tsx 가 라우터를 만들기 전에 불러온다.
import { useEffect, useRef } from 'react';

type StateArgs = Parameters<History['pushState']>;

const push = window.history.pushState.bind(window.history);
const replace = window.history.replaceState.bind(window.history);
const go = window.history.go.bind(window.history);

/** 열린 창을 닫는 함수. 마지막이 맨 위 창이다 */
const popups: (() => void)[] = [];
/** 표시를 치우러 뒤로 가는 중. 그동안의 화면 이동은 waiting 에서 기다린다 */
let returning = false;
let waiting: (() => void)[] = [];
/** 창에서 앞 화면으로 여러 칸 가는 중. 표시는 지나가며 없어지므로 따로 치우지 않는다 */
let leaving = false;
/** 라우터가 알고 있는 지금 화면 */
let known = window.history.state;

const onMark = () => Boolean(window.history.state?.popup);
const isKnown = () =>
  window.history.state?.key === known?.key && window.history.state?.idx === known?.idx;

const removeMark = () => {
  returning = true;
  go(-1);
};

/** 열린 창이 있으면 표시를 쌓고, 없으면 치운다 */
const settle = () => {
  if (returning || leaving) return;
  if (popups.length > 0 && !onMark()) push({ ...window.history.state, popup: true }, '');
  else if (popups.length === 0 && onMark()) removeMark();
};

window.addEventListener('popstate', (e) => {
  leaving = false;
  if (returning) {
    returning = false;
    const moves = waiting;
    waiting = [];
    // 여러 칸을 건너뛰어 라우터가 모르는 화면에 왔으면 라우터에도 알린다
    if (moves.length > 0 || isKnown()) e.stopImmediatePropagation();
    else known = window.history.state;
    moves.forEach((move) => move());
    setTimeout(settle);
  } else if (onMark()) {
    // 창을 닫은 뒤 앞으로 가면 빈 표시에 닿는다. 창은 다시 열지 않고 돌아온다
    e.stopImmediatePropagation();
    settle();
  } else if (popups.length > 0 && isKnown()) {
    e.stopImmediatePropagation();
    popups[popups.length - 1]();
    // 저장 중이라 닫지 않은 창이 있으면 표시를 다시 쌓는다
    setTimeout(settle);
  } else known = window.history.state;
});

// 창에서 바로 다른 화면으로 가면 표시 자리에 그 화면을 놓는다. 돌아올 때 뒤로 가기가 헛돌지 않는다
window.history.pushState = (...args: StateArgs) => {
  known = args[0];
  if (returning) waiting.push(() => push(...args));
  else if (onMark()) replace(...args);
  else push(...args);
};
window.history.replaceState = (...args: StateArgs) => {
  known = args[0];
  if (!returning && !onMark()) {
    replace(...args);
    return;
  }
  waiting.push(() => replace(...args));
  if (!returning) removeMark();
};
window.history.go = (delta = 0) => {
  if (returning) waiting.push(() => go(delta));
  else if (onMark() && delta < 0) {
    leaving = true;
    // 갈 곳이 없어 popstate 가 오지 않아도 풀린다
    setTimeout(() => (leaving = false), 1000);
    go(delta - 1);
  } else go(delta);
};

// 창을 연 채 새로고침하면 창은 닫히고 표시만 남는다
settle();

/** 열려 있는 동안 뒤로 가기가 onClose 를 부른다. 닫지 않아도 되면(저장 중) 창이 그대로 남는다 */
export const usePopupBack = (onClose: () => void, open = true) => {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    if (!open) return;
    const close = () => latest.current();
    popups.push(close);
    settle();
    return () => {
      popups.splice(popups.indexOf(close), 1);
      // 이어서 여는 창이 있으면 같은 표시를 쓴다
      setTimeout(settle);
    };
  }, [open]);
};
