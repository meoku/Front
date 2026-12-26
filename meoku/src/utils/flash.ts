// 화면을 옮긴 뒤에 보일 알림이나 창 하나. FlashToast 가 띄운다
export type PopupContent = { kind: 'welcome'; nickname: string } | { kind: 'goodbye' };

let flash: { id: number; text: string } | { id: number; popup: PopupContent } | null = null;
const listeners = new Set<() => void>();

const set = (next: typeof flash) => {
  flash = next;
  listeners.forEach((listener) => listener());
};

export const showFlash = (text: string) => set({ id: Date.now(), text });
/** 가입이나 탈퇴를 마친 뒤의 창. 기억해 두지 않아 새로고침하면 다시 나오지 않는다 */
export const showPopup = (popup: PopupContent) => set({ id: Date.now(), popup });
export const closeFlash = () => set(null);
export const getFlash = () => flash;
export const subscribeFlash = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
