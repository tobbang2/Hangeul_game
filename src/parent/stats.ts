// 보호자 화면 통계(순수 함수, 테스트 대상). 아이에게는 보이지 않는다.
// 읽기 발현 지표: "소리 도움 없이 글자를 알아본" 흔적을 게임마다 다르게 센다.
//  - 짝 맞추기: 낱말 카드를 듣지 않고 맞게 이은 쌍 / 전체 쌍
//  - 낱말 퍼즐: 도전 단계(빈칸 글자가 거의 없는 단계)에서 잘못 놓음·힌트 없이 푼 판 / 도전 단계 판
//  - 문장 퍼즐: 글자 중심 단계(블록에 그림 없음)에서 블록을 눌러 듣지 않고(처음 들려준 문장 1회) 잘못·힌트 없이 푼 판
import type { SaveData } from '../storage/store';
import { dayKey } from '../storage/store';
import type { RoundResult } from '../engines/adaptive';
import { STEPS } from '../engines/puzzle/difficulty';
import { SENT_STEPS } from '../engines/sentence/difficulty';

const DAY = 86_400_000;

/** 그 주 월요일 0시(로컬) */
export function weekStart(t: number) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7;   // 월=0
  return d.getTime() - dow * DAY;
}
const label = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };

export const puzzleClean = (h: RoundResult) => STEPS[h.step]?.level === 'challenge' && h.wrongDrops === 0 && h.hintLevel === 0;
export const puzzleCounts = (h: RoundResult) => STEPS[h.step]?.level === 'challenge';
export const sentenceCounts = (h: RoundResult) => SENT_STEPS[h.step] ? !SENT_STEPS[h.step].pictures : false;
export const sentenceClean = (h: RoundResult) => sentenceCounts(h) && h.listens <= 1 && h.wrongDrops === 0 && h.hintLevel === 0;

export interface WeekPoint { week: number; label: string; hit: number; total: number }
export interface Trend { match: WeekPoint[]; puzzle: WeekPoint[]; sentence: WeekPoint[] }

/** 최근 n주 주별 읽기 발현 지표 */
export function readingTrend(d: SaveData, weeks = 8, now = Date.now()): Trend {
  const w0 = weekStart(now) - (weeks - 1) * 7 * DAY;
  const empty = () => Array.from({ length: weeks }, (_, i) => ({ week: w0 + i * 7 * DAY, label: label(w0 + i * 7 * DAY), hit: 0, total: 0 }));
  const t: Trend = { match: empty(), puzzle: empty(), sentence: empty() };
  const idx = (at: number) => Math.floor((weekStart(at) - w0) / (7 * DAY));
  for (const h of d.games.match.history) {
    const i = idx(h.at); if (i < 0 || i >= weeks) continue;
    t.match[i].hit += h.silentCorrect ?? 0; t.match[i].total += h.size;
  }
  for (const h of d.games.puzzle.history) {
    const i = idx(h.at); if (i < 0 || i >= weeks || !puzzleCounts(h)) continue;
    t.puzzle[i].total++; if (puzzleClean(h)) t.puzzle[i].hit++;
  }
  for (const h of d.games.sentence.history) {
    const i = idx(h.at); if (i < 0 || i >= weeks || !sentenceCounts(h)) continue;
    t.sentence[i].total++; if (sentenceClean(h)) t.sentence[i].hit++;
  }
  return t;
}

/** 소리 도움 없이 알아본 낱말(짝 맞추기 + 낱말 퍼즐 도전 단계): 많이 알아본 순 */
export function silentWords(d: SaveData): { id: string; count: number; last: number }[] {
  const m = new Map<string, { count: number; last: number }>();
  const add = (id: string, at: number) => { const x = m.get(id) ?? { count: 0, last: 0 }; x.count++; x.last = Math.max(x.last, at); m.set(id, x); };
  d.games.match.history.forEach(h => (h.silentItems ?? []).forEach(id => add(id, h.at)));
  d.games.puzzle.history.filter(puzzleClean).forEach(h => h.items.forEach(id => add(id, h.at)));
  return [...m].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.count - a.count || b.last - a.last);
}

/** 최근 n일 놀이 시간(분) */
export function usageDays(d: SaveData, days = 14, now = Date.now()) {
  return Array.from({ length: days }, (_, i) => {
    const t = now - (days - 1 - i) * DAY;
    return { day: dayKey(t), label: label(t), min: Math.round((d.usage[dayKey(t)] ?? 0) / 60000) };
  });
}

/** 이번 주(월요일부터) 게임별 판 수 */
export function roundsThisWeek(d: SaveData, now = Date.now()) {
  const w = weekStart(now);
  const n = (g: keyof SaveData['games']) => d.games[g].history.filter(h => h.at >= w).length;
  return { puzzle: n('puzzle'), sentence: n('sentence'), match: n('match'), chain: n('chain') };
}

/** 게임별 익힌 낱말·문장 수(간격 반복 상자 3 이상 = 3일 간격 이상으로 넘어감) */
export function learnedCounts(d: SaveData) {
  const c = (g: keyof SaveData['words']) => Object.values(d.words[g]).filter(m => m.box >= 3).length;
  return { puzzle: c('puzzle'), sentence: c('sentence'), match: c('match'), chain: c('chain') };
}

/** 끝말잇기 첫소리 듣기: 최근 28일 동안 한 번에 맞게 이은 횟수 / 이은 횟수(단계별 나눔 없이) */
export function chainListening(d: SaveData, now = Date.now()) {
  const recent = d.games.chain.history.filter(h => h.at >= now - 28 * DAY);
  return { hit: recent.reduce((a, h) => a + (h.silentCorrect ?? 0), 0), total: recent.reduce((a, h) => a + h.size, 0), rounds: recent.length };
}
