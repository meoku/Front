// 키보드를 뺀, 실제로 보이는 자리의 높이와 위치 (코너 적기가 키보드에 맞춰 놓인다)
import { useSyncExternalStore } from 'react';

const viewport = window.visualViewport;

const subscribe = (listener: () => void) => {
  viewport?.addEventListener('resize', listener);
  viewport?.addEventListener('scroll', listener);
  return () => {
    viewport?.removeEventListener('resize', listener);
    viewport?.removeEventListener('scroll', listener);
  };
};

// 두 손가락으로 확대한 것은 키보드로 보지 않는다
const getHeight = () => (viewport ? viewport.height * viewport.scale : window.innerHeight);
const getOffsetTop = () => (viewport && viewport.scale <= 1 ? viewport.offsetTop : 0);

export const useVisualViewport = () => {
  const height = useSyncExternalStore(subscribe, getHeight);
  const offsetTop = useSyncExternalStore(subscribe, getOffsetTop);
  /** 화면 아래를 가린 높이. 키보드가 없으면 0에 가깝다 */
  const covered = Math.max(0, document.documentElement.clientHeight - offsetTop - height);
  return { height, offsetTop, covered };
};
