import { useQuery } from '@tanstack/react-query';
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
