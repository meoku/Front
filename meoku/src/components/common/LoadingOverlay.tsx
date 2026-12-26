// 기다리는 동안 뜨는 주황 점. main.tsx 에 한 번만 둔다
import { css } from '@emotion/react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SyncLoader } from 'react-spinners';
import { subscribeWaiting, waitingState } from './loadingStore';

/** 이 안에 끝나면 보이지 않아 깜빡이지 않는다 */
const APPEAR_MS = 200;
/** 바로 이어서 기다리면(저장한 뒤 화면을 옮길 때) 껐다 켜지지 않고 이어진다 */
const LINGER_MS = 100;

const LoadingOverlay = () => {
  const state = useSyncExternalStore(subscribeWaiting, waitingState);
  const waiting = state !== 'none';
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (visible === waiting) return;
    const timer = setTimeout(() => setVisible(waiting), waiting ? APPEAR_MS : LINGER_MS);
    return () => clearTimeout(timer);
  }, [visible, waiting]);

  const open = waiting || visible;
  const ref = useRef<HTMLDivElement>(null);
  // 열려 있는 확인 창(dialog)보다 위에 보이게 한다. 지원하지 않는 브라우저는 z-index 로만 뜬다
  useLayoutEffect(() => {
    const el = ref.current as
      | (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void })
      | null;
    if (!el?.showPopover) return;
    // 기다리는 사이 열린 창이 있으면 그 위로 다시 올린다
    if (el.matches(':popover-open')) {
      if (!document.querySelector('dialog[open]')) return;
      el.hidePopover?.();
    }
    el.showPopover();
  }, [open, state]);

  if (!open) return null;
  return (
    <div
      ref={ref}
      role="status"
      aria-label="처리 중"
      {...{ popover: 'manual' }}
      css={css`
        position: fixed;
        inset: 0;
        box-sizing: border-box;
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        background-color: rgba(255, 255, 255, 0.3);
        z-index: 9999;
        pointer-events: ${state === 'block' ? 'auto' : 'none'};
        opacity: ${visible ? 1 : 0};
      `}
    >
      <SyncLoader color="#ff3c00" />
    </div>
  );
};

export default LoadingOverlay;
