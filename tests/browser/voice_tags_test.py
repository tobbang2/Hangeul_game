"""감정 지시 비교(tools/voice-tags.html) 시험: ElevenLabs를 가짜로 바꿔 세 가지 연출이 제대로 요청되는지 본다.

    npm run voice-demo -- --tags && python3 -I tests/browser/voice_tags_test.py
"""
import asyncio, json, re, subprocess, sys, tempfile
from collections import defaultdict
from pathlib import Path
from playwright.async_api import async_playwright

REPO = Path(__file__).resolve().parents[2]
OUT = tempfile.mkdtemp(prefix='voice-tags-test-')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.2', '-filter:a', 'volume=6', '-ar', '44100', '-ac', '1', '-b:a', '64k', f'{OUT}/a.mp3'], check=True)
MP3 = open(f'{OUT}/a.mp3', 'rb').read()
html = (REPO / 'tools/voice-tags.html').read_text()
LINES = json.loads(re.search(r'const LINES = (\[.*?\]);', html).group(1))
N = len(LINES)
sent = []

async def handle(route):
    r = route.request; u = r.url
    if u.endswith('/v1/models'): return await route.fulfill(json=[{'model_id': 'eleven_v4', 'can_do_text_to_speech': True}, {'model_id': 'eleven_v4_turbo', 'can_do_text_to_speech': True}])
    if '/v2/voices' in u: return await route.fulfill(json={'voices': [{'voice_id': 'libSujin', 'name': 'Sujin - Insightful commentary', 'category': 'professional', 'sharing': {'original_voice_id': 'pMGmTiH3eBuKZ8CJ6GxY'}, 'labels': {'gender': 'female'}}]})
    if '/v1/shared-voices' in u: return await route.fulfill(json={'voices': []})
    if '/v1/text-to-speech/' in u:
        sent.append((u.split('/v1/text-to-speech/')[1].split('?')[0], json.loads(r.post_data)))
        return await route.fulfill(body=MP3, headers={'Content-Type': 'audio/mpeg'})
    return await route.fulfill(status=404, body='?')

fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok: fails.append(msg)

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx = await br.new_context(viewport={'width': 1300, 'height': 1000})
        await ctx.route('https://api.elevenlabs.io/**', handle)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto((REPO / 'tools/voice-tags.html').as_uri() + '?bo=0.001'); await pg.wait_for_timeout(800)
        check('감정 지시 비교' in await pg.inner_text('h1') and not await pg.locator('#k-typecast').is_visible(), '감정 지시 비교 화면(ElevenLabs 키만)')
        await pg.fill('#k-eleven', 'ELKEY'); await pg.click('#load')
        await pg.wait_for_function("() => !document.querySelector('#load').disabled", timeout=60000)
        names = (await pg.inner_text('#svcs')).split('비교할 칸:')[1]
        check(all(x in names for x in ('Sujin · 태그 없음', 'Sujin · 태그', 'Sujin · 태그+문장부호')), f'세 칸 자동: {names.strip()}')
        await pg.click('#make')
        await pg.wait_for_function("() => !document.querySelector('#make').disabled && /완료/.test(document.querySelector('#m4').textContent)", timeout=120000)
        diff = sum(1 for l in LINES if l['dir']['spoken'] != l['text'])
        check(len(sent) == 2 * N + diff and all(v == 'libSujin' for v, _ in sent), f'내 목록의 Sujin(공유 원본 id로 찾음)으로 {len(sent)}회 = 2 × {N} + 문장부호가 바뀐 {diff}줄(나머지는 태그 칸과 같은 요청이라 다시 보내지 않음)')
        check(all(b['model_id'] == 'eleven_v4_turbo' for _, b in sent), '모델 v4 Turbo')
        by = defaultdict(list)
        for _, b in sent: by[b['seed']].append(b['text'])
        check(len(by) == N and all(len(v) in (2, 3) for v in by.values()), '같은 줄은 모든 칸이 같은 seed')
        tags = ('[warmly]', '[playfully]', '[gently]', '[excited]', '[softly]')
        for l in LINES:
            texts = [b['text'] for _, b in sent if b['text'].endswith(l['text']) or b['text'].endswith(l['dir']['spoken'])]
            want = {l['text'], f"{l['dir']['tag']} {l['text']}", f"{l['dir']['tag']} {l['dir']['spoken']}"}
            texts = set(texts)
            if set(texts) != want: check(False, f'연출 세 가지: {l["text"][:20]} → {texts}')
        check(all(not b['text'].startswith('[') or b['text'].split(']')[0] + ']' in tags for _, b in sent), '태그는 정해진 다섯 가지만')
        riddle = next(l for l in LINES if l['kind'] == '수수께끼')
        check(any(b['text'] == '[playfully] ' + riddle['dir']['spoken'] and '…' in b['text'] for _, b in sent), '수수께끼는 단서 사이 숨 고르기(…)')
        board = await pg.inner_text('#board')
        check(await pg.locator('#board button[data-play]').count() == 3 * N, '표에는 세 칸 모두 견본(같은 요청은 같은 소리)')
        check('규칙 수수께끼 · 태그 [playfully]' in board and '문장부호:' in board, '표에 줄마다 규칙·태그·문장부호 표시')
        check(not errs, f'페이지 오류 없음: {errs}')
        await br.close()
    print('\n' + (f'실패 {len(fails)}개' if fails else '모두 통과')); sys.exit(1 if fails else 0)

asyncio.run(main())
