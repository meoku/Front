// 메뉴 등록의 모바일 화면. 하루 화면(TASK-F0013)이 들어오기 전까지 PC 화면을 그대로 그린다
import MenuInputPc, { MenuInputViewProps } from '../MenuInputPc';

const MenuInputMobile = (props: MenuInputViewProps) => <MenuInputPc {...props} />;

export default MenuInputMobile;
