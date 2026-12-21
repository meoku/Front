import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminRestaurantsQuery } from '../../api/adminApi';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { clearTokens } from '../../api/axiosConfig';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';

interface AdminHeaderProps {
  /** 저장 안 한 내용이 있으면 로그아웃할 때 확인을 받는다 */
  unsaved?: boolean;
}

/** 관리자 화면 공통 머리: 식당 이름 · 아이디 · 로그아웃 */
const AdminHeader = ({ unsaved = false }: AdminHeaderProps) => {
  const [confirming, setConfirming] = useState(false);
  const { me, restaurantId, search } = useAdminRestaurant();
  const { pathname } = useLocation();
  const admin = Boolean(me && isAdmin(me));
  // 최고 관리자는 주소의 식당 번호로 다루는 식당을 고른다. 그 이름을 머리에 보여준다
  const { data: adminRestaurants } = useQuery({ ...adminRestaurantsQuery, enabled: admin });
  const restaurantName = admin
    ? adminRestaurants?.find((r) => r.restaurantId === restaurantId)?.restaurantName
    : me?.restaurant?.restaurantName;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // 페이지를 새로 열지 않는다. 새로 열면 뒤로 가기에서 브라우저가 이 화면을 통째로 되살린다
  const logout = () => {
    clearTokens();
    navigate('/login', { replace: true });
    queryClient.clear();
  };

  return (
    <header
      css={css`
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-sizing: border-box;
        height: 72px;
        padding: 0 var(--space_12);
        border-bottom: 1px solid rgba(0, 0, 0, 0.2);
        background: var(--background_color_02);
        color: var(--color_05);
        font-size: 15px;
      `}
    >
      <span
        css={css`
          font-size: 26px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: var(--color_01);
        `}
      >
        먹구
        <small
          css={css`
            margin-left: 10px;
            font-size: 15px;
            font-weight: var(--font_weight_bold);
            letter-spacing: 0;
            color: var(--color_05);
          `}
        >
          {me && (isAdmin(me) ? '최고 관리자' : '식당 관리자')}
        </small>
      </span>
      <span
        css={css`
          display: flex;
          align-items: center;
          gap: var(--space_4);
        `}
      >
        {/* 비밀번호를 바꾸기 전에는 아이디와 로그아웃만 보인다 */}
        {[me?.passwordChangeYn !== 'Y' && restaurantName, me?.id].filter(Boolean).join(' · ')}
        {restaurantId !== undefined &&
          me?.passwordChangeYn !== 'Y' &&
          !pathname.startsWith('/admin/info') && (
            <AdminButton type="button" small onClick={() => navigate(`/admin/info${search}`)}>
              식당 정보
            </AdminButton>
          )}
        {admin && restaurantId !== undefined && (
          <AdminButton type="button" small onClick={() => navigate('/admin/restaurants')}>
            식당 바꾸기
          </AdminButton>
        )}
        <AdminButton type="button" small onClick={() => (unsaved ? setConfirming(true) : logout())}>
          로그아웃
        </AdminButton>
        {confirming && (
          <AdminDialog
            title="저장하지 않은 내용이 있어요"
            description="로그아웃하면 고친 내용이 사라져요."
            confirmText="저장 안 하고 로그아웃"
            onCancel={() => setConfirming(false)}
            onConfirm={logout}
          />
        )}
      </span>
    </header>
  );
};

export default AdminHeader;
