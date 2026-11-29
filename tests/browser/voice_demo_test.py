"""목소리 견본 비교 v2(tools/voice-demo.html) 시험: 세 서비스를 가짜로 바꿔 흐름을 확인한다.

- 지금 앱 녹음 칸: 키 없이 바로 들림
- 타입캐스트: 목소리 목록(v3) → 여성·아이 용도 두 개 자동 선택 → 견본(묶음별 감정이 요청에 들어감)
- ElevenLabs: 모델 목록에서 eleven_v4, 한국어 공유 목소리는 내 목소리에 추가한 뒤 그 id로 요청
- 수퍼톤: 목록은 되지만 소리 요청이 브라우저에서 막힌 상황 → Cloud Shell 스크립트 내려받기 → 실제로 실행(가짜 서버)
  → 결과 zip 불러오기
- 가리고 듣기, ★·어색함·↻, 결과 압축(키 없음), 저장된 견본 재사용
실제 서비스에는 요청하지 않는다. 필요: playwright(chromium), ffmpeg.

    npm run voice-demo && python3 -I tests/browser/voice_demo_test.py
"""
import asyncio, json, os, re, shutil, subprocess, sys, tempfile, threading, zipfile
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright

REPO = Path(__file__).resolve().parents[2]
OUT = tempfile.mkdtemp(prefix='voice-demo-test-')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.8',
                '-filter_complex', '[0]atrim=0:0.4[s];[1]volume=6[t];[s][t]concat=n=2:v=0:a=1', '-ar', '24000', '-ac', '1', '-b:a', '32k', f'{OUT}/a.mp3'], check=True)
MP3 = open(f'{OUT}/a.mp3', 'rb').read()
html = (REPO / 'tools/voice-demo.html').read_text()
N = len(json.loads(re.search(r'const LINES = (\[.*?\]);', html).group(1)))
NCUR = len(json.loads(re.search(r'const CURRENT = (\{.*?\});', html, re.S).group(1)))
calls = Counter(); bodies = []

class ST(BaseHTTPRequestHandler):   # 수퍼톤 가짜 서버(Cloud Shell 스크립트가 부른다)
    def log_message(self, *a): pass
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
        ok = self.headers.get('x-sup-api-key') == 'SUPKEY' and '/v1/text-to-speech/' in self.path
        calls['st-script'] += 1; bodies.append(('st', body))
        self.send_response(200 if ok else 401); self.send_header('Content-Type', 'audio/mpeg' if ok else 'application/json'); self.end_headers()
        self.wfile.write(MP3 if ok else b'{"detail":"invalid api key"}')
srv = ThreadingHTTPServer(('127.0.0.1', 0), ST); threading.Thread(target=srv.serve_forever, daemon=True).start()
ST_URL = f'http://127.0.0.1:{srv.server_address[1]}'

async def handle(route):
    r = route.request; u = r.url
    if u.startswith(ST_URL):
        if r.method == 'GET':
            v = lambda i, g, styles: {'voice_id': f'st{i}', 'name': f'수퍼{i}', 'age': 'young-adult', 'gender': g, 'use_case': 'narration', 'use_cases': ['narration'], 'language': ['ko'], 'styles': styles, 'models': ['sona_speech_1', 'sona_speech_2'], 'samples': []}
            return await route.fulfill(json={'items': [v(1, 'female', ['neutral', 'happy']), v(2, 'female', ['neutral']), v(3, 'male', ['neutral'])], 'total': 3})
        return await route.abort('failed')   # 소리 요청은 브라우저에서 막힘
    if 'typecast' in u:
        if r.headers.get('x-api-key') != 'TCKEY': return await route.fulfill(status=401, body='{"message":"Invalid API key"}')
        if r.method == 'GET':
            v = lambda i, g, age, uc: {'voice_id': f'tc_{i}', 'voice_name': {'eng': f'V{i}', 'kor': f'목소리{i}'}, 'gender': g, 'age': age, 'use_cases': uc, 'models': [{'version': 'ssfm-v31', 'emotions': ['normal', 'happy', 'toneup']}], 'voice_type': 'original', 'preview_url': None}
            return await route.fulfill(json=[v(1, 'male', 'young_adult', ['Ads']), v(2, 'female', 'young_adult', ['Ads']), v(3, 'female', 'young_adult', ['Kids', 'Audiobook']), v(4, 'female', 'child', ['Kids'])])
        calls['tc'] += 1; bodies.append(('tc', json.loads(r.post_data)))
        return await route.fulfill(body=MP3, headers={'Content-Type': 'audio/mpeg'})
    if 'elevenlabs' in u:
        k = r.headers.get('xi-api-key')
        if k not in ('ELKEY', 'ELTTS'): return await route.fulfill(status=401, body='{"detail":{"status":"invalid_api_key","message":"Invalid API key"}}')
        if k == 'ELTTS' and '/v1/text-to-speech/' not in u:   # 소리 만들기만 허용한 키
            return await route.fulfill(status=401, body='{"detail":{"status":"missing_permissions","message":"The API key you used is missing the permission voices_read to execute this operation."}}')
        if u.endswith('/v1/models'): return await route.fulfill(json=[{'model_id': 'eleven_multilingual_v2', 'can_do_text_to_speech': True}, {'model_id': 'eleven_v4_turbo', 'can_do_text_to_speech': True}, {'model_id': 'eleven_v4', 'can_do_text_to_speech': True}])
        if '/v2/voices' in u: return await route.fulfill(json={'voices': [{'voice_id': 'mine1', 'name': 'Rachel', 'category': 'premade', 'labels': {'gender': 'female', 'age': 'young'}, 'preview_url': None}]})
        if '/v1/shared-voices' in u: return await route.fulfill(json={'voices': [{'voice_id': 'shP', 'public_owner_id': 'ownP', 'name': '유나', 'gender': 'female', 'age': 'young', 'use_case': 'narrative_story', 'free_users_allowed': False, 'rate': 2, 'preview_url': None}, {'voice_id': 'sh1', 'public_owner_id': 'own1', 'name': '민지', 'gender': 'female', 'age': 'young', 'use_case': 'narrative_story', 'accent': 'standard', 'free_users_allowed': True, 'preview_url': None}]})
        if '/v1/voices/add/own1/sh1' in u: calls['el-add'] += 1; return await route.fulfill(json={'voice_id': 'lib-sh1'})
        if '/v1/text-to-speech/PAYWALL' in u:
            return await route.fulfill(status=402, body='{"detail":{"status":"payment_required","message":"This voice is not available for free users. Upgrade to use it. It has a credit multiplier."}}')
        calls['el'] += 1; calls['el:' + u.split('/v1/text-to-speech/')[1].split('?')[0]] += 1; b = json.loads(r.post_data); bodies.append(('el', b)); calls['elm:' + b['model_id']] += 1
        return await route.fulfill(body=MP3, headers={'Content-Type': 'audio/mpeg'})
    return await route.fulfill(status=404, body='?')

fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok: fails.append(msg)

async def main():
    url = (REPO / 'tools/voice-demo.html').as_uri() + '?bo=0.001&st=' + ST_URL
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(accept_downloads=True, viewport={'width': 1300, 'height': 1000})
        for pat in ('https://api.typecast.ai/**', 'https://api.elevenlabs.io/**', ST_URL + '/**'):
            await ctx.route(pat, handle)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(1500)

        print('[0] 지금 앱 녹음(키 없이)')
        cur = await pg.locator('#board button[data-play$="|current"]').count()
        check(cur == NCUR and NCUR > 0, f'지금 앱 녹음 {cur}/{NCUR}개가 바로 들림')

        print('[1] 키·목소리')
        await pg.fill('#k-typecast', 'TCKEY'); await pg.fill('#k-eleven', 'ELKEY'); await pg.fill('#k-supertone', 'SUPKEY')
        await pg.click('#load')
        await pg.wait_for_function("() => !document.querySelector('#load').disabled", timeout=60000)
        sv = await pg.inner_text('#svcs')
        check('✓ 목소리 4개' in sv and '모델 v4, v4 Turbo' in sv and '✓ 목소리 3개' in sv, f'세 서비스 목록 · ElevenLabs 모델 v4·Turbo')
        names = sv.split('비교할 칸:')[1]
        check('목소리3' in names and '목소리4' in names and '목소리1' not in names, f'타입캐스트는 여성·아이 용도 두 개 자동 선택: {names.strip()}')
        check('유료 전용' in sv and '유나' not in names and '기본 목소리(무료)' in sv, '유료 전용 공유 목소리는 표시만 하고 자동으로 고르지 않음')
        check('민지 (v4)' in names and '민지 (v4 Turbo)' in names and 'Rachel (v4)' in names and '수퍼1' in names and '수퍼3' not in names, f'ElevenLabs는 같은 목소리를 v4·Turbo 두 칸 + 다른 목소리 v4: {names.strip()}')
        await pg.select_option('select[data-set="typecast|대사|emotion"]', 'toneup')

        print('[2] 견본 만들기')
        await pg.click('#make')
        await pg.wait_for_function("() => !document.querySelector('#make').disabled && /완료|멈춤/.test(document.querySelector('#m4').textContent)", timeout=180000)
        m4 = await pg.inner_text('#m4')
        check(calls['tc'] == 2 * N, f'타입캐스트 {calls["tc"]}회 = 2목소리 × {N}')
        check(calls['el-add'] == 1 and calls['el:lib-sh1'] == 2 * N and calls['el'] == 3 * N, f'공유 목소리는 두 칸이어도 한 번만 추가: add {calls["el-add"]}, lib-sh1 {calls["el:lib-sh1"]}')
        check(calls['elm:eleven_v4_turbo'] == N and calls['elm:eleven_v4'] == 2 * N, f'칸마다 모델: v4 {calls["elm:eleven_v4"]}, Turbo {calls["elm:eleven_v4_turbo"]}')
        tcb = [b for k, b in bodies if k == 'tc']
        check(any(b['prompt'].get('emotion_preset') == 'toneup' for b in tcb) and any(b['prompt'].get('emotion_type') == 'smart' for b in tcb) and all(b['language'] == 'kor' and b['model'] == 'ssfm-v31' for b in tcb), '타입캐스트: 묶음별 감정(대사 toneup, 설명 smart), 한국어, ssfm-v31')
        check(all(b['language_code'] == 'ko' for k, b in bodies if k == 'el'), 'ElevenLabs: ko')
        check('수퍼톤' in m4 and '브라우저에서 바로' in m4 and await pg.evaluate("() => document.querySelector('#shellbox').open"), f'수퍼톤만 멈추고 Cloud Shell 안내: {m4}')

        print('[3] Cloud Shell 스크립트(수퍼톤)')
        async with pg.expect_download() as d:
            await pg.click('#dlpy')
        py = f'{OUT}/voice_demo_gen.py'; await (await d.value).save_as(py)
        src = open(py).read()
        check(not any(k in src for k in ('TCKEY', 'ELKEY', 'SUPKEY')), '스크립트에 키가 들어 있지 않음')
        # 못 만든 견본(수퍼톤)만 들어 있으니 수퍼톤 키 하나만 묻는다
        r = subprocess.run([sys.executable, '-I', py], input='SUPKEY\n', capture_output=True, text=True, cwd=OUT, timeout=180)
        zc = f'{OUT}/voice-demo-clips.zip'
        check(r.returncode == 0 and os.path.exists(zc) and calls['st-script'] == 2 * N and f'{2 * N} / {2 * N}' in r.stdout, f'스크립트 실행: 수퍼톤 {calls["st-script"]}회 {r.stdout[-90:]} {r.stderr[-200:]}')
        stb = [b for k, b in bodies if k == 'st']
        check(all(b['language'] == 'ko' and b['model'] == 'sona_speech_2' and b['output_format'] == 'mp3' for b in stb) and any(b.get('style') == 'happy' for b in stb), '수퍼톤 요청: ko, 가장 새 모델, mp3, 대사는 happy')
        await pg.set_input_files('#loadzip', zc)
        await pg.wait_for_function("() => /불러왔습니다/.test(document.querySelector('#m4').textContent)", timeout=60000)
        check(f'견본 {2 * N}개를 불러왔습니다' in await pg.inner_text('#m4'), '스크립트 결과 zip 불러오기')

        print('[4] 가리고 듣기·고르기')
        heads = await pg.eval_on_selector_all('#board tr[data-row="0"] .blindtag', 'els => els.map(e => e.textContent)')
        check(heads == ['가', '나', '다', '라', '마', '바', '사', '아'], f'가리고 들을 때 칸 이름 대신 가나다(8칸): {heads}')
        await pg.locator('#board tr[data-row="0"] button[data-pick]').first.click()
        await pg.locator('#board tr[data-row="1"] input[data-odd]').first.check()
        check(await pg.locator('#board button[data-again]').count() == 0, '가리고 들을 때는 ↻도 숨김(지금 녹음 칸이 티 나지 않게)')
        await pg.uncheck('#blind')
        await pg.click('#beep'); await pg.wait_for_timeout(500)
        note = await pg.inner_text('#playnote')
        check('소리 엔진' in note, f'소리 확인 버튼이 상태를 알려 줌: {note[:80]}')
        await pg.locator('#board button[data-play$="|current"]').first.click(); await pg.wait_for_timeout(300)
        board = await pg.inner_text('#board')
        check('지금 앱 녹음' in board and '목소리3 · 타입캐스트' in board and '수퍼1 · 수퍼톤' in board and '앞 빈 시간 0.4' in board, '가리기를 풀면 칸 이름·앞 빈 시간')

        print('[5] 결과 파일')
        await pg.fill('#memo', '메모')
        async with pg.expect_download() as d:
            await pg.click('#dlres')
        zp = f'{OUT}/res.zip'; await (await d.value).save_as(zp)
        z = zipfile.ZipFile(zp); raw = z.read('results.json').decode(); res = json.loads(raw)
        check(res['version'] == 2 and len(res['rows']) == N and {c['svc'] for c in res['cols']} == {'current', 'typecast', 'eleven', 'supertone'}, '결과: 줄·칸(네 종류)')
        check(not any(k in raw for k in ('TCKEY', 'ELKEY', 'SUPKEY')), '결과 파일에 키 없음')
        check(any(c['voiceId'] == 'sh1' for c in res['cols']), '결과에는 원래 공유 목소리 id')
        nclips = len([n for n in z.namelist() if n.startswith('clips/')])
        check(nclips == NCUR + 7 * N, f'견본 소리 {nclips}개 = 지금 {NCUR} + 7칸 × {N}')

        print('[6] 저장된 견본 재사용')
        snap = dict(calls)
        await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.fill('#k-typecast', 'TCKEY'); await pg.fill('#k-eleven', 'ELKEY')
        await pg.click('#load'); await pg.wait_for_function("() => !document.querySelector('#load').disabled", timeout=60000)
        await pg.click('#make')
        await pg.wait_for_function("() => !document.querySelector('#make').disabled && /완료/.test(document.querySelector('#m4').textContent)", timeout=120000)
        extra = {k: calls[k] - snap.get(k, 0) for k in ('tc', 'el')}
        check(extra == {'tc': 0, 'el': 0}, f'다시 열어도 같은 설정이면 다시 요청하지 않음: {extra}')
        print('[7] 소리 만들기만 허용한 ElevenLabs 키')
        pg2 = await ctx.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
        await pg2.goto(url); await pg2.wait_for_timeout(800)
        await pg2.fill('#k-eleven', 'ELTTS'); await pg2.click('#load')
        await pg2.wait_for_function("() => !document.querySelector('#load').disabled", timeout=60000)
        sv2 = await pg2.inner_text('#svcs')
        check('voices_read' in sv2 and '목소리 ID를 직접' in sv2 and '모델 v4, v4 Turbo' in sv2, f'권한 이유를 그대로 보여 주고, 모델은 v4·Turbo로 진행: {sv2[:300]}')
        await pg2.fill('#el-manual', 'abcDEF1234567890xyzQ')
        await pg2.click('button[data-manual="eleven"]:not([data-model])'); await pg2.click('button[data-manual="eleven"][data-model]')
        before = calls['el:abcDEF1234567890xyzQ']
        await pg2.click('#make')
        await pg2.wait_for_function("() => !document.querySelector('#make').disabled && /완료/.test(document.querySelector('#m4').textContent)", timeout=120000)
        check(calls['el:abcDEF1234567890xyzQ'] - before == 2 * N, f'직접 넣은 목소리 ID로 v4·Turbo 견본: {calls["el:abcDEF1234567890xyzQ"] - before}')
        print('[8] 무료 플랜에서 막힌 목소리(402)')
        pg3 = await ctx.new_page(); pg3.on('pageerror', lambda e: errs.append(str(e)))
        await pg3.goto(url); await pg3.wait_for_timeout(800)
        await pg3.fill('#k-eleven', 'ELKEY'); await pg3.click('#load')
        await pg3.wait_for_function("() => !document.querySelector('#load').disabled", timeout=60000)
        await pg3.fill('#el-manual', 'PAYWALL0000000000000')
        await pg3.click('button[data-manual="eleven"]:not([data-model])')
        await pg3.evaluate("() => localStorage.setItem('x', '1')")
        await pg3.click('#make')
        await pg3.wait_for_function("() => !document.querySelector('#make').disabled && /완료|멈춤/.test(document.querySelector('#m4').textContent)", timeout=120000)
        m = await pg3.inner_text('#m4')
        check('무료 플랜에서는 이 목소리' in m and 'not available for free users' in m and '크레딧이 부족' not in m, f'402는 "크레딧 부족"이 아니라 무료 제한 이유를 그대로: {m[:200]}')
        cells = await pg3.inner_text('#board')
        check('무료 플랜에서는' in cells and await pg3.locator('#board button[data-play*="eleven"]').count() >= 3 * N, '막힌 칸만 멈추고 같은 서비스의 다른 칸(민지 v4·Turbo, Rachel)은 견본 완성')
        check(not errs, f'페이지 오류 없음: {errs}')
        if os.environ.get('SHOT'):
            await pg.check('#blind'); await pg.select_option('#filter', '낱말'); await pg.screenshot(path=os.environ['SHOT'], full_page=True)
        await br.close()
    srv.shutdown(); shutil.rmtree(OUT, ignore_errors=True)
    print('\n' + (f'실패 {len(fails)}개' if fails else '모두 통과'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
