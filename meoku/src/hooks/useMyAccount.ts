import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchMyAccount } from '../api/userApi';
import { MyAccount } from '../type/restaurant';

export const myAccountQuery = { queryKey: ['user', 'me'], queryFn: fetchMyAccount };

export const useMyAccount = () => useQuery(myAccountQuery);

export const isAdmin = (me: MyAccount) => me.roles.includes('ADMIN');

/** 로그인한 뒤 처음 갈 화면 */
export const homePathOf = (me: MyAccount) => {
  if (isAdmin(me)) return '/admin';
  return me.restaurant ? '/admin/template' : '/';
};

/** 관리 화면이 다룰 식당: 주소의 restaurantId(최고 관리자) → 내가 맡은 식당 */
export const useAdminRestaurant = () => {
  const { data: me } = useMyAccount();
  const [searchParams] = useSearchParams();
  const ownId = me?.restaurant?.restaurantId;
  const restaurantId = Number(searchParams.get('restaurantId')) || ownId;
  return {
    me,
    ownId,
    restaurantId,
    search: searchParams.get('restaurantId') ? `?${searchParams}` : '',
  };
};
