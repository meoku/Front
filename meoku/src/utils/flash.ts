// 화면을 옮긴 뒤에 보일 알림 하나. FlashToast 가 띄운다
let flash: { id: number; text: string } | null = null;
const listeners = new Set<() => void>();

const set = (next: typeof flash) => {
  flash = next;
  listeners.forEach((listener) => listener());
};

export const showFlash = (text: string) => set({ id: Date.now(), text });
export const closeFlash = () => set(null);
export const getFlash = () => flash;
export const subscribeFlash = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
