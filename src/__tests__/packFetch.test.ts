// 녹음 묶음 조각 받기: 멎거나 끊겨도 끝까지 받고, 받은 조각은 다시 받지 않는다. 서비스 워커는 옛 녹음을 내주지 않는다.
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchPack, dropParts, PART, partKey, type PartStore } from '../audio/packFetch';

const SIZE = PART * 2 + 1234, URL_ = './audio/pack-x.mp3';
const data = new Uint8Array(SIZE).map((_, i) => (i * 7 + (i >> 9)) & 255);
type Mode = 'ok' | 'silent' | 'cut' | 'whole' | 'other';
const memory = () => {
  const m = new Map<string, ArrayBuffer>();
  const store = {
    match: async (k: string) => (m.has(k) ? new Response(m.get(k)!) : undefined),
    put: async (k: string, r: Response) => { m.set(k, await r.arrayBuffer()); },
    delete: async (k: string) => m.delete(k),
  } as unknown as PartStore;
  return { m, store };
};
/** 부를 때마다 modes를 차례로(다 쓰면 ok) */
const server = (...modes: Mode[]) => {
  const asked: number[] = [];
  vi.stubGlobal('fetch', async (_: string, o: RequestInit) => {
    const [, a, z] = /bytes=(\d+)-(\d+)/.exec((o.headers as Record<string, string>).Range)!, mode = modes.shift() ?? 'ok';
    asked.push(+a);
    const body = mode === 'whole' ? data : data.slice(+a, +z + 1);
    const stream = new ReadableStream<Uint8Array>({ start(c) {
      if (mode === 'silent') { c.enqueue(body.slice(0, 1000)); return; }   // 조금 주고 끝없이 침묵
      if (mode === 'cut') { c.enqueue(body.slice(0, 1000)); c.close(); return; }
      for (let i = 0; i < body.length; i += 60_000) c.enqueue(body.slice(i, i + 60_000));
      c.close();
    } });
    return new Response(stream, mode === 'whole' ? {} : { status: 206, headers: { 'Content-Range': `bytes ${a}-${z}/${mode === 'other' ? SIZE + 5 : SIZE}` } });
  });
  return asked;
};
const get = (store: PartStore | null, onBytes: (n: number) => void = () => {}) => fetchPack(URL_, { size: SIZE, store, onBytes, stallMs: 40, pause: async () => {} });
const same = async (b: Blob) => Buffer.compare(Buffer.from(await b.arrayBuffer()), Buffer.from(data)) === 0;
afterEach(() => { vi.unstubAllGlobals(); });

describe('녹음 묶음 조각 받기', () => {
  it('전송이 소리 없이 멎거나 중간에 끊기면 그 조각만 다시 받아 끝낸다', async () => {
    const asked = server('ok', 'silent', 'cut', 'ok'), seen: number[] = [];
    expect(await same(await get(memory().store, n => seen.push(n)))).toBe(true);
    expect(asked).toEqual([0, PART, PART, PART, PART * 2]);
    expect(seen.at(-1)).toBe(SIZE);
  });
  it('계속 안 되면 끝없이 기다리지 않고 실패하고, 다음에는 받은 조각부터 잇는다', async () => {
    const { m, store } = memory();
    server('ok', ...Array<Mode>(6).fill('silent'));
    await expect(get(store)).rejects.toThrow('stall');
    expect([...m.keys()]).toEqual([partKey(URL_, 0)]);
    const asked = server();
    expect(await same(await get(store))).toBe(true);
    expect(asked).toEqual([PART, PART * 2]);
    await dropParts(URL_, SIZE, store);
    expect(m.size).toBe(0);
  });
  it('서버가 통째로 주거나 저장소가 없어도 받는다', async () => {
    server('whole', 'whole', 'whole');
    expect(await same(await get(null))).toBe(true);
  });
  it('저장 공간이 모자라도 메모리로 받는다', async () => {
    server();
    const full = { ...memory().store, put: async () => { throw new Error('quota'); } } as PartStore;
    expect(await same(await get(full))).toBe(true);
  });
  it('서버의 녹음이 다른 버전이면 섞지 않는다', async () => {
    server(...Array<Mode>(6).fill('other'));
    await expect(get(null)).rejects.toThrow('pack size');
  });
});

describe('서비스 워커', () => {
  it('녹음 묶음 요청에는 끼어들지 않는다(옛 버전 녹음을 내주지 않게)', () => {
    const on: Record<string, (e: unknown) => void> = {};
    const code = readFileSync('scripts/sw-template.js', 'utf8').replace('__FILES__', '[]');
    const never = new Promise(() => {});
    new Function('self', 'caches', 'fetch', code)({ addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, location: { origin: 'https://a.b' } }, { open: () => never, match: () => never }, () => never);
    const asks = (path: string) => { const respondWith = vi.fn(); on.fetch({ request: { method: 'GET', url: `https://a.b/g/${path}`, mode: 'cors', cache: 'default' }, respondWith }); return respondWith.mock.calls.length; };
    expect([asks('audio/pack-words.mp3'), asks('audio/pack.json'), asks('index.html')]).toEqual([0, 1, 1]);
  });
});
