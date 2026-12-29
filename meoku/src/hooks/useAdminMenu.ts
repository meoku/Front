// 관리 화면의 머리가 쓰는 값: 탭, 식당 이름, 비공개, 신고 점, 로그아웃. PC와 휴대폰이 같이 쓴다
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../api/adminApi';
import { logout as endSession } from '../api/authApi';
import { reportsQuery } from '../api/communityAdminApi';
import { hasDraft } from '../utils/menuDraft';
import { isAdmin, useAdminRestaurant } from './useMyAccount';

export interface AdminTab {
  label: string;
  path: string;
  search: string;
  lock?: boolean;
  /** 처리할 신고가 있다 */
  dot?: boolean;
}

interface LogoutConfirm {
  title: string;
  description: string;
  confirmText: string;
}

/** 임시 저장이 남아 있다. 다른 주의 것도 묻는다 */
const DRAFT_CONFIRM: LogoutConfirm = {
  title: '등록하지 않은 내용이 있어요',
  description: '로그아웃하면 적던 내용이 사라져요.',
  confirmText: '로그아웃',
};

const UNSAVED_CONFIRM: LogoutConfirm = {
  title: '저장하지 않은 내용이 있어요',
  description: '로그아웃하면 고친 내용이 사라져요.',
  confirmText: '저장 안 하고 로그아웃',
};

export const useAdminMenu = () => {
  const { me, restaurantId, search } = useAdminRestaurant();
  const { pathname } = useLocation();
  const admin = Boolean(me && isAdmin(me));
  // 최고 관리자는 주소의 식당 번호로 다루는 식당을 고른다. 그 이름을 머리에 보여준다
  const { data: adminRestaurants } = useQuery({ ...adminRestaurantsQuery, enabled: admin });
  const restaurant = adminRestaurants?.find((r) => r.restaurantId === restaurantId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<LogoutConfirm | null>(null);

  // 비밀번호를 바꾸기 전에는 갈 수 있는 화면이 없어 메뉴도 없다
  const passwordFirst = me?.passwordChangeYn === 'Y';
  const onList = pathname === '/admin/restaurants';
  const { data: reports } = useQuery(
    reportsQuery(me && !passwordFirst && !onList ? restaurantId : undefined),
  );
  const templateSaved = admin ? restaurant?.templateSaved : me?.templateSaved;
  const own = admin ? restaurant : me?.restaurant;
  // 최고 관리자는 식당 목록, 식당 관리자는 /user/me 의 공개 여부를 본다
  const isPrivate = !passwordFirst && !onList && own?.publicYn === 'N';

  const tabs: AdminTab[] = [];
  if (me && !passwordFirst) {
    if (admin) {
      // 돌아갔을 때 고른 식당이 그대로다
      const selected = restaurantId === undefined ? '' : `?selected=${restaurantId}`;
      tabs.push({ label: '식당', path: '/admin/restaurants', search: selected });
    }
    if (!onList && restaurantId !== undefined) {
      tabs.push(
        { label: '메뉴 등록', path: '/admin', search, lock: templateSaved === false },
        { label: '템플릿', path: '/admin/template', search },
        { label: '식당 안내', path: '/admin/guide', search },
        { label: '식당 정보', path: '/admin/info', search },
        {
          label: '이용자 의견',
          path: '/admin/community',
          search,
          dot: Boolean(reports?.length),
        },
      );
    }
  }

  // 페이지를 새로 열지 않는다. 새로 열면 뒤로 가기에서 브라우저가 이 화면을 통째로 되살린다
  const logout = () => {
    endSession();
    navigate('/login', { replace: true });
    queryClient.clear();
  };

  return {
    me,
    admin,
    pathname,
    search,
    tabs,
    passwordFirst,
    restaurantName: passwordFirst || onList ? undefined : own?.restaurantName,
    addressCode: passwordFirst || onList ? undefined : own?.addressCode,
    isPrivate,
    templateSaved,
    logout,
    /** unsaved: 저장 안 한 내용이 있는 화면 */
    requestLogout: (unsaved: boolean) => {
      if (me && hasDraft(me.id)) setConfirm(DRAFT_CONFIRM);
      else if (unsaved) setConfirm(UNSAVED_CONFIRM);
      else logout();
    },
    logoutConfirm: confirm,
    cancelLogout: () => setConfirm(null),
  };
};
