// 공지 고치는 칸의 상태 (SCR-NOTICE-0005, BR-NOTICE-0007·0009). 식당 안내·미리보기가 같이 쓴다
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  AdminNotice,
  createNotice,
  deleteNotice,
  fetchNotices,
  updateNotice,
} from '../api/restaurantApi';
import { focusGuideField } from '../components/admin/guideStyles';
import { overText } from '../components/common/LimitText';
import { getErrorMessage, getErrorStatus } from '../utils/apiError';

export const NOTICE_MAX = { title: 40, content: 1000 };

type Draft = { title: string; content: string };
const EMPTY: Draft = { title: '', content: '' };
const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';
const GONE = '이미 지워진 공지예요. 목록을 새로 받았어요.';
const GONE_KEPT = '이미 지워진 공지예요. 적던 글은 새 공지로 남겨 두었어요.';

export const useNoticeEditor = (restaurantId: number) => {
  const queryClient = useQueryClient();
  const queryKey = ['restaurantNotices', restaurantId];
  const query = useQuery({
    queryKey,
    queryFn: () => fetchNotices(restaurantId),
    // 고치는 동안 다시 조회하지 않고, 화면에 새로 들어올 때는 늘 서버 내용으로 시작한다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });
  const list = query.data ?? [];
  // null: 아직 고르지 않음, 'new': 새 공지
  const [selected, setSelected] = useState<number | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string; done: boolean } | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const notify = (text: string, done = false) => setToast({ id: Date.now(), text, done });
  const latest = useRef(draft);
  latest.current = draft;

  const current =
    typeof selected === 'number' ? list.find((n) => n.noticeId === selected) : undefined;
  const base: Draft = current ? { title: current.title, content: current.content } : EMPTY;
  const changed = draft.title !== base.title || draft.content !== base.content;

  /** 고른 글로 칸을 다시 깐다. 없으면 최신 글, 0개면 새 공지 */
  const select = (target: number | 'new', from: AdminNotice[] = list) => {
    const found = typeof target === 'number' ? from.find((n) => n.noticeId === target) : undefined;
    const next = found ?? (target === 'new' ? undefined : from[0]);
    setSelected(next ? next.noticeId : 'new');
    setDraft(next ? { title: next.title, content: next.content } : EMPTY);
    setTried(false);
    // 다른 공지를 고르면 충돌 알림을 없앤다
    setConflict(null);
  };

  // 처음에는 최신 글이 골라져 있다
  useEffect(() => {
    if (selected === null && query.data) select(query.data[0]?.noticeId ?? 'new', query.data);
  }, [query.data, selected]);

  // 넘은 것은 적는 동안, 안 적은 것은 저장을 눌러 본 뒤에 보인다
  const problems = [
    { field: 'title', name: '제목을', max: NOTICE_MAX.title, value: draft.title.trim() },
    { field: 'content', name: '내용을', max: NOTICE_MAX.content, value: draft.content.trim() },
  ].flatMap(({ field, name, max, value }) => {
    const message = value ? overText(value, max) : `${name} 적어 주세요.`;
    return message ? [{ field, message, missing: !value }] : [];
  });
  const errors = problems.filter((e) => tried || !e.missing);

  // 응답이 올 때의 목록과 고른 글 (닫힌 값을 쓰면 그사이 바뀐 것을 덮는다)
  const latestList = () => queryClient.getQueryData<AdminNotice[]>(queryKey) ?? [];
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const setList = (next: AdminNotice[]) => queryClient.setQueryData(queryKey, next);
  const afterChange = () => queryClient.invalidateQueries({ queryKey: ['publicNotices'] });

  /** 다시 받은 목록에서 고르던 글을 다시 고른다. 없으면 최신 글 */
  const refresh = async (keep?: number | 'new') => {
    const { data = [] } = await query.refetch();
    select(keep ?? data[0]?.noticeId ?? 'new', data);
  };

  const fail = async (err: unknown, keepDraft: boolean) => {
    const status = getErrorStatus(err);
    if (status === 409) {
      setToast(null);
      setConflict(getErrorMessage(err, SAVE_FAILED));
    } else if (status === 404) {
      if (keepDraft) {
        // 적던 글은 잃지 않게 새 공지로 남긴다
        notify(GONE_KEPT);
        await query.refetch();
        setSelected('new');
      } else {
        notify(GONE);
        await refresh();
      }
    } else notify(getErrorMessage(err, SAVE_FAILED));
  };

  type Target = { noticeId: number; version: string } | 'new';
  const inFlight = useRef(false);
  const save = useMutation({
    networkMode: 'always',
    mutationFn: ({ target, body }: { target: Target; body: Draft; sent: string }) =>
      target === 'new'
        ? createNotice(restaurantId, body)
        : updateNotice(restaurantId, target.noticeId, { ...body, version: target.version }),
    // 보낸 대상(번호 또는 새 공지)을 기준으로 처리한다
    onSuccess: (saved, { target, sent }) => {
      const now = latestList();
      setList(
        target === 'new'
          ? [saved, ...now]
          : now.map((n) => (n.noticeId === saved.noticeId ? saved : n)),
      );
      const stillHere =
        target === 'new' ? selectedRef.current === 'new' : selectedRef.current === target.noticeId;
      if (stillHere) {
        setSelected(saved.noticeId);
        // 저장하는 사이 더 적었으면 그 글을 둔다
        if (JSON.stringify(latest.current) === sent) {
          setDraft({ title: saved.title, content: saved.content });
          setTried(false);
        }
      }
      setConflict(null);
      notify('저장 완료됐습니다', true);
      afterChange();
    },
    onError: (err) => fail(err, true),
    onSettled: () => {
      inFlight.current = false;
    },
  });

  /** 저장할 수 없으면 그 칸으로 간다. 무엇이 문제인지는 칸 아래에 보인다. onSaved(true)는 보낸 그대로 저장됐다는 뜻 */
  const submit = (onSaved?: (synced: boolean) => void) => {
    if (inFlight.current || !changed) return;
    setTried(true);
    if (problems.length > 0) {
      focusGuideField(`n-${problems[0].field}`);
      return;
    }
    inFlight.current = true;
    const sent = JSON.stringify(draft);
    const target: Target = current
      ? { noticeId: current.noticeId, version: current.version }
      : 'new';
    save.mutate(
      { target, body: { title: draft.title.trim(), content: draft.content.trim() }, sent },
      { onSuccess: () => onSaved?.(JSON.stringify(latest.current) === sent) },
    );
  };

  const remove = useMutation({
    networkMode: 'always',
    mutationFn: (notice: AdminNotice) =>
      deleteNotice(restaurantId, notice.noticeId, notice.version),
    onSuccess: (_, notice) => {
      const rest = latestList().filter((n) => n.noticeId !== notice.noticeId);
      setList(rest);
      select(rest[0]?.noticeId ?? 'new', rest);
      notify('삭제 완료됐습니다', true);
      afterChange();
    },
    onError: (err) => fail(err, false),
  });

  /** 409 뒤: 적은 내용을 버리고 서버의 지금 목록으로 다시 깐다 */
  const reload = async () => {
    setConflict(null);
    try {
      await refresh(selected ?? 'new');
    } catch (err) {
      notify(getErrorMessage(err, '불러오지 못했어요. 다시 시도해 주세요.'));
    }
  };

  return {
    query,
    list,
    selected,
    current,
    draft,
    setDraft,
    errors,
    changed,
    select,
    submit,
    remove: () => current && !remove.isPending && !save.isPending && remove.mutate(current),
    reset: () => select(selected ?? 'new'),
    reload,
    saving: save.isPending || remove.isPending,
    toast,
    setToast,
    conflict,
  };
};

export type NoticeEditor = ReturnType<typeof useNoticeEditor>;
