// 끝말잇기 한 판 만들기(순수 함수, 테스트 대상).
// 길을 먼저 끝까지 정해 두고(막다른 길 없음), 단계마다 정답 1장 + 오답 카드를 섞어 보여 준다.
// 정답이 하나뿐이어야 아이가 헷갈리지 않는다: 찾는 소리로 시작하는(또는 그렇게 들리는) 낱말은 오답에 넣지 않는다.
import type { WordData } from '../../content/wordData';
import { syllables, similarSyllables } from '../../content/hangul';
import { shuffle, type Rng } from '../puzzle/round';
import type { Memory } from '../schedule';
import { canExtend, confusable, first, spokenFirst, startWords, type ChainGraph } from './graph';
import type { ChainDistractor, ChainStep } from './difficulty';

export interface ChainStage<W extends WordData = WordData> {
  target: string;        // 찾을 첫소리(앞 낱말의 끝 글자)
  answer: W;
  options: W[];          // 섞인 카드(정답 포함)
  kinds: Record<string, ChainDistractor | 'answer'>;
}
export interface ChainRound<W extends WordData = WordData> {
  step: ChainStep;
  words: W[];            // 처음 낱말부터 끝 낱말까지
  stages: ChainStage<W>[];
}

/** 새 낱말·복습할 낱말을 조금 더 자주 */
function weight(w: WordData, mem: Memory, now: number) {
  const m = mem[w.id];
  if (!m) return w.tier === 'ext' ? 2 : 3;
  return m.due <= now ? 2 : 1;
}
function weighted<T>(list: T[], wt: (x: T) => number, rng: Rng): T {
  const ws = list.map(wt), sum = ws.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; }
  return list[list.length - 1];
}

/** 처음 낱말부터 links번 이은 길. recent: 최근 몇 판에 나온 낱말(시작으로는 피하고, 중간에도 덜 나오게) */
export function pickPath<W extends WordData>(g: ChainGraph<W>, links: number, mem: Memory, rng: Rng, now = Date.now(), recent: string[] = []): W[] {
  const starts = startWords(g, links);
  if (!starts.length) throw new Error('끝말잇기: 이을 수 있는 시작 낱말이 없음');
  const fresh = starts.filter(w => !recent.includes(w.id));
  const wt = (w: W) => weight(w, mem, now) * (recent.includes(w.id) ? 0.2 : 1);
  const path = [weighted(fresh.length ? fresh : starts, wt, rng)];
  const used = new Set([path[0].id]);
  for (let i = 1; i <= links; i++) {
    const viable = (g.next.get(path[i - 1].id) ?? []).filter(n => {
      if (used.has(n.id)) return false;
      used.add(n.id);
      const ok = canExtend(g, n.id, links - i, used);
      used.delete(n.id);
      return ok;
    });
    const n = weighted(viable, wt, rng);
    path.push(n); used.add(n.id);
  }
  return path;
}

/** 오답 카드 고르기 */
export function pickDistractors<W extends WordData>(target: string, answer: W, kinds: ChainDistractor[], pool: W[], avoidIds: Set<string>, rng: Rng): { w: W; kind: ChainDistractor }[] {
  const similar = new Set(similarSyllables(target).map(x => x.s));
  const ok = (w: W) => !avoidIds.has(w.id) && w.text !== answer.text && first(w) !== target && spokenFirst(w) !== target && !confusable(w, answer);
  const base = pool.filter(ok);
  const byKind: Record<ChainDistractor, W[]> = {
    inside: base.filter(w => syllables(w.text).slice(1).includes(target)),
    similar: base.filter(w => similar.has(first(w))),
    far: base.filter(w => !syllables(w.text).includes(target) && !similar.has(first(w))),
  };
  const out: { w: W; kind: ChainDistractor }[] = [];
  const taken = (w: W) => out.some(o => o.w.text === w.text || confusable(o.w, w));
  for (const k of kinds) {
    let cands = shuffle(byKind[k], rng).filter(w => !taken(w));
    let kind = k;
    if (!cands.length) { cands = shuffle(byKind.far, rng).filter(w => !taken(w)); kind = 'far'; }
    if (cands.length) out.push({ w: cands[0], kind });
  }
  return out;
}

export function createChainRound<W extends WordData>(g: ChainGraph<W>, cardPool: W[], step: ChainStep, mem: Memory = {}, rng: Rng = Math.random,
  now = Date.now(), recent: string[] = []): ChainRound<W> {
  const words = pickPath(g, step.links, mem, rng, now, recent);
  const inChain = new Set(words.map(w => w.id));
  const usedCards = new Set<string>();
  const stages = words.slice(1).map((answer, i) => {
    const target = syllables(words[i].text).at(-1)!;
    // 같은 오답이 한 판에 두 번 나오지 않게, 이미 나온 카드는 피한다(모자라면 다시 허용)
    let ds = pickDistractors(target, answer, step.distractors.slice(0, step.cards - 1), cardPool, new Set([...inChain, ...usedCards]), rng);
    if (ds.length < step.cards - 1) ds = pickDistractors(target, answer, step.distractors.slice(0, step.cards - 1), cardPool, inChain, rng);
    ds.forEach(d => usedCards.add(d.w.id));
    const kinds: ChainStage<W>['kinds'] = { [answer.id]: 'answer' };
    ds.forEach(d => { kinds[d.w.id] = d.kind; });
    return { target, answer, options: shuffle([answer, ...ds.map(d => d.w)], rng), kinds };
  });
  return { step, words, stages };
}

/** 이 카드가 지금 단계의 정답인가 */
export const isAnswer = (stage: ChainStage, id: string) => stage.answer.id === id;
