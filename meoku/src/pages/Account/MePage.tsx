// 내 정보 (SCR-AUTH-0010, REQ-0005). 회원만 쓴다
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, useNavigate } from 'react-router-dom';
import { logout, Profile, updateProfile } from '../../api/authApi';
import AdminDialog from '../../components/admin/AdminDialog';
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
import ProfileFields, { useNicknameStatus } from '../../components/auth/ProfileFields';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { useMember } from '../../hooks/useMember';
import { homePathOf, myAccountQuery } from '../../hooks/useMyAccount';
import { MyAccount } from '../../type/restaurant';
import { getFieldError } from '../../utils/apiError';
import { showFlash } from '../../utils/flash';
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

/** 저장되는 값만 비교한다. 동의만 하고 고르지 않으면 저장할 것이 없다 (서버도 동의 시각을 남기지 않는다) */
const picked = (p: Profile) =>
  JSON.stringify([p.nickname, p.restaurant?.addressCode, p.ageRange, p.sex]);

const MeForm = ({ me, onLeave }: { me: MyAccount; onLeave: () => void }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saved = profileOf(me);
  const [value, setValue] = useState(saved);
  const [errors, setErrors] = useState<{ nickname?: string; restaurant?: string }>({});
  const [pending, setPending] = useState(false);
  const [toast, setToast] = useState<'saved' | 'failed' | null>(null);
  const [asking, setAsking] = useState<'logout' | 'withdraw' | null>(null);
  const { status, recheck } = useNicknameStatus(value.nickname, me.nickname);

  const changed = picked(value) !== picked(saved);
  const ready = changed && status === 'available' && !errors.nickname && !errors.restaurant;
  const blocker = useLeaveGuard(changed && !pending);

  // 다른 기기에서 고쳐 내 정보가 바뀌었으면, 여기서 고친 것이 없을 때만 새 값으로 맞춘다
  const lastSaved = useRef(saved);
  useEffect(() => {
    const before = lastSaved.current;
    lastSaved.current = saved;
    setValue((v) => (picked(v) === picked(before) ? saved : v));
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
      const updated = await updateProfile(value);
      // 저장하기 전에 시작된 조회가 늦게 끝나 옛 값으로 되돌리지 않게 한다
      await queryClient.cancelQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.setQueryData(myAccountQuery.queryKey, updated);
      setValue(profileOf(updated));
      setToast('saved');
    } catch (err) {
      const error = getFieldError(err);
      if (error?.field === 'nickname' || error?.field === 'restaurant') {
        setErrors({ [error.field]: error.message });
      } else setToast('failed');
    }
    setPending(false);
  };

  return (
    <AuthLayout>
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
              <small>{[me.id, me.email].filter(Boolean).join(' · ')}</small>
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
        <ProfileFields
          value={value}
          onChange={change}
          nicknameStatus={status}
          onRecheckNickname={recheck}
          errors={{ nickname: errors.nickname, restaurant: errors.restaurant ?? lostNotice }}
        />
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
        onClick={() => (changed ? setAsking('logout') : onLeave())}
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
        onClick={() => setAsking('withdraw')}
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
      {asking === 'logout' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="로그아웃하면 고친 내용이 사라져요."
          confirmText="저장 안 하고 로그아웃"
          onCancel={() => setAsking(null)}
          onConfirm={onLeave}
        />
      )}
      {asking === 'withdraw' && (
        <WithdrawDialog
          needsPassword={me.provider === 'local'}
          onClose={() => setAsking(null)}
          onDone={() => {
            showFlash('탈퇴했어요');
            onLeave();
          }}
        />
      )}
      {blocker.state === 'blocked' && !asking && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="나가면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
      {toast && (
        <Toast key={toast} done={toast === 'saved'} onClose={() => setToast(null)}>
          {toast === 'saved' ? '저장 완료됐습니다' : '저장하지 못했어요. 다시 시도해 주세요.'}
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
    // 먼저 이 화면을 치운다. 그냥 로그아웃하면 확인 창이 막거나 로그인 화면으로 보낸다
    flushSync(() => setLeaving(true));
    navigate(returnPath(), { replace: true });
    logout();
    queryClient.removeQueries({ queryKey: myAccountQuery.queryKey });
  };

  if (leaving) return <Loading />;
  if (status === 'loading') return <Loading />;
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
