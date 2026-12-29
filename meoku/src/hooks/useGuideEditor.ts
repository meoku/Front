// 식당 안내·미리보기가 같이 쓰는 메인 게시판·원산지 편집 상태 (REQ-12)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { fetchGuide, RestaurantGuide, saveGuide } from '../api/restaurantApi';
import { focusGuideField } from '../components/admin/guideStyles';
import { getErrorMessage, getErrorStatus } from '../utils/apiError';
import {
  checkOrigin,
  checkSheets,
  cleanOrigin,
  cleanSheets,
  mondayOf,
  originDraft,
  sheetsForWeek,
} from '../utils/briefing';

export type GuidePart = 'briefing' | 'origin';

export const guideQuery = (restaurantId: number) => ({
  queryKey: ['restaurantGuide', restaurantId],
  queryFn: () => fetchGuide(restaurantId),
  // 고치는 동안 다시 조회하지 않고, 화면에 새로 들어올 때는 늘 서버 내용으로 시작한다
  networkMode: 'always' as const, // 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보인다
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  gcTime: 0,
});

export const useGuideQuery = (restaurantId: number | undefined) =>
  useQuery({ ...guideQuery(restaurantId as number), enabled: restaurantId !== undefined });

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

/** 서버 응답에서 한쪽(게시판 또는 원산지)만 가져온다 */
const takePart = (
  prev: RestaurantGuide,
  next: RestaurantGuide,
  part: GuidePart,
): RestaurantGuide =>
  part === 'briefing'
    ? { ...prev, briefing: next.briefing, version: next.version }
    : {
        ...prev,
        origin: next.origin,
        originUpdatedDate: next.originUpdatedDate,
        originVersion: next.originVersion,
      };

export const useGuideEditor = (restaurantId: number, initial: RestaurantGuide) => {
  const queryClient = useQueryClient();
  // 화면을 연 주의 월요일. 연 뒤 자정이 지나 주가 바뀌어도 이 주 기준으로 보이고 저장한다
  const [monday] = useState(() => mondayOf(new Date()));
  const [saved, setSaved] = useState(initial);
  const baseSheets = sheetsForWeek(saved.briefing, monday);
  const baseOrigin = originDraft(saved.origin);
  const [sheets, setSheets] = useState(baseSheets);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [origin, setOrigin] = useState(baseOrigin);
  // 저장을 눌러 본 뒤부터 아직 안 적은 칸도 표시한다
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string; done: boolean } | null>(null);
  // 다른 사람이 먼저 고쳤을 때의 알림. [새로 불러오기]를 누를 때까지 남는다 (메뉴 등록과 같다)
  const [conflict, setConflict] = useState<string | null>(null);
  // 충돌한 쪽. [새로 불러오기]는 그쪽만 다시 깔고 다른 쪽에 적던 글은 둔다 (audit 30)
  const [conflictPart, setConflictPart] = useState<GuidePart | null>(null);
  const notify = (text: string, done = false) => setToast({ id: Date.now(), text, done });
  // 저장 응답이 올 때 지금 적힌 값과 비교한다
  const latest = useRef({ sheets, origin });
  latest.current = { sheets, origin };

  const changed = {
    briefing: JSON.stringify(sheets) !== JSON.stringify(baseSheets),
    // 정리한 값끼리 본다. 빈 품목을 빼거나 원산지 없는 품목 이름만 바꾼 것은 바뀐 것이 아니다
    origin: JSON.stringify(cleanOrigin(origin)) !== JSON.stringify(cleanOrigin(baseOrigin)),
  };
  const sheetErrors = checkSheets(sheets).filter((e) => tried || !e.missing);
  const originErrors = checkOrigin(origin);

  /** keepIndex: 저장 뒤에는 보던 장을 그대로 둔다(장이 줄었으면 마지막 장) */
  const reset = (part: GuidePart, from = saved, keepIndex = false) => {
    if (part === 'briefing') {
      const next = sheetsForWeek(from.briefing, monday);
      setSheets(next);
      setSheetIndex((index) => (keepIndex ? Math.max(0, Math.min(index, next.length - 1)) : 0));
    } else setOrigin(originDraft(from.origin));
    setTried(false);
  };

  // 같은 순간 여러 번 눌러도 한 번만 보낸다
  const inFlight = useRef(false);
  const save = useMutation({
    networkMode: 'always',
    mutationFn: ({
      body,
    }: {
      part: GuidePart;
      sent: string;
      body: Parameters<typeof saveGuide>[1];
    }) => saveGuide(restaurantId, body),
    onSuccess: (next, { part, sent }) => {
      // 저장한 쪽만 받아 둔다. 다른 쪽은 고치던 기준(version)과 적던 글을 그대로 둔다
      setSaved((prev) => takePart(prev, next, part));
      // 저장하는 사이 더 적었으면 그 글을 두고 "바뀐 것 있음"으로 남긴다. version 은 새것을 쓴다
      // 원산지는 적던 목록(빈 품목 포함)을 그대로 두어 이어서 적게 한다. 정리한 값이 같아 [저장하기]는 꺼진다
      if (JSON.stringify(latest.current[part === 'briefing' ? 'sheets' : 'origin']) === sent) {
        if (part === 'briefing') reset(part, next, true);
        else setTried(false);
      }
      notify('저장 완료됐습니다', true);
      queryClient.setQueryData(guideQuery(restaurantId).queryKey, next);
      // 이용자 화면도 새로 받는다
      queryClient.invalidateQueries({ queryKey: ['publicRestaurant'] });
    },
    // 적던 글은 그대로 두고 서버 문장을 보여 준다
    onError: (err, { part }) => {
      if (getErrorStatus(err) === 409) {
        // 앞의 잠깐 알림에 가리지 않게 바로 보인다
        setToast(null);
        setConflictPart(part);
        setConflict(getErrorMessage(err, SAVE_FAILED));
      } else notify(getErrorMessage(err, SAVE_FAILED));
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });

  /** 저장할 수 없으면 그 칸으로 간다. 무엇이 문제인지는 칸 아래에 보인다. onSaved(true)는 보낸 그대로 저장돼 고칠 것이 남지 않았다는 뜻 */
  const submit = (part: GuidePart, onSaved?: (synced: boolean) => void) => {
    if (inFlight.current || !changed[part]) return;
    setTried(true);
    if (part === 'briefing') {
      const [first] = checkSheets(sheets);
      if (first) {
        setSheetIndex(first.sheet);
        focusGuideField(`b-${first.sheet}-${first.field}`);
        return;
      }
    } else {
      const [first] = checkOrigin(origin);
      if (first) {
        focusGuideField(`o-${first.row}${first.field === 'origin' ? '-origin' : ''}`);
        return;
      }
    }
    inFlight.current = true;
    const sent = JSON.stringify(part === 'briefing' ? sheets : origin);
    save.mutate(
      {
        part,
        sent,
        // 고치는 쪽의 version 만 보낸다
        body:
          part === 'briefing'
            ? { version: saved.version, briefing: cleanSheets(sheets) }
            : { originVersion: saved.originVersion, origin: cleanOrigin(origin) },
      },
      {
        onSuccess: () =>
          onSaved?.(
            JSON.stringify(latest.current[part === 'briefing' ? 'sheets' : 'origin']) === sent,
          ),
      },
    );
  };

  /** 409 뒤: 충돌한 쪽만 적은 내용을 버리고 서버의 지금 내용으로 다시 깐다 */
  const reload = async () => {
    try {
      const next = await fetchGuide(restaurantId);
      const parts: GuidePart[] = conflictPart ? [conflictPart] : ['briefing', 'origin'];
      const merged = parts.reduce((prev, part) => takePart(prev, next, part), saved);
      setSaved(merged);
      parts.forEach((part) => reset(part, merged));
      setConflict(null);
      setConflictPart(null);
      queryClient.setQueryData(guideQuery(restaurantId).queryKey, next);
    } catch (err) {
      notify(getErrorMessage(err, '불러오지 못했어요. 다시 시도해 주세요.'));
    }
  };

  return {
    monday,
    saved,
    sheets,
    setSheets,
    sheetIndex,
    setSheetIndex,
    origin,
    setOrigin,
    sheetErrors,
    originErrors,
    changed,
    reset,
    submit,
    reload,
    saving: save.isPending,
    toast,
    setToast,
    conflict,
  };
};

export type GuideEditor = ReturnType<typeof useGuideEditor>;
