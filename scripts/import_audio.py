"""녹음 도우미가 만든 압축 파일(hangul-audio*.zip)을 audio/ 원본 폴더로 들여온다.

    python3 scripts/import_audio.py ~/Downloads/hangul-audio.zip          (통째 교체)
    python3 scripts/import_audio.py --add ~/Downloads/hangul-audio-missing-….zip    (빠진 것만 녹음한 것을 기존 녹음에 더하기)
    --force : 더하기인데 목소리·속도가 기존 녹음과 달라도 들여온다(보통은 멈춘다)

- 압축 안의 경로는 audio/<해시>.mp3, audio/manifest.json, audio/voice.json 만 받는다.
- 목록(manifest)이 가리키는 파일이 압축 안에 모두 있는지 먼저 확인한 뒤에야 audio/를 건드린다.
- ffmpeg가 있으면 녹음마다 최대 음량을 재서, 거의 무음(-20dB 미만)이거나 열 수 없는 녹음은 빼고 알려 준다.
  도우미가 '잘림 의심'으로 표시한 녹음도 뺀다
  (빠진 문장은 앱에서 iPad 음성으로 읽고, 다음 '빠진 것만' 도우미에 다시 들어간다).
- 끝나면 아직 녹음이 없는 문장 수를 알려 준다. 그다음 npm run audio:pack(또는 build)으로 앱용 묶음을 만든다.
"""
import json, os, re, shutil, subprocess, sys, zipfile

args = [a for a in sys.argv[1:] if not a.startswith('--')]
add, force = '--add' in sys.argv, '--force' in sys.argv
if len(args) != 1:
    sys.exit(__doc__)
src, dst = args[0], 'audio'

z = zipfile.ZipFile(src)
names = z.namelist()
for n in names:
    if not re.fullmatch(r'audio/[0-9a-f]{8,40}\.mp3|audio/(manifest|voice)\.json', n):
        sys.exit(f'예상하지 못한 파일이 들어 있습니다: {n}')
if 'audio/manifest.json' not in names or 'audio/voice.json' not in names:
    sys.exit('압축 안에 manifest.json 또는 voice.json이 없습니다. 녹음 도우미의 "압축 파일 내려받기"로 만든 파일인지 확인해 주세요.')
man = json.loads(z.read('audio/manifest.json'))
meta = json.loads(z.read('audio/voice.json'))
lost = sorted(t for t, f in man.items() if f'audio/{f}' not in names)
if lost:
    sys.exit(f'목록에는 있는데 압축 안에 없는 녹음이 {len(lost)}개 있습니다(파일이 덜 내려받아졌을 수 있음): {lost[:5]}')

old_man = json.load(open(f'{dst}/manifest.json')) if add and os.path.exists(f'{dst}/manifest.json') else {}
old_meta = json.load(open(f'{dst}/voice.json')) if add and os.path.exists(f'{dst}/voice.json') else {}
if add and old_meta.get('voice'):
    diff = [(k, old_meta.get(k), meta.get(k)) for k in ('voice', 'rate', 'syllableRate') if old_meta.get(k) != meta.get(k)]
    if diff and not force:
        sys.exit('기존 녹음과 설정이 다릅니다: ' + ', '.join(f'{k} 기존 {a} → 새 {b}' for k, a, b in diff)
                 + '\n그대로 섞으려면 --force 를 붙이세요(앱 안에서 목소리나 빠르기가 섞입니다).')

print(f"압축: 녹음 {len(man)}개" + (f" (도우미 목록 {meta.get('ofLines')}개 중)" if meta.get('ofLines') else '')
      + f" · 목소리 {meta.get('voice')} · 도우미 빌드 {meta.get('helperBuild', '-')}")

os.makedirs(dst, exist_ok=True)
if not add:
    for n in os.listdir(dst):
        if n.endswith('.mp3'):
            os.remove(os.path.join(dst, n))
for n in names:
    if n.endswith('.mp3'):
        with z.open(n) as f, open(os.path.join(dst, os.path.basename(n)), 'wb') as o:
            shutil.copyfileobj(f, o)

def peak(path):
    """최대 음량(dB). ffmpeg가 없으면 None(검사 생략), 열 수 없으면 -99."""
    try:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    except FileNotFoundError:
        return None
    m = re.search(r'max_volume: ([-\d.]+)', o)
    return float(m.group(1)) if m else -99.0

checked = {t: peak(f'{dst}/{f}') for t, f in man.items()}
if any(v is None for v in checked.values()):
    print('주의: ffmpeg가 없어 무음 검사를 건너뜁니다.')
bad = sorted(t for t, v in checked.items() if v is not None and v < -20)
# 도우미가 '너무 짧음(잘림 의심)'으로 표시한 것도 뺀다: 잘린 소리보다 iPad 음성이 낫고, 다음 '빠진 것만' 도우미에 다시 들어간다
cut = sorted(set(meta.get('short', [])) & set(man) - set(bad))
bad = sorted(set(bad) | set(cut))
keep = {t: f for t, f in man.items() if t not in bad}
for f in set(man.values()) - set(keep.values()):
    p = f'{dst}/{f}'
    if os.path.exists(p) and f not in old_man.values():
        os.remove(p)

if add:
    new_count = len(keep)
    replaced = sorted(set(keep) & set(old_man))
    keep = {**old_man, **keep}
    meta = {**old_meta,
            'fixes': {**old_meta.get('fixes', {}), **meta.get('fixes', {})},
            'flagged': old_meta.get('flagged', []) + meta.get('flagged', []),
            'lines': len(keep), 'addedAt': meta.get('createdAt'),
            'lastAdd': {k: meta.get(k) for k in ('helperBuild', 'lines', 'ofLines', 'quiet', 'short', 'long', 'failed', 'rateIgnoredBy') if k in meta}}
    print(f'더한 녹음: {new_count}개' + (f' (기존 것을 새로 바꾼 것 {len(replaced)}개)' if replaced else ''))
meta['excludedSilent'] = bad
json.dump(keep, open(f'{dst}/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(meta, open(f'{dst}/voice.json', 'w'), ensure_ascii=False, indent=2)

print(f"들여옴: 전체 {len(keep)}개 (목소리 {meta.get('voice')})")
print(f"무음·열 수 없음·잘림 의심이라 뺀 것: {len(bad)}개 {bad[:20]}")
src_meta = meta.get('lastAdd', meta)
for k, label in (('long', '너무 김(들어 보고 이상하면 알려 주세요)'), ('failed', '도우미에서 녹음 실패')):
    if src_meta.get(k):
        print(f"{label}: {len(src_meta[k])}개 {src_meta[k][:20]}")
if meta.get('flagged'):
    print(f"보호자가 어색하다고 표시: {meta['flagged']}")

# 아직 녹음이 없는 문장 수(앱 목록 기준)
try:
    r = subprocess.run(['npx', 'tsx', 'scripts/build-voice-helper.ts', '--check'], capture_output=True, text=True, timeout=120)
    print(r.stdout.strip() if r.returncode == 0 else '(빠진 녹음 수 확인을 건너뜀: 저장소 폴더에서 실행해 주세요)')
except Exception as e:  # noqa: BLE001
    print(f'(빠진 녹음 수 확인을 건너뜀: {e})')
print('다음: npm run audio:pack (또는 npm run build)')
