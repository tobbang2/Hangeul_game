"""문장 퍼즐을 여러 판 연달아 풀어, 판마다 보상이 뜨는지 본다(난이도 단계가 바뀌는 판에서 보상 없이 다음 판으로 넘어가던 문제, 2026-11).
쓰는 법: npm run build && npx vite preview --port 4173 & python3 tests/browser/sentence_rounds_test.py [판 수=30]"""
import asyncio, sys
from playwright.async_api import async_playwright
async def center(el):
    b = await el.bounding_box(); return b['x']+b['width']/2, b['y']+b['height']/2
async def drag(pg, a, b):
    x,y = await center(a); sx,sy = await center(b)
    await pg.mouse.move(x,y); await pg.mouse.down(); await pg.mouse.move(x+12,y-12,steps=2); await pg.mouse.move(sx,sy,steps=5); await pg.mouse.up()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1366,'height':1024})
        pg.on('pageerror', lambda e: print('ERR', e))
        await pg.goto('http://localhost:4173/'); await pg.wait_for_timeout(1500)
        await pg.locator('.start-btn').click(force=True); await pg.wait_for_timeout(1000)
        await pg.locator('.r-puzzle').click(force=True); await pg.wait_for_timeout(800)
        await pg.locator('.r-sentence').click(force=True); await pg.wait_for_timeout(3000)
        miss = []
        for rnd in range(int(sys.argv[1]) if len(sys.argv) > 1 else 30):
            n = await pg.locator('.sslot').count()
            for i in range(n):
                done=False
                for _ in range(3):
                    blocks = pg.locator('.stray .sblock')
                    for k in range(await blocks.count()):
                        await drag(pg, blocks.nth(k), pg.locator('.sslot').nth(i)); await pg.wait_for_timeout(250)
                        if await pg.locator('.sslot').nth(i).locator('.sblock').count(): done=True; break
                    if done: break
            texts = await pg.evaluate("[...document.querySelectorAll('.sslot .sb-text:not(.small)')].map(e=>e.textContent).join(' ')")
            seen=False
            for t in range(40):
                await pg.wait_for_timeout(150)
                if await pg.locator('.reward').count(): seen=True; break
            home = await pg.locator('.r-puzzle').count()
            log = await pg.evaluate("localStorage.getItem('hangul-error-log')")
            print(rnd, texts, 'reward', seen, 'home', home, log or '')
            if not seen: miss.append(texts)
            if home: miss.append('집으로 나감'); break
            if seen:
                await pg.wait_for_selector('.rw-btns.show .rw-next'); await pg.wait_for_timeout(400); await pg.locator('.rw-next').click()
            else:
                await pg.wait_for_timeout(500)
            await pg.wait_for_timeout(1800)
        await b.close()
    print('모두 통과' if not miss else f'보상 없이 넘어간 판 {len(miss)}개: {miss}')
    sys.exit(1 if miss else 0)
asyncio.run(main())
