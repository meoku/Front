import { css } from '@emotion/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { AdminRestaurant } from '../../api/adminApi';
import { matchesName } from '../../utils/restaurantName';
import AdminButton from './AdminButton';
import { inputCss } from './adminStyles';

interface RestaurantListProps {
  restaurants: AdminRestaurant[];
  selectedId?: number;
  onSelect: (restaurantId: number) => void;
  onCreate: () => void;
}

const emptyCss = css`
  padding: var(--space_4) var(--space_3);
  font-size: 15px;
  color: var(--color_05);
`;

/** 식당 관리의 왼쪽 목록 */
const RestaurantList = ({ restaurants, selectedId, onSelect, onCreate }: RestaurantListProps) => {
  const [keyword, setKeyword] = useState('');
  const found = restaurants.filter(({ restaurantName }) => matchesName(restaurantName, keyword));

  return (
    <aside
      css={css`
        display: flex;
        flex: none;
        flex-direction: column;
        gap: 14px;
        width: 300px;
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 44px;
        `}
      >
        <h1
          css={css`
            font-size: var(--font_size_24);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          식당 {restaurants.length}곳
        </h1>
        <AdminButton
          type="button"
          primary
          onClick={onCreate}
          css={css`
            height: 40px;
            padding: 0 16px;
            font-size: 15px;
          `}
        >
          식당 등록
        </AdminButton>
      </div>
      <div
        css={css`
          position: relative;
        `}
      >
        <Search
          size={20}
          color="var(--color_05)"
          aria-hidden="true"
          css={css`
            position: absolute;
            top: 12px;
            left: 13px;
          `}
        />
        <input
          type="search"
          aria-label="식당 이름 검색"
          placeholder="식당 이름 검색"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          css={[
            inputCss(),
            css`
              height: 44px;
              padding-left: 42px;
              font-size: 15px;
              /* 브라우저가 그리는 파란 × 대신 우리 색으로 (RestaurantSearch 와 같다) */
              &::-webkit-search-cancel-button {
                appearance: none;
                width: 24px;
                height: 24px;
                background: url('/icClose.svg') center / contain no-repeat;
                cursor: pointer;
              }
            `,
          ]}
        />
      </div>
      {restaurants.length === 0 ? (
        <p css={emptyCss}>아직 등록한 식당이 없어요.</p>
      ) : found.length === 0 ? (
        <p role="status" css={emptyCss}>
          찾는 식당이 없어요.
        </p>
      ) : (
        <ul
          css={css`
            border-top: var(--border_default);
          `}
        >
          {found.map(({ restaurantId, restaurantName, publicYn }) => {
            const selected = restaurantId === selectedId;
            return (
              <li key={restaurantId}>
                <button
                  type="button"
                  aria-current={selected}
                  title={restaurantName}
                  onClick={() => onSelect(restaurantId)}
                  css={css`
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: var(--space_2);
                    box-sizing: border-box;
                    width: 100%;
                    height: 52px;
                    padding: 0 var(--space_3);
                    border: 0;
                    border-bottom: var(--border_default);
                    background: ${selected ? 'var(--color_02)' : 'none'};
                    font-family: inherit;
                    font-size: 15px;
                    font-weight: ${selected ? 'var(--font_weight_bold)' : 'inherit'};
                    color: ${selected ? '#000' : 'var(--color_06)'};
                    cursor: pointer;
                  `}
                >
                  <span
                    css={css`
                      overflow: hidden;
                      text-overflow: ellipsis;
                      white-space: nowrap;
                    `}
                  >
                    {restaurantName}
                  </span>
                  <span
                    css={css`
                      flex: none;
                      font-size: 13px;
                      font-weight: var(--font_weight_regular);
                      color: var(--color_05);
                    `}
                  >
                    {publicYn === 'Y' ? '공개 중' : '비공개'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
};

export default RestaurantList;
