// `/restaurants/{주소 코드}`: 그 식당의 식단표 (SCR-MENU-0005)와 그 아래 게시판·메뉴 제안
// `/`: 식단표를 그리지 않고 식당 주소나 식당 검색으로 옮긴다 (BR-RESTAURANT-0003)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { isMobile } from 'react-device-detect';
import {
  Outlet,
  ScrollRestoration,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { fetchOnlyRestaurant, fetchPublicRestaurant, PublicRestaurant } from '../../api/publicApi';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import Toast from '../../components/admin/Toast';
import { getErrorStatus } from '../../utils/apiError';
import RestaurantSearchPage from './RestaurantSearchPage';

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

interface RestaurantContext {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
  /** 화면을 옮겨도 남는 알림. done 이면 주황 체크 */
  notify: (text: string, done?: boolean) => void;
}

/** 아래 화면에서 지금 식당을 꺼내 쓴다 */
export const useRestaurant = () => useOutletContext<RestaurantContext>();

const RestaurantGate = () => {
  const addressCode = useParams().addressCode as string;
  const [notice, setNotice] = useState<{ id: number; text: string; done: boolean } | null>(null);
  const { data, error, refetch } = useQuery(restaurantQuery(addressCode));
  // 공개 식당이 1곳이면 다른 식당을 찾을 일이 없다
  const only = useQuery(onlyRestaurantQuery);
  const notFound = isNotFound(error);

  useEffect(() => {
    if (notFound) forgetRestaurant(addressCode);
    else if (data) localStorage.setItem(LAST_RESTAURANT_KEY, data.addressCode);
  }, [addressCode, data, notFound]);

  if (notFound) return <RestaurantSearchPage notVisible />;
  if (data) {
    const isOnly = only.data?.addressCode === data.addressCode;
    // 식당을 바꾸면 앞 식당의 상태(본 공지, 보던 장)를 버리고 새로 그린다
    const context: RestaurantContext = {
      restaurant: data,
      canSwitch: !isOnly && !only.isPending,
      notify: (text, done = false) => setNotice({ id: Date.now(), text, done }),
    };
    return (
      <>
        <Outlet key={data.addressCode} context={context} />
        {/* 뒤로 가면 보던 자리로, 새로 열면 맨 위로. 브라우저에 맡기면 가끔 맨 위로 간다 */}
        <ScrollRestoration />
        {notice && (
          <Toast
            key={notice.id}
            done={notice.done}
            onClose={() => setNotice(null)}
            css={
              isMobile &&
              css`
                /* 머리에 겹쳐 띄워 바로 아래의 [등록]을 가리지 않는다 */
                z-index: 60;
                top: 8px;
                height: auto;
                min-height: 56px;
                width: max-content;
                max-width: calc(100vw - 32px);
                padding: 8px 20px;
                font-size: var(--font_size_16);
                white-space: normal;
                word-break: keep-all;
              `
            }
          >
            {notice.text}
          </Toast>
        )}
      </>
    );
  }
  return error ? <LoadFailed onRetry={() => refetch()} /> : <Loading />;
};

export default RestaurantGate;
