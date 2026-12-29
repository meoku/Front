// 아직 못 올린 사진을 이 기기에 둔다. 저장이 막힌 브라우저에서는 오류 없이 빈손으로 끝난다
const STORE = 'pending';

interface PendingPhoto {
  /** 코너의 사진 칸에 든 'pending:…' 값 */
  id: string;
  blob: Blob;
  /** 이 사진을 넣기 전에 그 칸에 있던 것 */
  before?: string | null;
  savedAt: number;
}

/** 쓸 때마다 열고 닫는다. 열어 두면 로그아웃할 때 통째로 지우지 못한다 (menuDraft.ts) */
const run = <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T | undefined>((resolve) => {
    try {
      const opening = indexedDB.open('meoku-photo', 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: 'id' });
      opening.onerror = () => resolve(undefined);
      opening.onsuccess = () => {
        const db = opening.result;
        const end = (result?: T) => {
          db.close();
          resolve(result);
        };
        try {
          const transaction = db.transaction(STORE, mode);
          const request = work(transaction.objectStore(STORE));
          transaction.oncomplete = () => end(request.result);
          transaction.onabort = () => end();
        } catch {
          end();
        }
      };
    } catch {
      resolve(undefined);
    }
  });

export const savePhoto = (id: string, blob: Blob, before: string | null) => {
  const photo: PendingPhoto = { id, blob, before, savedAt: Date.now() };
  return run('readwrite', (store) => store.put(photo));
};

/** 없거나 저장이 막혔으면 undefined */
export const readPhoto = (id: string) =>
  run<PendingPhoto | undefined>('readonly', (store) => store.get(id));

export const removePhoto = (id: string) => run('readwrite', (store) => store.delete(id));

/** 임시 저장과 같은 7일이 지난 사진을 지운다. 어느 임시 저장에도 남지 않은 사진이 여기서 치워진다 */
export const removeOldPhotos = () =>
  run('readwrite', (store) => {
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (cursor.value.savedAt < Date.now() - 7 * 24 * 60 * 60 * 1000) cursor.delete();
      cursor.continue();
    };
    return request;
  });
