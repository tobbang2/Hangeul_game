"""오래 놀기 시험(안정화): 모든 방을 여러 바퀴 돌며 아무 데나 두드리고, 집으로 나왔을 때 조용한지·메모리가 쌓이지 않는지·오류가 없는지 본다.
쓰는 법: npm run build && npx vite preview --port 4173 & python3 tests/browser/soak_test.py [바퀴 수=12]"""
import asyncio, random, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:4173/'
ROUNDS = int(sys.argv[1]) if len(sys.argv) > 1 else 12
fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

ROOMS = [('puzzle-word', '.r-puzzle', '.r-word'), ('puzzle-sentence', '.r-puzzle', '.r-sentence'),
         ('match', '.r-match', None), ('chain', '.r-chain', None), ('trace', '.r-color', None), ('color', '.r-color', None), ('gallery', '.gallery-btn', None)]

async def poke(pg, rnd, n=14):
    """아이처럼: 화면 아무 데나 누르고 조금 끌기"""
    for _ in range(n):
        x, y = rnd.randint(80, 1280), rnd.randint(150, 960)
        await pg.mouse.move(x, y); await pg.mouse.down()
        if rnd.random() < 0.5: await pg.mouse.move(x + rnd.randint(-200, 200), y + rnd.randint(-200, 200), steps=4)
        await pg.mouse.up(); await pg.wait_for_timeout(rnd.randint(60, 400))

async def heap(pg, cdp):
    await cdp.send('HeapProfiler.collectGarbage'); await pg.wait_for_timeout(300)
    return (await cdp.send('Runtime.getHeapUsage'))['usedSize'] / 1e6

async def main():
    rnd = random.Random(7)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1366, 'height': 1024})
        cdp = await pg.context.new_cdp_session(pg)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.locator('.start-btn').click(force=True); await pg.wait_for_timeout(1000)
        base = None; heaps = []
        loud = []
        for r in range(ROUNDS):
            for name, door, sub in ROOMS:
                if name in ('trace', 'color'):
                    await pg.evaluate(f"localStorage.setItem('hangul-draw-mode', '{name}')")
                await pg.locator(door).click(force=True); await pg.wait_for_timeout(700)
                if sub: await pg.locator(sub).click(force=True); await pg.wait_for_timeout(900)
                await poke(pg, rnd)
                # 집으로(보상 화면이 떠 있으면 보상의 집 버튼)
                if await pg.locator('.reward .rw-home').count(): await pg.locator('.rw-home').click(force=True)
                else: await pg.locator('.home-btn').first.click(force=True)
                await pg.wait_for_timeout(500)
                if not await pg.locator('.r-puzzle').count():
                    check(False, f'{r + 1}바퀴 {name}: 집으로 못 나옴'); await pg.goto(URL); await pg.wait_for_timeout(1200)
                    await pg.locator('.start-btn').click(force=True); await pg.wait_for_timeout(800); continue
                n0 = await pg.evaluate('window.__voice.log.length')
                await pg.wait_for_timeout(3500)
                extra = await pg.evaluate(f'window.__voice.log.slice({n0}).map(e => e.text)')
                if extra: loud.append((r + 1, name, extra))
            h = await heap(pg, cdp); heaps.append(h)
            if base is None: base = h
            print(f'  {r + 1}바퀴 메모리 {h:.1f}MB', flush=True)
        check(not loud, f'집으로 나온 뒤 조용함(놀이 소리가 이어지지 않음): {loud[:3]}')
        grow = heaps[-1] - heaps[min(1, len(heaps) - 1)]
        check(grow < 15, f'메모리가 쌓이지 않음: 2바퀴 {heaps[min(1, len(heaps) - 1)]:.1f}MB → 마지막 {heaps[-1]:.1f}MB')
        log = await pg.evaluate("localStorage.getItem('hangul-error-log')")
        check(not log, f'놀이가 멈춘 기록 없음: {log}')
        check(not errs, f'페이지 오류 없음: {errs[:3]}')
        await b.close()
    print('모두 통과' if not fails else f'실패 {len(fails)}개')
    sys.exit(1 if fails else 0)

asyncio.run(main())
