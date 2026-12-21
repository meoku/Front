import { css } from '@emotion/react';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import ErrorNotice from '../common/ErrorNotice';
import AdminNotice from './AdminNotice';

interface RestaurantQueryErrorProps {
  error: unknown;
  /** 내가 맡은 식당. 다른 식당을 보다 막히면 돌아갈 버튼을 준다 */
  ownId?: number;
  restaurantId?: number;
  onRetry: () => void;
}

/** 식당 데이터 조회 실패: 로그인 풀림 / 권한 없음·없는 식당 / 장애 */
const RestaurantQueryError = ({
  error,
  ownId,
  restaurantId,
  onRetry,
}: RestaurantQueryErrorProps) => {
  const status = getErrorStatus(error);
  if (status === 401) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '')}
        action={{ label: '로그인하기', to: '/login' }}
      />
    );
  }
  if (status === 403 || status === 404) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '볼 수 있는 권한이 없어요.')}
        action={
          ownId && ownId !== restaurantId
            ? { label: '내 식당으로 가기', to: window.location.pathname }
            : undefined
        }
      />
    );
  }
  return (
    <div
      css={css`
        display: flex;
        justify-content: center;
      `}
    >
      <ErrorNotice onRetry={onRetry} />
    </div>
  );
};

export default RestaurantQueryError;
