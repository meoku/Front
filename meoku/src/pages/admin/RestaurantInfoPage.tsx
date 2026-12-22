// SCR-RESTAURANT-0003 식당 정보: 식당 이름 바꾸기, 이용자 주소 복사 (BR-RESTAURANT-0001, 0004)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { FormEvent, useId, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import {
  changeRestaurantName,
  checkNewRestaurantName,
  fetchRestaurantInfo,
  RestaurantInfo,
} from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminHeader from '../../components/admin/AdminHeader';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import AvailabilityField from '../../components/admin/AvailabilityField';
import Toast from '../../components/admin/Toast';
import {
  codeCss,
  detailTitleCss,
  fieldCss,
  msgCss,
  panelCss,
} from '../../components/admin/adminStyles';
import Loading from '../../components/common/Loading';
import { useAvailability } from '../../hooks/useAvailability';
import { myAccountQuery, useAdminRestaurant } from '../../hooks/useMyAccount';
import { getErrorMessage } from '../../utils/apiError';
import { shortAddress, userAddress } from '../../utils/restaurantAddress';

interface InfoFormProps {
  restaurantId: number;
  info: RestaurantInfo;
}

const InfoForm = ({ restaurantId, info }: InfoFormProps) => {
  const id = useId();
  const queryClient = useQueryClient();
  const [name, setName] = useState(info.restaurantName);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const newName = name.trim();
  const changed = newName !== info.restaurantName;
  const { status, recheck } = useAvailability(
    newName,
    changed && newName !== '',
    `name-${restaurantId}`,
    (value) => checkNewRestaurantName(restaurantId, value),
  );
  const ready = changed && status === 'available';
  const notify = (text: string) => setNotice({ id: Date.now(), text });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !ready) return;
    setPending(true);
    setError(null);
    try {
      await changeRestaurantName(restaurantId, newName);
      notify('이름을 저장했어요.');
      // 머리와 식당 관리의 이름도 새 이름으로
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
      await queryClient.invalidateQueries({ queryKey: ['restaurantInfo', restaurantId] });
    } catch (err) {
      setError(getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'));
    } finally {
      setPending(false);
    }
  };

  const copyAddress = () =>
    navigator.clipboard
      .writeText(userAddress(info.addressCode))
      .then(() => notify('주소를 복사했어요.'))
      .catch(() => notify('주소를 복사하지 못했어요.'));

  return (
    <section
      aria-labelledby={`${id}-title`}
      css={[
        panelCss,
        css`
          width: min(480px, 100%);
        `,
      ]}
    >
      <h1
        id={`${id}-title`}
        css={[
          detailTitleCss,
          css`
            margin-bottom: var(--space_6);
          `,
        ]}
      >
        식당 정보
      </h1>
      <form onSubmit={save}>
        <AvailabilityField
          label="식당 이름"
          kind="restaurantName"
          status={changed ? (newName === '' ? 'invalid' : status) : 'idle'}
          error={error}
          onRecheck={recheck}
          maxLength={50}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          button={
            <AdminButton
              type="submit"
              primary
              aria-disabled={pending || !ready}
              css={css`
                height: 50px;
              `}
            >
              이름 저장
            </AdminButton>
          }
        />
      </form>
      <div
        css={[
          fieldCss,
          css`
            margin-top: var(--space_4);
          `,
        ]}
      >
        <label>이용자 주소</label>
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space_3);
            box-sizing: border-box;
            height: 50px;
            padding: 0 6px 0 14px;
            border: var(--border_default);
            border-radius: var(--radius_mobile);
            background: var(--background_color_01);
          `}
        >
          <span css={codeCss}>{shortAddress(info.addressCode)}</span>
          <AdminButton type="button" small onClick={copyAddress}>
            <Copy size={16} aria-hidden="true" />
            주소 복사
          </AdminButton>
        </div>
        <p css={msgCss()}>주소는 바꿀 수 없어요.</p>
      </div>
      {notice && (
        <Toast key={notice.id} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </section>
  );
};

const RestaurantInfoPage = () => {
  const { me, ownId, restaurantId } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantInfo', restaurantId],
    queryFn: () => fetchRestaurantInfo(restaurantId as number),
    enabled: restaurantId !== undefined,
  });

  let content: JSX.Element;
  if (restaurantId === undefined) {
    content = me ? <Navigate to="/admin/restaurants" replace /> : <Loading />;
  } else if (data) {
    content = <InfoForm key={restaurantId} restaurantId={restaurantId} info={data} />;
  } else if (error) {
    content = (
      <RestaurantQueryError
        error={error}
        ownId={ownId}
        restaurantId={restaurantId}
        onRetry={refetch}
      />
    );
  } else {
    content = <Loading />;
  }

  return (
    <>
      <AdminHeader />
      <main
        css={css`
          display: flex;
          justify-content: center;
          padding: 64px var(--space_4) 56px;
        `}
      >
        {content}
      </main>
    </>
  );
};

export default RestaurantInfoPage;
