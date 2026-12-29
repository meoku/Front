// 메뉴 등록의 코너 사진: 고르기, 올리기, 다시 올리기, 빼기 (REQ-0012, REQ-0014, REQ-0019)
import { useQuery } from '@tanstack/react-query';
import { SetStateAction, useEffect, useReducer, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { changePending } from '../api/pendingRequests';
import { fetchCornerPhotos, isRefused, uploadFailure, uploadPhoto } from '../api/photoApi';
import { getLoginMark } from '../api/session';
import type { adminMenu } from '../type/type';
import { dayLabelOf, InputCorner, InputWeek, patchDetail, PENDING_PHOTO } from '../utils/menuWeek';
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
  /** settled 는 띄울 알림, failed 는 못 올린 까닭 */
  message?: string;
  /** 다시 보내도 또 막힌다 */
  refused?: boolean;
  /** 못 올렸다고 알렸다 */
  told?: boolean;
}

interface CornerPhotosOptions {
  restaurantId: number;
  week: InputWeek;
  setWeek: (next: SetStateAction<InputWeek>) => void;
  /** 저장된 식단. 새로고침한 뒤 올리지 못한 사진의 전 사진을 여기서 찾는다 */
  savedDays: adminMenu[];
  notify: (notice: { text: string }) => void;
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

/** 그 코너의 실패 안내(PhotoFailed)가 가려지지 않고 눈앞에 있다. 알림까지 띄우면 안내의 버튼을 덮는다 */
const isNoticeSeen = (id: string) =>
  [...document.querySelectorAll(`[data-photo-failed="${id}"]`)].some((notice) => {
    const { left, bottom } = notice.getBoundingClientRect();
    return notice.contains(document.elementFromPoint(left + 8, bottom - 8));
  });

export const useCornerPhotos = ({
  restaurantId,
  week,
  setWeek,
  savedDays,
  notify,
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
    entry.stored = (await savePhoto(id, blob, before)) !== undefined;
    redraw();
    try {
      settle(id, await uploadPhoto(restaurantId, blob));
    } catch (err) {
      const message = uploadFailure(err);
      if (isMobile) setEntry(id, { ...entry, status: 'failed', message, refused: isRefused(err) });
      else settle(id, before, `사진을 올리지 못했어요. ${message}`);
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
      const photo = await readPhoto(id);
      if (photo) await send(id, photo.blob, photo.before === undefined ? before : photo.before);
      else settle(id, before, `${name} 사진을 다시 넣어 주세요.`);
    });
  };

  const pending = week.days.flatMap(({ menuDate, corners }) =>
    corners.flatMap((corner) => {
      const id = photoOf(corner);
      if (!id?.startsWith(PENDING_PHOTO)) return [];
      const meal = week.meals.find((m) => m.id === corner.mealId)?.name.trim();
      const name = [meal, corner.cornerName.trim()].filter(Boolean).join(' ') || '코너';
      return [{ id, menuDate, corner, name, entry: entries.get(id) }];
    }),
  );

  // 공휴일로 바꾼 날은 코너가 안 보이고 등록할 때도 빠진다
  const holidays = week.days.filter(({ holiday }) => holiday).map(({ menuDate }) => menuDate);
  const failed = pending.filter(
    ({ entry, menuDate }) => entry?.status === 'failed' && !holidays.includes(menuDate),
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
    pending.forEach(({ id, corner, name, entry }) => {
      if (!entry) resend(id, corner, name);
    });
    const isNew = failed.some(({ id, entry }) => !entry?.told && !isNoticeSeen(id));
    failed.forEach(({ entry }) => {
      if (entry) entry.told = true;
    });
    const unseen = isNew ? failed.filter(({ id }) => !isNoticeSeen(id)) : [];
    if (unseen.length > 0) {
      const [{ menuDate, name }] = unseen;
      const others = unseen.length > 1 ? ` 외 ${unseen.length - 1}곳` : '';
      notify({ text: `${dayLabelOf(menuDate)[0]} ${name}${others} 사진을 올리지 못했어요.` });
    }
  }, [week, version]);

  // 같은 임시 저장을 이어받은 다른 탭이 사진 파일을 지웠을 수 있다. 이 탭이 아직 쓰면 다시 둔다
  useEffect(() => {
    const onStorage = ({ oldValue, newValue }: StorageEvent) =>
      entries.forEach(({ blob, before }, id) => {
        if (!blob || !oldValue?.includes(id) || newValue?.includes(id)) return;
        // 다른 탭은 임시 저장을 바꾼 뒤에 파일을 지운다
        setTimeout(() => {
          const used = latestWeek.current.days.some(({ corners }) =>
            corners.some((corner) => photoOf(corner) === id),
          );
          if (used && getLoginMark() === mark) savePhoto(id, blob, before);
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
      /** 못 올린 사진이 있는 날 */
      failedDates: failed.map(({ menuDate }) => menuDate),
      pick: (place: CornerPlace, file: Blob) =>
        withLoading(async () => {
          const id = `${PENDING_PHOTO}${Date.now()}-${Math.random()}`;
          const old = photoOf(cornerAt(place));
          // 못 올린 사진을 바꾸는 것이면 그 전에 있던 사진으로 되돌린다
          const before = old?.startsWith(PENDING_PHOTO) ? (entries.get(old)?.before ?? null) : old;
          setEntry(id, { status: 'sending', before });
          putPhoto(place, id);
          const blob = await shrinkPhoto(file);
          if (blob) await send(id, blob, before);
          else settle(id, before, UNREADABLE_PHOTO);
        }),
      /** 아직 안 올라간 사진이면 전에 있던 사진으로 돌아간다 */
      remove: (place: CornerPlace) => {
        const entry = entries.get(photoOf(cornerAt(place)) ?? '');
        putPhoto(place, entry && entry.status !== 'settled' ? entry.before : null);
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
      ): {
        state: 'none' | 'ready' | 'sending' | 'failed';
        url: string | null;
        /** 못 올린 까닭 */
        message?: string;
        /** 다시 보내도 또 막힌다 */
        refused?: boolean;
      } => {
        const url = photoOf(corner);
        if (!url) return { state: 'none', url };
        if (!url.startsWith(PENDING_PHOTO)) return { state: 'ready', url };
        const entry = entries.get(url);
        return {
          state: entry?.status === 'failed' ? 'failed' : 'sending',
          url: entry?.preview ?? null,
          message: entry?.message,
          refused: entry?.refused,
        };
      },
    },
  };
};
