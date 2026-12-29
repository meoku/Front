// 식당 화면의 탭: 주간 식단, 메뉴 제안, 게시판. 켠 것이 없으면 PC는 "주간 식단" 글자만, 모바일은 줄이 없다
import { css } from '@emotion/react';
import { Link } from 'react-router-dom';
import { PublicRestaurant } from '../../api/publicApi';
import { RestaurantTab, restaurantTabs } from '../../utils/restaurantTabs';

interface RestaurantTabsProps {
  restaurant: PublicRestaurant;
  current: RestaurantTab;
  mobile?: boolean;
}

// 탭의 모양은 제안하기 창의 종류 고르기도 같이 쓴다
export const pcTabCss = css`
  display: flex;
  align-items: center;
  padding: 0 2px;
  font-size: var(--font_size_16);
  color: var(--color_05);
  &:hover {
    color: var(--color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -4px;
  }
`;

export const pcOnCss = css`
  font-weight: var(--font_weight_bold);
  color: var(--color_01);
  box-shadow: inset 0 -2px 0 var(--color_01);
`;

export const mobileTabCss = css`
  display: flex;
  flex: none;
  align-items: center;
  padding: 0 3px;
  font-size: var(--font_size_14);
  color: var(--color_05);
  white-space: nowrap;
`;

export const mobileOnCss = css`
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  box-shadow: inset 0 -2px 0 var(--color_06);
`;

const RestaurantTabs = ({ restaurant, current, mobile = false }: RestaurantTabsProps) => {
  const tabs = restaurantTabs(restaurant);
  if (tabs.length === 0) {
    return mobile ? null : (
      <span aria-current="page" css={[pcTabCss, pcOnCss]}>
        주간 식단
      </span>
    );
  }

  const links = tabs.map(({ key, label, to }) => (
    <Link
      key={key}
      to={to}
      aria-current={key === current ? 'page' : undefined}
      css={[mobile ? mobileTabCss : pcTabCss, key === current && (mobile ? mobileOnCss : pcOnCss)]}
    >
      {label}
    </Link>
  ));
  if (!mobile) return <>{links}</>;

  return (
    <nav
      aria-label="구내식당표 메뉴"
      css={css`
        box-sizing: border-box;
        display: flex;
        flex: none;
        gap: 20px;
        width: 100%;
        height: 44px;
        padding: 0 16px;
        overflow-x: auto;
        border-bottom: var(--border_default);
        background: var(--background_color_02);
        scrollbar-width: none;
      `}
    >
      {links}
    </nav>
  );
};

export default RestaurantTabs;
