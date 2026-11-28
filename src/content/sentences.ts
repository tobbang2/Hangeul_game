// 문장 퍼즐 데이터: 고정 문장 목록(sentenceList.ts)을 읽어 덩어리(블록)로 만든다.
// 조사는 받침에 따라 자동(이/가, 을/를, 에서, 에, 로/으로), 동사·형용사는 해요체.
import { SENTENCE_TABLE } from './sentenceList';
import { WORD_DATA, type WordData } from './wordData';
import { decompose, syllables } from './hangul';
import { NAME } from './name';

export type Role = 'S' | 'O' | 'P' | 'A' | 'T' | 'V';
/** 빈칸에 붙는 묻는 말 */
export const ROLE_Q: Record<Role, string> = { S: '누가?', O: '무엇을?', P: '어디서?', A: '어디에?', T: '무엇으로?', V: '어떻게 해요?' };
export const ROLES: Role[] = ['S', 'P', 'A', 'T', 'O', 'V'];

export interface Block { role: Role; wordId: string; base: string; text: string }
export interface Sentence { id: string; blocks: Block[]; text: string; size: number; hasObject: boolean }

/** 문장 주인공(아이 이름). 낱말 목록에는 없고 문장에서만 쓴다. 그림은 yeona.svg */
export const NAME_WORD: WordData = {
  id: 'yeona', text: NAME, pos: 'noun', category: 'person', tier: 'core', meaning: '', tags: ['ani', 'person', 'hug'],
  pronunciationMatches: true, assetStatus: 'draft', games: { coloring: false, puzzle: false, match: false },
};
const BY_ID = new Map<string, WordData>([...WORD_DATA.map(w => [w.id, w] as const), ['yeona', NAME_WORD]]);
export const wordById = (id: string) => BY_ID.get(id);

/** 낱말 + 역할 → 덩어리 글자 */
export function particle(word: string, role: Role): string {
  const last = syllables(word).at(-1) ?? '';
  const t = decompose(last)?.t ?? 0;
  switch (role) {
    case 'S': return t ? '이' : '가';
    case 'O': return t ? '을' : '를';
    case 'P': return '에서';
    case 'A': return '에';
    case 'T': return !t || t === 8 ? '로' : '으로';   // 받침 없거나 ㄹ 받침이면 '로'
    default: return '';
  }
}

export function parseSentence(line: string): Sentence {
  const blocks = line.trim().split(/\s+/).map(tok => {
    const [role, id] = tok.split(':') as [Role, string];
    const w = BY_ID.get(id);
    if (!w || !ROLE_Q[role]) throw new Error(`문장 목록 오류(${id}): ${line}`);
    if (role === 'V') {
      if (!w.polite) throw new Error(`해요체 없음(${id}): ${line}`);
      return { role, wordId: id, base: w.text, text: w.polite };
    }
    return { role, wordId: id, base: w.text, text: w.text + particle(w.text, role) };
  });
  return { id: blocks.map(b => b.wordId).join('.'), blocks, text: blocks.map(b => b.text).join(' ') + '.', size: blocks.length, hasObject: blocks.some(b => b.role === 'O') };
}

export const SENTENCES: Sentence[] = SENTENCE_TABLE.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).map(parseSentence);

/** 동사의 틀(s:ani, o:food …) 읽기 */
export function frameOf(verb: WordData) {
  const f: Record<string, string> = {};
  verb.tags.forEach(t => { const m = t.match(/^([sopat]):(.+)$/); if (m) f[m[1]] = m[2]; });
  return f;
}
const HONOR = new Set(['halmeoni', 'harabeoji']);
const HONOR_VERBS = new Set(['meokda', 'masida', 'jada', 'juda']);

/** 뜻이 맞는 문장인가(동사의 틀과 낱말의 성질 비교). 문제 목록을 늘릴 때 실수를 막는다. */
export function checkSentence(s: Sentence): string[] {
  const err: string[] = [];
  const get = (r: Role) => s.blocks.find(b => b.role === r);
  const V = get('V'), S = get('S');
  if (!V || s.blocks.at(-1) !== V) err.push('서술어가 맨 끝에 있어야 함');
  if (!S || s.blocks[0] !== S) err.push('주어가 맨 앞에 있어야 함');
  if (!V || !S) return err;
  const v = BY_ID.get(V.wordId)!, f = frameOf(v), sub = BY_ID.get(S.wordId)!;
  const need = f.s ?? 'any';
  if (need !== 'any' && !sub.tags.includes(need)) err.push(`'${sub.text}'은(는) '${v.text}'의 주어가 될 수 없음(${need})`);
  const O = get('O');
  if (O) {
    const o = BY_ID.get(O.wordId)!;
    if (!f.o || f.o === '-') err.push(`'${v.text}'은(는) 목적어를 받지 않음`);
    else if (!o.tags.includes(f.o)) err.push(`'${o.text}'은(는) '${v.text}'의 목적어가 될 수 없음(${f.o})`);
  } else if (f.o && f.o !== '-') err.push(`'${v.text}'에는 목적어가 필요함`);
  for (const [r, key, tag] of [['P', 'p', 'place'], ['A', 'a', 'at'], ['T', 't', 'tool']] as const) {
    const b = get(r); if (!b) continue;
    const w = BY_ID.get(b.wordId)!;
    if (f[key] !== tag) err.push(`'${v.text}'에는 ${ROLE_Q[r]} 덩어리를 붙이지 않음`);
    if (!w.tags.includes(tag)) err.push(`'${w.text}'은(는) ${ROLE_Q[r]}에 맞지 않음`);
  }
  if (HONOR.has(S.wordId) && HONOR_VERBS.has(V.wordId)) err.push('높임말이 필요한 조합(할머니·할아버지 + 먹다/마시다/자다/주다)');
  return err;
}
