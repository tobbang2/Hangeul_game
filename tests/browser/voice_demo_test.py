"""목소리 견본 비교(tools/voice-demo.html) 시험: Google 세 경로를 가짜로 바꿔 흐름을 확인한다.

- Chirp 3 HD(Cloud 키), Cloud Gemini-TTS(키는 401 → 접근 토큰으로 성공), Gemini API(모델 목록에서 Pro 제외,
  interactions → WAV / 다른 모델은 404 → generateContent → PCM), 429 한 번 뒤 이어감
- 가리고 듣기, ★·어색함·↻(일관성), 소리 처리(앞 빈 시간 자르기), 결과 압축(키가 들어가지 않음), 저장된 견본 재사용
실제 Google에는 요청하지 않는다. 필요: playwright(chromium), ffmpeg.

    npm run voice-demo && python3 -I tests/browser/voice_demo_test.py
"""
import asyncio, base64, io, json, os, re, shutil, subprocess, sys, tempfile, zipfile
from collections import Counter
from pathlib import Path
from playwright.async_api import async_playwright

REPO = Path(__file__).resolve().parents[2]
OUT = tempfile.mkdtemp(prefix='voice-demo-test-')
def ff(*a):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *a], check=True)
# 앞에 0.4초 빈 시간이 있는 mp3, WAV, 머리 없는 PCM
ff('-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.8', '-filter_complex', '[0]atrim=0:0.4[s];[1]volume=6[t];[s][t]concat=n=2:v=0:a=1', '-ar', '24000', '-ac', '1', '-b:a', '32k', f'{OUT}/lead.mp3')
ff('-f', 'lavfi', '-i', 'sine=frequency=330:duration=0.9', '-filter:a', 'volume=6', '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', f'{OUT}/g.wav')
ff('-f', 'lavfi', '-i', 'sine=frequency=550:duration=0.9', '-filter:a', 'volume=6', '-ar', '24000', '-ac', '1', '-f', 's16le', f'{OUT}/g.pcm')
B = lambda n: base64.b64encode(open(f'{OUT}/{n}', 'rb').read()).decode()
MP3, WAV, PCM = B('lead.mp3'), B('g.wav'), B('g.pcm')
html = open(REPO / 'tools/voice-demo.html').read()
N = len(json.loads(re.search(r'const LINES = (\[.*?\]);', html).group(1)))

calls = Counter()
sent_keys = []
state = {'r429': 2}

async def handle(route):
    r = route.request
    u = r.url
    if 'texttospeech' in u:
        body = json.loads(r.post_data)
        if body['voice'].get('model_name'):
            calls['cloud'] += 1
            if 'Authorization' not in r.headers and 'authorization' not in r.headers:
                return await route.fulfill(status=401, body='{"error":{"message":"Expected OAuth 2 access token, login cookie or other valid authentication credential."}}')
            sent_keys.append(('cloud-prompt', body['input'].get('prompt', '')))
            return await route.fulfill(json={'audioContent': MP3})
        calls['chirp'] += 1
        return await route.fulfill(json={'audioContent': MP3})
    if 'generativelanguage' in u:
        if r.method == 'GET':
            return await route.fulfill(json={'models': [{'name': f'models/{m}'} for m in ['gemini-2.5-pro-preview-tts', 'gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash']]})
        body = json.loads(r.post_data)
        if u.endswith('/interactions'):
            if body['model'] != 'gemini-3.8-flash-tts':
                return await route.fulfill(status=404, body='{"error":{"message":"not found"}}')
            calls['gem'] += 1
            if calls['gem'] == 5 and state['r429']:
                state['r429'] -= 1; calls['gem'] -= 1
                return await route.fulfill(status=429, body='{"error":{"message":"rate"}}')
            style = body['input'][0]['content'][0].get('annotations', [{}])[0].get('style', '')
            sent_keys.append(('gem-style', style))
            return await route.fulfill(json={'steps': [{'type': 'model_output', 'content': [{'type': 'audio', 'mime_type': 'audio/wav', 'data': WAV}]}], 'usage': {'total_tokens': 100}})
        if ':generateContent' in u:
            calls['gen'] += 1
            return await route.fulfill(json={'candidates': [{'content': {'parts': [{'inlineData': {'mimeType': 'audio/L16;codec=pcm;rate=24000', 'data': PCM}}]}}], 'usageMetadata': {'totalTokenCount': 80}})
    return await route.fulfill(status=500, body='?')

fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok: fails.append(msg)

async def main():
    url = (REPO / 'tools/voice-demo.html').as_uri() + '?bo=0.001'
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(accept_downloads=True, viewport={'width': 1280, 'height': 1000})
        await ctx.route('https://texttospeech.googleapis.com/**', handle)
        await ctx.route('https://generativelanguage.googleapis.com/**', handle)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url)
        print('[1] 접속 시험')
        await pg.fill('#ckey', 'AIzaCLOUDKEY_0000000000000000000')
        await pg.fill('#gkey', 'AIzaGEMKEY_000000000000000000000')
        await pg.click('#test')
        await pg.wait_for_function("() => !document.querySelector('#test').disabled", timeout=60000)
        rt = await pg.inner_text('#routes')
        check('Chirp 3 HD✓' in rt.replace('\n', '').replace(' ', '') or ('Chirp' in rt and '✓ 됩니다' in rt), '키로 Chirp 접속')
        check('API 키로 쓸 수 없습니다' in rt and await pg.evaluate("() => document.querySelector('#tokbox').open"), f'Cloud Gemini가 키로 안 되면 토큰 칸을 열어 안내: {rt}')
        check('gemini-3.8-flash-tts, gemini-3.8-flash-lite-tts, gemini-2.5-flash-preview-tts' in rt and 'pro' not in rt.split('모델')[1], f'Gemini 모델은 최신 먼저, Pro 제외: {rt}')
        await pg.fill('#token', 'ya29.TESTTOKEN')
        await pg.fill('#project', 'my-project')
        await pg.click('#test')
        await pg.wait_for_function("() => !document.querySelector('#test').disabled", timeout=60000)
        rt = await pg.inner_text('#routes')
        check('접근 토큰' in rt and rt.count('✓') == 3, f'토큰을 넣으면 Cloud Gemini도 됨: {rt}')

        print('[2] 견본 만들기')
        # 두 번째 Gemini 모델로 바꾸기 → generateContent + PCM 경로도 한 줄 시험
        before = dict(calls)
        await pg.click('#make')
        await pg.wait_for_function("() => !document.querySelector('#make').disabled && document.querySelector('#m3').textContent.length > 0 && !document.querySelector('#m3').textContent.startsWith('만드는')", timeout=180000)
        m3 = await pg.inner_text('#m3')
        check(m3.startswith('완료') and '실패' not in m3, f'세 방식 견본 완성(429 한 번 뒤 이어감): {m3}')
        made = {k: calls[k] - before.get(k, 0) for k in ('chirp', 'cloud', 'gem')}
        check(made == {'chirp': N, 'cloud': N, 'gem': N}, f'방식마다 {N}개씩 요청: {made}')
        styles = [s for k, s in sent_keys if k == 'gem-style']
        check(any('또박또박, 높낮이 없이' in s for s in styles) and any('동화를 들려주듯' in s for s in styles), '묶음마다 다른 말투 지시문이 붙음')
        check(all('3~4살 아이에게' in s for k, s in sent_keys), '공통 기본 인물 문장이 모든 Gemini 요청에 붙음')
        usage = await pg.inner_text('#usage')
        check('토큰' in usage, f'사용량 표시: {usage}')

        print('[3] 가리고 듣기·고르기')
        heads = await pg.eval_on_selector_all('#board .blindtag', 'els => els.map(e => e.textContent)')
        check(set(heads[:3]) == {'가', '나', '다'} and 'Chirp' not in await pg.inner_text('#board'), '가리고 들을 때는 방식 이름·길이가 안 보임')
        await pg.locator('#board tr[data-row="0"] button[data-pick]').first.click()
        await pg.locator('#board tr[data-row="1"] input[data-odd]').first.check()
        await pg.locator('#board tr[data-row="2"] button[data-again]').first.click()
        await pg.wait_for_function("() => document.querySelectorAll('#board tr[data-row=\"2\"] button[data-play]').length === 4", timeout=30000)
        check(True, '↻로 한 칸에 두 번째 견본(▶1 ▶2)')
        await pg.uncheck('#blind')
        board = await pg.inner_text('#board')
        check('Chirp 3 HD' in board and '앞 빈 시간 0.4' in board, '가리기를 풀면 방식 이름과 앞 빈 시간(0.4초) 표시')
        await pg.locator('#board tr[data-row="0"] button[data-play]').first.click()
        await pg.click('#playrow'); await pg.wait_for_timeout(1500); await pg.click('#stopall')
        summ = await pg.inner_text('#sum')
        check('★1' in summ and '어색 1' in summ, f'요약: {summ.splitlines()[0]}')

        print('[4] 결과 파일')
        await pg.fill('#memo', '시험 메모')
        async with pg.expect_download() as d:
            await pg.click('#dlres')
        dl = await d.value
        zp = f'{OUT}/{dl.suggested_filename}'
        await dl.save_as(zp)
        z = zipfile.ZipFile(zp)
        res = json.loads(z.read('results.json'))
        raw = z.read('results.json').decode()
        check(res['memo'] == '시험 메모' and len(res['rows']) == N and res['settings']['cloud']['auth'] == 'token', '결과에 메모·줄·설정')
        check('AIza' not in raw and 'ya29' not in raw, '결과 파일에 키·토큰이 들어가지 않음')
        files = [n for n in z.namelist() if n.startswith('clips/')]
        check(len(files) == 3 * N + 1 and all(n in z.namelist() for r in res['rows'] for c in r['clips'].values() for t in c['takes'] for n in [t['file']]), f'견본 소리 {len(files)}개가 모두 들어 있음')
        lead = res['rows'][0]['clips']['chirp']['takes'][0]['lead']
        check(0.35 < lead < 0.45, f'앞 빈 시간 측정: {lead}')
        wav = z.read([n for n in files if n.startswith('clips/gem/')][0])
        check(wav[:4] == b'RIFF', 'Gemini 견본은 WAV로 저장')

        print('[5] 저장된 견본 재사용(토큰 절약)')
        snap = dict(calls)
        await pg.reload()
        await pg.fill('#ckey', 'AIzaCLOUDKEY_0000000000000000000'); await pg.fill('#gkey', 'AIzaGEMKEY_000000000000000000000')
        await pg.evaluate("() => document.querySelector('#tokbox').open = true")
        await pg.fill('#token', 'ya29.TESTTOKEN'); await pg.fill('#project', 'my-project')
        await pg.click('#test')
        await pg.wait_for_function("() => !document.querySelector('#test').disabled", timeout=60000)
        await pg.click('#make')
        await pg.wait_for_function("() => document.querySelector('#m3').textContent.startsWith('완료')", timeout=120000)
        extra = {k: calls[k] - snap.get(k, 0) for k in ('chirp', 'cloud', 'gem')}
        check(all(v <= 2 for v in extra.values()), f'다시 열어도 같은 설정의 견본은 다시 요청하지 않음(접속 시험 1~2회만): {extra}')

        print('[6] 옛 Gemini 방식(generateContent, PCM)')
        await pg.select_option('select[data-model="gem"]', 'gemini-2.5-flash-preview-tts')
        await pg.click('#make')
        for _ in range(300):
            await pg.wait_for_timeout(200)
            if calls['gen'] >= N and not await pg.locator('#make').is_disabled(): break
        check(calls['gen'] >= N, f'interactions가 없는 모델은 generateContent로: {calls["gen"]}회')
        check(not errs, f'페이지 오류 없음: {errs}')
        if os.environ.get('SHOT'):
            await pg.check('#blind'); await pg.select_option('#filter', '낱말')
            await pg.screenshot(path=os.environ['SHOT'], full_page=True)
        await br.close()
    shutil.rmtree(OUT, ignore_errors=True)
    print('\n' + (f'실패 {len(fails)}개' if fails else '모두 통과'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
