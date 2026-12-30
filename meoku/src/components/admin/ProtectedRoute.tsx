import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useReducer } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { clearSession, useHasSession } from '../../api/session';
import { homePathOf, isAdmin, myAccountQuery, useMyAccount } from '../../hooks/useMyAccount';
import { getErrorStatus } from '../../utils/apiError';
import { rememberReturnTo } from '../../utils/returnTo';
import ErrorNotice from '../common/ErrorNotice';
import Loading from '../common/Loading';
import AdminHeader from './AdminHeader';
import AdminNotice from './AdminNotice';

interface ProtectedRouteProps {
  children: React.ReactElement;
  /** 최고 관리자만 들어갈 수 있는 화면 */
  adminOnly?: boolean;
}

// 남은 토큰으로는 계정을 확인할 수 없는 상태: 토큰 만료, 깨진 토큰, 삭제된 계정
const INVALID_LOGIN = [400, 401, 403];

/** 로그인하면 이 관리 화면으로 돌아온다 */
const ForceLogin = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    rememberReturnTo(pathname + search);
    clearSession();
  }, []);
  return <Navigate to="/login" replace />;
};

const AccountCheck = ({ children, adminOnly }: ProtectedRouteProps) => {
  const { data: me, error, fetchStatus, refetch } = useMyAccount();
  const { pathname } = useLocation();

  if (INVALID_LOGIN.includes(getErrorStatus(error) ?? 0)) return <ForceLogin />;
  if (!me) {
    // 누구인지 알기 전에도 머리는 보여 화면이 하얗게 비지 않게 한다
    // 끊긴 채면 조회가 멈춰 로딩만 돈다. 이어지면 저절로 읽는다
    if (!error && fetchStatus !== 'paused') {
      return (
        <>
          <AdminHeader />
          <Loading />
        </>
      );
    }
    return (
      <div
        css={css`
          display: flex;
          justify-content: center;
          padding: var(--space_20) var(--space_5);
        `}
      >
        <ErrorNotice onRetry={() => refetch()} />
      </div>
    );
  }
  if (me.passwordChangeYn === 'Y' && pathname !== '/admin/password') {
    return <Navigate to="/admin/password" replace />;
  }
  if (isAdmin(me)) return children;
  if (!me.restaurant) {
    return (
      <AdminNotice
        message="볼 수 있는 권한이 없어요."
        action={{ label: '식단표로 가기', to: '/' }}
      />
    );
  }
  if (adminOnly) {
    return (
      <AdminNotice
        message="볼 수 있는 권한이 없어요."
        action={{ label: '내 식당으로 가기', to: homePathOf(me) }}
      />
    );
  }
  return children;
};

/** 화면 이동용 확인이다. 실제 권한은 요청마다 서버가 다시 확인한다. */
const ProtectedRoute = (props: ProtectedRouteProps) => {
  const queryClient = useQueryClient();
  const hasSession = useHasSession();
  const [, recheck] = useReducer((count: number) => count + 1, 0);

  // 뒤로 가기로 브라우저가 예전 화면을 되살리면 로그인 상태를 다시 본다
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      recheck();
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [queryClient]);

  return hasSession ? <AccountCheck {...props} /> : <ForceLogin />;
};

export default ProtectedRoute;
