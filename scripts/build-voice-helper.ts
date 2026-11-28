// 녹음 도우미(tools/voice-helper*.html) 만들기: 앱의 문장 목록과 지난번 녹음 설정을 템플릿에 넣는다.
// 낱말이나 문장을 바꾼 뒤 다시 실행하면 새 목록으로 녹음할 수 있다.
//   npm run voice-helper              → 전체(tools/voice-helper.html)
//   npm run voice-helper -- --missing → 아직 녹음이 없는 문장만(tools/voice-helper-missing.html)
//   npm run voice-helper -- --check   → 파일은 만들지 않고 빠진 녹음 수만 알려 준다(import_audio.py가 끝에 부름)
// 받은 압축 파일은 python3 scripts/import_audio.py --add <zip> 로 기존 녹음에 더한다(통째 교체 X).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLines, norm, NAME } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';

const check = process.argv.includes('--check');
const missing = check || process.argv.includes('--missing');
const have: Record<string, string> = existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const haveKeys = new Set(Object.keys(have).map(norm));
const every = allLines(WORD_DATA);
// 앱은 norm(문장)으로 녹음을 찾는다: 같은 규칙으로 '이미 있음'을 판단해야 빠진 것이 정확하다
const lines = every.filter(l => !missing || !haveKeys.has(norm(l.text)));

if (check) {
  const byKind: Record<string, number> = {};
  for (const l of lines) byKind[l.kind] = (byKind[l.kind] ?? 0) + 1;
  console.log(`녹음이 있는 문장 ${(every.length - lines.length).toLocaleString('ko-KR')} / 전체 ${every.length.toLocaleString('ko-KR')} · 아직 없는 문장 ${lines.length.toLocaleString('ko-KR')}개`
    + (lines.length ? ` ${JSON.stringify(byKind)}` : ''));
  process.exit(0);
}

const voiceMeta = existsSync('audio/voice.json') ? JSON.parse(readFileSync('audio/voice.json', 'utf8')) : {};
const prev = voiceMeta.voice
  ? { voice: voiceMeta.voice, backupVoice: voiceMeta.backupVoice ?? '', rate: voiceMeta.rate ?? 0.9, syllableRate: voiceMeta.syllableRate ?? 0.85 }
  : {};
const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '-' + createHash('sha1').update(JSON.stringify(lines)).digest('hex').slice(0, 8);
const meta = { name: NAME, build, mode: missing ? 'missing' : 'all', total: every.length, prev };
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
for (const mark of ['/*LINES*/[]', '/*META*/{}']) if (!tpl.includes(mark)) throw new Error(`템플릿에 ${mark} 자리가 없습니다`);
const out = missing ? 'tools/voice-helper-missing.html' : 'tools/voice-helper.html';
// replace에 함수를 넘긴다: 문장 안의 $& 같은 글자가 치환 규칙으로 해석되지 않게
writeFileSync(out, tpl.replace('/*LINES*/[]', () => safe(lines)).replace('/*META*/{}', () => safe(meta)));
console.log(`${out}: 문장 ${lines.length.toLocaleString('ko-KR')}개${missing ? '(녹음이 없는 것만)' : ''} · 목소리 ${prev.voice ?? '(처음)'} · 빌드 ${build}`);
