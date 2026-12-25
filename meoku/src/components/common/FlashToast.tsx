import { useSyncExternalStore } from 'react';
import Toast from '../admin/Toast';
import WelcomePopup from '../auth/WelcomePopup';
import { closeFlash, getFlash, subscribeFlash } from '../../utils/flash';

/** 화면을 옮긴 뒤에 보일 알림. 어느 화면에서든 뜬다 */
const FlashToast = () => {
  const flash = useSyncExternalStore(subscribeFlash, getFlash);
  if (flash?.welcome) return <WelcomePopup nickname={flash.text} onClose={closeFlash} />;
  return flash ? (
    <Toast key={flash.id} done onClose={closeFlash}>
      {flash.text}
    </Toast>
  ) : null;
};

export default FlashToast;
