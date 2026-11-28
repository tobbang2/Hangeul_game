// 끝말잇기 낱말 그래프(5.1차). React와 그림에 의존하지 않는 순수 함수라 녹음 목록·검증 스크립트에서도 쓴다.
//
// 연아는 글자가 아니라 "소리"로 놀기 때문에 소리 기준으로 잇는다.
//  - 앞 낱말: 끝 글자가 낱말 안에서도 적힌 대로 소리 나야 한다(국수 [국쑤] → '수'로 이으면 귀에는 '쑤'라 X).
//  - 뒤 낱말: 첫 글자가 적힌 대로 소리 나야 한다(악어 [아거] → '악'으로 시작한다고 들리지 않아 X).
//  - 두음법칙(녀→여 등)은 쓰지 않는다. 한 글자 낱말은 첫소리와 끝소리가 같아 헷갈리므로 잇지 않는다.
import type { WordData } from '../../content/wordData';
import { syllables } from '../../content/hangul';
import { AVOID_TOGETHER } from '../../content/wordList';

export const first = (w: { text: string }) => syllables(w.text)[0];
export const last = (w: { text: string }) => syllables(w.text).at(-1)!;
/** 귀에 들리는 첫 글자(표준 발음이 있으면 그것: 악어 → 아) */
export const spokenFirst = (w: { text: string; pron?: string }) => syllables(w.pron ?? w.text)[0];

/** 표준 발음에서 n번째 글자가 표기와 같은 소리인가(발음 표기가 없으면 같다) */
function sameSound(w: WordData, i: number): boolean {
  if (!w.pron) return true;
  const a = syllables(w.text), b = syllables(w.pron);
  if (a.length !== b.length) return false;
  const k = i < 0 ? a.length + i : i;
  return a[k] === b[k];
}
/** 이 낱말 다음에 이을 수 있는가(끝 글자가 적힌 대로 소리 남) */
export const canLead = (w: WordData) => sameSound(w, -1);
/** 이 낱말을 앞 낱말에 이어 붙일 수 있는가(첫 글자가 적힌 대로 소리 남) */
export const canFollow = (w: WordData) => sameSound(w, 0);

/** 끝말잇기에 나오는 낱말: 그림이 있는 명사, 두 글자 이상, 같은 표기는 하나만 */
export function chainWords<W extends WordData>(words: W[]): W[] {
  const seen = new Set<string>();
  return words.filter(w => {
    if (w.pos !== 'noun' || syllables(w.text).length < 2 || seen.has(w.text)) return false;
    seen.add(w.text);
    return true;
  });
}
/** 오답 카드로 쓸 수 있는 낱말: 그림이 있는 명사 전체(한 글자 낱말 포함), 같은 표기는 하나만 */
export function cardWords<W extends WordData>(words: W[]): W[] {
  const seen = new Set<string>();
  return words.filter(w => w.pos === 'noun' && !seen.has(w.text) && (seen.add(w.text), true));
}

export interface ChainGraph<W extends WordData = WordData> {
  words: W[];
  /** id → 이을 수 있는 다음 낱말들 */
  next: Map<string, W[]>;
  byId: Map<string, W>;
}

export function buildGraph<W extends WordData>(words: W[]): ChainGraph<W> {
  const list = chainWords(words);
  const byFirst = new Map<string, W[]>();
  for (const w of list) if (canFollow(w)) byFirst.set(first(w), [...(byFirst.get(first(w)) ?? []), w]);
  const next = new Map<string, W[]>();
  for (const w of list) next.set(w.id, canLead(w) ? (byFirst.get(last(w)) ?? []).filter(n => n.id !== w.id) : []);
  return { words: list, next, byId: new Map(list.map(w => [w.id, w])) };
}

/** word 다음에 remaining개를 더 이을 수 있는가(쓴 낱말은 다시 쓰지 않음) */
export function canExtend<W extends WordData>(g: ChainGraph<W>, id: string, remaining: number, used: Set<string>): boolean {
  if (remaining <= 0) return true;
  for (const n of g.next.get(id) ?? []) {
    if (used.has(n.id)) continue;
    used.add(n.id);
    const ok = canExtend(g, n.id, remaining - 1, used);
    used.delete(n.id);
    if (ok) return true;
  }
  return false;
}

/** links번 이을 수 있는 시작 낱말 */
export const startWords = <W extends WordData>(g: ChainGraph<W>, links: number) =>
  g.words.filter(w => canExtend(g, w.id, links, new Set([w.id])));

const avoid = new Set(AVOID_TOGETHER.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
/** 그림이나 뜻이 겹쳐 한 화면에 함께 두지 않는 짝 */
export const confusable = (a: { id: string }, b: { id: string }) => avoid.has(`${a.id}|${b.id}`);
