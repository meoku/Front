// 휴대폰 키보드가 가린 높이. 키보드가 올라올 때와 다른 칸으로 옮길 때만, 가려진 칸을 키보드 위로 올린다.
// 키보드를 띄운 채 이용자가 넘긴 화면은 끌고 오지 않는다
import { useEffect } from 'react';
import { isMobile } from 'react-device-detect';
import { useVisualViewport } from './useVisualViewport';

/** 이보다 작게 가려진 것은 주소 줄이 접히는 것이다 */
const KEYBOARD_MIN = 120;
const GAP = 16;

/** 적는 칸의 자리. 긴 글을 적는 칸은 커서가 있는 줄 */
const fieldRect = () => {
  const field = document.activeElement;
  // 창은 스스로 키보드 위에 놓인다. 여기서 넘기면 뒤 화면이 밀린다
  if (!(field instanceof HTMLElement) || field.closest('dialog')) return null;
  if (field.isContentEditable) {
    const selection = window.getSelection();
    const line = selection?.rangeCount ? selection.getRangeAt(0).getBoundingClientRect() : null;
    return line?.height ? line : field.getBoundingClientRect();
  }
  return field.matches('input:not([type=checkbox], [type=radio]), textarea')
    ? field.getBoundingClientRect()
    : null;
};

/** top: 화면 위에 붙은 것(탭 줄)의 높이 */
export const useKeyboard = (top = 0) => {
  const { height } = useVisualViewport();
  // 화면이 밀린 만큼(offsetTop)은 빼지 않는다. 빼면 넘길 때마다 값이 바뀐다
  const hidden = document.documentElement.clientHeight - height;
  const keyboard = isMobile && hidden > KEYBOARD_MIN ? hidden : 0;
  const up = keyboard > 0;

  useEffect(() => {
    if (!up) return;
    const show = () => {
      const rect = fieldRect();
      const view = window.visualViewport;
      if (!rect || !view) return;
      const above = rect.top - GAP - (view.offsetTop + top);
      const below = rect.bottom + GAP - (view.offsetTop + view.height);
      if (below > 0) window.scrollBy(0, Math.min(below, Math.max(above, 0)));
      else if (above < 0) window.scrollBy(0, Math.max(above, below));
    };
    show();
    document.addEventListener('focusin', show);
    return () => document.removeEventListener('focusin', show);
  }, [up, top]);

  return keyboard;
};
