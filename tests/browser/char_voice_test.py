"""멍이·냥이 목소리 도우미 시험(가짜 ElevenLabs): 목소리 찾기 → 고르기 → 녹음 → 압축 → import_audio.py --add 로 들여오기.
쓰는 법: npm run char-voice && python3 tests/browser/char_voice_test.py"""
import asyncio, json, os, shutil, subprocess, sys, tempfile, zipfile, glob
from playwright.async_api import async_playwright

ROOT = __file__.rsplit('/tests/', 1)[0]
fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

MP3 = open(sorted(glob.glob(f'{ROOT}/audio/*.mp3'))[0], 'rb').read()
VOICES = [{'voice_id': 'v_dog', 'public_owner_id': 'o1', 'name': '씩씩한 아이', 'gender': 'male', 'age': 'young', 'use_case': 'characters_animation', 'preview_url': 'https://example.invalid/p1.mp3', 'verified_languages': [{'language': 'ko', 'preview_url': 'https://example.invalid/p1ko.mp3'}]},
          {'voice_id': 'v_cat', 'public_owner_id': 'o2', 'name': '새침한 소녀', 'gender': 'female', 'age': 'young', 'use_case': 'characters_animation', 'preview_url': 'https://example.invalid/p2.mp3'}]

async def main():
    calls = {'tts': 0, 'add': 0, 'search': None, 'tts_voices': set()}
    async def api(route):
        u = route.request.url
        if '/v1/user/subscription' in u: return await route.fulfill(json={'character_limit': 40000, 'character_count': 36000, 'voice_slots_used': 2, 'voice_limit': 10})
        if '/v1/shared-voices' in u: calls['search'] = u; return await route.fulfill(json={'voices': VOICES, 'has_more': False, 'total_count': 2})
        if '/v1/voices/add/' in u: calls['add'] += 1; return await route.fulfill(json={'voice_id': 'lib_' + u.rsplit('/', 1)[1]})
        if '/v1/text-to-speech/' in u:
            calls['tts'] += 1; calls['tts_voices'].add(u.split('/v1/text-to-speech/')[1].split('?')[0])
            return await route.fulfill(body=MP3, headers={'Content-Type': 'audio/mpeg'})
        return await route.fulfill(status=404, body='{}')
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(accept_downloads=True)
        pg = await ctx.new_page()
        await pg.route('https://api.elevenlabs.io/**', api)
        await pg.route('https://example.invalid/**', lambda r: r.fulfill(body=MP3, headers={'Content-Type': 'audio/mpeg'}))
        await pg.goto('file://' + ROOT + '/tools/char-voice.html')
        n = int(await pg.locator('#nlines').inner_text())
        check(n == 15, f'캐릭터 대사 수: {n}')
        await pg.fill('#key', 'sk_test'); await pg.click('#go'); await pg.wait_for_timeout(300)
        check('남은 크레딧 4,000' in await pg.locator('#m1').inner_text(), '연결: 남은 크레딧 표시')
        await pg.click('#search'); await pg.wait_for_timeout(300)
        check(calls['search'] and 'language=ko' in calls['search'] and 'use_cases=characters_animation' in calls['search'], f'한국어 캐릭터 목소리 찾기: {calls["search"]}')
        check(await pg.locator('#list tbody tr').count() == 2, '찾은 목소리 2개')
        await pg.locator('#list tbody tr').nth(0).locator('button.dog').click()
        check(await pg.locator('#rec').is_disabled(), '하나만 고르면 녹음 못 함')
        await pg.locator('#list tbody tr').nth(1).locator('button.cat').click()
        await pg.click('#hear-dog'); await pg.wait_for_timeout(300)
        check(calls['add'] == 1 and calls['tts'] == 1, '한 줄 들어보기: 내 목소리에 더하고 한 줄만')
        await pg.click('#rec')
        await pg.wait_for_function("document.querySelector('#m4').textContent.includes('다 녹음')", timeout=10000)
        check(calls['tts'] == 1 + n and calls['add'] == 2, f'모두 녹음: 요청 {calls["tts"]}번, 더하기 {calls["add"]}번')
        check(calls['tts_voices'] == {'lib_v_dog', 'lib_v_cat'}, f'멍이·냥이 목소리로 각각: {calls["tts_voices"]}')
        async with pg.expect_download() as d:
            await pg.click('#dl')
        zpath = os.path.join(tempfile.mkdtemp(), 'chars.zip'); await (await d.value).save_as(zpath)
        await b.close()
    z = zipfile.ZipFile(zpath)
    man = json.loads(z.read('audio/manifest.json')); meta = json.loads(z.read('audio/voice.json'))
    check(len(man) == n and set(meta['characters']) == {'dog', 'cat'}, f'압축: {len(man)}줄, 캐릭터 {list(meta["characters"])}')
    # 들여오기(작업 사본에서)
    tmp = tempfile.mkdtemp(); shutil.copytree(f'{ROOT}/audio', f'{tmp}/audio'); shutil.copytree(f'{ROOT}/scripts', f'{tmp}/scripts')
    r = subprocess.run([sys.executable, 'scripts/import_audio.py', '--add', zpath], cwd=tmp, capture_output=True, text=True)
    check(r.returncode == 0, f'import --add 성공(목소리가 달라도 --force 없이): {r.stdout[-200:]} {r.stderr[-300:]}')
    vm = json.load(open(f'{tmp}/audio/voice.json')); mm = json.load(open(f'{tmp}/audio/manifest.json'))
    check(vm.get('voice') and set(vm.get('characters', {})) == {'dog', 'cat'}, f"진행 목소리 정보 유지 + 캐릭터 기록: {vm.get('voice')}, {list(vm.get('characters', {}))}")
    check(all(mm.get(t) == f for t, f in man.items()), '캐릭터 대사가 manifest에 들어감')
    print('모두 통과' if not fails else f'실패 {len(fails)}개')
    sys.exit(1 if fails else 0)

asyncio.run(main())
