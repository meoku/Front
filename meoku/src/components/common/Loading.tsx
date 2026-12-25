import { css, keyframes } from '@emotion/react';
import { useEffect, useRef } from 'react';
import { SyncLoader } from 'react-spinners';

const appear = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

interface LoadingProps {
  /** 뒤의 화면을 누를 수 있게 둔다. 보기만 하는 조회에만 쓴다. 저장은 두 번 눌리지 않게 막아야 한다 */
  clickThrough?: boolean;
}

/** 기다리는 동안 화면 가운데 뜨는 주황 점. 0.2초 안에 끝나면 보이지 않아 깜빡이지 않는다 */
const Loading = ({ clickThrough = false }: LoadingProps) => {
  const ref = useRef<HTMLDivElement>(null);

  // 열려 있는 확인 창(dialog)보다 위에 보이게 한다. 지원하지 않는 브라우저는 z-index 로만 뜬다
  useEffect(() => {
    const el = ref.current as (HTMLDivElement & { showPopover?: () => void }) | null;
    el?.showPopover?.();
  }, []);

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
        pointer-events: ${clickThrough ? 'none' : 'auto'};
        animation: ${appear} 0s 200ms both;
      `}
    >
      <SyncLoader color="#ff3c00" />
    </div>
  );
};

export default Loading;
