import { useQuery } from '@tanstack/react-query';
import { useHasSession } from '../api/session';
import { myAccountQuery } from './useMyAccount';

/**
 * 이용자 화면의 로그인 상태 (01-prd.md 6-1절).
 * 버튼을 켜고 끄는 데만 쓴다. 실제로 쓸 수 있는지는 요청마다 서버가 확인한다.
 */
export const useMember = () => {
  const hasSession = useHasSession();
  const { data, isError, refetch } = useQuery({ ...myAccountQuery, enabled: hasSession });
  const me = hasSession ? data : undefined;

  const status = !hasSession
    ? 'guest'
    : me
      ? me.roles.length === 1 && me.roles[0] === 'USER'
        ? 'member'
        : 'admin'
      : isError
        ? 'guest'
        : 'loading';

  return {
    status: status as 'loading' | 'guest' | 'member' | 'admin',
    me,
    /** 로그인했는데 서버 문제로 확인하지 못했다 */
    isError: hasSession && isError && !me,
    refetch,
    /** 공개된 내 식당인지. 회원이 글을 쓸 수 있는 곳이다 (BR-AUTH-0017, BR-AUTH-0018) */
    isMyRestaurant: (addressCode: string) =>
      status === 'member' &&
      me?.myRestaurant?.publicYn === 'Y' &&
      me.myRestaurant.addressCode === addressCode,
  };
};
