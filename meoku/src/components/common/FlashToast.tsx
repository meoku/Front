import { useSyncExternalStore } from 'react';
import Toast from '../admin/Toast';
import NoticePopup from '../auth/NoticePopup';
import { closeFlash, getFlash, subscribeFlash } from '../../utils/flash';

/** 화면을 옮긴 뒤에 보일 알림. 어느 화면에서든 뜬다 */
const FlashToast = () => {
  const flash = useSyncExternalStore(subscribeFlash, getFlash);
  if (flash && 'popup' in flash)
    return <NoticePopup key={flash.id} {...flash.popup} onClose={closeFlash} />;
  return flash ? (
    // 로그아웃하면 주소가 바뀌기 전에 그려져, 이용자 화면에 관리 화면 모양으로 남는다
    <Toast key={flash.id} plain done onClose={closeFlash}>
      {flash.text}
    </Toast>
  ) : null;
};

export default FlashToast;
