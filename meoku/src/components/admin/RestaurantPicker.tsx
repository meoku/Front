// 최고 관리자가 식당 번호 없이 들어왔을 때 고를 식당 목록.
// shortcut: 식당 관리 화면(Slice 5, F0012)이 생기면 그 화면으로 보내고 이것은 지운다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import ErrorNotice from '../common/ErrorNotice';
import Loading from '../common/Loading';
import AdminNotice from './AdminNotice';

const RestaurantPicker = () => {
  const { pathname } = useLocation();
  const { data, isError, refetch } = useQuery(adminRestaurantsQuery);

  if (isError) {
    return (
      <div
        css={css`
          display: flex;
          justify-content: center;
          padding-top: var(--space_10);
        `}
      >
        <ErrorNotice onRetry={() => refetch()} />
      </div>
    );
  }
  if (!data) return <Loading />;
  if (data.length === 0) return <AdminNotice message="아직 식당이 없어요." />;

  return (
    <section
      aria-labelledby="restaurant-picker-title"
      css={css`
        width: min(560px, 100%);
        margin: var(--space_10) auto;
      `}
    >
      <h1
        id="restaurant-picker-title"
        css={css`
          margin: 0 0 var(--space_4);
          font-size: var(--font_size_24);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
        `}
      >
        어느 식당을 관리할까요?
      </h1>
      <ul
        css={css`
          margin: 0;
          padding: 0;
          list-style: none;
          border: var(--border_default);
          border-radius: var(--radius_widget);
          background: var(--background_color_02);
          box-shadow: var(--shadow_card);
          overflow: hidden;
        `}
      >
        {data.map(({ restaurantId, restaurantName, publicYn }) => (
          <li key={restaurantId}>
            <Link
              to={`${pathname}?restaurantId=${restaurantId}`}
              css={css`
                display: flex;
                align-items: center;
                justify-content: space-between;
                min-height: 56px;
                padding: 0 20px;
                font-size: 17px;
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
                &:hover,
                &:focus-visible {
                  background: var(--color_02);
                }
              `}
            >
              {restaurantName}
              <span
                css={css`
                  font-size: var(--font_size_12);
                  color: var(--color_05);
                `}
              >
                {publicYn === 'Y' ? '공개' : '비공개'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RestaurantPicker;
