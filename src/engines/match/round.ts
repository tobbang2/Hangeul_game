import { AVOID_TOGETHER } from '../../content/wordList';
// 짝 맞추기 한 판 만들기(순수 로직).
import { soundsSimilar, syllables, decompose } from '../../content/hangul';
import type { WordData } from '../../content/wordData';
import { shuffle, type Rng } from '../puzzle/round';
import type { MatchStep } from './difficulty';

export interface MatchRound<W extends WordData = WordData> {
  step: number;
  mode: MatchStep['mode'];
  words: W[];        // 정답 쌍(낱말)
  left: W[];         // 왼쪽(그림/수수께끼) 순서
  right: W[];        // 오른쪽(낱말 카드) 순서
}

const first = (w: WordData) => syllables(w.text)[0];
const firstInitial = (w: WordData) => decompose(first(w))?.l;

/** 두 낱말이 헷갈리기 쉬운가: 같은 범주, 첫 음절 소리가 비슷함, 첫 자음이 같음 */
export function confusable(a: WordData, b: WordData): boolean {
  return a.category === b.category || soundsSimilar(first(a), first(b)) || firstInitial(a) === firstInitial(b);
}

/** 서로 뚜렷이 다른가: 범주도 첫 음절도 다르다 */
export function distinct(a: WordData, b: WordData): boolean {
  return a.category !== b.category && first(a) !== first(b) && !soundsSimilar(first(a), first(b));
}

/** 한 판에 함께 낼 수 있는가: 같은 표기(배·배) 금지, 그림이 비슷한 짝(흉내말-주인공, 계절-상징물) 금지,
    강아지 연기 그림(행동·감정·성질·몸)은 한 판에 하나만 */
const AVOID = new Set(AVOID_TOGETHER.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
export const compatible = (out: WordData[], w: WordData) =>
  !out.some(o => o.text === w.text || AVOID.has(`${o.id}|${w.id}`)) && !(w.scene === 'dog' && out.some(o => o.scene === 'dog'));

export function pickPairs<W extends WordData>(pool: W[], s: MatchStep, take: () => W, rng: Rng = Math.random): W[] {
  const out: W[] = [];
  const ok = (w: W) => !out.includes(w) && compatible(out, w) && (
    s.select === 'distinct' ? out.every(o => distinct(o, w)) :
    s.select === 'distinctFirst' ? out.every(o => first(o) !== first(w)) : true);

  if (s.select === 'confusable') {
    // 덱에서 하나를 뽑고, 그와 헷갈리는 낱말을 먼저 모은 뒤 나머지를 채운다
    const seed = take();
    out.push(seed);
    const near = shuffle(pool.filter(w => w !== seed && confusable(seed, w)), rng);
    for (const w of near) { if (out.length >= s.pairs) break; if (compatible(out, w)) out.push(w); }
    // 뽑힌 낱말들과 헷갈리는 것 → 그 외 순서로 채움
    const rest = shuffle(pool.filter(w => !out.includes(w)), rng).sort((a, b) => Number(out.some(o => confusable(o, b))) - Number(out.some(o => confusable(o, a))));
    for (const w of rest) { if (out.length >= s.pairs) break; if (compatible(out, w)) out.push(w); }
    return out;
  }
  let guard = 0;
  while (out.length < s.pairs && guard++ < 200) { const w = take(); if (ok(w)) out.push(w); }
  // 조건을 다 못 채우면(낱말이 적을 때) 겹치지만 않게 채움
  for (const w of shuffle(pool, rng)) { if (out.length >= s.pairs) break; if (!out.includes(w) && compatible(out, w)) out.push(w); }
  return out;
}

export function createMatchRound<W extends WordData>(pool: W[], s: MatchStep, take: () => W, rng: Rng = Math.random): MatchRound<W> {
  const words = pickPairs(pool, s, take, rng);
  const left = shuffle(words, rng);
  let right = shuffle(words, rng);
  // 그대로 가로로 잇기만 하면 되는 배치는 피한다
  if (words.length > 1 && right.every((w, i) => w === left[i])) right = [...right.slice(1), right[0]];
  return { step: s.step, mode: s.mode, words, left, right };
}
