// SCR-RESTAURANT-0003 식당 정보: 식당 이름과 위치 바꾸기, 이용자 접속 링크 복사 (BR-RESTAURANT-0001, 0004, REQ-10)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate } from 'react-router-dom';
import { adminRestaurantsQuery, RESTAURANT_NAME_MAX } from '../../api/adminApi';
import {
  changeRestaurantName,
  checkNewRestaurantName,
  fetchRestaurantInfo,
  RestaurantInfo,
} from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import ErrorNotice from '../../components/common/ErrorNotice';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import AvailabilityField from '../../components/admin/AvailabilityField';
import GuideNotice from '../../components/admin/GuideNotice';
import LocationFields from '../../components/admin/LocationFields';
import Toast from '../../components/admin/Toast';
import { codeCss, fieldCss, msgCss, panelCss } from '../../components/admin/adminStyles';
import { overText } from '../../components/common/LimitText';
import Loading from '../../components/common/Loading';
import { useAvailability } from '../../hooks/useAvailability';
import { failOffline } from '../../hooks/useCommunity';
import { useLocationEditor } from '../../hooks/useLocationEditor';
import { useKeyboard } from '../../hooks/useKeyboard';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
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

/** 휴대폰(시안 InfoM): 값 상자와 버튼을 따로 그린다 */
const mobileRowCss = css`
  gap: var(--space_2);
  height: auto;
  padding: 0;
  border: 0;
  background: none;
  & > span {
    display: flex;
    flex: 1;
    align-items: center;
    box-sizing: border-box;
    min-width: 0;
    min-height: 50px;
    padding: 8px 14px;
    border: var(--border_default);
    border-radius: var(--radius_mobile);
    background: var(--background_color_01);
    line-height: 1.4;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  & > button {
    flex: none;
    height: 50px;
    padding: 0 16px;
    font-size: var(--font_size_14);
  }
`;

/** 링크는 길어서 버튼을 아래 줄에 둔다 */
const mobileLinkCss = css`
  ${mobileRowCss};
  flex-direction: column;
  align-items: stretch;
`;

/** 거의 안 바뀌는 값이라 [바꾸기]를 눌러야 고치는 칸이 열린다 */
const LocationSection = ({
  restaurantId,
  onChangedChange,
}: {
  restaurantId: number;
  onChangedChange: (changed: boolean) => void;
}) => {
  const editor = useLocationEditor(restaurantId);
  useEffect(() => onChangedChange(editor.changed), [editor.changed]);
  const [open, setOpen] = useState(false);
  const name = editor.saved?.locationName;
  return (
    <div
      css={[
        fieldCss,
        css`
          margin-top: ${isMobile ? 0 : 'var(--space_4)'};
        `,
      ]}
    >
      <label>식당 위치</label>
      {editor.query.isError && !editor.saved ? (
        <ErrorNotice onRetry={() => editor.query.refetch()} />
      ) : open ? (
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
        <div css={[valueBoxCss, isMobile && mobileRowCss]}>
          <span>{name ?? (editor.saved && '아직 위치를 정하지 않았어요')}</span>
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
  onUnsavedChange: (unsaved: boolean) => void;
}

const InfoForm = ({ restaurantId, info, onUnsavedChange }: InfoFormProps) => {
  const queryClient = useQueryClient();
  const [name, setName] = useState(info.restaurantName);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string; done: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  const newName = name.trim();
  const over = overText(newName, RESTAURANT_NAME_MAX);
  const changed = newName !== info.restaurantName;
  const [locationChanged, setLocationChanged] = useState(false);
  useEffect(() => {
    onUnsavedChange(changed || locationChanged);
    return () => onUnsavedChange(false);
  }, [changed, locationChanged]);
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
      // 다시 읽기 전에 나가도 저장 안 한 것으로 치지 않는다
      queryClient.setQueryData(['restaurantInfo', restaurantId], {
        ...info,
        restaurantName: newName,
      });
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

  const copyAddress = async () => {
    // clipboard 가 아예 없는 브라우저도 있어 try 로 감싼다
    try {
      await navigator.clipboard.writeText(userAddress(info.addressCode));
      notify('링크 복사 완료됐습니다', true);
    } catch {
      notify('링크를 복사하지 못했어요.');
    }
  };

  return (
    <section
      // 화면 이름이 머리(PC는 탭)에 있어 여기 제목을 두지 않는다
      aria-label="식당 정보"
      css={[
        panelCss,
        css`
          width: min(480px, 100%);
        `,
        isMobile &&
          css`
            padding: 20px 16px;
            border-radius: var(--radius_mobile);
          `,
      ]}
    >
      <form
        onSubmit={save}
        css={
          isMobile &&
          css`
            /* 좁아서 긴 오류 문장은 줄을 바꾼다. 글이 생겨도 아래가 밀리지 않게 여백은 늘 같다 (BR-UX-0002) */
            p {
              height: auto;
              min-height: 20px;
              margin-bottom: var(--space_2);
              white-space: normal;
            }
          `
        }
      >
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
                ${isMobile && 'flex: 1; padding: 0 16px; font-size: var(--font_size_14);'}
              `}
            >
              이름 저장
            </AdminButton>
          }
        />
      </form>
      <LocationSection restaurantId={restaurantId} onChangedChange={setLocationChanged} />
      <div
        css={[
          fieldCss,
          css`
            margin-top: var(${isMobile ? '--space_6' : '--space_4'});
          `,
        ]}
      >
        <label>이용자 접속 링크</label>
        <div css={[valueBoxCss, isMobile && mobileLinkCss]}>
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
  const keyboard = useKeyboard();
  const [unsaved, setUnsaved] = useState(false);
  const blocker = useLeaveGuard(unsaved);
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantInfo', restaurantId],
    queryFn: () => fetchRestaurantInfo(restaurantId as number),
    enabled: restaurantId !== undefined,
    ...failOffline,
  });

  let content: JSX.Element;
  if (restaurantId === undefined) {
    content = me ? <Navigate to="/admin/restaurants" replace /> : <Loading />;
  } else if (data) {
    content = (
      <InfoForm
        key={restaurantId}
        restaurantId={restaurantId}
        info={data}
        onUnsavedChange={setUnsaved}
      />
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
      <AdminHeader unsaved={unsaved} />
      <main
        css={css`
          padding: 28px 40px 56px;
          ${isMobile && `padding: 16px 16px ${24 + keyboard}px;`}
        `}
      >
        {content}
      </main>
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이 화면을 나가면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          closeOnBack={false}
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </>
  );
};

export default RestaurantInfoPage;
