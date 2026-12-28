// 녹음 묶음 하나를 조각(2MB)으로 나눠 받는다(2026-12-28).
// 예전에는 묶음을 통째로 한 번에 받아서, 무선 신호가 잠깐 끊겨 전송이 소리 없이 멎으면 3%·6%에서 끝없이 기다렸다.
// - 조각마다 STALL_MS 동안 한 바이트도 안 오면 끊고 그 조각만 다시 받는다.
// - 받은 조각은 바로 기기에 저장해 두고, 앱을 껐다 켜도 거기서부터 이어 받는다.
// - 서버가 조각 받기(Range)를 모르고 통째로 주면 필요한 부분만 골라 쓴다.

export const PART = 2 * 1024 * 1024;
export const STALL_MS = 12_000;
const TRIES = 6;

/** 조각 보관소(Cache 저장소의 필요한 부분만) */
export type PartStore = Pick<Cache, 'match' | 'put' | 'delete'>;
export interface PartOpts {
  size: number;                       // 묶음 전체 크기(pack.json)
  store: PartStore | null;            // 없으면 메모리로만
  onBytes: (n: number) => void;       // 지금까지 받은 바이트
  stallMs?: number;
  /** 다시 하기 전 쉬는 시간(시험에서 줄인다) */
  pause?: (attempt: number) => Promise<void>;
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const backoff = (attempt: number) => sleep(Math.min(8000, 500 * 2 ** attempt));
/** 조각 이름. '?part='처럼 쓰면 안 된다: 서비스 워커의 ignoreSearch 찾기에 묶음 전체인 것처럼 걸린다 */
export const partKey = (url: string, from: number) => `${url}.part-${from}`;

/** cache: 'reload'는 예전 서비스 워커도 저장된 옛 녹음을 내주지 않게 하는 표시이기도 하다(sw-template.js).
 *  [from, to) 를 받는다. 조용히 멎으면 던진다. 서버가 통째로 주면 그 부분만 잘라 쓴다. */
async function piece(url: string, from: number, to: number, size: number, stallMs: number, on: (n: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined, giveUp: (e: Error) => void = () => {};
  // abort만 믿지 않는다: 멎은 읽기가 풀리지 않아도 이 약속이 먼저 실패해 다음으로 넘어간다
  const stalled = new Promise<never>((_, no) => { giveUp = no; });
  stalled.catch(() => {});
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => { giveUp(new Error('stall')); stop.abort(); }, stallMs); };
  alive();
  try {
    const r = await Promise.race([fetch(url, { cache: 'reload', headers: { Range: `bytes=${from}-${to - 1}` }, signal: stop.signal }), stalled]);
    if (!r.ok || !r.body) throw new Error(`pack ${r.status}`);
    const partial = r.status === 206;
    if (partial) {
      const total = /\/(\d+)$/.exec(r.headers.get('Content-Range') ?? '')?.[1];
      if (total && +total !== size) throw new Error('pack size');   // 서버의 녹음이 이 앱의 것과 다른 버전
    }
    const skip = partial ? 0 : from, out = new Uint8Array(to - from), reader = r.body.getReader();
    let n = 0;   // 응답에서 읽은 바이트
    while (n < skip + out.length) {
      const { done, value } = await Promise.race([reader.read(), stalled]);
      if (done) break;
      alive();
      const a = Math.max(0, skip - n), b = Math.min(value.length, skip + out.length - n);
      if (b > a) out.set(value.subarray(a, b), n + a - skip);
      n += value.length;
      on(Math.max(0, Math.min(out.length, n - skip)));
    }
    if (n < skip + out.length || (partial && n > out.length)) throw new Error('pack size');
    return out;
  } finally {
    clearTimeout(timer);
    stop.abort();
  }
}

/** 묶음 하나를 끝까지 받아 Blob으로 돌려준다. 조각 하나가 TRIES번 실패하면 던진다(받은 조각은 남아 있다). */
export async function fetchPack(url: string, o: PartOpts): Promise<Blob> {
  const { size, store, onBytes, stallMs = STALL_MS, pause = backoff } = o;
  const parts: Blob[] = [];
  let done = 0;
  for (let from = 0; from < size; from += PART) {
    const to = Math.min(size, from + PART), key = partKey(url, from);
    let b: Blob | undefined;
    try { b = await (await store?.match(key))?.blob(); } catch { /* 못 읽으면 새로 받는다 */ }
    if (b?.size !== to - from) {
      let bytes: Uint8Array<ArrayBuffer> | null = null;
      for (let attempt = 0; !bytes; attempt++) {
        try { bytes = await piece(url, from, to, size, stallMs, n => onBytes(done + n)); }
        catch (e) {
          onBytes(done);
          if (attempt + 1 >= TRIES) throw e;
          await pause(attempt);
        }
      }
      b = new Blob([bytes]);
      try {
        await store?.put(key, new Response(b));
        // 저장된 것을 가리키는 Blob으로 바꿔 메모리를 비운다
        const saved = await (await store?.match(key))?.blob();
        if (saved?.size === b.size) b = saved;
      } catch { /* 저장 공간 부족: 이 조각은 메모리로 */ }
    }
    parts.push(b);
    done += to - from;
    onBytes(done);
  }
  return new Blob(parts, { type: 'audio/mpeg' });
}

/** 묶음을 다 저장한 뒤 조각을 지운다 */
export async function dropParts(url: string, size: number, store: PartStore) {
  for (let from = 0; from < size; from += PART) { try { await store.delete(partKey(url, from)); } catch { /* 무시 */ } }
}
