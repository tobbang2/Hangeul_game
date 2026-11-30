"""녹음 도우미 v3(ElevenLabs) 시험: ElevenLabs를 가짜로 바꿔 녹음·검사·내려받기·들여오기를 확인한다.

- 목소리 찾기: 내 목록의 Sujin(공유 원본 id) / 남은 크레딧 표시
- 시험 녹음(묶음마다 20개): 태그·seed·모델·안정성이 요청에 들어감, 글자는 태그 없음
- 무음 글자는 "글자!"로 다시, 한 번 잘린 것은 새 seed로 다시, 일시 오류(503)·동시 요청 한도(429) 뒤 이어감
- 새로고침 뒤 이어서(같은 문장 다시 요청하지 않음), "태그 없이 다시"로 한 문장 바꾸기
- 내려받기 → import_audio.py --add --force(Chirp 위에 시험분 섞기): 소리 다듬기(24kHz 모노)·mixed·elevenKeys
실제 ElevenLabs에는 요청하지 않는다. 필요: playwright(chromium), ffmpeg.

    npm run voice-helper && python3 -I tests/browser/voice_helper_test.py
"""
import asyncio, json, os, re, shutil, subprocess, sys, tempfile, zipfile
from collections import Counter
from pathlib import Path
from playwright.async_api import async_playwright

REPO = Path(__file__).resolve().parents[2]
OUT = tempfile.mkdtemp(prefix='voice-helper-test-'); FX = f'{OUT}/fx'; os.makedirs(FX)
def tone(name, sec, vol, lead=0.0):
    src = ['-f', 'lavfi', '-i', f'sine=frequency=330:duration={sec}']
    af = f'volume={vol}' + (f',adelay={int(lead * 1000)}' if lead else '')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *src, '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '128k', f'{FX}/{name}'], check=True)
for d in range(3, 90): tone(f'l{d}.mp3', d / 10, 6, 0.05)
tone('quiet.mp3', 0.6, 0.01); tone('tiny.mp3', 0.08, 6)
fx = lambda n: open(f'{FX}/{n}', 'rb').read()
html = (REPO / 'tools/voice-helper.html').read_text()
LINES = json.loads(re.search(r'const LINES = (\[.*?\]);', html).group(1))
TEST = [l for l in LINES if l.get('test')]
SYL = next(l['text'] for l in TEST if l['kind'] == '음절')
SHORT1 = next(l['text'] for l in TEST if l['kind'] == '뜻')
FLAKY = next(l['text'] for l in TEST if l['kind'] == '문장')
hangul = lambda t: len(re.findall('[가-힣]', t))
calls = Counter(); bodies = []; state = {'busy': 3}

async def handle(route):
    r = route.request; u = r.url
    if r.headers.get('xi-api-key') != 'ELKEY': return await route.fulfill(status=401, body='{"detail":{"status":"invalid_api_key","message":"Invalid API key"}}')
    if '/v2/voices' in u: return await route.fulfill(json={'voices': [{'voice_id': 'libSujin', 'name': 'Sujin - Insightful', 'sharing': {'original_voice_id': 'pMGmTiH3eBuKZ8CJ6GxY'}}]})
    if '/v1/user/subscription' in u: return await route.fulfill(json={'tier': 'starter', 'character_count': 1000, 'character_limit': 120000})
    if '/v1/text-to-speech/' in u:
        b = json.loads(r.post_data); t = b['text']; base = re.sub(r'^\[\w+\] ', '', t).rstrip('.!')
        calls['tts'] += 1; calls[t] += 1; bodies.append((u.split('/v1/text-to-speech/')[1].split('?')[0], b))
        if state['busy'] and calls['tts'] in (5, 6, 7): state['busy'] -= 1; return await route.fulfill(status=429, body='{"detail":{"status":"too_many_concurrent_requests","message":"too many concurrent"}}')
        if base == FLAKY.rstrip('.!') and calls['flaky'] < 2: calls['flaky'] += 1; return await route.fulfill(status=503, body='busy')
        if base == SYL and not t.endswith('!'): return await route.fulfill(body=fx('quiet.mp3'), headers={'Content-Type': 'audio/mpeg'})
        if base == SHORT1.rstrip('.!') and calls['short'] == 0: calls['short'] += 1; return await route.fulfill(body=fx('tiny.mp3'), headers={'Content-Type': 'audio/mpeg'})
        d = max(3, min(89, round((0.35 + 0.16 * hangul(base)) * 10)))
        return await route.fulfill(body=fx(f'l{d}.mp3'), headers={'Content-Type': 'audio/mpeg'})
    return await route.fulfill(status=404, body='?')

fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok: fails.append(msg)

async def wait_done(pg, t=300000):
    await pg.wait_for_function("() => !document.querySelector('#rec').disabled && document.querySelector('#m3').textContent && !document.querySelector('#m3').textContent.startsWith('녹음 중')", timeout=t)

async def main():
    url = (REPO / 'tools/voice-helper.html').as_uri() + '?bo=0.002'
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx = await br.new_context(accept_downloads=True)
        await ctx.route('https://api.elevenlabs.io/**', handle)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(800)
        print('[1] 키·목소리')
        await pg.fill('#key', 'ELKEY'); await pg.click('#load')
        await pg.wait_for_selector('#s3:not(.off)', timeout=30000)
        sb = await pg.inner_text('#setbox'); cr = await pg.inner_text('#credit')
        check('Sujin' in sb and 'eleven_v4_turbo' in sb and '0.6' in sb and '[playfully]' in sb, f'설정 표시: {sb[:120]}')
        check('119,000' in cr, f'남은 크레딧: {cr}')

        print('[2] 시험 녹음 — 중간에 새로고침')
        await pg.click('#rec')
        for _ in range(300):
            await pg.wait_for_timeout(200)
            if int(re.search(r'녹음됨 (\d+)', await pg.inner_text('#stats')).group(1)) >= 30: break
        await pg.reload(); await pg.wait_for_timeout(1200)
        check('개가 있습니다' in await pg.inner_text('#m0'), '다시 열면 저장된 녹음 안내')
        before = dict(calls)
        await pg.fill('#key', 'ELKEY'); await pg.click('#load'); await pg.wait_for_selector('#s3:not(.off)')
        await pg.click('#rec'); await wait_done(pg)
        st = await pg.inner_text('#stats'); m3 = await pg.inner_text('#m3')
        check('녹음됨 100 / 100' in st and m3.startswith('완료'), f'시험 녹음 100개 완료(503·429 뒤 이어감): {st} | {m3}')
        texts = [b['text'] for _, b in bodies]
        dup = [t for t, n in Counter(texts).items() if n > 1 and SYL not in t and SHORT1[:6] not in t and FLAKY[:6] not in t]
        check(len(dup) <= 3, f'새로고침 뒤 다시 요청한 것은 새로고침 순간 녹음 중이던 것(최대 3개)뿐: {dup}')
        check(all(v == 'libSujin' and b['model_id'] == 'eleven_v4_turbo' and b['voice_settings']['stability'] == 0.6 and b['language_code'] == 'ko' and isinstance(b['seed'], int) for v, b in bodies), '목소리·모델·안정성·seed')
        syl_bodies = [b for _, b in bodies if re.sub(r'[.!]$', '', b['text']) in {l['text'] for l in TEST if l['kind'] == '음절'}]
        check(syl_bodies and all(not b['text'].startswith('[') for b in syl_bodies), '글자는 태그 없음')
        check(any(b['text'] == SYL + '!' for _, b in bodies), '무음 글자는 "글자!"로 다시')
        tagged = [b['text'] for _, b in bodies if b['text'].startswith('[')]
        check(tagged and all(t.split(']')[0] + ']' in ('[warmly]', '[playfully]', '[gently]') for t in tagged), '태그는 세 가지만')
        s1 = [b['seed'] for _, b in bodies if SHORT1 in b['text']]
        check(len(s1) == 2 and s1[1] == s1[0] + 1, f'한 번 잘린 문장은 새 seed로 다시: {s1}')

        print('[3] 태그 없이 다시')
        await pg.evaluate("() => document.querySelector('details[data-prof=\"설명\"]').open = true"); await pg.wait_for_timeout(300)
        n0 = len(bodies)
        await pg.locator('details[data-prof="설명"] button[data-redo="notag"]').first.click()
        await pg.wait_for_function("() => /새로 녹음해 바꿨습니다/.test(document.querySelector('#m4').textContent)", timeout=30000)
        check(len(bodies) == n0 + 1 and not bodies[-1][1]['text'].startswith('['), '그 문장만 태그 없이 새로 녹음')

        print('[4] 내려받기 → 들여오기')
        async with pg.expect_download() as d: await pg.click('#dl')
        zp = f'{OUT}/eleven.zip'; dl = await d.value; await dl.save_as(zp)
        check('eleven-test' in dl.suggested_filename, f'파일 이름: {dl.suggested_filename}')
        z = zipfile.ZipFile(zp); vj = json.loads(z.read('audio/voice.json'))
        check(vj['engine'] == 'elevenlabs' and vj['scope'] == 'test' and len(vj['overrides']) >= 1, f"voice.json: {vj['engine']} {vj['scope']} overrides {len(vj['overrides'])}")
        tmp = f'{OUT}/repo'; os.makedirs(tmp); shutil.copytree(REPO / 'audio', f'{tmp}/audio')
        before_n = len(json.load(open(f'{tmp}/audio/manifest.json')))
        r = subprocess.run([sys.executable, str(REPO / 'scripts/import_audio.py'), '--add', zp], cwd=tmp, capture_output=True, text=True)
        check(r.returncode != 0 and '설정이 다릅니다' in r.stdout + r.stderr, 'Chirp 위에 섞을 때는 --force가 필요')
        r = subprocess.run([sys.executable, str(REPO / 'scripts/import_audio.py'), '--add', '--force', zp], cwd=tmp, capture_output=True, text=True)
        print('   ', (r.stdout.strip() + r.stderr.strip()[-300:]).replace('\n', '\n    '))
        man = json.load(open(f'{tmp}/audio/manifest.json')); meta = json.load(open(f'{tmp}/audio/voice.json'))
        check(r.returncode == 0 and meta.get('mixed') and len(meta.get('elevenKeys', [])) >= 98, f"섞기: mixed, elevenKeys {len(meta.get('elevenKeys', []))}")
        f0 = man[TEST[-1]['text'].strip()] if TEST[-1]['text'].strip() in man else next(iter(meta['elevenKeys']))
        f0 = man[meta['elevenKeys'][0]]
        info = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=sample_rate,channels', '-of', 'csv=p=0', f'{tmp}/audio/{f0}'], capture_output=True, text=True).stdout.strip()
        check(info == '44100,1' and '소리 다듬기' in r.stdout, f'소리 다듬기 후 44.1kHz 모노: {info}')
        lead = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{tmp}/audio/{f0}', '-af', 'silencedetect=n=-45dB:d=0.02', '-f', 'null', '-'], capture_output=True, text=True).stderr
        st0 = re.findall(r'silence_end: ([\d.]+)', lead)
        check(not st0 or float(st0[0]) < 0.08, f'앞 빈 시간이 잘림: {st0[:1]}')
        check(not errs, f'페이지 오류 없음: {errs}')
        await br.close()
    shutil.rmtree(OUT, ignore_errors=True)
    print('\n' + (f'실패 {len(fails)}개' if fails else '모두 통과')); sys.exit(1 if fails else 0)

asyncio.run(main())
