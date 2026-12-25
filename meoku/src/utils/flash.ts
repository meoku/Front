// 화면을 옮긴 뒤에 보일 알림이나 환영 창 하나. FlashToast 가 띄운다
let flash: { id: number; text: string; welcome?: boolean } | null = null;
const listeners = new Set<() => void>();

const set = (next: typeof flash) => {
  flash = next;
  listeners.forEach((listener) => listener());
};

export const showFlash = (text: string) => set({ id: Date.now(), text });
/** 가입을 마친 사람에게 환영 창을 띄운다. 기억해 두지 않아 새로고침하면 다시 나오지 않는다 */
export const showWelcome = (nickname: string) =>
  set({ id: Date.now(), text: nickname, welcome: true });
export const closeFlash = () => set(null);
export const getFlash = () => flash;
export const subscribeFlash = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
