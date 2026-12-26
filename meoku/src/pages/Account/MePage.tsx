// 내 정보 (SCR-AUTH-0010, REQ-0005). 회원만 쓴다
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, useNavigate } from 'react-router-dom';
import { logout, Profile, updateProfile } from '../../api/authApi';
import { fetchMyAccount } from '../../api/userApi';
import Toast from '../../components/admin/Toast';
import { bigButtonCss } from '../../components/admin/adminStyles';
import AuthLayout from '../../components/auth/AuthLayout';
import {
  cardCss,
  cardRowCss,
  disabledCss,
  secondaryCss,
  titleCss,
  viewCss,
} from '../../components/auth/authStyles';
import {
  AgeSexFields,
  needsConsent,
  NicknameField,
  RestaurantField,
  useNicknameStatus,
} from '../../components/auth/ProfileFields';
import OptionalConsents from '../../components/auth/OptionalConsents';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import LoadingPage from '../../components/common/LoadingPage';
import { useMember } from '../../hooks/useMember';
import { homePathOf, myAccountQuery } from '../../hooks/useMyAccount';
import { MyAccount } from '../../type/restaurant';
import { getErrorMessage, getFieldError } from '../../utils/apiError';
import { showPopup } from '../../utils/flash';
import { rememberReturnTo, returnPath } from '../../utils/returnTo';
import WithdrawDialog from './WithdrawDialog';

const PROVIDERS = { local: '아이디로 가입', kakao: '카카오로 가입', naver: '네이버로 가입' };

const profileOf = (me: MyAccount): Profile => ({
  nickname: me.nickname,
  restaurant: me.myRestaurant && {
    restaurantName: me.myRestaurant.restaurantName,
    addressCode: me.myRestaurant.addressCode,
  },
  // 동의를 받기 전에 저장된 값은 다시 보내지 않는다 (서버가 거절한다)
  ageRange: me.optionalConsent && me.overseasConsent ? me.ageRange : null,
  sex: me.optionalConsent && me.overseasConsent ? me.sex : null,
  optionalConsent: me.optionalConsent,
  overseasConsent: me.overseasConsent,
});

/** 저장되는 값만 비교한다 */
const picked = (p: Profile) =>
  JSON.stringify([
    p.nickname,
    p.restaurant?.addressCode,
    p.ageRange,
    p.sex,
    p.optionalConsent,
    p.overseasConsent,
  ]);

const MeForm = ({ me, onLeave }: { me: MyAccount; onLeave: () => void }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saved = profileOf(me);
  const [value, setValue] = useState(saved);
  const [errors, setErrors] = useState<{ nickname?: string; restaurant?: string }>({});
  const [pending, setPending] = useState(false);
  const [toast, setToast] = useState<{ done: boolean; text: string } | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const { status, mine: nicknameMine, recheck } = useNicknameStatus(value.nickname, me.nickname);

  const changed = picked(value) !== picked(saved);
  const ready =
    changed &&
    status === 'available' &&
    !errors.nickname &&
    !errors.restaurant &&
    !needsConsent(value);

  // 다른 기기에서 고쳐 내 정보가 바뀌었으면 새 값으로 맞추고, 여기서 고친 칸만 남긴다.
  // 다른 기기에서 푼 동의가 여기서 저장할 때 되살아나지 않게 한다
  const lastSaved = useRef(saved);
  useEffect(() => {
    const before = lastSaved.current;
    lastSaved.current = saved;
    setValue((v) => {
      const mine = Object.entries(v).filter(
        ([key, field]) => JSON.stringify(field) !== JSON.stringify(before[key as keyof Profile]),
      );
      return { ...saved, ...Object.fromEntries(mine) };
    });
  }, [picked(saved)]);

  // 내 식당이 비공개가 되거나 없어졌으면 다시 고르게 한다 (BR-AUTH-0018)
  const mine = me.myRestaurant;
  const lost = !mine || mine.publicYn !== 'Y';
  const lostNotice =
    lost && value.restaurant?.addressCode === mine?.addressCode
      ? '지금은 볼 수 없는 식당이에요. 다시 골라 주세요.'
      : undefined;

  const change = (changes: Partial<Profile>) => {
    setValue((v) => ({ ...v, ...changes }));
    if ('nickname' in changes) setErrors((e) => ({ ...e, nickname: undefined }));
    if ('restaurant' in changes) setErrors((e) => ({ ...e, restaurant: undefined }));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || pending) return;
    setPending(true);
    setToast(null);
    try {
      // 다른 기기에서 푼 동의를 되살리지 않게, 그사이 바뀌었으면 저장하지 않고 새 값을 보인다.
      // shortcut: 확인하고 저장하는 사이(1초 안)에 바뀐 것은 못 막는다. 문제가 되면 서버가 비교한다
      // 오프라인이면 기다리지 않고 바로 알리도록 직접 부른다
      await queryClient.cancelQueries({ queryKey: myAccountQuery.queryKey });
      const latest = await fetchMyAccount();
      queryClient.setQueryData(myAccountQuery.queryKey, latest);
      if (picked(profileOf(latest)) !== picked(saved)) {
        setToast({
          done: false,
          text: '다른 곳에서 내 정보가 바뀌었어요. 확인하고 다시 저장해 주세요.',
        });
        setPending(false);
        return;
      }
      const updated = await updateProfile(value);
      // 저장하기 전에 시작된 조회가 늦게 끝나 옛 값으로 되돌리지 않게 한다
      await queryClient.cancelQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.setQueryData(myAccountQuery.queryKey, updated);
      setValue(profileOf(updated));
      setToast({ done: true, text: '저장 완료됐습니다' });
    } catch (err) {
      const error = getFieldError(err);
      if (error?.field === 'nickname' || error?.field === 'restaurant') {
        setErrors({ [error.field]: error.message });
      } else
        setToast({
          done: false,
          text: error?.message ?? getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'),
        });
    }
    setPending(false);
  };

  return (
    <AuthLayout onLogout={onLeave}>
      {/* 저장하기 전에 다시 읽는 동안에도 칸을 고치지 못하게 한다 */}
      {pending && <Loading />}
      <h1 css={titleCss}>내 정보</h1>
      <div
        css={[
          cardCss,
          css`
            margin: 28px 0 24px;
          `,
        ]}
      >
        <div css={cardRowCss}>
          <p
            css={css`
              min-width: 0;
              overflow-wrap: anywhere;
              color: #000;
              small {
                display: block;
                margin-top: 4px;
                font-size: var(--font_size_14);
                color: var(--color_05);
              }
            `}
          >
            {PROVIDERS[me.provider]}
            {me.provider === 'local' && (
              <>
                <small>{me.id}</small>
                {me.email && <small>{me.email}</small>}
              </>
            )}
          </p>
          {me.provider === 'local' && (
            <button
              type="button"
              onClick={() => navigate('/password', { state: { fromMe: true } })}
              css={viewCss}
            >
              비밀번호 바꾸기
            </button>
          )}
        </div>
      </div>
      <form onSubmit={save} noValidate>
        <div
          css={css`
            display: flex;
            flex-direction: column;
            gap: 12px;
          `}
        >
          <NicknameField
            value={value.nickname}
            onChange={(nickname) => change({ nickname })}
            status={status}
            mine={nicknameMine}
            onRecheck={recheck}
            error={errors.nickname}
          />
          <RestaurantField
            value={value.restaurant}
            onChange={(restaurant) => change({ restaurant })}
            error={errors.restaurant ?? lostNotice}
          />
          <AgeSexFields value={value} onChange={change} />
        </div>
        <div
          role="group"
          aria-label="나이대·성별 동의"
          css={[
            cardCss,
            css`
              margin-top: 20px;
            `,
          ]}
        >
          <OptionalConsents
            optionalConsent={value.optionalConsent}
            overseasConsent={value.overseasConsent}
            onChange={change}
            missing={needsConsent(value)}
            onClearPicked={() => change({ ageRange: null, sex: null })}
            member
          />
        </div>
        <button
          type="submit"
          disabled={!ready && !pending}
          aria-disabled={pending}
          css={[
            bigButtonCss,
            disabledCss,
            css`
              margin-top: 28px;
            `,
          ]}
        >
          저장하기
        </button>
      </form>
      <button
        type="button"
        onClick={onLeave}
        css={[
          secondaryCss,
          css`
            width: 100%;
            margin-top: 32px;
            font-size: var(--font_size_16);
          `,
        ]}
      >
        로그아웃
      </button>
      <button
        type="button"
        onClick={() => setWithdrawing(true)}
        css={css`
          display: block;
          min-height: 44px;
          margin: 12px auto 0;
          padding: 0 12px;
          border: 0;
          background: none;
          font-family: inherit;
          font-size: var(--font_size_14);
          color: var(--color_05);
          cursor: pointer;
        `}
      >
        탈퇴하기
      </button>
      {withdrawing && (
        <WithdrawDialog
          needsPassword={me.provider === 'local'}
          onClose={() => setWithdrawing(false)}
          onDone={() => {
            showPopup({ kind: 'goodbye' });
            onLeave();
          }}
        />
      )}
      {toast && (
        <Toast key={toast.text} done={toast.done} onClose={() => setToast(null)}>
          {toast.text}
        </Toast>
      )}
    </AuthLayout>
  );
};

const ToLogin = () => {
  useEffect(() => rememberReturnTo('/me'), []);
  return <Navigate to="/login" replace />;
};

const MePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { status, me, isError, refetch } = useMember();
  const [leaving, setLeaving] = useState(false);

  const leave = () => {
    // 먼저 이 화면을 치운다. 그냥 로그아웃하면 이 화면이 로그인 화면으로 보낸다
    flushSync(() => setLeaving(true));
    navigate(returnPath(), { replace: true });
    logout();
    queryClient.removeQueries({ queryKey: myAccountQuery.queryKey });
  };

  if (leaving || status === 'loading') return <LoadingPage />;
  if (isError) {
    return (
      <AuthLayout>
        <ErrorNotice onRetry={() => refetch()} />
      </AuthLayout>
    );
  }
  if (status === 'guest' || !me) return <ToLogin />;
  if (status === 'admin') return <Navigate to={homePathOf(me)} replace />;
  return <MeForm me={me} onLeave={leave} />;
};

export default MePage;
