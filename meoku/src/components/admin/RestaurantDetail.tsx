import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { FormEvent, ReactNode, useId, useState } from 'react';
import {
  addManager,
  AdminRestaurant,
  adminRestaurantsQuery,
  changeRestaurantPublic,
  checkManagerId,
  fetchManagers,
  resetManagerPassword,
} from '../../api/adminApi';
import { fetchCommunitySettings } from '../../api/communityAdminApi';
import { isManagerId, useAvailability } from '../../hooks/useAvailability';
import { failOffline } from '../../hooks/useCommunity';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { getErrorMessage } from '../../utils/apiError';
import { objectJosa } from '../../utils/josa';
import { shortAddress, userAddress } from '../../utils/restaurantAddress';
import ErrorNotice from '../common/ErrorNotice';
import AdminButton, { AdminLinkButton } from './AdminButton';
import AdminDialog from './AdminDialog';
import AvailabilityField from './AvailabilityField';
import { OneTimeSecret } from './TemporaryPassword';
import { codeCss, detailCss, detailTitleCss } from './adminStyles';

const FAILED = '저장하지 못했어요. 다시 시도해 주세요.';
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const shortDate = (value: string | number | null) => {
  if (value === null || value === undefined) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : `${date.getMonth() + 1}/${date.getDate()} (${WEEKDAYS[date.getDay()]})`;
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section
    css={css`
      margin-top: var(--space_5);
      padding: var(--space_5) 0 var(--space_2);
      border-top: var(--border_default);
    `}
  >
    <h3
      css={css`
        margin-bottom: 6px;
        font-size: var(--font_size_14);
        font-weight: var(--font_weight_bold);
        line-height: 20px;
        color: var(--color_05);
      `}
    >
      {title}
    </h3>
    {children}
  </section>
);

const rowCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space_4);
  height: 48px;
  font-size: 15px;
  color: var(--color_06);
`;

interface RowProps {
  label: string;
  value: ReactNode;
  /** 오른쪽 버튼 */
  children: ReactNode;
}

const Row = ({ label, value, children }: RowProps) => (
  <div css={rowCss}>
    <span
      css={css`
        flex: none;
        width: 104px;
        font-size: var(--font_size_14);
        color: var(--color_05);
      `}
    >
      {label}
    </span>
    <span
      css={css`
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      `}
    >
      {value}
    </span>
    {children}
  </div>
);

const onOff = (yn: 'Y' | 'N') => (yn === 'Y' ? '켜짐' : '꺼짐');

const Community = ({ restaurantId, search }: { restaurantId: number; search: string }) => {
  const { data } = useQuery({
    queryKey: ['communitySettings', restaurantId],
    queryFn: () => fetchCommunitySettings(restaurantId),
  });
  return (
    <Section title="이용자 의견">
      <Row
        label="켜고 끄기"
        value={
          data && `메뉴 제안 ${onOff(data.suggestionYn)} · 이용자 게시판 ${onOff(data.boardYn)}`
        }
      >
        <AdminLinkButton to={`/admin/community${search}`} small>
          이용자 의견으로 가기
        </AdminLinkButton>
      </Row>
    </Section>
  );
};

interface AccountsProps {
  restaurantId: number;
  onSecret: (secret: OneTimeSecret) => void;
}

const Accounts = ({ restaurantId, onSecret }: AccountsProps) => {
  const managers = useQuery({
    queryKey: ['restaurantManagers', restaurantId],
    queryFn: () => fetchManagers(restaurantId),
    ...failOffline,
  });
  const [managerId, setManagerId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resetTarget, setResetTarget] = useState<{ userId: number; id: string } | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const newId = managerId.trim();
  const { status, recheck } = useAvailability(
    newId,
    isManagerId(newId),
    'managerId',
    checkManagerId,
  );
  const ready = status === 'available';

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !ready) return;
    setPending(true);
    setError(null);
    try {
      const added = await addManager(restaurantId, newId);
      setManagerId('');
      onSecret({
        title: '계정을 만들었어요',
        managerId: added.managerId ?? newId,
        temporaryPassword: added.temporaryPassword ?? '',
      });
      managers.refetch();
    } catch (err) {
      setError(getErrorMessage(err, FAILED));
    } finally {
      setPending(false);
    }
  };

  const reset = async () => {
    if (!resetTarget || pending) return;
    setPending(true);
    setResetError(null);
    try {
      const done = await resetManagerPassword(restaurantId, resetTarget.userId);
      setResetTarget(null);
      onSecret({
        title: '비밀번호를 초기화했어요',
        managerId: resetTarget.id,
        temporaryPassword: done.temporaryPassword ?? '',
      });
    } catch (err) {
      setResetError(getErrorMessage(err, FAILED));
    } finally {
      setPending(false);
    }
  };

  return (
    <Section title={managers.data ? `관리자 계정 ${managers.data.length}개` : '관리자 계정'}>
      {managers.isError && !managers.data ? (
        <ErrorNotice onRetry={() => managers.refetch()} />
      ) : !managers.data ? (
        <p role="status" css={rowCss}>
          불러오는 중…
        </p>
      ) : managers.data.length === 0 ? (
        <p css={rowCss}>아직 계정이 없어요. 계정이 있어야 식당에서 로그인할 수 있어요.</p>
      ) : (
        <ul>
          {managers.data.map(({ userId, id }) => (
            <li
              key={userId}
              css={[
                rowCss,
                css`
                  box-sizing: border-box;
                  border-bottom: 1px solid var(--color_02);
                `,
              ]}
            >
              <span
                css={[
                  codeCss,
                  css`
                    font-size: 15px;
                  `,
                ]}
              >
                {id}
              </span>
              <AdminButton
                type="button"
                small
                aria-label={`${id} 비밀번호 초기화`}
                onClick={() => {
                  setResetError(null);
                  if (userId !== undefined) setResetTarget({ userId, id: id ?? '' });
                }}
              >
                비밀번호 초기화
              </AdminButton>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={add}
        css={css`
          margin-top: var(--space_4);
        `}
      >
        <AvailabilityField
          label="계정 추가"
          kind="managerId"
          placeholder="예: obld-admin3"
          status={status}
          error={error}
          onRecheck={recheck}
          value={managerId}
          onChange={(e) => {
            setManagerId(e.target.value);
            setError(null);
          }}
          button={
            <AdminButton
              type="submit"
              dark
              aria-disabled={pending || !ready}
              css={css`
                height: 50px;
              `}
            >
              추가
            </AdminButton>
          }
        />
      </form>
      {resetTarget && (
        <AdminDialog
          title={`${resetTarget.id} 비밀번호를 초기화할까요?`}
          description="지금 비밀번호로는 로그인할 수 없게 되고, 새 임시 비밀번호를 한 번만 보여줘요."
          confirmText="초기화"
          error={resetError}
          pending={pending}
          onCancel={() => setResetTarget(null)}
          onConfirm={reset}
        />
      )}
    </Section>
  );
};

interface RestaurantDetailProps {
  restaurant: AdminRestaurant;
  onSecret: (secret: OneTimeSecret) => void;
  onNotice: (text: string, done?: boolean) => void;
}

/** 식당 관리의 오른쪽 상세. 고른 식당의 일을 한곳에 모은다 */
const RestaurantDetail = ({ restaurant, onSecret, onNotice }: RestaurantDetailProps) => {
  const id = useId();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const { restaurantId, restaurantName, addressCode } = restaurant;
  const isPublic = restaurant.publicYn === 'Y';
  const search = `?restaurantId=${restaurantId}`;

  const togglePublic = async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await changeRestaurantPublic(restaurantId, isPublic ? 'N' : 'Y');
      await queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
      // 머리의 "비공개" 꼬리표도 바로 바뀌게 한다
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
      setAsking(false);
    } catch (err) {
      setError(getErrorMessage(err, FAILED));
    } finally {
      setPending(false);
    }
  };

  const copyAddress = () =>
    navigator.clipboard
      .writeText(userAddress(addressCode))
      .then(() => onNotice('링크 복사 완료됐습니다', true))
      .catch(() => onNotice('링크를 복사하지 못했어요.'));

  return (
    <article aria-labelledby={`${id}-title`} css={detailCss}>
      <h2 id={`${id}-title`} css={detailTitleCss}>
        {restaurantName}
      </h2>
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space_4);
          height: 44px;
          margin-top: var(--space_3);
          font-size: 15px;
          line-height: 21px;
          color: var(--color_06);
          b {
            font-weight: var(--font_weight_bold);
          }
        `}
      >
        <p>
          <b>{isPublic ? '공개 중' : '비공개'}</b>
          {isPublic
            ? ' · 이용자가 검색과 주소로 볼 수 있어요'
            : ' · 이용자가 검색할 수 없고, 주소나 QR로 들어와도 보이지 않아요'}
        </p>
        <AdminButton
          type="button"
          small
          dark={!isPublic}
          onClick={() => {
            setError(null);
            setAsking(true);
          }}
        >
          {isPublic ? '비공개로 바꾸기' : '공개하기'}
        </AdminButton>
      </div>
      <Section title="기본 정보">
        <Row
          label="이용자 접속 링크"
          value={<span css={codeCss}>{shortAddress(addressCode)}</span>}
        >
          <AdminButton type="button" small onClick={copyAddress}>
            <Copy size={16} aria-hidden="true" />
            링크 복사
          </AdminButton>
        </Row>
        <Row label="식당 이름" value={restaurantName}>
          <AdminLinkButton to={`/admin/info${search}`} small>
            이름 바꾸기
          </AdminLinkButton>
        </Row>
      </Section>
      <Community restaurantId={restaurantId} search={search} />
      <Accounts restaurantId={restaurantId} onSecret={onSecret} />
      <Section title="식단">
        <Row
          label="템플릿"
          value={
            restaurant.templateSaved ? `저장됨 · ${restaurant.templateCount}개` : '아직 저장 안 함'
          }
        >
          <AdminLinkButton to={`/admin/template${search}`} small>
            템플릿으로 가기
          </AdminLinkButton>
        </Row>
        <Row label="마지막 등록" value={shortDate(restaurant.lastMenuDate)}>
          <AdminLinkButton to={`/admin${search}`} small>
            메뉴 등록으로 가기
          </AdminLinkButton>
        </Row>
      </Section>
      {asking && (
        <AdminDialog
          title={
            isPublic
              ? `'${restaurantName}'${objectJosa(restaurantName)} 비공개로 바꿀까요?`
              : `'${restaurantName}'${objectJosa(restaurantName)} 공개할까요?`
          }
          description={
            isPublic
              ? '이용자가 검색과 주소로 식단표를 볼 수 없게 돼요.'
              : '이용자가 식당 이름 검색과 주소로 식단표를 볼 수 있게 돼요.'
          }
          confirmText={isPublic ? '비공개로 바꾸기' : '공개하기'}
          error={error}
          pending={pending}
          onCancel={() => setAsking(false)}
          onConfirm={togglePublic}
        />
      )}
    </article>
  );
};

export default RestaurantDetail;
