import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import { logout as endSession } from '../../api/authApi';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';

interface AdminHeaderProps {
  /** 저장 안 한 내용이 있으면 로그아웃할 때 확인을 받는다 */
  unsaved?: boolean;
}

interface Tab {
  label: string;
  path: string;
  search: string;
  lock?: boolean;
}

/** 관리 화면 공통 머리: 이동 메뉴, 식당 이름 · 아이디, 로그아웃 (design-spec.md 0절) */
const AdminHeader = ({ unsaved = false }: AdminHeaderProps) => {
  const [confirming, setConfirming] = useState(false);
  const { me, restaurantId, search } = useAdminRestaurant();
  const { pathname } = useLocation();
  const admin = Boolean(me && isAdmin(me));
  // 최고 관리자는 주소의 식당 번호로 다루는 식당을 고른다. 그 이름을 머리에 보여준다
  const { data: adminRestaurants } = useQuery({ ...adminRestaurantsQuery, enabled: admin });
  const restaurant = adminRestaurants?.find((r) => r.restaurantId === restaurantId);
  const restaurantName = admin ? restaurant?.restaurantName : me?.restaurant?.restaurantName;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // 페이지를 새로 열지 않는다. 새로 열면 뒤로 가기에서 브라우저가 이 화면을 통째로 되살린다
  const logout = () => {
    endSession();
    navigate('/login', { replace: true });
    queryClient.clear();
  };

  // 비밀번호를 바꾸기 전에는 갈 수 있는 화면이 없어 메뉴도 없다
  const passwordFirst = me?.passwordChangeYn === 'Y';
  const onList = pathname === '/admin/restaurants';
  const templateSaved = admin ? restaurant?.templateSaved : me?.templateSaved;
  // 최고 관리자는 식당 목록, 식당 관리자는 /user/me 의 공개 여부를 본다
  const isPrivate = (admin ? restaurant?.publicYn : me?.restaurant?.publicYn) === 'N';
  const tabs: Tab[] = [];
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
        { label: '게시판·제안', path: '/admin/community', search },
      );
    }
  }

  return (
    <header
      css={css`
        display: flex;
        align-items: center;
        box-sizing: border-box;
        height: 72px;
        padding: 0 40px;
        border-bottom: var(--border_default);
        background: var(--background_color_02);
        color: var(--color_05);
        font-size: var(--font_size_14);
        white-space: nowrap;
      `}
    >
      <span
        css={css`
          margin-right: 36px;
          font-size: 26px;
          font-weight: 800;
          color: var(--color_01);
        `}
      >
        먹구
        <small
          css={css`
            margin-left: 10px;
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
            color: var(--color_05);
          `}
        >
          {me && (admin ? '최고 관리자' : '식당 관리자')}
        </small>
      </span>
      <nav
        aria-label="관리 메뉴"
        css={css`
          display: flex;
          height: 100%;
        `}
      >
        {tabs.map(({ label, path, search: query, lock }) => (
          <Link
            key={path}
            to={path + query}
            aria-current={pathname === path ? 'page' : undefined}
            css={css`
              position: relative;
              display: flex;
              align-items: center;
              gap: 6px;
              padding: 0 var(--space_4);
              font-size: var(--font_size_16);
              color: var(--color_05);
              text-decoration: none;
              &[aria-current='page'] {
                font-weight: var(--font_weight_bold);
                color: #000;
              }
              &[aria-current='page']::after {
                content: '';
                position: absolute;
                right: 0;
                bottom: 0;
                left: 0;
                height: 3px;
                background: var(--color_01);
              }
            `}
          >
            {lock && <Lock size={16} role="img" aria-label="잠김" />}
            {label}
          </Link>
        ))}
      </nav>
      <span
        css={css`
          display: flex;
          flex: 1;
          align-items: center;
          justify-content: flex-end;
          gap: 14px;
          min-width: 0;
          margin-left: var(--space_4);
        `}
      >
        <span
          css={css`
            display: flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
          `}
        >
          <span
            css={css`
              overflow: hidden;
              text-overflow: ellipsis;
            `}
          >
            {!passwordFirst && !onList && restaurantName}
          </span>
          {/* 비공개 식당이면 이름 옆 작은 꼬리표 (audit 71) */}
          {!passwordFirst && !onList && isPrivate && (
            <span
              css={css`
                box-sizing: border-box;
                display: inline-flex;
                align-items: center;
                height: 20px;
                padding: 0 6px;
                border: var(--border_default);
                border-radius: 5px;
                background: var(--background_color_02);
                font-size: 11px;
                font-weight: var(--font_weight_bold);
                color: var(--color_05);
              `}
            >
              비공개
            </span>
          )}
          <span>
            {[!passwordFirst && !onList && restaurantName && '·', me?.id].filter(Boolean).join(' ')}
          </span>
        </span>
        <AdminButton type="button" small onClick={() => (unsaved ? setConfirming(true) : logout())}>
          로그아웃
        </AdminButton>
      </span>
      {confirming && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="로그아웃하면 고친 내용이 사라져요."
          confirmText="저장 안 하고 로그아웃"
          onCancel={() => setConfirming(false)}
          onConfirm={logout}
        />
      )}
    </header>
  );
};

export default AdminHeader;
