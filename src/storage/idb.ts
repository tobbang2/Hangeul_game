// 아주 작은 IndexedDB 도우미(외부 라이브러리 없음).
// 저장소: kv(설정·기록), artworks(색칠 작품). 버전을 올릴 때는 upgrade에 단계를 추가한다.
const DB_NAME = 'hangul-play';
const DB_VERSION = 1;

export interface ArtworkRec {
  id: string;
  wordId: string;
  text: string;
  createdAt: number;
  image: Blob;      // 큰 그림(JPEG)
  thumb: Blob;      // 작은 그림(JPEG)
  strokes: unknown; // 붓질 기록(다시 열어 이어 칠하기용)
  w: number; h: number;
  canvas?: { W: number; H: number; ver: number };   // 칠할 때의 도화지 크기·글자 배치 버전(이어 칠하기용)
}

let dbp: Promise<IDBDatabase> | null = null;

export function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    if (!('indexedDB' in window)) { rej(new Error('no indexedDB')); return; }
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      if (!d.objectStoreNames.contains('artworks')) d.createObjectStore('artworks', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}

const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (store: string, mode: IDBTransactionMode) => (await db()).transaction(store, mode).objectStore(store);

export const kvGet = async <T>(key: string) => req<T | undefined>((await tx('kv', 'readonly')).get(key) as IDBRequest<T | undefined>);
export const kvSet = async (key: string, v: unknown) => { await req((await tx('kv', 'readwrite')).put(v, key)); };

export const artPut = async (a: ArtworkRec) => { await req((await tx('artworks', 'readwrite')).put(a)); };
export const artGet = async (id: string) => req<ArtworkRec | undefined>((await tx('artworks', 'readonly')).get(id) as IDBRequest<ArtworkRec | undefined>);
export const artDel = async (id: string) => { await req((await tx('artworks', 'readwrite')).delete(id)); };
export const artAll = async () => (await req<ArtworkRec[]>((await tx('artworks', 'readonly')).getAll() as IDBRequest<ArtworkRec[]>)).sort((a, b) => b.createdAt - a.createdAt);
export const artClear = async () => { await req((await tx('artworks', 'readwrite')).clear()); };

/** 브라우저가 공간이 부족할 때 지우지 않도록 요청(홈 화면 앱에서 효과적) */
export async function persist(): Promise<boolean> {
  try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; }
}
export async function storageInfo() {
  try {
    const e = await navigator.storage?.estimate?.();
    return { persisted: (await navigator.storage?.persisted?.()) ?? false, usage: e?.usage ?? 0, quota: e?.quota ?? 0 };
  } catch { return { persisted: false, usage: 0, quota: 0 }; }
}
