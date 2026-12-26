import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchMyAccount } from '../api/userApi';
import { MyAccount } from '../type/restaurant';

export const myAccountQuery = { queryKey: ['user', 'me'], queryFn: fetchMyAccount };

export const useMyAccount = () => useQuery(myAccountQuery);

export const isAdmin = (me: MyAccount) => me.roles.includes('ADMIN');

/** 로그인한 뒤 처음 갈 화면 */
export const homePathOf = (me: MyAccount) => {
  // 임시 비밀번호로 로그인했으면 바꾸기 전에는 다른 곳으로 가지 않는다 (BR-AUTH-0007)
  if (me.passwordChangeYn === 'Y') return '/admin/password';
  if (isAdmin(me)) return '/admin/restaurants';
  if (!me.restaurant) {
    // 회원은 내 식당. 비공개로 바뀌었으면 볼 수 없다
    const mine = me.myRestaurant;
    return mine?.publicYn === 'Y' ? `/restaurants/${mine.addressCode}` : '/';
  }
  // 템플릿을 저장한 적 없으면 템플릿부터
  return me.templateSaved ? '/admin' : '/admin/template';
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
    search: searchParams.get('restaurantId') ? `?restaurantId=${restaurantId}` : '',
  };
};
