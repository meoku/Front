// SCR-RESTAURANT-0002 식당 관리 (최고 관리자): 목록, 등록, 임시 비밀번호 한 번 보기, 주소 복사, 공개 전환, 계정
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AdminRestaurant,
  addManager,
  adminRestaurantsQuery,
  changeRestaurantPublic,
  createRestaurant,
  fetchManagers,
  resetManagerPassword,
} from '../../api/adminApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import TemporaryPassword, { OneTimeSecret } from '../../components/admin/TemporaryPassword';
import {
  codeCss,
  errorCss,
  fieldCss,
  hintCss,
  inputCss,
  panelCss,
  userAddress,
} from '../../components/admin/adminStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { getErrorMessage } from '../../utils/apiError';

const FAILED = '저장하지 못했어요. 다시 시도해 주세요.';
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const shortDate = (value: string | number | null) => {
  if (value === null || value === undefined) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : `${date.getMonth() + 1}/${date.getDate()} (${WEEKDAYS[date.getDay()]})`;
};

const tagCss = (on: boolean) => css`
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  font-size: var(--font_size_12);
  font-weight: var(--font_weight_bold);
  white-space: nowrap;
  background: ${on ? 'var(--color_06)' : 'var(--color_02)'};
  color: ${on ? 'var(--background_color_02)' : 'var(--color_05)'};
`;

const smallLinkCss = css`
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02);
  font-size: 13px;
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  white-space: nowrap;
`;

interface CreateFormProps {
  onCreated: (secret: OneTimeSecret) => void;
  onCancel: () => void;
}

const CreateForm = ({ onCreated, onCancel }: CreateFormProps) => {
  const id = useId();
  const [name, setName] = useState('');
  const [managerId, setManagerId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (!name.trim()) return setError('식당 이름을 적어 주세요.');
    if (!/^[a-zA-Z0-9-]{5,20}$/.test(managerId.trim())) {
      return setError('아이디는 5~20자의 영문, 숫자, 하이픈이어야 해요.');
    }
    setPending(true);
    setError(null);
    try {
      const created = await createRestaurant(name.trim(), managerId.trim());
      onCreated({
        title: '등록했어요',
        address: created.addressCode ? userAddress(created.addressCode) : undefined,
        managerId: created.managerId ?? managerId.trim(),
        temporaryPassword: created.temporaryPassword ?? '',
      });
    } catch (err) {
      setError(getErrorMessage(err, FAILED));
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      aria-labelledby={`${id}-title`}
      css={[
        panelCss,
        css`
          display: flex;
          flex-direction: column;
          gap: 18px;
        `,
      ]}
    >
      <h2
        id={`${id}-title`}
        css={css`
          margin: 0;
          font-size: var(--font_size_18);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
        `}
      >
        식당 등록
      </h2>
      <div css={fieldCss}>
        <label htmlFor={`${id}-name`}>식당 이름</label>
        <input
          id={`${id}-name`}
          maxLength={50}
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          css={inputCss()}
        />
        <p css={hintCss}>
          같은 이름의 식당이 있으면 등록되지 않아요. 이름은 나중에 식당 관리자도 바꿀 수
          있어요(주소는 못 바꿔요).
        </p>
      </div>
      <div css={fieldCss}>
        <label>주소</label>
        <p
          css={css`
            display: flex;
            align-items: center;
            min-height: 48px;
            padding: 0 14px;
            border-radius: var(--radius_mobile);
            background: var(--color_02);
            font-size: 15px;
            color: var(--color_05);
          `}
        >
          등록하면 자동으로 만들어져요 (예: {userAddress('k7mx-92qp')})
        </p>
      </div>
      <div css={fieldCss}>
        <label htmlFor={`${id}-manager`}>식당 관리자 아이디</label>
        <input
          id={`${id}-manager`}
          maxLength={20}
          autoComplete="off"
          value={managerId}
          onChange={(e) => setManagerId(e.target.value)}
          css={inputCss()}
        />
        <p css={hintCss}>
          영문·숫자·하이픈 5~20자. 이름·이메일을 아이디로 쓰지 마세요. 식당마다 여러 개 만들 수
          있어요.
        </p>
      </div>
      {error && (
        <p role="alert" css={errorCss}>
          {error}
        </p>
      )}
      <div
        css={css`
          display: flex;
          justify-content: flex-end;
          gap: var(--space_2);
        `}
      >
        <AdminButton type="button" onClick={onCancel}>
          취소
        </AdminButton>
        <AdminButton type="submit" primary aria-disabled={pending}>
          {pending ? '등록 중...' : '등록하고 임시 비밀번호 만들기'}
        </AdminButton>
      </div>
    </form>
  );
};

interface AccountsProps {
  restaurant: AdminRestaurant;
  onSecret: (secret: OneTimeSecret) => void;
  onClose: () => void;
}

const Accounts = ({ restaurant, onSecret, onClose }: AccountsProps) => {
  const id = useId();
  const { restaurantId, restaurantName } = restaurant;
  const managers = useQuery({
    queryKey: ['restaurantManagers', restaurantId],
    queryFn: () => fetchManagers(restaurantId),
  });
  const [newId, setNewId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resetTarget, setResetTarget] = useState<{ userId: number; id: string } | null>(null);

  const run = async (work: () => Promise<OneTimeSecret>) => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      onSecret(await work());
      managers.refetch();
    } catch (err) {
      setError(getErrorMessage(err, FAILED));
    } finally {
      setPending(false);
      setResetTarget(null);
    }
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    const managerId = newId.trim();
    if (!/^[a-zA-Z0-9-]{5,20}$/.test(managerId)) {
      setError('아이디는 5~20자의 영문, 숫자, 하이픈이어야 해요.');
      return;
    }
    run(async () => {
      const added = await addManager(restaurantId, managerId);
      return {
        title: '계정을 만들었어요',
        managerId: added.managerId ?? managerId,
        temporaryPassword: added.temporaryPassword ?? '',
      };
    });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      css={[
        panelCss,
        css`
          display: flex;
          flex-direction: column;
          gap: var(--space_4);
        `,
      ]}
    >
      <h2
        id={`${id}-title`}
        css={css`
          margin: 0;
          font-size: var(--font_size_18);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
        `}
      >
        {restaurantName} 계정
      </h2>
      {managers.isError ? (
        <ErrorNotice onRetry={() => managers.refetch()} />
      ) : !managers.data ? (
        <p role="status" css={hintCss}>
          불러오는 중…
        </p>
      ) : managers.data.length === 0 ? (
        <p css={hintCss}>아직 계정이 없어요.</p>
      ) : (
        <ul
          css={css`
            margin: 0;
            padding: 0;
            list-style: none;
          `}
        >
          {managers.data.map((manager) => (
            <li
              key={manager.userId}
              css={css`
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: var(--space_2) 0;
                border-bottom: 1px solid var(--color_02);
              `}
            >
              <span css={codeCss}>{manager.id}</span>
              <AdminButton
                type="button"
                small
                aria-disabled={pending}
                onClick={() =>
                  manager.userId !== undefined &&
                  setResetTarget({ userId: manager.userId, id: manager.id ?? '' })
                }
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
          display: flex;
          flex-direction: column;
          gap: var(--space_2);
        `}
      >
        <label
          htmlFor={`${id}-new`}
          css={css`
            font-size: 15px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          계정 추가
        </label>
        <div
          css={css`
            display: flex;
            gap: var(--space_2);
          `}
        >
          <input
            id={`${id}-new`}
            maxLength={20}
            autoComplete="off"
            placeholder="식당 관리자 아이디"
            value={newId}
            onChange={(e) => setNewId(e.target.value)}
            css={inputCss()}
          />
          <AdminButton type="submit" primary aria-disabled={pending}>
            추가
          </AdminButton>
        </div>
      </form>
      {error && (
        <p
          role="alert"
          css={[
            errorCss,
            css`
              margin: 0;
            `,
          ]}
        >
          {error}
        </p>
      )}
      <AdminButton
        type="button"
        onClick={onClose}
        css={css`
          align-self: flex-end;
        `}
      >
        닫기
      </AdminButton>
      {resetTarget && (
        <AdminDialog
          title={`${resetTarget.id} 비밀번호를 초기화할까요?`}
          description="지금 비밀번호로는 로그인할 수 없게 되고, 새 임시 비밀번호를 한 번만 보여줘요."
          confirmText="초기화"
          pending={pending}
          onCancel={() => setResetTarget(null)}
          onConfirm={() =>
            run(async () => {
              const reset = await resetManagerPassword(restaurantId, resetTarget.userId);
              return {
                title: '비밀번호를 초기화했어요',
                managerId: resetTarget.id,
                temporaryPassword: reset.temporaryPassword ?? '',
              };
            })
          }
        />
      )}
    </section>
  );
};

type Panel = { kind: 'create' } | { kind: 'accounts'; restaurantId: number } | null;

const RestaurantManagePage = () => {
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useQuery(adminRestaurantsQuery);
  const [panel, setPanel] = useState<Panel>(null);
  // 임시 비밀번호는 이 상태에만 잠깐 있고, 닫으면 지운다
  const [secret, setSecret] = useState<OneTimeSecret | null>(null);
  const [status, setStatus] = useState('');
  const [toggleTarget, setToggleTarget] = useState<AdminRestaurant | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
  const showSecret = (next: OneTimeSecret) => {
    setSecret(next);
    refresh();
  };

  const copyAddress = (restaurant: AdminRestaurant) =>
    navigator.clipboard
      .writeText(userAddress(restaurant.addressCode))
      .then(() => setStatus(`${restaurant.restaurantName} 주소를 복사했어요.`))
      .catch(() => setStatus('주소를 복사하지 못했어요.'));

  const togglePublic = async () => {
    if (!toggleTarget || toggling) return;
    setToggling(true);
    setToggleError(null);
    try {
      await changeRestaurantPublic(
        toggleTarget.restaurantId,
        toggleTarget.publicYn === 'Y' ? 'N' : 'Y',
      );
      setToggleTarget(null);
      await refresh();
    } catch (err) {
      setToggleError(getErrorMessage(err, FAILED));
    } finally {
      setToggling(false);
    }
  };

  const accountsOf =
    panel?.kind === 'accounts'
      ? data?.find(({ restaurantId }) => restaurantId === panel.restaurantId)
      : undefined;

  return (
    <>
      <AdminHeader />
      <main
        css={css`
          width: min(1200px, calc(100% - 40px));
          margin: 0 auto;
          padding: 40px 0 56px;
        `}
      >
        <div
          css={css`
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            gap: var(--space_6);
            margin-bottom: 28px;
          `}
        >
          <div>
            <h1
              css={css`
                margin: 0;
                font-size: 30px;
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
              `}
            >
              식당 관리
            </h1>
            <p
              css={css`
                margin: 8px 0 0;
                font-size: 15px;
                color: var(--color_05);
              `}
            >
              식당을 등록하고 식당 관리자 계정을 만들어요. 새 식당은 비공개로 시작해요.
            </p>
          </div>
          <AdminButton
            type="button"
            primary
            onClick={() => {
              setSecret(null);
              setPanel({ kind: 'create' });
            }}
          >
            + 식당 등록
          </AdminButton>
        </div>
        <p
          role="status"
          css={[
            hintCss,
            css`
              min-height: 18px;
              margin: 0 0 8px;
            `,
          ]}
        >
          {status}
        </p>
        {isError ? (
          <ErrorNotice onRetry={() => refetch()} />
        ) : !data ? (
          <Loading />
        ) : (
          <section
            aria-label="식당 목록"
            css={[
              panelCss,
              css`
                padding: 24px 16px 8px;
                overflow-x: auto;
              `,
            ]}
          >
            <table
              css={css`
                width: 100%;
                border-collapse: collapse;
                font-size: 15px;
                th {
                  padding: 0 12px 12px;
                  border-bottom: var(--border_default);
                  font-size: 13px;
                  font-weight: var(--font_weight_bold);
                  color: var(--color_05);
                  text-align: left;
                  white-space: nowrap;
                }
                td {
                  padding: 16px 12px;
                  border-bottom: 1px solid var(--color_02);
                  vertical-align: middle;
                }
              `}
            >
              <thead>
                <tr>
                  <th>이름</th>
                  <th>주소</th>
                  <th>공개</th>
                  <th>템플릿</th>
                  <th>마지막 등록</th>
                  <th
                    css={css`
                      && {
                        text-align: right;
                      }
                    `}
                  >
                    관리
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.length === 0 && (
                  <tr>
                    <td colSpan={6} css={hintCss}>
                      아직 식당이 없어요. [+ 식당 등록]으로 만들어 주세요.
                    </td>
                  </tr>
                )}
                {data.map((restaurant) => {
                  const isPublic = restaurant.publicYn === 'Y';
                  return (
                    <tr key={restaurant.restaurantId}>
                      <td>
                        <b>{restaurant.restaurantName}</b>
                      </td>
                      <td css={codeCss}>/restaurants/{restaurant.addressCode}</td>
                      <td>
                        <span css={tagCss(isPublic)}>{isPublic ? '공개' : '비공개'}</span>
                      </td>
                      <td
                        css={css`
                          white-space: nowrap;
                          color: ${restaurant.templateSaved ? 'inherit' : 'var(--color_04)'};
                        `}
                      >
                        {restaurant.templateSaved ? '' : '예시 '}
                        {restaurant.templateCount}개
                      </td>
                      <td
                        css={css`
                          white-space: nowrap;
                        `}
                      >
                        {shortDate(restaurant.lastMenuDate)}
                      </td>
                      <td>
                        <div
                          css={css`
                            display: flex;
                            flex-wrap: wrap;
                            justify-content: flex-end;
                            gap: 6px;
                          `}
                        >
                          <Link
                            to={`/admin?restaurantId=${restaurant.restaurantId}`}
                            css={smallLinkCss}
                          >
                            메뉴 등록
                          </Link>
                          <Link
                            to={`/admin/template?restaurantId=${restaurant.restaurantId}`}
                            css={smallLinkCss}
                          >
                            템플릿
                          </Link>
                          <AdminButton type="button" small onClick={() => copyAddress(restaurant)}>
                            주소 복사
                          </AdminButton>
                          <AdminButton
                            type="button"
                            small
                            onClick={() => {
                              setToggleError(null);
                              setToggleTarget(restaurant);
                            }}
                            css={
                              !isPublic &&
                              css`
                                border-color: var(--color_06);
                                background: var(--color_06);
                                color: var(--background_color_02);
                              `
                            }
                          >
                            {isPublic ? '비공개로' : '공개로'}
                          </AdminButton>
                          <AdminButton
                            type="button"
                            small
                            aria-expanded={
                              panel?.kind === 'accounts' &&
                              panel.restaurantId === restaurant.restaurantId
                            }
                            onClick={() => {
                              setSecret(null);
                              setPanel({ kind: 'accounts', restaurantId: restaurant.restaurantId });
                            }}
                          >
                            계정
                          </AdminButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
        <div
          css={css`
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 480px), 1fr));
            gap: 24px;
            margin-top: 28px;
            align-items: start;
          `}
        >
          {panel?.kind === 'create' && !secret && (
            <CreateForm
              onCancel={() => setPanel(null)}
              onCreated={(next) => {
                setPanel(null);
                showSecret(next);
              }}
            />
          )}
          {accountsOf && (
            <Accounts
              key={accountsOf.restaurantId}
              restaurant={accountsOf}
              onSecret={showSecret}
              onClose={() => setPanel(null)}
            />
          )}
          {secret && <TemporaryPassword secret={secret} onClose={() => setSecret(null)} />}
        </div>
      </main>
      {toggleTarget && (
        <AdminDialog
          title={
            toggleTarget.publicYn === 'Y'
              ? `'${toggleTarget.restaurantName}'을 비공개로 바꿀까요?`
              : `'${toggleTarget.restaurantName}'을 공개할까요?`
          }
          description={
            toggleTarget.publicYn === 'Y'
              ? '이용자가 검색과 주소로 식단표를 볼 수 없게 돼요.'
              : '이용자가 식당 이름 검색과 주소로 식단표를 볼 수 있게 돼요.'
          }
          confirmText={toggleTarget.publicYn === 'Y' ? '비공개로' : '공개하기'}
          error={toggleError}
          pending={toggling}
          onCancel={() => setToggleTarget(null)}
          onConfirm={togglePublic}
        />
      )}
    </>
  );
};

export default RestaurantManagePage;
