// SCR-RESTAURANT-0003 식당 정보: 식당 이름 바꾸기, 이용자 주소 복사 (BR-RESTAURANT-0001, 0004)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useId, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import { changeRestaurantName, fetchRestaurantInfo, RestaurantInfo } from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminHeader from '../../components/admin/AdminHeader';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import {
  codeCss,
  errorCss,
  fieldCss,
  hintCss,
  inputCss,
  panelCss,
  userAddress,
} from '../../components/admin/adminStyles';
import Loading from '../../components/common/Loading';
import { myAccountQuery, useAdminRestaurant } from '../../hooks/useMyAccount';
import { getErrorMessage } from '../../utils/apiError';

interface InfoFormProps {
  restaurantId: number;
  info: RestaurantInfo;
  search: string;
}

const InfoForm = ({ restaurantId, info, search }: InfoFormProps) => {
  const id = useId();
  const queryClient = useQueryClient();
  const [name, setName] = useState(info.restaurantName);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setStatus('');
    if (!name.trim()) return setError('식당 이름을 적어 주세요.');
    setPending(true);
    setError(null);
    try {
      await changeRestaurantName(restaurantId, name.trim());
      setStatus('이름을 저장했어요.');
      // 머리의 식당 이름도 새 이름으로
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: ['restaurantInfo', restaurantId] });
    } catch (err) {
      setError(getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'));
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      css={[
        panelCss,
        css`
          display: flex;
          flex-direction: column;
          gap: 24px;
          width: min(480px, 100%);
        `,
      ]}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
        `}
      >
        <h1
          id={`${id}-title`}
          css={css`
            margin: 0;
            font-size: 26px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          식당 정보
        </h1>
        <Link
          to={`/admin${search}`}
          css={css`
            font-size: 13px;
            font-weight: var(--font_weight_bold);
            color: var(--color_05);
          `}
        >
          메뉴 등록으로
        </Link>
      </div>
      <form onSubmit={save} css={fieldCss}>
        <label htmlFor={`${id}-name`}>식당 이름</label>
        <div
          css={css`
            display: flex;
            gap: var(--space_2);
          `}
        >
          <input
            id={`${id}-name`}
            maxLength={50}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setStatus('');
            }}
            css={inputCss(error ? 'err' : undefined)}
          />
          <AdminButton type="submit" primary aria-disabled={pending}>
            {pending ? '저장 중...' : '이름 저장'}
          </AdminButton>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" css={errorCss}>
            {error}
          </p>
        )}
        <p role="status" css={hintCss}>
          {status}
        </p>
      </form>
      <div css={fieldCss}>
        <label>이용자 주소</label>
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space_3);
            min-height: 48px;
            padding: 0 6px 0 14px;
            border: var(--border_default);
            border-radius: var(--radius_mobile);
            background: var(--background_color_01);
          `}
        >
          <span
            css={[
              codeCss,
              css`
                overflow-wrap: anywhere;
              `,
            ]}
          >
            {userAddress(info.addressCode)}
          </span>
          <AdminButton
            type="button"
            small
            onClick={() =>
              navigator.clipboard
                .writeText(userAddress(info.addressCode))
                .then(() => setStatus('주소를 복사했어요.'))
                .catch(() => setStatus('주소를 복사하지 못했어요.'))
            }
          >
            주소 복사
          </AdminButton>
        </div>
        <p css={hintCss}>주소는 바꿀 수 없어요.</p>
      </div>
    </section>
  );
};

const RestaurantInfoPage = () => {
  const { me, ownId, restaurantId, search } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantInfo', restaurantId],
    queryFn: () => fetchRestaurantInfo(restaurantId as number),
    enabled: restaurantId !== undefined,
  });

  let content: JSX.Element;
  if (restaurantId === undefined) {
    content = me ? <Navigate to="/admin/restaurants" replace /> : <Loading />;
  } else if (data) {
    content = (
      <InfoForm key={restaurantId} restaurantId={restaurantId} info={data} search={search} />
    );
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
