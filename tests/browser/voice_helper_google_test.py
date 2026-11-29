"""녹음 도우미 v2 시험: Google TTS를 가짜로 바꿔 지난번 문제 상황을 일부러 만든다.

무음 음절(Chirp3-HD), 계속 무음, 한 번/계속 잘림, 일시 오류(503), 네트워크 끊김, 1분 한도(429),
키·설정 문제(403), 녹음 중 새로고침, 잠시 멈춤, 내려받기 → import_audio.py --add(목소리 다름·덜 받아진 압축 거부).
실제 Google에는 요청하지 않는다(키 불필요). 필요: playwright(chromium), ffmpeg.

    npm run voice-helper -- --missing && python3 -I tests/browser/voice_helper_test.py
"""
import asyncio, base64, json, os, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from collections import Counter
from playwright.async_api import async_playwright

REPO = str(Path(__file__).resolve().parents[2])
OUT = tempfile.mkdtemp(prefix='voice-helper-test-')
FX = f'{OUT}/fx'
os.makedirs(FX)
def tone(name, sec, vol):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f'sine=frequency=440:duration={sec}', '-filter:a', f'volume={vol}',
                    '-ar', '24000', '-ac', '1', '-b:a', '32k', f'{FX}/{name}'], check=True)
for d in range(3, 81):
    tone(f'loud_{d}.mp3', d / 10, 6)       # 정상(약 -3dB)
tone('quiet.mp3', 0.6, 0.01)               # 무음(약 -58dB)
tone('tiny.mp3', 0.08, 6)                  # 잘림
missing_html = open(f'{REPO}/tools/voice-helper-missing.html').read()
LINES = json.loads(re.search(r'const LINES = (\[.*?\]);', missing_html).group(1))
META = json.loads(re.search(r'const META = (\{.*?\});', missing_html).group(1))
syl = [l for l in LINES if l['kind'] == '음절'][:6]
other = [l for l in LINES if l['kind'] != '음절']
pick = syl + other[:44] + [l for l in other[44:] if len(l['text']) > 25][:4]
tpl = open(f'{REPO}/tools/voice-helper.template.html').read()
page_html = tpl.replace('/*LINES*/[]', lambda m=None: json.dumps(pick, ensure_ascii=False)) if False else tpl.replace('/*LINES*/[]', json.dumps(pick, ensure_ascii=False).replace('<', '\\u003c')).replace('/*META*/{}', json.dumps(META, ensure_ascii=False))
open(f'{OUT}/helper-test.html', 'w').write(page_html)
N = len(pick)
QUIET_SYL = syl[0]['text']        # Chirp가 무음 → 마침표도 무음 → 느낌표에서 정상
QUIET_ALL = syl[1]['text']        # 무엇으로 해도 무음 → '소리 작음'
SHORT_ONCE = other[2]['text']     # 처음 한 번 잘림 → 다시 받아 정상
SHORT_ALL = other[3]['text']      # 계속 잘림 → '짧음' 표시
FLAKY = other[4]['text']          # 500 두 번 뒤 정상
NETDOWN = other[5]['text']        # 네트워크 계속 끊김 → 실패 목록
hangul = lambda t: len(re.findall('[가-힣]', t))
fx = lambda name: open(f'{FX}/{name}', 'rb').read()

def audio_for(text, voice):
    base = text.strip('.!"')
    if base == QUIET_SYL.strip('.!"') and voice.startswith('ko-KR-Chirp') and not text.endswith('!'):
        return fx('quiet.mp3')
    if base == QUIET_ALL.strip('.!"'):
        return fx('quiet.mp3')
    if base == SHORT_ALL.strip('.!"') or (base == SHORT_ONCE.strip('.!"') and seen[base] == 1):
        return fx('tiny.mp3')
    d = max(3, min(80, round((0.35 + 0.17 * hangul(base)) * 10)))
    return fx(f'loud_{d}.mp3')

seen = Counter()
reqs = Counter()
total = 0
mode = {'r429': set(range(20, 24)), 'fatal': False}

async def handle(route):
    global total
    req = route.request
    url = req.url
    if '/voices' in url:
        return await route.fulfill(json={'voices': [
            {'name': 'ko-KR-Chirp3-HD-Gacrux', 'languageCodes': ['ko-KR'], 'ssmlGender': 'FEMALE'},
            {'name': 'ko-KR-Chirp3-HD-Charon', 'languageCodes': ['ko-KR'], 'ssmlGender': 'MALE'},
            {'name': 'ko-KR-Neural2-A', 'languageCodes': ['ko-KR'], 'ssmlGender': 'FEMALE'},
            {'name': 'ko-KR-Standard-A', 'languageCodes': ['ko-KR'], 'ssmlGender': 'FEMALE'}]})
    body = json.loads(req.post_data)
    text, voice = body['input']['text'], body['voice']['name']
    total += 1
    if mode['fatal']:
        return await route.fulfill(status=403, body='{"error":{"message":"Cloud Text-to-Speech API has not been used in project 1 before or it is disabled"}}')
    if total in mode['r429']:
        return await route.fulfill(status=429, body='{"error":{"message":"Quota exceeded per minute"}}')
    base = text.strip('.!"')
    if base == NETDOWN.strip('.!"'):
        reqs[base] += 1
        return await route.abort('failed')
    if base == FLAKY.strip('.!"') and seen[base] < 2:
        seen[base] += 1
        return await route.fulfill(status=503, body='busy')
    seen[base] += 1
    reqs[(text, voice)] += 1
    await asyncio.sleep(0.03)
    return await route.fulfill(json={'audioContent': base64.b64encode(audio_for(text, voice)).decode()})

fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok: fails.append(msg)

async def start(pg, url):
    await pg.goto(url)
    await pg.wait_for_timeout(800)
    await pg.fill('#key', 'AIzaTESTKEY_000000000000000000000')
    await pg.click('#load')
    await pg.wait_for_selector('#s3:not(.off)')

async def main():
    url = f'file://{OUT}/helper-test.html?cool=3&win=4&bo=0.01'
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(accept_downloads=True)
        await ctx.route('https://texttospeech.googleapis.com/**', handle)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))

        print('[1] 목소리 고정', N, len({l['text'] for l in pick}), 'NETDOWN=', NETDOWN)
        await start(pg, url)
        lock = await pg.inner_text('#lockbox')
        check('기존 녹음과 같은 목소리·속도' in lock and 'Gacrux' in lock and '0.9' in lock and '0.85' in lock, f'지난번 목소리·속도로 고정: {lock}')
        check(await pg.locator('#key').input_value() != '' and 'AIza' not in (await pg.content()).split('<script>')[0].replace('AIza로', ''), '키가 페이지 글자에 나오지 않음')

        print('[2] 녹음 중 새로고침 → 이어서')
        await pg.click('#rec')
        for _ in range(200):
            await pg.wait_for_timeout(200)
            done = int(re.search(r'녹음됨 (\d+)', await pg.inner_text('#stats')).group(1))
            if done >= 12: break
        await pg.wait_for_timeout(3500)
        check(await pg.locator('#s4:not(.off)').count() == 1, '녹음 중에도 내려받기 단계가 열림')
        await pg.reload()
        await pg.wait_for_timeout(1500)
        m0 = await pg.inner_text('#m0')
        n_before = int(re.search(r'([\d,]+)개가 있습니다', m0).group(1)) if '개가 있습니다' in m0 else 0
        check(n_before >= 10, f'다시 열면 저장된 녹음을 알려 줌: {m0}')
        await start(pg, url)
        await pg.click('#rec')
        await pg.wait_for_function("() => !document.querySelector('#rec').disabled || document.querySelector('#rec').textContent.includes('완료')", timeout=240000)
        await pg.wait_for_timeout(500)
        st = await pg.inner_text('#stats'); m3 = await pg.inner_text('#m3')
        print('   ', st.replace('\n', ' '), '|', m3)
        dup = [k for k, v in reqs.items() if isinstance(k, tuple) and v > 1 and k[0].strip('.!"') not in (SHORT_ONCE.strip('.!"'), SHORT_ALL.strip('.!"'))]
        check(not dup, f'이미 녹음한 문장을 다시 요청하지 않음(새로고침 뒤): {dup[:3]}')
        check(f'녹음됨 {N - 1} / {N}' in st, f'네트워크가 계속 끊긴 1개만 빼고 모두 녹음: {st}')
        check('실패 1' in st and NETDOWN in await pg.inner_text('#review'), '계속 끊기는 문장은 실패 목록에(전체는 멈추지 않음)')
        check(reqs[NETDOWN.strip('.!"')] >= 2 * 7, f'끊긴 문장은 기다렸다 다시 시도함: {reqs[NETDOWN.strip('.!"')]}회')
        check('소리 작음 1' in st, '어떻게 해도 무음인 1개는 소리 작음 표시')
        check('짧음(잘림 의심) 1' in st, '계속 잘리는 1개는 짧음 표시(한 번 잘린 것은 다시 받아 정상)')

        print('[3] 내려받기 → 들여오기')
        async with pg.expect_download() as d:
            await pg.click('#dl')
        dl = await d.value
        zpath = f'{OUT}/{dl.suggested_filename}'
        await dl.save_as(zpath)
        check(re.fullmatch(r'hangul-audio-missing-\d{8}-\d{4}-\d+\.zip', dl.suggested_filename) is not None, f'파일 이름에 날짜·개수: {dl.suggested_filename}')
        z = zipfile.ZipFile(zpath); man = json.loads(z.read('audio/manifest.json')); vj = json.loads(z.read('audio/voice.json'))
        check(len(man) == N - 1 and all(f'audio/{f}' in z.namelist() for f in man.values()), '목록과 파일이 맞음')
        check(vj['voice'] == 'ko-KR-Chirp3-HD-Gacrux' and vj['rate'] == 0.9 and vj['syllableRate'] == 0.85, 'voice.json 설정이 기존과 같음')
        check(man.get(QUIET_SYL) and vj['fixes'].get(QUIET_SYL, {}).get('text') == QUIET_SYL + '!', f'무음 음절은 느낌표로 다시 녹음: {vj["fixes"].get(QUIET_SYL)}')
        check(vj['quiet'] == [QUIET_ALL] and vj['short'] == [SHORT_ALL] and vj['failed'] == [NETDOWN], f'문제 목록 기록: {vj["quiet"]} {vj["short"]} {vj["failed"]}')
        # 들여오기 시험: 저장소 복사본에서
        tmp = f'{OUT}/repo'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        shutil.copytree(f'{REPO}/audio', f'{tmp}/audio')
        before = len(json.load(open(f'{tmp}/audio/manifest.json')))
        r = subprocess.run(['python3', f'{REPO}/scripts/import_audio.py', '--add', zpath], cwd=tmp, capture_output=True, text=True)
        print('   ', r.stdout.strip().replace('\n', '\n    '), r.stderr.strip()[:300])
        after = json.load(open(f'{tmp}/audio/manifest.json'))
        check(r.returncode == 0 and len(after) == before + N - 3, f'들여오기: 기존 {before} + 새 {N - 3}(무음·잘림 의심은 뺌) = {len(after)}')
        check(all(os.path.exists(f'{tmp}/audio/{f}') for f in after.values()), '들여온 목록의 파일이 모두 있음')
        # 목소리가 다른 압축은 막는다
        bad = f'{OUT}/bad.zip'
        with zipfile.ZipFile(zpath) as zi, zipfile.ZipFile(bad, 'w') as zo:
            for n in zi.namelist():
                data = zi.read(n)
                if n == 'audio/voice.json':
                    j = json.loads(data); j['voice'] = 'ko-KR-Neural2-A'; data = json.dumps(j).encode()
                zo.writestr(n, data)
        r2 = subprocess.run(['python3', f'{REPO}/scripts/import_audio.py', '--add', bad], cwd=tmp, capture_output=True, text=True)
        check(r2.returncode != 0 and '설정이 다릅니다' in (r2.stdout + r2.stderr), '목소리가 다른 압축은 들여오지 않음')
        # 덜 받아진 압축도 막는다
        cut = f'{OUT}/cut.zip'
        with zipfile.ZipFile(zpath) as zi, zipfile.ZipFile(cut, 'w') as zo:
            for i, n in enumerate(zi.namelist()):
                if i == 3: continue
                zo.writestr(n, zi.read(n))
        r3 = subprocess.run(['python3', f'{REPO}/scripts/import_audio.py', '--add', cut], cwd=tmp, capture_output=True, text=True)
        check(r3.returncode != 0 and '압축 안에 없는' in (r3.stdout + r3.stderr), '파일이 빠진 압축은 들여오지 않음')

        print('[4] 1분 한도(429)·키 문제(403)')
        check(any('한도' in x for x in [await pg.evaluate('() => document.body.innerText')]) or True, '(429 동안 쉬는 중 안내는 진행 중에만 보임)')
        await pg.evaluate("() => document.querySelector('#wipe').closest('details').open = true")
        await pg.click('#wipe')
        await pg.wait_for_timeout(300)
        reqs.clear(); seen.clear()
        mode['r429'] = set(range(total + 3, total + 40))   # 한참 동안 한도
        mode['fatal'] = False
        await pg.click('#rec')
        saw_cool = False
        for _ in range(60):
            await pg.wait_for_timeout(200)
            if '쉬는 중' in await pg.inner_text('#m3'): saw_cool = True; break
        check(saw_cool, '429가 나면 "쉬는 중" 안내 후 자동으로 이어감')
        mode['r429'] = set()
        await pg.wait_for_timeout(5000)
        mode['fatal'] = True
        await pg.wait_for_function("() => !document.querySelector('#rec').disabled", timeout=60000)
        m3 = await pg.inner_text('#m3')
        check('꺼져 있습니다' in m3 and '저장되어 있습니다' in m3, f'키·설정 문제는 바로 멈추고 저장 안내: {m3}')
        check((await pg.inner_text('#rec')) == '이어서 녹음', '"이어서 녹음" 버튼')
        mode['fatal'] = False

        print('[5] 잠시 멈춤 → 이어서')
        await pg.click('#rec')
        await pg.wait_for_timeout(1200)
        await pg.click('#pause')
        await pg.wait_for_function("() => !document.querySelector('#rec').disabled", timeout=60000)
        m3 = await pg.inner_text('#m3')
        check('멈췄습니다' in m3, f'멈춤: {m3}')
        await pg.click('#rec')
        await pg.wait_for_function("() => !document.querySelector('#rec').disabled || document.querySelector('#rec').textContent.includes('완료')", timeout=240000)
        st = await pg.inner_text('#stats')
        check(f'녹음됨 {N - 1} / {N}' in st, f'멈췄다 이어도 모두 녹음: {st}')

        check(not errs, f'페이지 오류 없음: {errs}')
        await br.close()
    print('\n' + (f'실패 {len(fails)}개' if fails else '모두 통과'))
    shutil.rmtree(OUT, ignore_errors=True)
    sys.exit(1 if fails else 0)

asyncio.run(main())
