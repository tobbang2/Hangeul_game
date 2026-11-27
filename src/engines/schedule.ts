// 낱말 출제(간격 반복, Leitner 상자). 난이도(게임 조건)와는 따로 "어떤 낱말을 낼지"만 정한다.
// - 상자 0: 아직 안 나온 새 낱말(기록 없음)
// - 상자 1: 배우는 중(10분 뒤 다시) → 2: 1일 → 3: 3일 → 4: 7일 → 5: 익숙함(21일)
// - 순조롭게 풀면 한 칸 올리고, 어려워하면 1로, 그 사이면 그대로.
// - 새 낱말은 30% 비율로 섞되, 배우는 중인 낱말이 8개 이상이면 새 낱말을 잠시 멈춘다(한꺼번에 너무 많이 X).
//   새 낱말은 기본 등급(core)부터 소개한다.
// - 같은 낱말이 연달아 나오지 않게 최근에 낸 6개는 피한다.
// 아이 데이터만으로 동작하는 단순 규칙이라 기록이 적어도 안정적이다.
import type { Rng } from './puzzle/round';

export interface WordMem { box: number; seen: number; last: number; due: number }
export type Memory = Record<string, WordMem>;
export type Outcome = 'smooth' | 'ok' | 'struggle';

const MIN = 60_000, DAY = 86_400_000;
export const INTERVAL = [0, 10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
export const MAX_BOX = INTERVAL.length - 1;
export const SCHEDULE = { newRatio: 0.3, maxLearning: 8, recent: 6, spread: 3 };

export function recordWord(mem: Memory, id: string, out: Outcome, now: number): Memory {
  const m = mem[id] ?? { box: 0, seen: 0, last: 0, due: 0 };
  const box = out === 'smooth' ? Math.min(MAX_BOX, Math.max(1, m.box) + 1) : out === 'struggle' ? 1 : Math.max(1, m.box);
  return { ...mem, [id]: { box, seen: m.seen + 1, last: now, due: now + INTERVAL[box] } };
}

export interface Pickable { id: string; tier?: 'core' | 'ext' }

/** 다음 낱말 하나 고르기(순수 함수). recent: 최근에 낸 id(최근 것이 뒤) */
export function pickWord<W extends Pickable>(pool: W[], mem: Memory, now: number, rng: Rng, recent: string[] = [], prefer?: (w: W) => boolean): W {
  if (!pool.length) throw new Error('출제할 낱말이 없음');
  const avoid = new Set(recent.slice(-Math.min(SCHEDULE.recent, pool.length - 1)));
  let cand = pool.filter(w => !avoid.has(w.id));
  if (!cand.length) cand = pool;
  if (prefer && cand.some(prefer)) cand = cand.filter(prefer);

  const fresh = cand.filter(w => !mem[w.id]);
  const due = cand.filter(w => mem[w.id] && mem[w.id].due <= now).sort((a, b) => mem[a.id].due - mem[b.id].due);
  const learning = Object.values(mem).filter(m => m.box === 1).length;
  const pickFrom = (list: W[]) => list[Math.floor(rng() * Math.min(SCHEDULE.spread, list.length))];

  const allowNew = fresh.length > 0 && learning < SCHEDULE.maxLearning;
  if (allowNew && (rng() < SCHEDULE.newRatio || !due.length)) {
    const core = fresh.filter(w => w.tier !== 'ext');
    const list = core.length ? core : fresh;
    return list[Math.floor(rng() * list.length)];
  }
  if (due.length) return pickFrom(due);
  // 새 낱말을 멈춘 상태이고 복습할 낱말도 없으면: 가장 곧 다시 볼 낱말부터(조금 앞당겨 복습)
  const seen = cand.filter(w => mem[w.id]).sort((a, b) => mem[a.id].due - mem[b.id].due);
  return seen.length ? pickFrom(seen) : pickFrom(cand);
}

/** 화면에서 쓰는 출제기: 최근 낸 낱말을 기억한다. getMem은 늘 최신 기록을 돌려준다. */
export function createPicker<W extends Pickable>(getMem: () => Memory, rng: Rng = Math.random, now: () => number = Date.now) {
  const recent: string[] = [];
  return {
    take(pool: W[], prefer?: (w: W) => boolean): W {
      const w = pickWord(pool, getMem(), now(), rng, recent, prefer);
      recent.push(w.id); if (recent.length > 20) recent.shift();
      return w;
    },
  };
}

/** 한 판 결과 → 낱말 결과 */
export const outcomeOf = (smooth: boolean, struggle: boolean): Outcome => (smooth ? 'smooth' : struggle ? 'struggle' : 'ok');

/** 보호자 화면용 요약: 상자별 낱말 수 */
export function boxCounts(mem: Memory, total: number) {
  const c = Array(MAX_BOX + 1).fill(0) as number[];
  Object.values(mem).forEach(m => c[m.box]++);
  c[0] = Math.max(0, total - Object.keys(mem).length);
  return c;
}
