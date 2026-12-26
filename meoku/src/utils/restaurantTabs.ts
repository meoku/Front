import { PublicRestaurant } from '../api/publicApi';

export type RestaurantTab = 'menu' | 'suggestion' | 'board';

/** 그 식당이 켠 탭. 켠 것이 없으면 빈 목록 (BR-COMMUNITY-0002) */
export const restaurantTabs = ({ addressCode, boardYn, suggestionYn }: PublicRestaurant) => {
  const home = `/restaurants/${addressCode}`;
  const extra = [
    ...(suggestionYn === 'Y'
      ? [{ key: 'suggestion' as const, label: '메뉴 제안', to: `${home}/suggestions` }]
      : []),
    ...(boardYn === 'Y' ? [{ key: 'board' as const, label: '게시판', to: `${home}/board` }] : []),
  ];
  return extra.length ? [{ key: 'menu' as const, label: '주간 식단', to: home }, ...extra] : [];
};
