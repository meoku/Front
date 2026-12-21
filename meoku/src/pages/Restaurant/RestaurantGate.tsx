// `/`, `/restaurants/{주소 코드}`: 어느 식당의 식단표를 보여줄지 정한다 (SCR-MENU-0005, BR-RESTAURANT-0003)
// 주소의 코드 → 기기에 기억한 코드 → 공개 식당이 1곳이면 그 식당 → 없으면 식당 검색
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import App from '../../App';
import { fetchOnlyRestaurant, fetchPublicRestaurant } from '../../api/publicApi';
import ErrorNotice from '../../components/common/ErrorNotice';
import { TextB20, TextR16 } from '../../components/common/Text';
import { getErrorStatus } from '../../utils/apiError';

/** 마지막으로 본 식당의 주소 코드만 기억한다 */
export const LAST_RESTAURANT_KEY = 'lastRestaurant';

const isNotFound = (error: unknown) => getErrorStatus(error) === 404;
// 404(비공개·없는 식당)는 다시 물어도 같으므로 바로 안내한다
const retry = (count: number, error: unknown) => !isNotFound(error) && count < 1;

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

const RestaurantGate = () => {
  const { addressCode: fromUrl } = useParams();
  const [remembered, setRemembered] = useState(() => localStorage.getItem(LAST_RESTAURANT_KEY));
  const code = fromUrl ?? remembered;

  const byCode = useQuery({
    queryKey: ['publicRestaurant', code],
    queryFn: () => fetchPublicRestaurant(code as string),
    enabled: Boolean(code),
    retry,
    staleTime: 5 * 60 * 1000,
  });
  // 공개 식당이 1곳인지: 코드 없이 들어왔을 때 그 식당을 보여주고, 식당 이름을 숨길지 정한다
  const only = useQuery({
    queryKey: ['publicRestaurant', 'only'],
    queryFn: fetchOnlyRestaurant,
    retry,
    staleTime: 5 * 60 * 1000,
  });

  const restaurant = code ? byCode.data : only.data;
  const codeGone = Boolean(code) && isNotFound(byCode.error);

  useEffect(() => {
    if (restaurant) localStorage.setItem(LAST_RESTAURANT_KEY, restaurant.addressCode);
  }, [restaurant?.addressCode]);

  // 볼 수 없게 된 식당은 기억을 지운다 (BR-RESTAURANT-0003)
  useEffect(() => {
    if (!codeGone) return;
    if (localStorage.getItem(LAST_RESTAURANT_KEY) === code) {
      localStorage.removeItem(LAST_RESTAURANT_KEY);
    }
    if (!fromUrl) setRemembered(null);
  }, [codeGone]);

  if (restaurant) {
    const isOnly = only.data?.addressCode === restaurant.addressCode;
    return <App restaurant={restaurant} showRestaurantName={!isOnly && !only.isPending} />;
  }
  if (code && fromUrl && codeGone) return <NotVisible />;
  if (!code && isNotFound(only.error)) return <Navigate to="/restaurants" replace />;
  const failed = code ? byCode.isError && !codeGone : only.isError;
  if (failed) {
    return (
      <div css={centered}>
        <ErrorNotice onRetry={() => (code ? byCode.refetch() : only.refetch())} />
      </div>
    );
  }
  // 조회 중: 잠깐이므로 빈 화면 (돌아가는 표시가 깜빡이지 않게)
  return null;
};

export default RestaurantGate;
