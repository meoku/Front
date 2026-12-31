// SCR-RESTAURANT-0002 식당 관리 (최고 관리자): 왼쪽에서 식당을 고르면 오른쪽에 그 식당 일이 모인다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useSearchParams } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import AdminHeader from '../../components/admin/AdminHeader';
import PcNotice from '../../components/admin/mobile/PcNotice';
import RestaurantCreateForm from '../../components/admin/RestaurantCreateForm';
import RestaurantDetail from '../../components/admin/RestaurantDetail';
import RestaurantList from '../../components/admin/RestaurantList';
import TemporaryPassword, { OneTimeSecret } from '../../components/admin/TemporaryPassword';
import Toast from '../../components/admin/Toast';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';

const RestaurantManagePage = () => {
  const { data, isError, refetch } = useQuery(adminRestaurantsQuery);
  // 고른 식당은 주소에 남겨 새로고침하거나 돌아와도 그대로다
  const [searchParams, setSearchParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  // 임시 비밀번호는 이 상태에만 잠깐 있고, 닫으면 지운다
  const [secret, setSecret] = useState<OneTimeSecret | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string; done: boolean } | null>(null);

  const selected =
    data?.find(({ restaurantId }) => restaurantId === Number(searchParams.get('selected'))) ??
    data?.[0];

  const select = (restaurantId: number) => {
    setSearchParams({ selected: String(restaurantId) }, { replace: true });
    setCreating(false);
  };

  const handleCreated = async (next: OneTimeSecret, addressCode?: string) => {
    // 목록을 다시 받지 못해도 비밀번호는 보여야 한다
    setSecret(next);
    const { data: latest } = await refetch();
    const created = latest?.find((restaurant) => restaurant.addressCode === addressCode);
    if (created) select(created.restaurantId);
    else setCreating(false);
  };

  // 식당 관리는 PC에서만 한다
  if (isMobile)
    return (
      <>
        <AdminHeader />
        <main>
          <PcNotice title="식당 관리는 PC에서 할 수 있어요" text="PC에서 먹구에 로그인해 주세요." />
        </main>
      </>
    );
  return (
    <>
      <AdminHeader />
      <main
        css={css`
          display: flex;
          align-items: flex-start;
          gap: 40px;
          max-width: 1280px;
          box-sizing: border-box;
          padding: 28px 40px 56px;
        `}
      >
        {data ? (
          <>
            <RestaurantList
              restaurants={data}
              selectedId={creating ? undefined : selected?.restaurantId}
              onSelect={select}
              onCreate={() => setCreating(true)}
            />
            <div
              css={css`
                flex: 1;
                min-width: 0;
              `}
            >
              {creating ? (
                <RestaurantCreateForm
                  onCancel={() => setCreating(false)}
                  onCreated={handleCreated}
                />
              ) : (
                selected && (
                  <RestaurantDetail
                    key={selected.restaurantId}
                    restaurant={selected}
                    onSecret={setSecret}
                    onNotice={(text, done = false) => setNotice({ id: Date.now(), text, done })}
                  />
                )
              )}
            </div>
          </>
        ) : isError ? (
          <ErrorNotice onRetry={() => refetch()} />
        ) : (
          <Loading />
        )}
      </main>
      {secret && (
        <TemporaryPassword
          secret={secret}
          // 방금 등록한 식당은 목록에 아직 없을 수 있다. 새 식당은 늘 비공개다
          isPrivate={creating || selected?.publicYn !== 'Y'}
          onClose={() => setSecret(null)}
        />
      )}
      {notice && (
        <Toast key={notice.id} done={notice.done} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </>
  );
};

export default RestaurantManagePage;
