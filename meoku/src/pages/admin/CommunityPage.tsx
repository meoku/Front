// SCR-COMMUNITY-0007 게시판·제안 관리
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import { fetchCommunitySettings } from '../../api/communityAdminApi';
import AdminHeader from '../../components/admin/AdminHeader';
import CommunitySwitches from '../../components/admin/community/CommunitySwitches';
import PostManager from '../../components/admin/community/PostManager';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import { toolbarCss } from '../../components/admin/adminStyles';
import Loading from '../../components/common/Loading';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';

const CommunityPage = () => {
  const { me, ownId, restaurantId } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['communitySettings', restaurantId],
    queryFn: () => fetchCommunitySettings(restaurantId as number),
    enabled: restaurantId !== undefined,
  });

  const admin = Boolean(me && isAdmin(me));
  const { data: adminRestaurants } = useQuery({ ...adminRestaurantsQuery, enabled: admin });
  const restaurantName =
    (admin
      ? adminRestaurants?.find((r) => r.restaurantId === restaurantId)?.restaurantName
      : me?.restaurant?.restaurantName) ?? '식당';

  let content: JSX.Element;
  if (restaurantId === undefined) {
    content = me ? <Navigate to="/admin/restaurants" replace /> : <Loading />;
  } else if (data) {
    content = (
      <>
        <div
          css={[
            toolbarCss,
            css`
              display: flex;
              align-items: center;
              justify-content: flex-end;
              box-sizing: border-box;
              height: 68px;
              padding: 0 40px;
            `,
          ]}
        >
          <CommunitySwitches key={restaurantId} restaurantId={restaurantId} settings={data} />
        </div>
        <PostManager
          key={restaurantId}
          restaurantId={restaurantId}
          restaurantName={restaurantName}
          writer={me?.id ?? ''}
        />
      </>
    );
  } else if (error) {
    content = (
      <main
        css={css`
          padding: 28px 40px 56px;
        `}
      >
        <RestaurantQueryError
          error={error}
          ownId={ownId}
          restaurantId={restaurantId}
          onRetry={refetch}
        />
      </main>
    );
  } else {
    content = <Loading />;
  }

  return (
    <>
      <AdminHeader />
      {content}
    </>
  );
};

export default CommunityPage;
