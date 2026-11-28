// 문장 퍼즐 한 판 만들기(순수 함수, 테스트 대상)
import type { Sentence, Block } from '../../content/sentences';
import { wordById, frameOf, SENTENCES } from '../../content/sentences';
import type { SentStep } from './difficulty';
import { shuffle, type Rng } from '../puzzle/round';

export interface TrayBlock extends Block { key: string; distractor: boolean }
export interface SentenceRound {
  sentence: Sentence;
  step: SentStep;
  tray: TrayBlock[];          // 섞인 블록(엉뚱한 블록 포함)
  /** 정답으로 받는 순서들(블록 key 배열). 첫 번째가 기본 순서 */
  orders: string[][];
}

/** 이 단계에 낼 수 있는 문장 */
export const sentencePool = (s: SentStep, all: Sentence[] = SENTENCES) =>
  all.filter(x => x.size >= s.blocks[0] && x.size <= s.blocks[1] && (!s.needObject || x.hasObject));

/** 목적어 자리에 넣을 엉뚱한 블록: 동사가 받을 수 없는 낱말(뜻이 안 맞아 듣고 골라낼 수 있음) */
export function pickDistractor(sentence: Sentence, rng: Rng, all: Sentence[] = SENTENCES): Block | null {
  const v = wordById(sentence.blocks.at(-1)!.wordId)!;
  const need = frameOf(v).o;
  const used = new Set(sentence.blocks.map(b => b.wordId));
  const cands = all.flatMap(s => s.blocks.filter(b => b.role === 'O'))
    .filter((b, i, arr) => arr.findIndex(x => x.wordId === b.wordId) === i)
    .filter(b => !used.has(b.wordId) && !(wordById(b.wordId)?.tags.includes(need ?? '')));
  return cands.length ? cands[Math.floor(rng() * cands.length)] : null;
}

/** 서술어를 끝에 두고 앞 덩어리들의 순서를 바꾼 모든 순서(자유 어순 단계) */
function permutations<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
}

export function createSentenceRound(sentence: Sentence, step: SentStep, rng: Rng = Math.random): SentenceRound {
  const real: TrayBlock[] = sentence.blocks.map((b, i) => ({ ...b, key: `b${i}`, distractor: false }));
  const extra: TrayBlock[] = [];
  for (let k = 0; k < step.distractors; k++) {
    const d = pickDistractor(sentence, rng);
    if (d && !extra.some(e => e.wordId === d.wordId)) extra.push({ ...d, key: `d${k}`, distractor: true });
  }
  const keys = real.map(b => b.key);
  const orders = step.freeOrder
    ? [keys, ...permutations(keys.slice(0, -1)).map(p => [...p, keys.at(-1)!]).filter(o => o.join() !== keys.join())]
    : [keys];
  let tray = shuffle([...real, ...extra], rng);
  // 처음부터 정답 순서로 놓여 있지 않게
  if (tray.filter(b => !b.distractor).map(b => b.key).join() === keys.join()) tray = [...tray.slice(1), tray[0]];
  return { sentence, step, tray, orders };
}

/** 지금까지 놓은 칸들과 맞는 정답 순서가 있는가: 칸 i에 블록 key를 놓아도 되는지 */
export function canPlace(r: SentenceRound, placed: (string | undefined)[], slot: number, key: string): boolean {
  return r.orders.some(o => o[slot] === key && placed.every((k, i) => k === undefined || o[i] === k));
}
/** 다 채웠을 때 기본 순서인가(아니면 "이렇게도 말할 수 있어") */
export const isCanonical = (r: SentenceRound, placed: string[]) => placed.join() === r.orders[0].join();
/** 도움: 다음에 놓을 칸과 블록(지금 놓인 것과 맞는 첫 번째 순서 기준) */
export function nextMove(r: SentenceRound, placed: (string | undefined)[]): { slot: number; key: string } | null {
  const o = r.orders.find(o => placed.every((k, i) => k === undefined || o[i] === k)) ?? r.orders[0];
  const slot = placed.findIndex(k => k === undefined);
  return slot < 0 ? null : { slot, key: o[slot] };
}
