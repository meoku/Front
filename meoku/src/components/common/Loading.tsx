import { useLayoutEffect } from 'react';
import { startWaiting } from './loadingStore';

interface LoadingProps {
  /** 뒤의 화면을 누를 수 있게 둔다. 보기만 하는 조회에만 쓴다. 저장은 두 번 눌리지 않게 막아야 한다 */
  clickThrough?: boolean;
}

/** 이것이 놓인 동안 화면 가운데 주황 점이 뜬다. 그림은 LoadingOverlay 하나가 그린다 */
const Loading = ({ clickThrough = false }: LoadingProps) => {
  useLayoutEffect(() => startWaiting(clickThrough), [clickThrough]);
  return null;
};

export default Loading;
