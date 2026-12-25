import { PublicRestaurant } from '../api/publicApi';

export type RestaurantTab = 'menu' | 'board';

/** 그 식당이 켠 탭. 켠 것이 없으면 빈 목록 (BR-COMMUNITY-0002) */
export const restaurantTabs = ({ addressCode, boardYn }: PublicRestaurant) => {
  const home = `/restaurants/${addressCode}`;
  const extra =
    boardYn === 'Y' ? [{ key: 'board' as const, label: '게시판', to: `${home}/board` }] : [];
  return extra.length ? [{ key: 'menu' as const, label: '주간 식단', to: home }, ...extra] : [];
};
