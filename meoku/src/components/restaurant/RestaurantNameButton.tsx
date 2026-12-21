import { css } from '@emotion/react';

interface RestaurantNameButtonProps {
  name: string;
  onClick: () => void;
}

/** 식단표 위 식당 이름. 누르면 식당 검색으로 간다 (보드 RT-mobile) */
const RestaurantNameButton = ({ name, onClick }: RestaurantNameButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`${name}, 다른 식당 찾기`}
    css={css`
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space_1);
      height: 40px;
      margin: 0 auto;
      padding: 0 14px;
      border: 0;
      background: none;
      font-family: inherit;
      font-size: 15px;
      font-weight: var(--font_weight_bold);
      color: var(--color_06);
      cursor: pointer;
    `}
  >
    {name}
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  </button>
);

export default RestaurantNameButton;
