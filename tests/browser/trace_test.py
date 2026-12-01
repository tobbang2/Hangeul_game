"""따라 그리기 시험: 낱말 여러 개를 연달아 끝까지 따라 그리고, 글자 넘어가는 중 넘기기·놀이 바꾸기도 해 본다.
쓰는 법: npm run build && npx vite preview --port 4173 & python3 tests/browser/trace_test.py"""
import asyncio, json, subprocess, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:4173/'
ROOT = __file__.rsplit('/tests/', 1)[0]
_cache = {}
fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

def strokes(ch):
    if ch not in _cache:
        out = subprocess.run(['npx', 'tsx', '-e', f"import {{syllableStrokes}} from '{ROOT}/src/engines/trace/strokes'; console.log(JSON.stringify(syllableStrokes({json.dumps(ch)}).strokes))"],
                             capture_output=True, text=True, cwd=ROOT).stdout
        _cache[ch] = json.loads(out)
    return _cache[ch]

async def now_char(pg):
    if await pg.locator('.t-word span.now').count() == 0:
        await pg.screenshot(path='/tmp/tr/stuck.png'); print('  상태:', await pg.locator('.t-word').inner_html()); return '?'
    return (await pg.locator('.t-word span.now').inner_text()).strip()

async def trace_stroke(pg, path):
    box = await pg.locator('.t-wrap canvas').bounding_box()
    side = min(box['width'], box['height']) * 0.94; s = side / 100
    ox = box['x'] + (box['width'] - side) / 2; oy = box['y'] + (box['height'] - side) / 2
    sc = lambda q: (ox + q[0] * s, oy + q[1] * s)
    x, y = sc(path[0]); await pg.mouse.move(x, y); await pg.mouse.down()
    for a, b in zip(path, path[1:]):
        ax, ay = sc(a); bx, by = sc(b)
        n = max(2, int(((bx - ax) ** 2 + (by - ay) ** 2) ** .5 / 10))
        for i in range(1, n + 1): await pg.mouse.move(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)
    await pg.mouse.up(); await pg.wait_for_timeout(80)

CW = {'on': False}   # 켜면 동그라미(ㅇ)를 시계 방향(교과서와 반대)으로 그린다
async def trace_char(pg, ch):
    for p in strokes(ch):
        closed = abs(p[0][0] - p[-1][0]) + abs(p[0][1] - p[-1][1]) < 1
        await trace_stroke(pg, list(reversed(p)) if closed and CW['on'] else p)

async def last_stroke_colored(pg, ch):
    """음절을 막 끝냈을 때 마지막 획 가운데가 칠해져 있는가(흰 길 #FFFDF7이 아님)"""
    p = strokes(ch)[-1]; a, b = p[len(p) // 2 - 1] if len(p) > 2 else p[0], p[len(p) // 2]
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    return await pg.evaluate("""([mx, my]) => { const c = document.querySelector('.t-wrap canvas'); const r = c.getBoundingClientRect();
      const side = Math.min(r.width, r.height) * 0.94, s = side / 100, ox = (r.width - side) / 2, oy = (r.height - side) / 2, d = c.width / r.width;
      const px = c.getContext('2d').getImageData(Math.round((ox + mx * s) * d), Math.round((oy + my * s) * d), 1, 1).data;
      return !(px[0] > 240 && px[1] > 240 && px[2] > 230); }""", [mx, my])

async def word_of(pg):
    return ''.join([(await s.inner_text()).strip() for s in await pg.locator('.t-word span').all()])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1366, 'height': 1024})
        errs = []; pg.on('pageerror', lambda e: (errs.append(str(e)), print('PAGEERROR', e)))
        pg.on('console', lambda m: m.type == 'error' and print('CONSOLE', m.text[:400]))
        await pg.goto(URL); await pg.evaluate("localStorage.setItem('hangul-draw-mode','trace')"); await pg.reload()
        await pg.wait_for_timeout(1500)
        await pg.locator('.start-btn').click(force=True); await pg.wait_for_timeout(1000)
        await pg.locator('.r-color').click(force=True); await pg.wait_for_timeout(2000)

        # 1) 낱말 넷을 연달아 끝까지
        for n in range(4):
            CW['on'] = n % 2 == 1   # 둘째·넷째 낱말은 ㅇ을 시계 방향으로
            w = await word_of(pg)
            for i, ch in enumerate(w):
                c = await now_char(pg)
                check(c == ch, f'{n + 1}번째 낱말 {w}: {i + 1}째 글자 차례({c})')
                await trace_char(pg, ch)
                await pg.wait_for_timeout(250)
                check(await last_stroke_colored(pg, ch), f'{ch}: 다 그린 뒤 마지막 획도 칠해진 채')
                await pg.wait_for_timeout(1300 if i + 1 < len(w) else 50)
            try:
                await pg.wait_for_selector('.reward', timeout=6000); ok = True
            except Exception: ok = False
            check(ok, f'{w}: 다 그리면 보상' + (' (ㅇ은 시계 방향)' if CW['on'] else ''))
            if not ok: break
            await pg.wait_for_selector('.rw-btns.show .rw-next'); await pg.wait_for_timeout(400)
            await pg.locator('.rw-next').click(); await pg.wait_for_timeout(1500)
            w2 = await word_of(pg)
            check(await now_char(pg) == w2[0] and await pg.locator('.t-word span.done').count() == 0, f'새 낱말 {w2}은 첫 글자부터')

        CW['on'] = False
        # 2) 글자를 막 끝낸 뒤(다음 글자로 넘어가는 사이) 넘기기 → 새 낱말이 멋대로 둘째 글자로 가면 안 됨
        for _ in range(6):
            w = await word_of(pg)
            if len(w) > 1: break
            await pg.locator('.skip').click(); await pg.wait_for_timeout(1200)
        await trace_char(pg, w[0]); await pg.wait_for_timeout(200)
        await pg.locator('.skip').click(); await pg.wait_for_timeout(2200)
        w2 = await word_of(pg)
        check(await now_char(pg) == w2[0] and await pg.locator('.t-word span.done').count() == 0, f'글자 사이에 넘겨도 새 낱말({w2})은 첫 글자부터')
        await trace_char(pg, w2[0]); await pg.wait_for_timeout(1600)
        if len(w2) > 1: check(await now_char(pg) == w2[1], f'{w2}: 첫 글자 뒤 둘째 글자로')

        # 3) 놀이를 색칠로 바꿨다가 다시 따라 그리기
        await pg.locator('.cm').nth(1).click(); await pg.wait_for_timeout(1200)
        check(await pg.locator('.trace').count() == 0 and await pg.locator('.cwrap:not(.off)').count() == 1, '색칠 놀이로 바뀜')
        await pg.locator('.cm').nth(0).click(); await pg.wait_for_timeout(1200)
        w3 = await word_of(pg)
        check(await now_char(pg) == w3[0], f'다시 따라 그리기: {w3} 첫 글자부터')
        await trace_char(pg, w3[0]); await pg.wait_for_timeout(1600 if len(w3) > 1 else 300)
        check(await pg.locator('.t-word span.done').count() == (1 if len(w3) > 1 else 0) or await pg.locator('.reward').count() == 1, '바꾼 뒤에도 그려짐')

        check(not errs, f'페이지 오류 없음: {errs}')
        await b.close()
    print('모두 통과' if not fails else f'실패 {len(fails)}개')
    sys.exit(1 if fails else 0)

asyncio.run(main())
