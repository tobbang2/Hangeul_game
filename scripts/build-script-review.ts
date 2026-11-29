// 대본 검수표(tools/script-review/) 만들기: 녹음 전에 앱이 하는 말 전체를 보호자가 검수하도록 정리한다.
//   npx tsx scripts/build-script-review.ts
// - 같은 틀로 낱말만 바뀌는 말(예: "○○는 어디 있을까?")은 틀 하나로 묶어 한 번만 본다
// - 조사(은/는·이/가·을/를·과/와·으로/로) 받침 규칙, 수수께끼에 정답이 들어간 것, 끝 문장부호 빠짐 등은 자동 점검
// - 녹음 연출(태그)도 함께 보여 준다(src/audio/direction.ts)
import { mkdirSync, writeFileSync } from 'node:fs';
import { allLines, norm, profileOf, L } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';
import { makeDirector } from '../src/audio/direction';

const all = allLines(WORD_DATA);
const director = makeDirector(WORD_DATA);
const tagOf = (l: { kind: string; text: string }) => director(l).tag;

/* ── 자동 점검 ── */
const hasFinal = (ch: string) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 !== 0; };
const finalIsL = (ch: string) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 === 8; };
const PAIRS: [string, string][] = [['은', '는'], ['이', '가'], ['을', '를'], ['과', '와'], ['으로', '로'], ['이랑', '랑']];
// 조사를 붙이는 자리는 명사 낱말과 끝소리 글자뿐: 명사 낱말만 본다(동사 '먹는'처럼 글자가 겹치는 것은 제외)
const knownWords = [...new Set(WORD_DATA.filter(w => w.pos === 'noun' || !w.pos).map(w => w.text))].sort((a, b) => b.length - a.length);
function particleIssues(text: string): string[] {
  const out: string[] = [];
  for (const tok of text.split(/[\s,.!?…]+/)) {
    for (const w of knownWords) {
      if (!tok.startsWith(w)) continue;
      if (tok === w) break;   // 조사 없이 낱말 그대로
      const rest = tok.slice(w.length), last = w[w.length - 1];
      for (const [withF, noF] of PAIRS) {
        const p = rest === withF ? withF : rest === noF ? noF : '';
        if (!p) continue;
        const want = withF === '으로' ? (hasFinal(last) && !finalIsL(last) ? '으로' : '로') : (hasFinal(last) ? withF : noF);
        if (p !== want) out.push(`"${tok}" → "${w}${want}"`);
      }
      break;   // 가장 긴 낱말 하나만
    }
  }
  return out;
}
function revealsAnswer(word: string, riddle: string): boolean {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s"'])${esc}(이|가|은|는|을|를|도|의|에|야|처럼|같이|$|[\\s.!?,])`).test(riddle);
}
const SENTENCE_KINDS = new Set(['안내', '퍼즐', '퍼즐 대사', '짝 맞추기', '짝 대사', '색칠 대사', '끝말잇기', '끝말 대사', '칭찬', '문장 안내', '뜻', '수수께끼', '문장']);
const loose = (t: string) => t.replace(/[\s.,!?…~'"]/g, '');
const looseCount = new Map<string, number>();
for (const l of all) looseCount.set(loose(l.text), (looseCount.get(loose(l.text)) ?? 0) + 1);
function flagsOf(l: { kind: string; text: string }): string[] {
  const f: string[] = [];
  for (const p of particleIssues(l.text)) f.push('조사 확인: ' + p);
  if (SENTENCE_KINDS.has(l.kind) && l.text.length > 3 && !/[.!?]$/.test(l.text) && profileOf(l) !== '낱말') f.push('끝에 문장부호(. ! ?)가 없음 — 억양이 어색할 수 있음');
  if (/[0-9A-Za-z]/.test(l.text)) f.push('숫자·영어가 있음 — 읽는 방법 확인');
  if (/[~/%()·:;]/.test(l.text)) f.push('기호가 있음 — 읽는 방법 확인');
  if (l.text.length > 60) f.push(`긴 문장(${l.text.length}자)`);
  if ((looseCount.get(loose(l.text)) ?? 0) > 1) f.push('문장부호·띄어쓰기만 다른 같은 말이 또 있음');
  if (/\s{2,}|^\s|\s$/.test(l.text)) f.push('띄어쓰기 두 번 또는 앞뒤 공백');
  return f;
}

/* ── 틀로 묶기: 낱말·글자 자리를 ○○·◇로 ── */
const longWords = WORD_DATA.map(w => w.text).filter(w => w.length >= 2).sort((a, b) => b.length - a.length);
function template(t: string): string {
  let s = t;
  for (const w of longWords) if (s.includes(w)) s = s.split(w).join('○○');
  s = s.replace(/^([가-힣])(!|\s)/, '◇$2').replace(/(끝소리는\s)([가-힣])!/, '$1◇!').replace(/(\s|^)([가-힣])(으로|로) (시작)/, '$1◇$3 $4');
  return s;
}

type Row = { id: string; kind: string; profile: string; text: string; tag: string; flags: string[] };
const rows: Row[] = all.map((l, i) => ({ id: 'L' + i, kind: l.kind, profile: profileOf(l), text: l.text, tag: tagOf(l), flags: flagsOf(l) }));
const byText = new Map(rows.map(r => [norm(r.text), r]));

// 뜻·수수께끼는 낱말별로 함께 보기
const words = WORD_DATA.map((w, i) => {
  const riddle = L.riddle(w);
  const m = byText.get(norm(w.meaning)), r = byText.get(norm(riddle));
  const f = [...(m?.flags ?? []).map(x => '뜻: ' + x), ...(r?.flags ?? []).map(x => '수수께끼: ' + x)];
  if (riddle && revealsAnswer(w.text, riddle)) f.push('수수께끼에 정답 낱말이 들어 있음');
  return { id: 'W' + i, word: w.text, meaning: w.meaning, riddle, tagM: m?.tag ?? '', tagR: r?.tag ?? '', flags: f };
});
const inWords = new Set(words.flatMap(w => [norm(w.meaning), norm(w.riddle)]));

// 틀이 3번 이상 나오면 묶고, 나머지는 한 줄씩
const LIST_KINDS = new Set(['음절', '낱말']);
const groupsMap = new Map<string, Row[]>();
for (const r of rows) {
  if (LIST_KINDS.has(r.kind) || inWords.has(norm(r.text)) || r.profile === '낱말') continue;
  const k = r.kind + '\u0001' + template(r.text);
  groupsMap.set(k, [...(groupsMap.get(k) ?? []), r]);
}
const groups: { id: string; kind: string; tpl: string; n: number; tag: string; samples: string[]; flagged: { text: string; flags: string[] }[] }[] = [];
const singles: Row[] = [];
let gi = 0;
for (const [k, rs] of [...groupsMap].sort((a, b) => b[1].length - a[1].length)) {
  if (rs.length >= 3) {
    const step = Math.max(1, Math.floor(rs.length / 6));
    groups.push({ id: 'G' + (gi++), kind: rs[0].kind, tpl: k.split('\u0001')[1], n: rs.length, tag: rs[0].tag,
      samples: rs.filter((_, i) => i % step === 0).slice(0, 6).map(r => r.text), flagged: rs.filter(r => r.flags.length).map(r => ({ text: r.text, flags: r.flags })) });
  } else singles.push(...rs);
}
const lists = {
  syllables: rows.filter(r => r.kind === '음절').map(r => r.text),
  words: rows.filter(r => r.kind === '낱말').map(r => r.text),
  names: rows.filter(r => r.kind !== '음절' && r.kind !== '낱말' && r.profile === '낱말').map(r => r.text),
};
const count = <T,>(xs: T[], f: (x: T) => string) => xs.reduce((m, x) => (m[f(x)] = (m[f(x)] ?? 0) + 1, m), {} as Record<string, number>);
const meta = {
  built: new Date().toISOString(), total: rows.length, chars: rows.reduce((a, r) => a + r.text.length, 0),
  byProfile: count(rows, r => r.profile), byTag: count(rows, r => r.tag || '없음'),
  flagged: rows.filter(r => r.flags.length).length + words.filter(w => w.flags.some(f => f.startsWith('수수께끼에 정답'))).length,
};
mkdirSync('tools/script-review', { recursive: true });
writeFileSync('tools/script-review/data.json', JSON.stringify({ meta, groups, singles, words, lists }));
console.log(`tools/script-review/data.json: 전체 ${rows.length}줄 · 틀 ${groups.length}개(${groups.reduce((a, g) => a + g.n, 0)}줄) · 한 줄씩 ${singles.length} · 낱말별 뜻·수수께끼 ${words.length} · 목록 ${lists.syllables.length + lists.words.length + lists.names.length} · 자동 점검 ${meta.flagged}`);
