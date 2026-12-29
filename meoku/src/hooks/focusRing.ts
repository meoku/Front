// 아이폰은 창이 열리며 저절로 초점을 받은 버튼에도 :focus-visible 을 켜 검은 테두리를 그린다.
// 키보드로 옮겨 다니는지를 직접 적어 그때만 그린다 (index.css)
const root = document.documentElement;

const onKey = ({ key }: KeyboardEvent) => {
  if (key === 'Tab' || key === 'Escape' || key?.startsWith('Arrow'))
    root.setAttribute('data-keyboard', '');
};
document.addEventListener('keydown', onKey, true);
// 주소창에서 Tab 으로 들어오면 keydown 은 오지 않는다
document.addEventListener('keyup', onKey, true);
document.addEventListener('pointerdown', () => root.removeAttribute('data-keyboard'), true);

export {};
