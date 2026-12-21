// `/restaurants/{주소 코드}`: 그 식당의 식단표 (SCR-MENU-0005)
// `/`: 식단표를 그리지 않고 식당 주소나 식당 검색으로 옮긴다 (BR-RESTAURANT-0003)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import App from '../../App';
import { fetchOnlyRestaurant, fetchPublicRestaurant } from '../../api/publicApi';
import ErrorNotice from '../../components/common/ErrorNotice';
import { TextB20, TextR16 } from '../../components/common/Text';
import { getErrorStatus } from '../../utils/apiError';

/** 마지막으로 본 식당의 주소 코드만 기억한다 */
const LAST_RESTAURANT_KEY = 'lastRestaurant';

/** 볼 수 없게 된 식당이면 기억을 지운다. 그사이 다른 식당을 기억했으면 그대로 둔다 */
const forgetRestaurant = (addressCode: string) => {
  if (localStorage.getItem(LAST_RESTAURANT_KEY) === addressCode) {
    localStorage.removeItem(LAST_RESTAURANT_KEY);
  }
};

const isNotFound = (error: unknown) => getErrorStatus(error) === 404;
// 404(비공개·없는 식당)는 다시 물어도 같으므로 바로 안내한다
const retry = (count: number, error: unknown) => !isNotFound(error) && count < 1;

const restaurantQuery = (addressCode: string) => ({
  queryKey: ['publicRestaurant', addressCode],
  queryFn: () => fetchPublicRestaurant(addressCode),
  retry,
  staleTime: 5 * 60 * 1000,
});

/** 공개 식당이 1곳일 때만 그 식당, 아니면 404 */
const onlyRestaurantQuery = {
  queryKey: ['publicRestaurant', 'only'],
  queryFn: fetchOnlyRestaurant,
  retry,
  staleTime: 5 * 60 * 1000,
};

const centered = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space_2);
  padding: var(--space_20) var(--space_4);
  text-align: center;
`;

const NotVisible = () => {
  const navigate = useNavigate();
  return (
    <div role="alert" css={centered}>
      <TextB20>지금은 볼 수 없는 식당이에요</TextB20>
      <TextR16
        css={css`
          color: var(--color_05);
        `}
      >
        식당 이름으로 검색해 주세요.
      </TextR16>
      <button
        type="button"
        onClick={() => navigate('/restaurants')}
        css={css`
          margin-top: var(--space_4);
          padding: var(--space_2) var(--space_6);
          border: none;
          border-radius: var(--radius_widget);
          background-color: var(--color_01);
          color: var(--background_color_02);
          font-family: inherit;
          font-size: var(--font_size_16);
          font-weight: var(--font_weight_bold);
          cursor: pointer;
        `}
      >
        식당 검색
      </button>
    </div>
  );
};

const LoadFailed = ({ onRetry }: { onRetry: () => void }) => (
  <div css={centered}>
    <ErrorNotice onRetry={onRetry} />
  </div>
);

/** 기본 주소: 기억한 식당 → 하나뿐인 공개 식당 → 식당 검색 순서로 옮긴다 */
export const HomeRedirect = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [remembered] = useState(() => localStorage.getItem(LAST_RESTAURANT_KEY));
  const { data, error, isFetching, refetch } = useQuery(
    remembered ? restaurantQuery(remembered) : onlyRestaurantQuery,
  );
  const notFound = isNotFound(error);

  // 방문 기록을 바꿔치기해서 뒤로 가기를 눌러도 `/`로 돌아와 다시 옮겨지지 않게 한다
  useEffect(() => {
    if (isFetching) return; // 오래된 조회 결과로 옮기지 않고 지금도 볼 수 있는지 확인한 뒤 옮긴다
    if (notFound) {
      if (remembered) forgetRestaurant(remembered);
      navigate('/restaurants', { replace: true });
    } else if (data) {
      // 식당 화면이 같은 식당을 한 번 더 조회하지 않게 넘겨준다
      if (!remembered) queryClient.setQueryData(restaurantQuery(data.addressCode).queryKey, data);
      navigate(`/restaurants/${data.addressCode}`, { replace: true });
    }
  }, [data, notFound, isFetching]);

  // 서버 오류면 기억을 지우지 않고 다시 시도하게 한다
  return error && !data && !notFound ? <LoadFailed onRetry={() => refetch()} /> : null;
};

const RestaurantGate = () => {
  const addressCode = useParams().addressCode as string;
  const { data, error, refetch } = useQuery(restaurantQuery(addressCode));
  // 공개 식당이 1곳이면 식당 이름을 숨긴다
  const only = useQuery(onlyRestaurantQuery);
  const notFound = isNotFound(error);

  useEffect(() => {
    if (notFound) forgetRestaurant(addressCode);
    else if (data) localStorage.setItem(LAST_RESTAURANT_KEY, data.addressCode);
  }, [addressCode, data, notFound]);

  if (notFound) return <NotVisible />;
  if (data) {
    const isOnly = only.data?.addressCode === data.addressCode;
    return <App restaurant={data} showRestaurantName={!isOnly && !only.isPending} />;
  }
  // 조회 중: 잠깐이므로 빈 화면 (돌아가는 표시가 깜빡이지 않게)
  return error ? <LoadFailed onRetry={() => refetch()} /> : null;
};

export default RestaurantGate;
