// 목소리 견본 비교(tools/voice-demo.html) 만들기: 다섯 녹음 묶음에서 대표 문장을 골라 템플릿에 넣는다.
//   npm run voice-demo            → 서비스·목소리 비교(tools/voice-demo.html)
//   npm run voice-demo -- --tags  → 감정 지시 비교(tools/voice-tags.html): 고른 목소리(Sujin, v4 Turbo)로
//                                    설명·대사를 태그 없음 / 태그 / 태그+문장부호 세 가지로(src/audio/direction.ts)
// 고른 문장은 모두 앱의 녹음 목록(allLines)에 실제로 있는 문장이어야 한다(없으면 멈춘다).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLines, chainLines, L, norm, NAME, PROFILES, profileOf } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';
import { SENTENCES } from '../src/content/sentences';
import { makeDirector } from '../src/audio/direction';

const TAGS_MODE = process.argv.includes('--tags');
const director = makeDirector(WORD_DATA);

const every = allLines(WORD_DATA);
const known = new Map(every.map(l => [norm(l.text), l]));
const out: { profile: string; kind: string; text: string; note?: string; dir?: { tag: string; spoken: string; rule: string } }[] = [];
const add = (text: string, note?: string) => {
  const l = known.get(norm(text));
  if (!l) throw new Error(`녹음 목록에 없는 문장: ${text}`);
  if (!out.some(o => norm(o.text) === norm(text))) out.push({ profile: profileOf(l), kind: l.kind, text: l.text, note, ...(TAGS_MODE ? { dir: director(l) } : {}) });
};
const word = (t: string) => WORD_DATA.find(w => w.text === t);

// 감정 지시 비교: 태그가 붙는 설명·대사만, 규칙마다 골고루
function tagLines() {
  for (const t of ['강아지', '토끼', '기린']) { const w = word(t); if (w) { add(w.meaning, `${t} 뜻`); add(L.riddle(w), `${t} 수수께끼`); } }
  const c = chainLines(WORD_DATA);
  add(L.greet); add(L.dogHello[0]); add(L.catHello[0]); add(L.restAsk);
  add(L.cheers[0], '칭찬(말풍선을 누를 때)'); add(L.cheers[2], '칭찬(말풍선을 누를 때)');
  add(L.puzzleIntro('고구마')[0]); add(L.chainIntro);
  add(c.lead[0]); add(c.lead[7]); add(c.find[0]); add(c.starts[3]);
  add(L.matchIntro); add(L.matchFind('토끼')[0]); add(L.sentIntro); add(L.riddleOpen);
  const rose = WORD_DATA.find(w => w.games.coloring);
  if (rose) add(L.colorIntro(rose.text, rose.pos === 'noun')[0]);
}
function demoLines() {
// 글자: 받침 없음·받침·된소리·예전에 무음으로 녹음됐던 글자
  const sylls = new Set(every.filter(l => l.kind === '음절').map(l => l.text));
  for (const [s, note] of [['고', '예전 무음'], ['방', '예전 무음'], ['물', '예전 무음'], ['가', '받침 없음'], ['꿀', '된소리+받침'], ['쥐', '이중 모음'], ['앵', 'ㅇ받침'], ['엌', 'ㅋ받침'], ['릿', 'ㅅ받침'], ['썰', '된소리+ㄹ받침'], ['햄', 'ㅁ받침'], ['귄', '이중 모음+받침']] as const) {
    if (sylls.has(s)) add(s, note);
  }
  // 낱말: 발음이 글자와 다른 낱말 포함(늑대[늑때], 얼룩말[얼룽말], 손가락[손까락])
  for (const [t, note] of [['강아지', ''], ['공룡', '[공뇽]'], ['북극곰', '[북끅꼼]'], ['나뭇잎', '[나문닙]'], ['숟가락', '[숟까락]'], ['할아버지', '[하라버지]'], ['고구마', '']] as const) if (word(t)) add(t, note || undefined);
  add('연한 하늘색', '색 이름'); add('크레파스', '도구 이름');
  // 문장 퍼즐: 문장 + 그 문장의 덩어리(같은 억양이어야 아이가 맞춰 끼운다)
  for (const s of SENTENCES.slice(0, 2)) { add(s.text); s.blocks.forEach(b => add(b.text, '덩어리')); }
  // 설명: 뜻·수수께끼
  for (const t of ['강아지', '토끼']) { const w = word(t); if (w) { add(w.meaning, `${t} 뜻`); add(L.riddle(w), `${t} 수수께끼`); } }
  // 대사
  add(L.greet); add(L.puzzleIntro('고구마')[0]);
  const c = chainLines(WORD_DATA);
  add(c.lead[0]); add(c.find[0]);
  add(L.matchFind('토끼')[0]);
  const rose = WORD_DATA.find(w => w.games.coloring);
  if (rose) add(L.colorIntro(rose.text, rose.pos === 'noun')[0]);
  add(L.cheers[0], '칭찬(말풍선을 누를 때)'); add(L.restAsk); add(L.dogHello[0]); add(L.catHello[0]);
}
if (TAGS_MODE) tagLines(); else demoLines();

const ORDER: string[] = [...PROFILES];
out.sort((a, b) => ORDER.indexOf(a.profile) - ORDER.indexOf(b.profile));
// 지금 앱에 들어 있는 녹음(비교 기준 칸): 키 없이 바로 들을 수 있게 파일에 넣는다
const manifest: Record<string, string> = existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const current: Record<number, string> = {};
if (!TAGS_MODE) out.forEach((o, i) => { const f = manifest[norm(o.text)]; if (f && existsSync('audio/' + f)) current[i] = readFileSync('audio/' + f).toString('base64'); });
const voiceMeta = existsSync('audio/voice.json') ? JSON.parse(readFileSync('audio/voice.json', 'utf8')) : {};
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
const tpl = readFileSync('tools/voice-demo.template.html', 'utf8');
for (const mark of ['/*LINES*/[]', '/*META*/{}', '/*CURRENT*/{}']) if (!tpl.includes(mark)) throw new Error(`템플릿에 ${mark} 자리가 없습니다`);
// 감정 지시 비교: 목소리·모델을 고정하고 세 가지 연출을 나란히
const preset = TAGS_MODE ? { svc: 'eleven', voiceId: 'pMGmTiH3eBuKZ8CJ6GxY', name: 'Sujin', model: 'eleven_v4_turbo', variants: [['none', '태그 없음'], ['tag', '태그'], ['tagpunct', '태그+문장부호']] } : null;
const meta = { preset, name: NAME, currentVoice: voiceMeta.voice ?? '', currentClips: Object.keys(current).length, built: new Date().toISOString(), totalLines: every.length, profiles: ORDER, profileCounts: Object.fromEntries(ORDER.map(p => [p, every.filter(l => profileOf(l) === p).length])) };
const outFile = TAGS_MODE ? 'tools/voice-tags.html' : 'tools/voice-demo.html';
writeFileSync(outFile, tpl.replace('/*LINES*/[]', () => safe(out)).replace('/*META*/{}', () => safe(meta)).replace('/*CURRENT*/{}', () => safe(current)));
console.log(`${outFile}: 견본 ${out.length}개 ` + JSON.stringify(Object.fromEntries(ORDER.map(p => [p, out.filter(o => o.profile === p).length]))));
