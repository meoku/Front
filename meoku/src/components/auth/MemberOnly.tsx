// 회원만 보는 화면의 문 (내 정보, 내가 좋아요한 메뉴). 비로그인은 로그인하고 돌아오고, 관리자는 관리 화면으로 간다
import { useQueryClient } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../../api/authApi';
import { useMember } from '../../hooks/useMember';
import { homePathOf, myAccountQuery } from '../../hooks/useMyAccount';
import { MyAccount } from '../../type/restaurant';
import { rememberReturnTo, returnPath } from '../../utils/returnTo';
import ErrorNotice from '../common/ErrorNotice';
import LoadingPage from '../common/LoadingPage';
import AuthLayout from './AuthLayout';

const ToLogin = () => {
  // 효과가 돌 때는 이미 로그인 화면의 주소라 그릴 때 적어 둔다
  const { pathname } = useLocation();
  const [from] = useState(pathname);
  useEffect(() => rememberReturnTo(from), [from]);
  return <Navigate to="/login" replace />;
};

const MemberOnly = ({
  children,
}: {
  children: (me: MyAccount, onLeave: () => void) => ReactNode;
}) => {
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
  return <>{children(me, leave)}</>;
};

export default MemberOnly;
