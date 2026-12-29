import { css } from '@emotion/react';
import { Lock } from 'lucide-react';
import { isMobile } from 'react-device-detect';
import { Link } from 'react-router-dom';
import { useAdminMenu } from '../../hooks/useAdminMenu';
import { tagCss } from '../community/communityStyles';
import AdminButton, { AdminLinkButton } from './AdminButton';
import AdminDialog from './AdminDialog';
import { dotCss } from './adminStyles';
import AdminMobileHeader from './mobile/AdminMobileHeader';

interface AdminHeaderProps {
  /** 저장 안 한 내용이 있으면 로그아웃할 때 확인을 받는다 */
  unsaved?: boolean;
}

/** 관리 화면 공통 머리: 이동 메뉴, 식당 이름 · 아이디, 로그아웃 (design-spec.md 0절) */
const AdminHeader = ({ unsaved = false }: AdminHeaderProps) => {
  const menu = useAdminMenu();
  const { me, admin, pathname, tabs, restaurantName, addressCode, isPrivate, logoutConfirm } = menu;
  const onLogout = () => menu.requestLogout(unsaved);
  const dialog = logoutConfirm && (
    <AdminDialog {...logoutConfirm} onCancel={menu.cancelLogout} onConfirm={menu.logout} />
  );

  // 식당 목록은 휴대폰에서도 PC 모습 그대로다
  if (isMobile && pathname !== '/admin/restaurants') {
    return (
      <>
        <AdminMobileHeader menu={menu} onLogout={onLogout} />
        {dialog}
      </>
    );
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
        {tabs.map(({ label, path, search: query, lock, dot }) => (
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
            {dot && <span role="img" aria-label="처리할 신고 있음" css={dotCss} />}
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
            {restaurantName}
          </span>
          {/* 비공개 식당이면 이름 옆에 적는다 (audit 71) */}
          {isPrivate && <span css={tagCss}>비공개</span>}
          <span
            css={css`
              /* 좁으면 식당 이름이 먼저다 */
              @media (max-width: 1199px) {
                display: ${restaurantName ? 'none' : 'inline'};
              }
            `}
          >
            {[restaurantName && '·', me?.id].filter(Boolean).join(' ')}
          </span>
        </span>
        {/* 비공개 식당은 이용자 식단표가 열리지 않는다 */}
        {addressCode && !isPrivate && (
          <AdminLinkButton to={`/restaurants/${addressCode}`} small>
            식단표 보기
          </AdminLinkButton>
        )}
        <AdminButton type="button" small onClick={onLogout}>
          로그아웃
        </AdminButton>
      </span>
      {dialog}
    </header>
  );
};

export default AdminHeader;
