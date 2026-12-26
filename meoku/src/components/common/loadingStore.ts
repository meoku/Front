// 지금 기다리는 곳들. 여러 곳에서 함께 기다려도 로딩 그림은 LoadingOverlay 하나만 뜬다 (R-0173)
interface Waiting {
  /** 뒤의 화면을 누를 수 있게 둔다 */
  clickThrough: boolean;
}

const waiting = new Set<Waiting>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const startWaiting = (clickThrough: boolean) => {
  const item = { clickThrough };
  waiting.add(item);
  notify();
  return () => {
    waiting.delete(item);
    notify();
  };
};

/** through: 모두 보기만 하는 조회다. block: 하나라도 막아야 한다 */
export const waitingState = () =>
  waiting.size === 0
    ? 'none'
    : [...waiting].every(({ clickThrough }) => clickThrough)
      ? 'through'
      : 'block';

export const subscribeWaiting = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
