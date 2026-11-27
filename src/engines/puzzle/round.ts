// 퍼즐 한 판 만들기: 빈칸·타일·방해 음절. React와 무관한 순수 로직.
import { syllables, similarSyllables, clearlyDifferent, soundsSimilar } from '../../content/hangul';
import { KS2350 } from '../../content/ks2350';
import type { WordData } from '../../content/wordData';
import type { StepParams, Ghost } from './difficulty';

export interface Slot { index: number; syllable: string; ghost: 'strong' | 'faint' | 'none' }
export interface Tile { id: string; syllable: string; distractor: boolean }
export interface PuzzleRound<W extends WordData = WordData> { word: W; slots: Slot[]; tiles: Tile[]; step: number }

export type Rng = () => number;
export const shuffle = <T>(a: T[], rng: Rng = Math.random): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

const slotGhost = (g: Ghost, i: number): Slot['ghost'] =>
  g === 'strong' ? 'strong' : g === 'faint' ? 'faint' : g === 'firstOnly' && i === 0 ? 'faint' : 'none';

// 뚜렷이 다른 방해 음절을 고를 기본 후보(받침 없는 쉬운 글자)
export const BASIC = Array.from('가나다라마바사아자차카타파하고노도로모보소오조코토포호구누두루무부수우주쿠투푸후기니디리미비시이지키티피히');

export function pickDistractors(word: string, p: StepParams, rng: Rng = Math.random, extraPool: string[] = []): string[] {
  const own = new Set(syllables(word));
  const out: string[] = [];
  const ok = (s: string) => !own.has(s) && !out.includes(s) && KS2350.has(s);

  if (p.distractorKind === 'similar') {
    // 낱말의 각 음절에서 고르게: 받침·모음·자음이 한 군데만 다른 음절
    const per = shuffle(syllables(word).map(s => shuffle(similarSyllables(s), rng)), rng);
    let round = 0;
    while (out.length < p.distractors && round < 6) {
      for (const list of per) {
        const c = list.find(x => ok(x.s));
        if (c && out.length < p.distractors) out.push(c.s);
      }
      round++;
    }
  } else {
    const pool = shuffle([...BASIC, ...extraPool], rng);
    for (const s of pool) {
      if (out.length >= p.distractors) break;
      if (!ok(s)) continue;
      const mine = Array.from(own);
      if (p.distractorKind === 'clear' && !mine.every(m => clearlyDifferent(m, s))) continue;
      if (p.distractorKind === 'random' && mine.some(m => soundsSimilar(m, s))) continue;
      out.push(s);
    }
  }
  // 모자라면(드문 경우) 기본 글자로 채움
  for (const s of shuffle(BASIC, rng)) { if (out.length >= p.distractors) break; if (ok(s)) out.push(s); }
  return out;
}

let tileSeq = 0;
export function createRound<W extends WordData>(word: W, p: StepParams, rng: Rng = Math.random, extraPool: string[] = []): PuzzleRound<W> {
  const syl = syllables(word.text);
  const slots = syl.map((s, i) => ({ index: i, syllable: s, ghost: slotGhost(p.ghost, i) }));
  const tiles: Tile[] = [
    ...syl.map(s => ({ id: `t${++tileSeq}`, syllable: s, distractor: false })),
    ...pickDistractors(word.text, p, rng, extraPool).map(s => ({ id: `t${++tileSeq}`, syllable: s, distractor: true })),
  ];
  return { word, slots, tiles: shuffle(tiles, rng), step: p.step };
}

/** 낱말 덱: 같은 낱말이 연달아 나오지 않게, 조건에 맞는 낱말 중에서 돌아가며 낸다. */
export function createDeck<W>(rng: Rng = Math.random) {
  let bag: W[] = [];
  let last: W | null = null;
  return {
    take(pool: W[], prefer?: (w: W) => boolean): W {
      bag = bag.filter(w => pool.includes(w));
      if (!bag.length) bag = shuffle(pool, rng);
      // 선호 조건(예: 도전 단계의 3~4음절)이 있으면 그중에서 먼저
      let idx = prefer ? bag.findIndex(w => prefer(w) && w !== last) : -1;
      if (idx < 0) idx = bag.findIndex(w => w !== last);
      if (idx < 0) idx = 0;
      const [w] = bag.splice(idx, 1);
      last = w;
      return w;
    },
  };
}
