// 메뉴 등록의 코너 사진: 고르기, 올리기, 다시 올리기, 빼기 (REQ-0012, REQ-0014, REQ-0019)
import { useQuery } from '@tanstack/react-query';
import { SetStateAction, useEffect, useReducer, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { changePending } from '../api/pendingRequests';
import { canResend, fetchCornerPhotos, uploadPhoto } from '../api/photoApi';
import { getLoginMark } from '../api/session';
import type { adminMenu } from '../type/type';
import { getErrorMessage } from '../utils/apiError';
import { InputCorner, InputWeek, patchDetail, PENDING_PHOTO } from '../utils/menuWeek';
import { shrinkPhoto, UNREADABLE_PHOTO } from '../utils/photo';
import { readPhoto, savePhoto } from '../utils/photoStore';
import { dropPhoto } from './useMenuDraft';

interface CornerPlace {
  menuDate: string;
  cornerIndex: number;
}

/** 'pending:…' 값 하나의 상태. settled 는 결과가 나와 칸의 값을 value 로 바꿀 차례다 */
interface PendingEntry {
  status: 'sending' | 'failed' | 'settled';
  /** 전에 있던 사진. 올리지 못하면 이것으로 되돌린다 */
  before: string | null;
  blob?: Blob;
  preview?: string;
  /** false 면 이 기기에 두지 못해 화면을 닫으면 없어진다 */
  stored?: boolean;
  value?: string | null;
  message?: string;
}

interface CornerPhotosOptions {
  restaurantId: number;
  week: InputWeek;
  setWeek: (next: SetStateAction<InputWeek>) => void;
  /** 저장된 식단. 새로고침한 뒤 올리지 못한 사진의 전 사진을 여기서 찾는다 */
  savedDays: adminMenu[];
  notify: (notice: {
    text: string;
    done?: boolean;
    action?: { label: string; run: () => void };
  }) => void;
  closeNotice: () => void;
}

const photoOf = (corner?: InputCorner) => corner?.detail?.menuDetailsImgUrl || null;

const mapPhotos = (
  week: InputWeek,
  change: (url: string | null, menuDate: string, cornerIndex: number) => string | null,
): InputWeek => ({
  ...week,
  days: week.days.map((day) => ({
    ...day,
    corners: day.corners.map((corner, i) => {
      const url = photoOf(corner);
      const next = change(url, day.menuDate, i);
      return next === url
        ? corner
        : { ...corner, ...patchDetail(corner, { menuDetailsImgUrl: next }) };
    }),
  })),
});

/** PC는 올리는 동안 전체 로딩을 띄운다. 휴대폰은 그 사진 칸만 기다린다 */
const withLoading = async (work: () => Promise<void>) => {
  if (!isMobile) changePending(1);
  try {
    await work();
  } finally {
    if (!isMobile) changePending(-1);
  }
};

export const useCornerPhotos = ({
  restaurantId,
  week,
  setWeek,
  savedDays,
  notify,
  closeNotice,
}: CornerPhotosOptions) => {
  const reusable = useQuery({
    queryKey: ['cornerPhotos', restaurantId],
    queryFn: () => fetchCornerPhotos(restaurantId),
    refetchOnWindowFocus: false,
  });
  const [mark] = useState(getLoginMark);
  const entries = useRef(new Map<string, PendingEntry>()).current;
  const [version, redraw] = useReducer((count: number) => count + 1, 0);
  const latestWeek = useRef(week);
  latestWeek.current = week;

  const setEntry = (id: string, entry: PendingEntry) => {
    entries.set(id, entry);
    redraw();
  };

  const cornerAt = ({ menuDate, cornerIndex }: CornerPlace) =>
    latestWeek.current.days.find((day) => day.menuDate === menuDate)?.corners[cornerIndex];

  const putPhoto = ({ menuDate, cornerIndex }: CornerPlace, next: string | null) =>
    setWeek((prev) =>
      mapPhotos(prev, (url, date, i) => (date === menuDate && i === cornerIndex ? next : url)),
    );

  /** 결과를 적어 둔다. 지금 주에 그 칸이 있으면 아래 effect 가 바꾸고, 없으면 그 주를 다시 열 때 바꾼다 */
  const settle = (id: string, value: string | null, message?: string) => {
    const entry = entries.get(id);
    if (entry?.preview) URL.revokeObjectURL(entry.preview);
    setEntry(id, { status: 'settled', before: null, value, message });
  };

  const send = async (id: string, blob: Blob, before: string | null) => {
    // 줄이는 사이 로그아웃했으면 이 기기에 다시 남기지 않는다
    if (getLoginMark() !== mark) return;
    const entry: PendingEntry = {
      status: 'sending',
      before,
      blob,
      preview: entries.get(id)?.preview ?? URL.createObjectURL(blob),
    };
    setEntry(id, entry);
    // 다시 보낼 때도 새로 적어 7일을 다시 센다
    entry.stored = (await savePhoto(id, blob)) !== undefined;
    redraw();
    try {
      settle(id, await uploadPhoto(restaurantId, blob));
    } catch (err) {
      if (isMobile && canResend(err)) setEntry(id, { ...entry, status: 'failed' });
      else settle(id, before, getErrorMessage(err, '사진을 올리지 못했어요. 다시 시도해 주세요.'));
    }
  };

  /** 되살린 주에 남아 있던 못 올린 사진을 저절로 다시 보낸다 */
  const resend = (id: string, corner: InputCorner, name: string) => {
    const detailId = corner.detail?.menuDetailsId ?? null;
    const before =
      savedDays
        .flatMap(({ menuDetailsList }) => menuDetailsList ?? [])
        .find(({ menuDetailsId }) => detailId !== null && menuDetailsId === detailId)
        ?.menuDetailsImgUrl || null;
    setEntry(id, { status: 'sending', before });
    withLoading(async () => {
      const blob = await readPhoto(id);
      if (blob) await send(id, blob, before);
      else settle(id, null, `${name} 사진을 다시 넣어 주세요.`);
    });
  };

  const pending = week.days.flatMap(({ corners }) =>
    corners.flatMap((corner) => {
      const id = photoOf(corner);
      if (!id?.startsWith(PENDING_PHOTO)) return [];
      const meal = week.meals.find((m) => m.id === corner.mealId)?.name.trim();
      const name = [meal, corner.cornerName.trim()].filter(Boolean).join(' ') || '코너';
      return [{ id, corner, name, entry: entries.get(id) }];
    }),
  );

  useEffect(() => {
    const settled = pending.filter(({ entry }) => entry?.status === 'settled');
    if (settled.length > 0) {
      const values = new Map(settled.map(({ id, entry }) => [id, entry?.value ?? null]));
      setWeek((prev) =>
        mapPhotos(prev, (url) => (url && values.has(url) ? (values.get(url) ?? null) : url)),
      );
    }
    settled.forEach(({ id, entry }) => {
      if (entry?.message) notify({ text: entry.message });
      // 바뀐 값이 임시 저장(500ms)에 적힌 뒤에 지운다. 그 전에 화면이 꺼져도 다시 보낼 수 있다
      setTimeout(() => {
        if (getLoginMark() === mark) dropPhoto(id);
      }, 1000);
    });
    pending.forEach(({ id, corner, name }) => {
      if (!entries.has(id)) resend(id, corner, name);
    });
  }, [week, version]);

  // 같은 임시 저장을 이어받은 다른 탭이 사진 파일을 지웠을 수 있다. 이 탭이 아직 쓰면 다시 둔다
  useEffect(() => {
    const onStorage = ({ oldValue, newValue }: StorageEvent) =>
      entries.forEach(({ blob }, id) => {
        if (!blob || !oldValue?.includes(id) || newValue?.includes(id)) return;
        // 다른 탭은 임시 저장을 바꾼 뒤에 파일을 지운다
        setTimeout(() => {
          const used = latestWeek.current.days.some(({ corners }) =>
            corners.some((corner) => photoOf(corner) === id),
          );
          if (used && getLoginMark() === mark) savePhoto(id, blob);
        }, 1000);
      });
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(
    () => () =>
      entries.forEach(({ preview }) => {
        if (preview) URL.revokeObjectURL(preview);
      }),
    [],
  );

  return {
    reusable,
    /** 올리는 중인 사진이 있다 */
    sending: pending.some(({ entry }) => entry?.status !== 'failed'),
    /** 이 기기에 두지 못한 사진이 있다 */
    unstored: pending.some(({ entry }) => entry?.stored === false),
    photos: {
      pick: (place: CornerPlace, file: Blob) =>
        withLoading(async () => {
          const id = `${PENDING_PHOTO}${Date.now()}-${Math.random()}`;
          const before = photoOf(cornerAt(place));
          setEntry(id, { status: 'sending', before });
          putPhoto(place, id);
          const blob = await shrinkPhoto(file);
          if (blob) await send(id, blob, before);
          else settle(id, before, UNREADABLE_PHOTO);
        }),
      remove: (place: CornerPlace) => {
        const corner = cornerAt(place);
        const before = photoOf(corner);
        if (!corner || !before) return;
        const removed = patchDetail(corner, { menuDetailsImgUrl: null });
        setWeek((prev) => ({
          ...prev,
          days: prev.days.map((day) =>
            day.menuDate === place.menuDate
              ? {
                  ...day,
                  corners: day.corners.map((c, i) =>
                    i === place.cornerIndex ? { ...c, ...removed } : c,
                  ),
                }
              : day,
          ),
        }));
        notify({
          text: '사진을 뺐어요',
          done: true,
          action: {
            label: '되돌리기',
            run: () => {
              closeNotice();
              // 그사이 코너를 옮겼으면 옮긴 자리에 넣는다. 같은 코너인지 알 수 없으면 넣지 않는다
              const { menuDate } = place;
              const cornerIndex =
                latestWeek.current.days
                  .find((day) => day.menuDate === menuDate)
                  ?.corners.findIndex(({ detail }) => detail === removed.detail) ?? -1;
              if (cornerIndex >= 0) putPhoto({ menuDate, cornerIndex }, before);
              else if (!photoOf(cornerAt(place))) notify({ text: '사진을 다시 넣어 주세요.' });
            },
          },
        });
      },
      /** 전에 올린 사진을 넣는다 */
      use: putPhoto,
      /** 못 올린 사진을 다시 보낸다 */
      retry: (place: CornerPlace) => {
        const id = photoOf(cornerAt(place));
        const entry = id ? entries.get(id) : undefined;
        if (!id || entry?.status !== 'failed' || !entry.blob) return;
        const { blob, before } = entry;
        withLoading(() => send(id, blob, before));
      },
      /** url 은 보여 줄 그림. 올리는 중이면 사진을 줄이는 동안 null 이다 */
      stateOf: (
        corner: InputCorner,
      ): { state: 'none' | 'ready' | 'sending' | 'failed'; url: string | null } => {
        const url = photoOf(corner);
        if (!url) return { state: 'none', url };
        if (!url.startsWith(PENDING_PHOTO)) return { state: 'ready', url };
        const entry = entries.get(url);
        return {
          state: entry?.status === 'failed' ? 'failed' : 'sending',
          url: entry?.preview ?? null,
        };
      },
    },
  };
};
