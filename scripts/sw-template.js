/* 연아의 한글 놀이집 서비스 워커(5차). 빌드 때 scripts/vite-pwa.ts가 아래 VERSION·FILES 자리를 채운다.
 * - 설치: 앱 파일·글꼴을 기기에 저장. 녹음 묶음(약 120MB)은 앱이 시작 화면에서 진행 상황을 보여 주며
 *   'hangul-voice-<녹음 버전>' 캐시에 따로 받는다(5.1차). 그 캐시는 여기서 지우지 않는다.
 * - 새 버전: 뒤에서 내려받아 "대기"만 한다. 놀이 중에는 절대 바꾸지 않고,
 *   앱이 시작 화면에 있을 때 또는 보호자 화면의 "지금 적용"에서 SKIP_WAITING을 보내야 바뀐다.
 * - 놀이 데이터(IndexedDB)는 건드리지 않는다. 캐시는 앱 파일만 담는다.
 */
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = `hangul-play-${VERSION}`;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 하나씩 받아 두면 큰 음성 묶음 하나가 늦어도 나머지는 저장된다. 실패하면 설치를 다시 시도하게 던진다.
    for (const f of FILES) {
      if (await c.match(f, { ignoreVary: true })) continue;
      const r = await fetch(new Request(f, { cache: 'reload' }));
      if (!r.ok) throw new Error(`precache ${f} ${r.status}`);
      await c.put(f, r);
    }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('hangul-play-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'STATUS' && e.ports[0]) {
    caches.open(CACHE).then(async c => {
      let cached = 0;
      for (const f of FILES) if (await c.match(f, { ignoreVary: true })) cached++;
      e.ports[0].postMessage({ version: VERSION, total: FILES.length, cached });
    });
  }
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 녹음 '다시 받기'(앱이 cache: 'reload'로 부름): 저장된 것을 주지 않고 꼭 인터넷에서(6차)
  if (req.cache === 'reload' && /\/audio\/pack-[^/]*\.mp3$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => new Response('', { status: 504 })));
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (req.mode === 'navigate') return (await c.match('./index.html', { ignoreVary: true })) || (await c.match('./', { ignoreVary: true })) || fetch(req);
    // ignoreVary: 서버가 'Vary: Origin'을 붙이면 모듈 스크립트(요청에 Origin 있음)가 저장한 것과 안 맞아 오프라인에서 못 찾는다(5차 시험에서 확인)
    const hit = await c.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    // 녹음 묶음 등 앱이 따로 저장한 파일(다른 캐시)
    const other = await caches.match(req, { ignoreSearch: true, ignoreVary: true });
    if (other) return other;
    try { return await fetch(req); } catch { return new Response('', { status: 504 }); }
  })());
});
