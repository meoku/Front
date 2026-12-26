import { useMember } from './useMember';
import { MENU_LIKES_OPEN } from './useMenuLikes';
import { homePathOf } from './useMyAccount';

/** 프로필을 눌러 펼치는 메뉴 (SCR-AUTH-0005). PC와 모바일이 같이 쓴다. 로그인하지 않았으면 null */
export const useAccountMenu = () => {
  const { status, me } = useMember();
  if (!me) return null;
  const mine = me.myRestaurant;
  return status === 'admin'
    ? { name: '관리자님', items: [{ label: '관리 화면', to: homePathOf(me) }] }
    : {
        name: `${me.nickname}님`,
        items: [
          ...(MENU_LIKES_OPEN ? [{ label: '내가 좋아요한 메뉴', to: '/me/likes' }] : []),
          // 내 식당이 메뉴 제안을 켰을 때만
          ...(mine?.publicYn === 'Y' && mine.suggestionYn === 'Y'
            ? [{ label: '메뉴 제안하기', to: `/restaurants/${mine.addressCode}/suggestions` }]
            : []),
          { label: '내 정보', to: '/me' },
        ],
      };
};
