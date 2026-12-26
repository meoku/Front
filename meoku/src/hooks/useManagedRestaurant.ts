import { useQuery } from '@tanstack/react-query';
import { adminRestaurantsQuery } from '../api/adminApi';
import { useMember } from './useMember';
import { isAdmin } from './useMyAccount';

/**
 * 이용자 화면에서 보는 식당을 관리하는 사람이면 그 식당 번호와 쓰는 사람의 아이디·역할, 아니면 undefined.
 * 식당 관리자는 맡은 식당만, 최고 관리자는 모든 식당. 실제로 할 수 있는지는 요청마다 서버가 확인한다
 */
export const useManagedRestaurant = (addressCode: string) => {
  const { status, me } = useMember();
  const canManage = status === 'admin' && me !== undefined && me.passwordChangeYn === 'N';
  const admin = canManage && isAdmin(me);
  const { data } = useQuery({ ...adminRestaurantsQuery, enabled: admin });
  if (!canManage) return undefined;
  const restaurant = admin
    ? data?.find((found) => found.addressCode === addressCode)
    : me.restaurant;
  return restaurant?.addressCode === addressCode
    ? {
        restaurantId: restaurant.restaurantId,
        managerId: me.id,
        role: admin ? '최고 관리자' : '식당 관리자',
      }
    : undefined;
};
