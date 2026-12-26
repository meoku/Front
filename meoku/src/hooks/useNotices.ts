// 이용자 공지 (BR-NOTICE-0007·0008): 조회, 새 글 점, 최근 공지 창·공지사항 창 열기
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { fetchPublicNotices } from '../api/publicApi';
import { readSeen, seenKey, writeSeen } from '../utils/noticeSeen';

/** popup: PC 최근 공지 창. list: 공지사항 창(openId 글을 펼친 채) */
export type NoticeView = { kind: 'popup' } | { kind: 'list'; openId?: number };

export const useNotices = (addressCode: string, enabled = true) => {
  const query = useQuery({
    queryKey: ['publicNotices', addressCode],
    queryFn: () => fetchPublicNotices(addressCode),
    enabled,
    staleTime: 60 * 1000,
  });
  const notices = query.data ?? [];
  const [seen, setSeen] = useState(() => readSeen(addressCode));
  const [view, setView] = useState<NoticeView | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const maxId = Math.max(0, ...notices.map(({ noticeId }) => noticeId));
  const isOpen = view !== null;

  // 창을 열면 본 것으로 친다. 열려 있는 동안 받은 글도 같다
  useEffect(() => {
    if (!isOpen || maxId === 0) return;
    writeSeen(addressCode, maxId);
    // 말풍선으로 열어도 맨 윗줄 나팔의 점이 꺼진다. 브라우저는 다른 탭에만 알려 준다
    window.dispatchEvent(new StorageEvent('storage', { key: seenKey(addressCode) }));
    setSeen((prev) => Math.max(prev, maxId));
  }, [isOpen, maxId, addressCode]);

  // 다른 탭에서 공지를 보면 이 탭의 점도 꺼진다
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === seenKey(addressCode)) setSeen((prev) => Math.max(prev, readSeen(addressCode)));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [addressCode]);

  const open = (next: NoticeView) => {
    if (!isOpen) {
      opener.current = document.activeElement as HTMLElement | null;
    }
    setView(next);
  };

  /** 닫으면 연 버튼으로 초점이 돌아간다. 창 밖을 눌러 닫을 때는 끌어오지 않는다 */
  const close = (restoreFocus = true) => {
    setView(null);
    if (restoreFocus) requestAnimationFrame(() => opener.current?.focus());
  };

  return {
    notices,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    // 처음 온 사람에게 공지가 있으면 켜진다. 고친 글은 번호가 그대로라 켜지지 않는다
    hasUnread: maxId > seen,
    view,
    togglePopup: () => (view?.kind === 'popup' ? close() : open({ kind: 'popup' })),
    openList: (openId?: number) => open({ kind: 'list', openId }),
    close,
  };
};

export type NoticesState = ReturnType<typeof useNotices>;
