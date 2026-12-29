import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { isLoggedIn } from '../api/session';

/**
 * 저장 안 한 내용이 있을 때 화면을 떠나지 않게 막는다.
 * 새로고침·창 닫기는 브라우저 기본 경고가 뜨고, 앱 안의 이동(뒤로 가기 포함)은
 * 돌려준 blocker 가 'blocked' 일 때 화면이 확인 창을 띄운다.
 * 임시 저장돼 있어 닫아도 남으면 warnOnClose 를 false 로 넘겨 브라우저 경고만 끈다.
 */
export const useLeaveGuard = (unsaved: boolean, warnOnClose = true) => {
  // 개발 중 코드가 바뀌면 라우터에 옛 막기 함수가 남는다. 화면을 떠난 뒤에는 남은 것도 막지 않게 지금 값을 본다
  const blocking = useRef(false);
  useEffect(() => {
    blocking.current = unsaved;
    return () => {
      blocking.current = false;
    };
  }, [unsaved]);

  // 로그인이 풀려 나가는 이동은 막아도 저장할 수 없으므로 그대로 보낸다
  const shouldBlock = useCallback(() => blocking.current && isLoggedIn(), []);

  useEffect(() => {
    if (!unsaved || !warnOnClose) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isLoggedIn()) return;
      e.preventDefault();
      e.returnValue = true; // 옛 브라우저는 이 값이 있어야 경고를 띄운다
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [unsaved, warnOnClose]);

  return useBlocker(shouldBlock);
};
