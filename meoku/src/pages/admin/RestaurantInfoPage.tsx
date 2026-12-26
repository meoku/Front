// SCR-RESTAURANT-0003 식당 정보: 식당 이름과 위치 바꾸기, 이용자 접속 링크 복사 (BR-RESTAURANT-0001, 0004, REQ-10)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { FormEvent, useId, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { adminRestaurantsQuery, RESTAURANT_NAME_MAX } from '../../api/adminApi';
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
import GuideNotice from '../../components/admin/GuideNotice';
import LocationFields from '../../components/admin/LocationFields';
import Toast from '../../components/admin/Toast';
import {
  codeCss,
  detailTitleCss,
  fieldCss,
  msgCss,
  panelCss,
} from '../../components/admin/adminStyles';
import { overText } from '../../components/common/LimitText';
import Loading from '../../components/common/Loading';
import { useAvailability } from '../../hooks/useAvailability';
import { useLocationEditor } from '../../hooks/useLocationEditor';
import { myAccountQuery, useAdminRestaurant } from '../../hooks/useMyAccount';
import { getErrorMessage } from '../../utils/apiError';
import { shortAddress, userAddress } from '../../utils/restaurantAddress';

/** 바로 고칠 수 없는 값과 오른쪽 버튼 */
const valueBoxCss = css`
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
`;

/** 거의 안 바뀌는 값이라 [바꾸기]를 눌러야 고치는 칸이 열린다 */
const LocationSection = ({ restaurantId }: { restaurantId: number }) => {
  const editor = useLocationEditor(restaurantId);
  const [open, setOpen] = useState(false);
  const name = editor.saved?.locationName;
  return (
    <div
      css={[
        fieldCss,
        css`
          margin-top: var(--space_4);
        `,
      ]}
    >
      <label>식당 위치</label>
      {open ? (
        <LocationFields
          editor={editor}
          footer={
            <>
              <AdminButton
                type="button"
                onClick={() => {
                  editor.reset();
                  setOpen(false);
                }}
              >
                취소
              </AdminButton>
              <AdminButton
                type="button"
                primary
                aria-disabled={!editor.changed || editor.saving}
                onClick={() => editor.submit(() => setOpen(false))}
              >
                위치 저장
              </AdminButton>
            </>
          }
        />
      ) : (
        <div css={valueBoxCss}>
          <span>{name ?? (editor.saved && '정한 위치가 없어요')}</span>
          <AdminButton
            type="button"
            small
            aria-disabled={!editor.saved}
            onClick={() => editor.saved && setOpen(true)}
          >
            {name ? '바꾸기' : '정하기'}
          </AdminButton>
        </div>
      )}
      <GuideNotice editor={editor} />
    </div>
  );
};

interface InfoFormProps {
  restaurantId: number;
  info: RestaurantInfo;
}

const InfoForm = ({ restaurantId, info }: InfoFormProps) => {
  const id = useId();
  const queryClient = useQueryClient();
  const [name, setName] = useState(info.restaurantName);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string; done: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  const newName = name.trim();
  const over = overText(newName, RESTAURANT_NAME_MAX);
  const changed = newName !== info.restaurantName;
  const { status, recheck } = useAvailability(
    newName,
    changed && newName !== '' && !over,
    `name-${restaurantId}`,
    (value) => checkNewRestaurantName(restaurantId, value),
  );
  const ready = changed && status === 'available';
  const notify = (text: string, done = false) => setNotice({ id: Date.now(), text, done });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !ready) return;
    setPending(true);
    setError(null);
    try {
      await changeRestaurantName(restaurantId, newName);
      notify('저장 완료됐습니다', true);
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
      .then(() => notify('링크 복사 완료됐습니다', true))
      .catch(() => notify('링크를 복사하지 못했어요.'));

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
          error={over ?? error}
          onRecheck={recheck}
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
      <LocationSection restaurantId={restaurantId} />
      <div
        css={[
          fieldCss,
          css`
            margin-top: var(--space_4);
          `,
        ]}
      >
        <label>이용자 접속 링크</label>
        <div css={valueBoxCss}>
          <span css={codeCss}>{shortAddress(info.addressCode)}</span>
          <AdminButton type="button" small onClick={copyAddress}>
            <Copy size={16} aria-hidden="true" />
            링크 복사
          </AdminButton>
        </div>
        <p css={msgCss()}>링크는 바꿀 수 없어요.</p>
      </div>
      {notice && (
        <Toast key={notice.id} done={notice.done} onClose={() => setNotice(null)}>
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
          padding: 28px 40px 56px;
        `}
      >
        {content}
      </main>
    </>
  );
};

export default RestaurantInfoPage;
