"""녹음 도우미가 만든 hangul-audio.zip을 audio/ 원본 폴더로 들여온다.

    python3 scripts/import_audio.py ~/Downloads/hangul-audio.zip

- 압축 안의 경로는 audio/*.mp3, audio/*.json 만 받는다.
- ffmpeg가 있으면 최대 음량을 재서 거의 무음(-20dB 미만)인 녹음은 목록에서 빼고 알려 준다
  (빠진 문장은 앱에서 iPad 음성으로 읽는다).
- 끝나면 npm run audio:pack 으로 앱용 묶음 파일을 만든다.
"""
import json, os, re, shutil, subprocess, sys, zipfile

src, dst = sys.argv[1], 'audio'
z = zipfile.ZipFile(src)
for n in z.namelist():
    if not re.fullmatch(r'audio/[0-9a-f]{8,40}\.mp3|audio/(manifest|voice)\.json', n):
        sys.exit(f'예상하지 못한 파일이 들어 있습니다: {n}')
os.makedirs(dst, exist_ok=True)
for n in os.listdir(dst):
    if n.endswith('.mp3'):
        os.remove(os.path.join(dst, n))
for n in z.namelist():
    with z.open(n) as f, open(os.path.join(dst, os.path.basename(n)), 'wb') as o:
        shutil.copyfileobj(f, o)

man = json.load(open(f'{dst}/manifest.json'))
meta = json.load(open(f'{dst}/voice.json'))

def peak(path):
    try:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        m = re.search(r'max_volume: ([-\d.]+)', o)
        return float(m.group(1)) if m else 0.0
    except FileNotFoundError:
        return 0.0

silent = sorted(t for t, f in man.items() if peak(f'{dst}/{f}') < -20)
keep = {t: f for t, f in man.items() if t not in silent}
for f in set(man.values()) - set(keep.values()):
    os.remove(f'{dst}/{f}')
json.dump(keep, open(f'{dst}/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))
meta['excludedSilent'] = silent
json.dump(meta, open(f'{dst}/voice.json', 'w'), ensure_ascii=False, indent=2)
print(f"들여옴: {len(keep)}개 (목소리 {meta.get('voice')}), 무음이라 뺀 것: {len(silent)}개 {silent}")
print(f"고쳐 녹음된 것: {len(meta.get('fixes', {}))}개, 보호자가 어색하다고 표시: {meta.get('flagged', [])}")
