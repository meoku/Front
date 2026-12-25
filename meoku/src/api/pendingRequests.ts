// 저장·삭제·등록처럼 바꾸는 요청이 몇 개 가는 중인지 센다. RequestLoading 이 이 수를 보고 로딩을 띄운다
let count = 0;
const listeners = new Set<() => void>();

export const changePending = (by: 1 | -1) => {
  count += by;
  listeners.forEach((listener) => listener());
};
export const isRequestPending = () => count > 0;
export const subscribePending = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
