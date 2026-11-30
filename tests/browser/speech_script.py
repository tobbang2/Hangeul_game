"""대사 순서 자동 시험(5.1차 4회 피드백).

네 놀이(낱말 퍼즐·문장 퍼즐·짝 맞추기·끝말잇기)를 브라우저가 직접 끝까지 풀면서
앱이 실제로 낸 말(Voice 기록)을 순서대로 모아, 정해 둔 대사 표와 다른 말이 나오면 실패한다.
색칠하기는 안정화되어 이 시험에서 다루지 않는다.

사용: npm run build && npx vite preview --port 4173 &  →  python3 tests/browser/speech_script.py
"""
import asyncio
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
ROOT = Path(__file__).resolve().parents[2]
LINES = (ROOT / 'src/audio/lines.ts').read_text()
NAME = re.search(r"NAME\s*=\s*'([^']+)'", (ROOT / 'src/content/name.ts').read_text()).group(1)
CHEERS = [c.replace('${NAME}', NAME) for c in re.findall(r"[`']([^`']+)[`']", re.search(r'cheers: \[(.*?)\]', LINES).group(1))]

HOOK = """() => {
  window.__all = [];
  window.__voice.onLog(e => window.__all.push(e));
  window.__mark = m => window.__all.push({ text: '@' + m, at: Date.now(), source: 'mark', status: 'done' });
}"""

fails: list[str] = []


def check(ok: bool, msg: str):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok:
        fails.append(msg)


async def said(pg, since_mark: str | None = None):
    """기록된 말(표시 줄 제외). since_mark 이후만."""
    all_ = await pg.evaluate('() => window.__all.map(e => e.text)')
    if since_mark:
        i = all_.index('@' + since_mark)
        all_ = all_[i + 1:]
    return [t for t in all_ if not t.startswith('@')]


async def mark(pg, m):
    await pg.evaluate(f'() => window.__mark({m!r})')


async def center(el):
    b = await el.bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


async def drag(pg, a, b):
    x, y = await center(a)
    sx, sy = await center(b)
    await pg.mouse.move(x, y)
    await pg.mouse.down()
    await pg.mouse.move(x + 10, y - 10, steps=3)
    await pg.mouse.move(sx, sy, steps=10)
    await pg.mouse.up()


def no_repeats(lines, window_ok=('',)):
    """바로 이어서 같은 말이 두 번 나오면 겹침(누를 때 한 번 + 붙을 때 한 번 같은 것)"""
    return [lines[i] for i in range(1, len(lines)) if lines[i] == lines[i - 1]]


async def double_next(pg):
    """'또 할래'를 아주 빠르게 두 번 누른다(iPad에서 터치가 두 번 들어오는 경우)"""
    await pg.wait_for_selector('.rw-btns.show .rw-next')
    await pg.evaluate("() => { const b = document.querySelector('.rw-next'); b.click(); b.click(); }")


async def solve_puzzle(pg):
    sylls = await pg.evaluate("() => [...document.querySelectorAll('.slot')].map(x => x.textContent.trim())")
    for i, sy in enumerate(sylls):
        tiles = pg.locator('.tray .tile')
        for k in range(await tiles.count()):
            if (await tiles.nth(k).inner_text()).strip() == sy:
                await drag(pg, tiles.nth(k), pg.locator('.slot').nth(i))
                break
        await pg.wait_for_timeout(700)
    return sylls


async def puzzle(pg):
    print('[낱말 퍼즐]')
    await pg.click('.r-puzzle')
    await pg.wait_for_timeout(1000)
    await mark(pg, 'p-enter')
    await pg.click('.r-word')
    await pg.wait_for_timeout(3500)
    word = (await pg.get_attribute('.question .pic', 'aria-label')).split(': ')[1].replace(' 듣기', '')
    s = await said(pg, 'p-enter')
    check(f'{word}! 글자 자석으로 만들어 볼까?' in s, f'첫 판 안내: {s}')

    await mark(pg, 'p-solve')
    sylls = await solve_puzzle(pg)
    await pg.wait_for_timeout(1500)
    s = await said(pg, 'p-solve')
    check(s[:len(sylls)] == sylls, f'조각을 누를 때마다 글자 한 번씩(붙을 때는 말 없음): {s[:len(sylls) + 1]}')
    check(word in s[len(sylls):], f'완성하면 낱말: {s}')

    await mark(pg, 'p-reward')
    await pg.wait_for_timeout(20000)   # 보상 화면에서 오래 기다리기
    s = await said(pg, 'p-reward')
    meaning = s[0] if s else ''
    check(len(s) == 1, f'보상: 뜻 한 번만(20초 기다려도 반복 없음): {s}')
    check(not any(c in s for c in CHEERS), '칭찬 문장은 읽지 않음')

    await mark(pg, 'p-next')
    await double_next(pg)
    await pg.wait_for_timeout(3000)
    word2 = (await pg.get_attribute('.question .pic', 'aria-label')).split(': ')[1].replace(' 듣기', '')
    s = await said(pg, 'p-next')
    check(s == [word2], f"'또 할래' 두 번 눌러도 새 판 하나, 낱말만: {s}")
    check(await pg.locator('.question .pic.fresh-pop').count() == 1, '새 문제 그림이 톡 튀어나옴')

    # 완성 직후 넘기기(아이가 ▶| 를 '다음'으로 알고 누름) → 무시하고 이 판의 보상이 그대로 뜬다
    await solve_puzzle(pg)
    check(await pg.locator('.tray .tile').count() == 0 or await pg.locator('.slot.filled').count() == await pg.locator('.slot').count(),
          f'둘째 판({word2})도 끝까지 끌어 붙일 수 있음(앞 판보다 짧은 낱말)')
    await mark(pg, 'p-skip')
    await pg.click('.skip')
    await pg.wait_for_timeout(5000)
    word3 = (await pg.get_attribute('.question .pic', 'aria-label')).split(': ')[1].replace(' 듣기', '')
    check(await pg.locator('.reward').count() == 1 and word3 == word2, f'완성 직후 넘기기는 무시, 보상이 그대로 뜸: {word3}')
    s = await said(pg, 'p-skip')
    check(meaning not in s and not any(c in s for c in CHEERS), f'넘긴 뒤 엉뚱한 말 없음: {s}')
    # 보상이 뜨는 순간 계속 두드리던 손가락(버튼이 보이기 전에 시작한 누름)은 '또 할래'로 받지 않는다
    await pg.evaluate("""() => { const b = document.querySelector('.rw-next');
      b.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); }""")   # 이 판 버튼은 이미 보이므로 '나중 누름' 시험은 아래 새 보상에서
    await pg.wait_for_timeout(400)
    await pg.locator('.rw-next').click()
    await pg.wait_for_timeout(1500)
    check(await pg.locator('.reward').count() == 0, "버튼이 보인 뒤 누른 '또 할래'는 받음")
    await solve_puzzle(pg)
    await pg.wait_for_selector('.reward', timeout=8000)
    await pg.evaluate("() => document.querySelector('.rw-next').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))")
    await pg.wait_for_selector('.rw-btns.show', timeout=5000)
    await pg.evaluate("() => document.querySelector('.rw-next').dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}))")
    await pg.wait_for_timeout(600)
    check(await pg.locator('.reward').count() == 1, '보상이 뜨기 전부터 두드리던 손가락은 또 할래로 받지 않음')
    await pg.locator('.rw-home').click()
    await pg.wait_for_timeout(1200)


async def sentence(pg):
    print('[문장 퍼즐]')
    await pg.click('.r-puzzle')
    await pg.wait_for_timeout(1000)
    await mark(pg, 's-enter')
    await pg.click('.r-sentence')
    await pg.wait_for_timeout(5000)
    s = [t for t in await said(pg, 's-enter') if t != '문장 퍼즐!']
    check(len(s) == 2 and s[0] == '잘 듣고, 들은 순서대로 붙여 볼까?', f'첫 판 안내 + 문장: {s}')
    sent = s[1] if len(s) > 1 else ''

    n = await pg.locator('.sslot').count()
    for i in range(n):
        for _ in range(8):
            blocks = pg.locator('.stray .sblock')
            placed = False
            for k in range(await blocks.count()):
                await drag(pg, blocks.nth(k), pg.locator('.sslot').nth(i))
                await pg.wait_for_timeout(500)
                if await pg.locator('.sslot').nth(i).locator('.sblock').count():
                    placed = True
                    break
            if placed:
                break
    await mark(pg, 's-reward')
    await pg.wait_for_timeout(18000)
    s = await said(pg, 's-reward')
    check(s.count(sent) == 1, f'보상: 문장 한 번(반복 없음): {s}')
    check(not any(c in s for c in CHEERS), '칭찬 문장은 읽지 않음')

    await mark(pg, 's-next')
    await double_next(pg)
    await pg.wait_for_timeout(3000)
    s = await said(pg, 's-next')
    check(len(s) == 1, f"'또 할래' 두 번 → 새 문장 하나만: {s}")
    await pg.click('.home-btn')
    await pg.wait_for_timeout(1200)


async def match(pg):
    print('[짝 맞추기]')
    await mark(pg, 'm-enter')
    await pg.click('.r-match')
    await pg.wait_for_timeout(4000)
    s = await said(pg, 'm-enter')
    check('같은 것끼리 선으로 쭉 이어 볼까?' in s, f'첫 판 안내: {s}')

    async def solve():
        words = await pg.evaluate("() => [...document.querySelectorAll('.mcard.word .mword')].map(x => x.textContent)")
        lefts = pg.locator('.mcard.mpic')
        n = await lefts.count()
        got = []
        for w in words:
            right = pg.locator('.mcard.word', has_text=w).first
            for k in range(n):
                if 'done' in (await lefts.nth(k).get_attribute('class')):
                    continue
                await mark(pg, 'm-try')
                await drag(pg, lefts.nth(k), right)
                await pg.wait_for_timeout(700)
                if 'done' in (await right.get_attribute('class')):
                    got.append(w)
                    break
        return got

    await mark(pg, 'm-solve')
    words = await solve()
    await mark(pg, 'm-reward')
    await pg.wait_for_timeout(15000)
    s = await said(pg, 'm-reward')
    check(sorted(s) == sorted(words), f'보상: 낱말들만 한 번씩: {s} / {words}')

    await mark(pg, 'm-next')
    await double_next(pg)
    await pg.wait_for_timeout(3000)
    s = await said(pg, 'm-next')
    check(s == [], f"'또 할래' 두 번 → 둘째 판부터 말 없음(띠링만): {s}")
    check(await pg.locator('.mcol.left.fresh-pop').count() == 1, '새 카드가 톡 튀어나옴')
    await pg.click('.home-btn')
    await pg.wait_for_timeout(1200)


async def chain(pg):
    print('[끝말잇기]')
    await mark(pg, 'c-enter')
    await pg.click('.r-chain')
    await pg.wait_for_timeout(10000)   # ElevenLabs 녹음은 Chirp보다 길어 여유를 둔다
    s = await said(pg, 'c-enter')
    check(len(s) >= 3 and '끝말잇기 하자' in s[1 if s[0] == '끝말잇기!' else 0] and '끝소리는' in s[-2] and '찾아볼까' in s[-1], f'첫 판: 안내 + 끝소리 + 찾아볼까: {s}')

    async def solve():
        chain_words = [(await pg.locator('.cw.now .cw-text').inner_text()).replace('\n', '')]
        stages = await pg.locator('.cprog i').count()
        for st in range(stages):
            target = (await pg.locator('.cmag').inner_text()).strip()
            cards = pg.locator('.ctray .ccard')
            order = []
            for k in range(await cards.count()):
                t = (await cards.nth(k).locator('.cw-text').inner_text()).replace('\n', '')
                order.append((0 if t.startswith(target) else 1, k, t))
            for _, k, t in sorted(order):
                await mark(pg, f'c-stage{st}')
                await drag(pg, pg.locator('.ctray .ccard').nth(k), pg.locator('.cslot'))
                await pg.wait_for_timeout(250)
                # 붙은 카드는 소리가 짧으면 금방 다음 단계로 넘어가므로, 진행 점(on)이 늘었는지로 판단
                if await pg.locator('.cprog i.on').count() > st:
                    chain_words.append(t)
                    await pg.wait_for_timeout(2600)
                    if st < stages - 1:
                        s = await said(pg, f'c-stage{st}')
                        check(s[0] == t and len(s) == 2 and '끝소리는' in s[1], f'다음 단계는 "○○! 끝소리는 ○!" 한 문장만: {s}')
                    break
        return chain_words

    words = await solve()
    await pg.wait_for_timeout(14000)
    stages = await pg.locator('.cprog i').count()
    s = await said(pg, f'c-stage{stages - 1}')
    check(s == [words[-1]] + words, f'마지막 낱말 → 보상: 이은 낱말을 처음부터 차례로 한 번: {s} / {words}')

    await mark(pg, 'c-next')
    await double_next(pg)
    await pg.wait_for_timeout(4000)
    s = await said(pg, 'c-next')
    check(len(s) == 1 and '끝소리는' in s[0], f"'또 할래' 두 번 → 새 판 하나, 끝소리 한 문장: {s}")
    await pg.click('.home-btn')
    await pg.wait_for_timeout(1200)


async def leave_midgame(pg):
    """놀이 도중 집 버튼 → 집 화면에서는 아무 말도 나오면 안 된다(늦게 끝난 안내·힌트·타이머)"""
    print('[놀이 도중 집으로]')
    enter = {'낱말 퍼즐': ['.r-puzzle', '.r-word'], '문장 퍼즐': ['.r-puzzle', '.r-sentence'], '짝 맞추기': ['.r-match'], '끝말잇기': ['.r-chain']}
    for name, sels in enter.items():
        for d in (300, 2000, 23000):   # 안내 전, 안내 중, 힌트 중
            for sel in sels:
                await pg.click(sel)
                await pg.wait_for_timeout(900 if sel == '.r-puzzle' else 500)
            await pg.wait_for_timeout(d)
            await pg.click('.home-btn')
            await mark(pg, f'h-{name}-{d}')
            await pg.wait_for_timeout(10000)
            s = await said(pg, f'h-{name}-{d}')
            check(s == [] and await pg.locator('.screen.home').count() == 1, f'{name} {d / 1000:g}초에 집으로 → 조용함: {s}')


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await br.new_context(viewport={'width': 1366, 'height': 1024}, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(2500)
        await pg.evaluate(HOOK)
        await pg.click('.start-btn', force=True)
        await pg.wait_for_timeout(2500)
        s = await said(pg)
        check(not any('별 주머니' in t for t in s), '별 주머니 축하 말 없음')
        for game in (puzzle, sentence, match, chain, leave_midgame):
            await game(pg)
        all_ = await said(pg)
        # 실제로 나온 말이 모두 녹음 목록(allLines)에 있는지: 목록에 없으면 녹음해도 앱이 못 찾는다
        import json, os, subprocess
        listed = set(json.loads(subprocess.run(['npx', 'tsx', '-e', "import {allLines,norm} from './src/audio/lines'; import {WORD_DATA} from './src/content/wordData'; console.log(JSON.stringify(allLines(WORD_DATA).map(l=>norm(l.text))))"],
                                               cwd=ROOT, capture_output=True, text=True).stdout))
        outside = sorted({t for t in all_ if ' '.join(t.split()) not in listed})
        check(not outside, f'실제로 나온 말 {len(set(all_))}종이 모두 녹음 목록에 있음: 없는 것 {outside}')
        check(not any(c in all_ for c in CHEERS), '모든 놀이에서 칭찬 문장 자동으로 읽지 않음')
        check(not any('별 주머니' in t for t in all_), '집에 돌아와도 별 주머니 축하 말 없음')
        check(not errs, f'페이지 오류 없음: {errs}')
        await br.close()
    print(f'\n{"실패 " + str(len(fails)) + "개" if fails else "모두 통과"}')
    sys.exit(1 if fails else 0)


asyncio.run(main())
