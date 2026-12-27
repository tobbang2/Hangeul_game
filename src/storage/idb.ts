// 아주 작은 IndexedDB 도우미(외부 라이브러리 없음).
// 저장소: kv(설정·기록), artworks(색칠 작품). 버전을 올릴 때는 upgrade에 단계를 추가한다.
import { isFull } from './health';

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
/** iOS는 가끔 열기 요청에 아무 대답도 하지 않는다: 이만큼 기다리고 실패로 본다 */
const OPEN_WAIT_MS = 2500;

export function db(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  const p = new Promise<IDBDatabase>((res, rej) => {
    if (!('indexedDB' in globalThis)) { rej(new Error('no indexedDB')); return; }
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    let late = false;
    const t = setTimeout(() => { late = true; rej(new Error('indexedDB open timeout')); }, OPEN_WAIT_MS);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      if (!d.objectStoreNames.contains('artworks')) d.createObjectStore('artworks', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    };
    r.onsuccess = () => {
      clearTimeout(t);
      const d = r.result;
      if (late) { d.close(); return; }
      // 연결이 끊기면(iOS: 백그라운드·메모리 부족) 버리고, 다음에 쓸 때 새로 연다
      d.onclose = () => { if (dbp === p) dbp = null; };
      d.onversionchange = () => { d.close(); if (dbp === p) dbp = null; };
      res(d);
    };
    r.onerror = () => { clearTimeout(t); rej(r.error); };
  });
  dbp = p;
  p.catch(() => { if (dbp === p) dbp = null; });
  return p;
}

const once = <T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((res, rej) => {
  const t = d.transaction(store, mode), r = fn(t.objectStore(store));
  t.oncomplete = () => res(r.result);   // 요청이 아니라 거래가 끝나야 정말 저장된 것
  t.onabort = t.onerror = () => rej(t.error ?? r.error ?? new Error('indexedDB'));
});
/** 한 번 실패하면 연결을 새로 열어 한 번 더(끊긴 연결을 계속 쓰지 않게). 저장 공간이 없을 때는 다시 해도 같으므로 바로 알린다. */
async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  for (let again = false; ; again = true) {
    const p = db();
    try { return await once(await p, store, mode, fn); } catch (e) {
      if (dbp === p) dbp = null;
      p.then(d => d.close(), () => {});
      if (again || isFull(e)) throw e;
    }
  }
}

export const kvGet = <T>(key: string) => run<T | undefined>('kv', 'readonly', s => s.get(key));
export const kvSet = async (key: string, v: unknown) => { await run('kv', 'readwrite', s => s.put(v, key)); };

export const artPut = async (a: ArtworkRec) => { await run('artworks', 'readwrite', s => s.put(a)); };
export const artGet = (id: string) => run<ArtworkRec | undefined>('artworks', 'readonly', s => s.get(id));
export const artDel = async (id: string) => { await run('artworks', 'readwrite', s => s.delete(id)); };
export const artAll = async () => (await run<ArtworkRec[]>('artworks', 'readonly', s => s.getAll())).sort((a, b) => b.createdAt - a.createdAt);
export const artClear = async () => { await run('artworks', 'readwrite', s => s.clear()); };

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
