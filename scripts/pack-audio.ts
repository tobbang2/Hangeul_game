// 녹음 원본(audio/*.mp3 + manifest.json)을 앱용 묶음 파일 몇 개로 합친다(5차: 종류별로 나눔).
//   public/audio/pack-<이름>.mp3 : mp3를 이어 붙인 것
//   public/audio/pack.json        : { version, files: [파일 이름…], sizes: [바이트…], clips: { 문장: [파일 번호, 시작 위치, 길이] } }
//   version은 묶음 내용의 해시: 녹음이 바뀌면 앱이 녹음을 새로 받는다(시작 화면에 진행 표시).
// 묶음을 나누는 까닭: 처음 소리를 내려고 24MB를 다 받지 않게(안내 묶음은 작아서 곧바로 준비된다).
// 파일 수천 개 대신 몇 개만 받으면 되고, 오프라인 저장(PWA)도 단순하다.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { WORD_DATA } from '../src/content/wordData';
import { allLines, norm } from '../src/audio/lines';

const SRC = 'audio', OUT = 'public/audio';
mkdirSync(OUT, { recursive: true });
if (!existsSync(join(SRC, 'manifest.json'))) {
  writeFileSync(join(OUT, 'pack.json'), JSON.stringify({ files: [], clips: {} }));
  console.log('녹음 원본이 없어 빈 묶음을 만들었습니다(앱은 iPad 음성을 씁니다).');
  process.exit(0);
}
const manifest: Record<string, string> = JSON.parse(readFileSync(join(SRC, 'manifest.json'), 'utf8'));
// 종류 → 묶음(나머지·옛 문장은 안내 묶음)
// 5.1차: 낱말이 들어간 대사는 놀이별 묶음(그 놀이를 할 때만 필요)
const GROUP: Record<string, string> = { 낱말: 'words', 뜻: 'talk', 수수께끼: 'talk', 음절: 'syllables', 문장: 'sentences', 덩어리: 'sentences',
  '퍼즐 대사': 'puzzle', '짝 대사': 'match', '색칠 대사': 'color', '끝말 대사': 'chain' };
const FILES = ['guide', 'words', 'talk', 'syllables', 'sentences', 'puzzle', 'match', 'color', 'chain'];
const kindOf = new Map(allLines(WORD_DATA).map(l => [norm(l.text), l.kind]));
let dropped = 0;
const clips: Record<string, [number, number, number]> = {};
const parts: Buffer[][] = FILES.map(() => []);
const offs = FILES.map(() => 0);
const seen = new Map<string, [number, number, number]>();
for (const [text, file] of Object.entries(manifest)) {
  // 지금 앱이 쓰지 않는 옛 대사(다듬기 전 문장 등)는 묶음에 넣지 않는다
  if (!kindOf.has(norm(text))) { dropped++; continue; }
  const f = FILES.indexOf(GROUP[kindOf.get(norm(text)) ?? ''] ?? 'guide');
  const key = `${f}:${file}`;
  if (!seen.has(key)) {
    const b = readFileSync(join(SRC, file));
    seen.set(key, [f, offs[f], b.length]);
    parts[f].push(b); offs[f] += b.length;
  }
  clips[text] = seen.get(key)!;
}
const names = FILES.map(n => `pack-${n}.mp3`);
FILES.forEach((_, i) => writeFileSync(join(OUT, names[i]), Buffer.concat(parts[i])));
const bufs = parts.map(p => Buffer.concat(p));
const version = createHash('sha1').update(Buffer.concat(bufs)).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'pack.json'), JSON.stringify({ version, files: names, sizes: bufs.map(b => b.length), clips }));
if (existsSync(join(OUT, 'pack.mp3'))) unlinkSync(join(OUT, 'pack.mp3'));   // 4.5차까지의 한 덩어리 묶음
if (existsSync(join(SRC, 'voice.json'))) copyFileSync(join(SRC, 'voice.json'), join(OUT, 'voice.json'));
console.log(`음성 묶음: ${Object.keys(clips).length}문장(쓰지 않는 옛 녹음 ${dropped}개 제외) → ` + names.map((n, i) => `${n} ${(offs[i] / 1024 / 1024).toFixed(2)}MB`).join(', '));
