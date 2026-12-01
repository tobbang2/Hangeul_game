// 녹음 도우미(tools/voice-helper*.html, ElevenLabs) 만들기: 앱의 문장 목록·녹음 연출(태그)·녹음 설정을 템플릿에 넣는다.
//   npm run voice-helper              → 전체(tools/voice-helper.html) — 시험 녹음(묶음마다 20개)도 여기서
//   npm run voice-helper -- --missing → 아직 ElevenLabs 녹음이 없는 문장만(tools/voice-helper-missing.html)
//   npm run voice-helper -- --check   → 파일은 만들지 않고 빠진 녹음 수만 알려 준다(import_audio.py가 끝에 부름)
// 받은 압축 파일은 python3 scripts/import_audio.py <zip>(전체 교체) 또는 --add(더하기)로 들여온다.
// (예전 Google Chirp 도우미는 git 기록에 있음: 2026-11-29 이전 tools/voice-helper.template.html)
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLines, norm, NAME, profileOf, PROFILES, SPEAKER } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';
import { makeDirector, ELEVEN } from '../src/audio/direction';

const check = process.argv.includes('--check');
const missing = check || process.argv.includes('--missing');
const manifest: Record<string, string> = existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const voiceMeta = existsSync('audio/voice.json') ? JSON.parse(readFileSync('audio/voice.json', 'utf8')) : {};
// ElevenLabs 녹음이 있는 문장: 전체가 ElevenLabs면 목록 전부, 섞여 있으면 elevenKeys에 적힌 것만
const elevenKeys = new Set<string>(voiceMeta.engine === 'elevenlabs' && !voiceMeta.mixed ? Object.keys(manifest).map(norm) : (voiceMeta.elevenKeys ?? []).map(norm));
const director = makeDirector(WORD_DATA);
// 멍이·냥이 대사(SPEAKER)는 캐릭터 목소리 도우미(npm run char-voice)에서 따로 녹음한다
const every = allLines(WORD_DATA).filter(l => !SPEAKER.has(l.text));
const lines = every.filter(l => !missing || !elevenKeys.has(norm(l.text)));

if (check) {
  const byKind: Record<string, number> = {};
  for (const l of lines) byKind[l.kind] = (byKind[l.kind] ?? 0) + 1;
  console.log(`ElevenLabs 녹음이 있는 문장 ${(every.length - lines.length).toLocaleString('ko-KR')} / 전체 ${every.length.toLocaleString('ko-KR')} · 아직 없는 문장 ${lines.length.toLocaleString('ko-KR')}개`
    + (lines.length ? ` ${JSON.stringify(byKind)}` : ''));
  process.exit(0);
}

// 시험 녹음: 묶음마다 20개를 종류가 고르게 섞이도록(같은 간격으로) 고른다
const TEST_PER = 20;
const testSet = new Set<string>();
for (const p of PROFILES) {
  const ps = lines.filter(l => profileOf(l) === p);
  const kinds = [...new Set(ps.map(l => l.kind))];
  const per = kinds.map(k => ps.filter(l => l.kind === k));
  for (let i = 0; testSet.size < PROFILES.indexOf(p) * TEST_PER + TEST_PER && per.some(x => x.length > i); i++) {
    for (const xs of per) {
      const step = Math.max(1, Math.floor(xs.length / TEST_PER));
      const l = xs[i * step];
      if (l && !testSet.has(norm(l.text))) testSet.add(norm(l.text));
      if (testSet.size >= PROFILES.indexOf(p) * TEST_PER + TEST_PER) break;
    }
  }
}
// 녹음 순서: 크레딧이 모자라 중간에 멈춰도 놀이의 뼈대(글자·낱말·문장 퍼즐)가 먼저 끝나도록, 짧고 중요한 것부터.
// 긴 '설명'(뜻·수수께끼)이 맨 뒤: 남으면 다음 달 크레딧으로 '빠진 것만' 녹음(그동안은 예전 녹음·iPad 음성).
const ORDER = ['글자', '낱말', '문장 퍼즐', '대사', '설명'];
const rank = (l: typeof lines[number]) => { const i = ORDER.indexOf(profileOf(l)); return i < 0 ? ORDER.length : i; };
lines.sort((x, y) => rank(x) - rank(y));   // 같은 묶음 안의 순서는 그대로(안정 정렬)
const out = lines.map(l => ({ kind: l.kind, profile: profileOf(l), text: l.text, tag: director(l).tag, ...(testSet.has(norm(l.text)) ? { test: 1 } : {}) }));
const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '-' + createHash('sha1').update(JSON.stringify(out)).digest('hex').slice(0, 8);
const meta = { name: NAME, build, mode: missing ? 'missing' : 'all', total: every.length, eleven: ELEVEN };
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
for (const mark of ['/*LINES*/[]', '/*META*/{}']) if (!tpl.includes(mark)) throw new Error(`템플릿에 ${mark} 자리가 없습니다`);
const file = missing ? 'tools/voice-helper-missing.html' : 'tools/voice-helper.html';
writeFileSync(file, tpl.replace('/*LINES*/[]', () => safe(out)).replace('/*META*/{}', () => safe(meta)));
const chars = out.reduce((a, l) => a + (l.tag ? l.tag.length + 1 : 0) + l.text.length, 0);
console.log(`${file}: 문장 ${out.length.toLocaleString('ko-KR')}개(시험 ${testSet.size}) · 보낼 글자 약 ${chars.toLocaleString('ko-KR')}자 · ${ELEVEN.voiceName} ${ELEVEN.model} · 빌드 ${build}`);
