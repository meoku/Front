// 게시판·메뉴 제안 화면의 머리, 탭, 공지 창, 맨 아래 배너
import { css } from '@emotion/react';
import { ReactNode } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate } from 'react-router-dom';
import { useNotices } from '../../hooks/useNotices';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { RestaurantTab, restaurantTabs } from '../../utils/restaurantTabs';
import Navbar from '../Navbar';
import SiteFooter from '../guide/SiteFooter';
import MobileTopBar from '../mobile/MobileTopBar';
import NoticeBell, { MobileBell } from '../notice/NoticeBell';
import NoticeSheet from '../notice/NoticeSheet';
import RestaurantName from '../restaurant/RestaurantName';
import RestaurantTabs from '../restaurant/RestaurantTabs';
import { pageCss } from './communityStyles';

interface CommunityLayoutProps {
  tab: Exclude<RestaurantTab, 'menu'>;
  children: ReactNode;
  /** 휴대폰에서 쓰는 칸이 아래에 붙는 화면. 읽던 글과 칸 사이에 배너가 끼지 않게 뺀다 */
  bottomBar?: boolean;
  /** 글쓰기는 로그아웃하기 전에 쓰던 글을 먼저 치운다 */
  onLogout?: () => void;
}

const CommunityLayout = ({ tab, children, bottomBar = false, onLogout }: CommunityLayoutProps) => {
  const { restaurant, canSwitch } = useRestaurant();
  const notices = useNotices(restaurant.addressCode);

  // 끈 탭의 주소면 주간 식단으로 보낸다 (BR-COMMUNITY-0002)
  if (!restaurantTabs(restaurant).some(({ key }) => key === tab)) {
    return <Navigate to={`/restaurants/${restaurant.addressCode}`} replace />;
  }

  const barOnly = bottomBar && isMobile;
  const name = <RestaurantName restaurant={restaurant} canSwitch={canSwitch} mobile={isMobile} />;
  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        width: 100%;
        min-width: ${isMobile ? 0 : 1240}px;
        min-height: 100vh;
      `}
    >
      {isMobile ? (
        <div
          css={css`
            position: sticky;
            z-index: 30;
            top: 0;
          `}
        >
          <MobileTopBar
            addressCode={restaurant.addressCode}
            bell={<MobileBell notices={notices} />}
            onLogout={onLogout}
          >
            {name}
          </MobileTopBar>
          <RestaurantTabs restaurant={restaurant} current={tab} mobile />
        </div>
      ) : (
        <Navbar
          bell={<NoticeBell notices={notices} />}
          tabs={<RestaurantTabs restaurant={restaurant} current={tab} />}
          onLogout={onLogout}
        >
          {name}
        </Navbar>
      )}
      <main
        css={[
          pageCss,
          css`
            flex: 1 0 auto;
            ${barOnly && 'padding-bottom: calc(var(--bottom-bar, 0px) + 12px);'}
          `,
        ]}
      >
        {children}
      </main>
      {!barOnly && <SiteFooter mobile={isMobile} />}
      {(isMobile ? notices.view : notices.view?.kind === 'list') && (
        <NoticeSheet notices={notices} mobile={isMobile} />
      )}
    </div>
  );
};

export default CommunityLayout;
