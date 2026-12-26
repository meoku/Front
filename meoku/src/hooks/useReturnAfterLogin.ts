import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHasSession } from '../api/session';
import { MyAccount } from '../type/restaurant';
import { takeReturnTo } from '../utils/returnTo';
import { myAccountQuery } from './useMyAccount';

/**
 * 로그인·가입 화면: 로그인한 채로 오면 돌아갈 곳으로 보낸다 (BR-AUTH-0022).
 * busy: 로그인하거나 가입하는 중. 앞 계정으로 묻거나 옮기지 않는다
 */
export const useReturnAfterLogin = (busy: boolean) => {
  const navigate = useNavigate();
  const hasSession = useHasSession();
  const [cameLoggedIn] = useState(hasSession);
  const { data: me, isError } = useQuery({ ...myAccountQuery, enabled: hasSession && !busy });

  const left = useRef(false);
  const leave = (account: MyAccount) => {
    if (left.current) return;
    left.current = true;
    navigate(takeReturnTo(account), { replace: true });
  };
  useEffect(() => {
    if (hasSession && me && !busy) leave(me);
  }, [hasSession, me, busy]);

  return {
    leave,
    /** 확인하는 동안 칸을 보이지 않는다 */
    checking: cameLoggedIn && hasSession && !isError && !busy,
  };
};
