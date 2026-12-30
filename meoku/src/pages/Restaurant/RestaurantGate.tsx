// `/restaurants/{주소 코드}`: 그 식당의 식단표 (SCR-MENU-0005)와 그 아래 게시판·메뉴 제안
// `/`: 식단표를 그리지 않고 식당 주소나 식당 검색으로 옮긴다 (BR-RESTAURANT-0003)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { createPortal, flushSync } from 'react-dom';
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { profileOf, updateProfile } from '../../api/authApi';
import { PublicRestaurant, RestaurantSearchItem } from '../../api/publicApi';
import {
  isNotFound,
  LAST_RESTAURANT_KEY,
  onlyRestaurantQuery,
  restaurantQuery,
} from '../../api/restaurantQueries';
import { useHasSession } from '../../api/session';
import { fetchMyAccount } from '../../api/userApi';
import RestaurantPicker from '../../components/auth/RestaurantPicker';
import LoginPrompt from '../../components/community/LoginPrompt';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import MascotButton from '../../components/MascotButton';
import LoadingPage from '../../components/common/LoadingPage';
import Toast from '../../components/admin/Toast';
import { homePathOf, isAdmin, myAccountQuery } from '../../hooks/useMyAccount';
import { getErrorMessage, getErrorStatus, getFieldError } from '../../utils/apiError';
import RestaurantSearchPage from './RestaurantSearchPage';

/** 볼 수 없게 된 식당이면 기억을 지운다. 그사이 다른 식당을 기억했으면 그대로 둔다 */
const forgetRestaurant = (addressCode: string) => {
  if (localStorage.getItem(LAST_RESTAURANT_KEY) === addressCode) {
    localStorage.removeItem(LAST_RESTAURANT_KEY);
  }
};

const centered = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space_2);
  padding: var(--space_20) var(--space_4);
  text-align: center;
`;

const LoadFailed = ({ onRetry }: { onRetry: () => void }) => (
  <div css={centered}>
    <ErrorNotice onRetry={onRetry} />
  </div>
);

/** 기본 주소: 휴대폰으로 처음 연 관리자는 관리 화면. 그 밖에는 기억한 식당 → 하나뿐인 공개 식당 → 식당 검색 순서로 옮긴다 */
export const HomeRedirect = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [remembered] = useState(() => localStorage.getItem(LAST_RESTAURANT_KEY));
  const { data, error, isFetching, refetch } = useQuery(
    remembered ? restaurantQuery(remembered) : onlyRestaurantQuery,
  );
  const notFound = isNotFound(error);

  // 로고를 눌러 온 `/`는 key가 새로 생긴다. 관리자도 식단표로 간다
  const firstOpen = useLocation().key === 'default' && isMobile;
  const hasSession = useHasSession();
  const { data: me, isLoading: checking } = useQuery({
    ...myAccountQuery,
    enabled: firstOpen && hasSession,
  });
  const adminHome =
    firstOpen && hasSession && me && (isAdmin(me) || me.restaurant) ? homePathOf(me) : null;

  // 방문 기록을 바꿔치기해서 뒤로 가기를 눌러도 `/`로 돌아와 다시 옮겨지지 않게 한다
  useEffect(() => {
    if (checking) return;
    if (adminHome) {
      navigate(adminHome, { replace: true });
      return;
    }
    if (isFetching) return; // 오래된 조회 결과로 옮기지 않고 지금도 볼 수 있는지 확인한 뒤 옮긴다
    if (notFound) {
      if (remembered) forgetRestaurant(remembered);
      navigate('/restaurants', { replace: true });
    } else if (data) {
      // 식당 화면이 같은 식당을 한 번 더 조회하지 않게 넘겨준다
      if (!remembered) queryClient.setQueryData(restaurantQuery(data.addressCode).queryKey, data);
      navigate(`/restaurants/${data.addressCode}`, { replace: true });
    }
  }, [data, notFound, isFetching, checking, adminHome]);

  // 서버 오류면 기억을 지우지 않고 다시 시도하게 한다
  const failed = error && !data && !notFound && !checking && !adminHome;
  return failed ? <LoadFailed onRetry={() => refetch()} /> : <LoadingPage />;
};

interface NoticeAction {
  label: string;
  onClick: () => void;
}

interface RestaurantContext {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
  /** 화면을 옮겨도 남는 알림. done 이면 주황 체크 */
  notify: (text: string, done?: boolean, action?: NoticeAction) => void;
  /** 내 식당이 없는 회원에게 보던 자리에서 고르게 한다. 지금 보는 식당을 고르면 하려던 일(then)을 이어서 한다 */
  pickRestaurant: (then?: () => void, onCancel?: () => void) => void;
}

/** 아래 화면에서 지금 식당을 꺼내 쓴다 */
export const useRestaurant = () => useOutletContext<RestaurantContext>();

const RestaurantGate = () => {
  const addressCode = useParams().addressCode as string;
  const [notice, setNotice] = useState<{
    id: number;
    text: string;
    done: boolean;
    action?: NoticeAction;
  } | null>(null);
  // 열린 창 밖의 것은 어둡게 가려지고 눌리지 않아, 창이 있으면 알림을 그 안에 그린다
  const [openDialog, setOpenDialog] = useState<Element | null>(null);
  useLayoutEffect(() => {
    const find = () => setOpenDialog([...document.querySelectorAll('dialog[open]')].at(-1) ?? null);
    find();
    // 알린 뒤에 창이 닫혀도 알림은 남는다
    openDialog?.addEventListener('close', find);
    return () => openDialog?.removeEventListener('close', find);
  }, [notice, openDialog]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  // 뒤로 가기로 화면을 떠나면 창도 닫히게 연 화면을 함께 적는다
  const [picking, setPicking] = useState<{
    at: string;
    then?: () => void;
    onCancel?: () => void;
  } | null>(null);
  const [savingPick, setSavingPick] = useState(false);
  /** 고르는 사이 로그인이 풀렸다. 로그인하지 않고 닫으면 onCancel 로 그만둔다 */
  const [expired, setExpired] = useState<{ onCancel?: () => void } | null>(null);
  const savingRef = useRef(false);
  const shownPath = useRef(pathname);
  useEffect(() => {
    shownPath.current = pathname;
    setPicking((prev) => (prev?.at === pathname ? prev : null));
  }, [pathname]);
  const { data, error, refetch } = useQuery(restaurantQuery(addressCode));
  // 공개 식당이 1곳이면 다른 식당을 찾을 일이 없다
  const only = useQuery(onlyRestaurantQuery);
  const notFound = isNotFound(error);

  useEffect(() => {
    if (notFound) forgetRestaurant(addressCode);
    else if (data) localStorage.setItem(LAST_RESTAURANT_KEY, data.addressCode);
  }, [addressCode, data, notFound]);

  if (notFound) return <RestaurantSearchPage notVisible />;
  if (data) {
    const isOnly = only.data?.addressCode === data.addressCode;
    // 식당을 바꾸면 앞 식당의 상태(본 공지, 보던 장)를 버리고 새로 그린다
    const context: RestaurantContext = {
      restaurant: data,
      canSwitch: !isOnly && !only.isPending,
      notify: (text, done = false, action) => setNotice({ id: Date.now(), text, done, action }),
      pickRestaurant: (then, onCancel) => setPicking({ at: pathname, then, onCancel }),
    };
    const { notify } = context;
    const savePicked = async (restaurant: RestaurantSearchItem) => {
      if (savingRef.current) return;
      savingRef.current = true;
      setSavingPick(true);
      // 저장하는 사이에 뒤로 갔으면 그만둔다
      const left = () => shownPath.current !== picking?.at;
      try {
        // 다른 기기에서 바꾼 내 정보를 되돌리지 않게 새로 읽고 식당만 바꾼다
        const profile = profileOf(await fetchMyAccount());
        if (left()) return;
        const updated = await updateProfile({ ...profile, restaurant });
        queryClient.cancelQueries({ queryKey: myAccountQuery.queryKey });
        // 하려던 일이 바뀐 내 식당을 보고 이어지게 먼저 그린다
        flushSync(() => {
          queryClient.setQueryData(myAccountQuery.queryKey, updated);
          setPicking(null);
        });
        if (left()) return;
        if (restaurant.addressCode === data.addressCode) picking?.then?.();
        else
          notify('내 식당을 저장했어요. 글과 좋아요는 내 식당에서 할 수 있어요.', true, {
            label: '내 식당으로',
            onClick: () => navigate(`/restaurants/${restaurant.addressCode}`),
          });
      } catch (err) {
        if (left()) return;
        setPicking(null);
        if (getErrorStatus(err) === 401) {
          setExpired({ onCancel: picking?.onCancel }); // 로그인하면 이어서 하게 하던 화면에 둔다
          return;
        }
        picking?.onCancel?.();
        notify(
          getFieldError(err)?.message ??
            getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'),
        );
      } finally {
        savingRef.current = false;
        setSavingPick(false);
      }
    };
    const toast = notice && (
      <Toast
        key={notice.id}
        done={notice.done}
        hasAction={Boolean(notice.action)}
        onClose={() => setNotice(null)}
      >
        {notice.text}
        {notice.action && (
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              notice.action?.onClick();
            }}
          >
            {notice.action.label}
          </button>
        )}
      </Toast>
    );
    return (
      <>
        <Outlet key={data.addressCode} context={context} />
        <MascotButton key={`mascot-${data.addressCode}`} restaurant={data} />
        {/* 뒤로 가면 보던 자리로, 새로 열면 맨 위로. 브라우저에 맡기면 가끔 맨 위로 간다 */}
        <ScrollRestoration />
        {savingPick && <Loading />}
        {picking?.at === pathname && (
          <RestaurantPicker
            onPick={savePicked}
            onClose={() => {
              if (savingRef.current) return;
              setPicking(null);
              picking.onCancel?.();
            }}
          />
        )}
        {expired && (
          <LoginPrompt
            onClose={() => {
              setExpired(null);
              expired.onCancel?.();
            }}
          />
        )}
        {toast && (openDialog ? createPortal(toast, openDialog) : toast)}
      </>
    );
  }
  return error ? <LoadFailed onRetry={() => refetch()} /> : <LoadingPage />;
};

export default RestaurantGate;
