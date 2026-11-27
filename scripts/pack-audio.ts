// 녹음 원본(audio/*.mp3 + manifest.json)을 앱용 묶음 파일 하나로 합친다.
//   public/audio/pack.bin  : mp3를 이어 붙인 것
//   public/audio/pack.json : { 문장: [시작 위치, 길이] }
// 파일 수천 개 대신 한 번만 받으면 되고, 오프라인 저장(PWA)도 단순해진다.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'audio', OUT = 'public/audio';
mkdirSync(OUT, { recursive: true });
if (!existsSync(join(SRC, 'manifest.json'))) {
  writeFileSync(join(OUT, 'pack.json'), '{}');
  writeFileSync(join(OUT, 'pack.bin'), Buffer.alloc(0));
  console.log('녹음 원본이 없어 빈 묶음을 만들었습니다(앱은 iPad 음성을 씁니다).');
  process.exit(0);
}
const manifest: Record<string, string> = JSON.parse(readFileSync(join(SRC, 'manifest.json'), 'utf8'));
const index: Record<string, [number, number]> = {};
const parts: Buffer[] = [];
const seen = new Map<string, [number, number]>();
let off = 0;
for (const [text, file] of Object.entries(manifest)) {
  if (!seen.has(file)) {
    const b = readFileSync(join(SRC, file));
    seen.set(file, [off, b.length]);
    parts.push(b); off += b.length;
  }
  index[text] = seen.get(file)!;
}
writeFileSync(join(OUT, 'pack.bin'), Buffer.concat(parts));
writeFileSync(join(OUT, 'pack.json'), JSON.stringify(index));
if (existsSync(join(SRC, 'voice.json'))) copyFileSync(join(SRC, 'voice.json'), join(OUT, 'voice.json'));
console.log(`음성 묶음: ${Object.keys(index).length}문장, ${(off / 1024 / 1024).toFixed(2)}MB → ${OUT}/pack.bin`);
