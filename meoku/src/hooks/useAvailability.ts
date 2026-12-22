import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Available } from '../api/adminApi';

const WAIT_MS = 400;

export type AvailabilityStatus = 'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'failed';

/**
 * 입력을 멈추면 중복을 확인한다 (BR-UX-0003). 'available' 은 지금 적은 값이 확인됐을 때만 나온다.
 * 형식이 틀린 값은 서버에 묻지 않는다.
 */
export const useAvailability = (
  value: string,
  valid: boolean,
  kind: string,
  check: (value: string) => Promise<Available>,
) => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), WAIT_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const waiting = settled !== value;
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['availability', kind, value],
    queryFn: () => check(value),
    enabled: valid && !waiting,
    // 저장 직전의 상태를 알아야 하므로 지난 결과를 다시 쓰지 않는다
    gcTime: 0,
    retry: false,
    networkMode: 'always',
    refetchOnWindowFocus: false,
  });

  let status: AvailabilityStatus;
  if (value === '') status = 'idle';
  else if (!valid) status = waiting ? 'idle' : 'invalid';
  else if (waiting || isFetching) status = 'checking';
  else if (isError) status = 'failed';
  else if (!data) status = 'checking';
  else status = data.available ? 'available' : 'taken';

  return { status, recheck: refetch };
};

/** 식당 관리자 아이디 형식 (BR-AUTH-0006). 서버도 같은 규칙으로 다시 검사한다 */
export const isManagerId = (id: string) => /^[a-zA-Z0-9-]{5,20}$/.test(id);
