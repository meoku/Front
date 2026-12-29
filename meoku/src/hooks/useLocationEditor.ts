// 식당 위치 고치는 칸의 상태 (SCR-WEATHER-0001, REQ-10). 식당 정보에서 쓴다
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  fetchLocation,
  RestaurantLocation,
  saveLocation,
  searchLocations,
} from '../api/restaurantApi';
import { getErrorMessage } from '../utils/apiError';
import { failOffline } from './useCommunity';

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';
/** 입력이 이만큼 멈추면 찾는다 */
const SEARCH_DELAY_MS = 300;

export const useLocationEditor = (restaurantId: number) => {
  const queryClient = useQueryClient();
  const queryKey = ['restaurantLocation', restaurantId];
  const query = useQuery({
    queryKey,
    queryFn: () => fetchLocation(restaurantId),
    networkMode: 'always', // 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보인다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });
  const saved = query.data;
  // undefined: 그대로, 값: 새로 고름
  const [choice, setChoice] = useState<RestaurantLocation | undefined>(undefined);
  // null 이면 정한 동네 이름으로 시작한다
  const [typed, setTyped] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [toast, setToast] = useState<{ id: number; text: string; done: boolean } | null>(null);
  const notify = (text: string, done = false) => setToast({ id: Date.now(), text, done });
  const text = typed ?? saved?.locationName ?? '';

  // 입력이 멈추면 찾는다(한글 마지막 글자가 조합 중이어도). 처음에는 정한 동네를 바로 찾아 골라진 채로 보인다
  const started = useRef(false);
  useEffect(() => {
    if (!started.current && saved) {
      started.current = true;
      setSearchText(text.trim());
      return;
    }
    const timer = setTimeout(() => setSearchText(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, saved]);

  // 검색어마다 따로 저장하므로 늦게 온 옛 결과가 새 결과를 덮지 않는다
  const search = useQuery({
    queryKey: ['locationSearch', restaurantId, searchText],
    queryFn: () => searchLocations(restaurantId, searchText),
    enabled: searchText !== '',
    ...failOffline,
    staleTime: 60 * 1000,
  });

  const picked = choice ?? saved;
  const pickedCode = picked?.locationCode ?? null;
  const changed = choice !== undefined && pickedCode !== (saved?.locationCode ?? null);

  const inFlight = useRef(false);
  const save = useMutation({
    networkMode: 'always',
    mutationFn: (code: string | null) => saveLocation(restaurantId, code),
    onSuccess: (next) => {
      queryClient.setQueryData(queryKey, next);
      setChoice(undefined);
      // 다시 열면 새 동네 이름으로 시작한다
      setTyped(null);
      notify('저장 완료됐습니다', true);
      // 이용자 화면의 날씨도 새로 받는다
      queryClient.invalidateQueries({ queryKey: ['publicWeather'] });
    },
    onError: (err) => notify(getErrorMessage(err, SAVE_FAILED)),
    onSettled: () => {
      inFlight.current = false;
    },
  });

  /** onSaved: 저장되면 부른다 */
  const submit = (onSaved?: () => void) => {
    if (inFlight.current || !changed) return;
    inFlight.current = true;
    save.mutate(pickedCode, { onSuccess: () => onSaved?.() });
  };

  return {
    query,
    saved,
    picked,
    changed,
    text,
    setText: (value: string) => setTyped(value),
    searchText,
    results: search.data ?? [],
    searching: search.isFetching,
    searchFailed: search.isError,
    pick: (location: RestaurantLocation) => setChoice(location),
    reset: () => {
      setChoice(undefined);
      setTyped(null);
    },
    submit,
    saving: save.isPending,
    toast,
    setToast,
    // 공지·메인 게시판과 같은 알림을 쓰려고 둔다 (위치는 version 이 없어 충돌 알림이 없다)
    conflict: null as string | null,
    reload: async () => undefined,
  };
};

export type LocationEditor = ReturnType<typeof useLocationEditor>;
