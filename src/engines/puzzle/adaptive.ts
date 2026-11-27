// 자동 난이도: 규칙 기반 + 급변 방지. 아이에게는 변화가 보이지 않는다.
import { STEPS } from './difficulty';

export interface RoundResult {
  wordId: string;
  step: number;
  timeMs: number;
  wrongDrops: number;
  hintLevel: number;     // 0 없음 ~ 4 함께 옮기기
  listens: number;       // 소리를 들은 횟수(그림·강아지·타일 누르기)
  firstPickCorrect: boolean; // 처음 집은 조각이 바로 정답 자리에 들어갔나(읽기 발현 관찰용)
  at: number;
}

export interface AdaptiveState { step: number; sinceChange: number; history: RoundResult[]; changes: { at: number; from: number; to: number; why: string }[] }

export const RULES = {
  promoteAfter: 3,      // 연속 순조로운 판 수
  demoteWindow: 3,      // 최근 판 중
  demoteStruggles: 2,   // 어려워한 판이 이만큼이면 내림
  smoothMaxWrong: 1,
  smoothMaxHint: 1,
  smoothTimePerSyl: 12000, // 음절당 12초 + 기본 15초 이내
  smoothBaseTime: 15000,
  struggleHint: 3,
  struggleWrong: 4,
};

export const isSmooth = (r: RoundResult, syl: number) =>
  r.wrongDrops <= RULES.smoothMaxWrong && r.hintLevel <= RULES.smoothMaxHint &&
  r.timeMs <= RULES.smoothBaseTime + RULES.smoothTimePerSyl * syl;

export const isStruggle = (r: RoundResult) => r.hintLevel >= RULES.struggleHint || r.wrongDrops >= RULES.struggleWrong;

/** 한 판 결과를 반영해 다음 세부 단계를 정한다. sylOf: 낱말 id → 음절 수 */
export function updateAdaptive(s: AdaptiveState, r: RoundResult, sylOf: (id: string) => number): AdaptiveState {
  const history = [...s.history, r].slice(-200);
  const atStep = history.filter(h => h.step === s.step).slice(-Math.max(RULES.promoteAfter, RULES.demoteWindow));
  const since = s.sinceChange + 1;
  let step = s.step, why = '';

  // 새 단계 첫 판에서 크게 어려워하면 바로 이전 단계로(힌트가 갑자기 사라진 느낌 방지)
  if (since === 1 && s.changes.length && isStruggle(r) && step > 0) { step--; why = '새 단계 첫 판에서 어려워함'; }
  else {
    const recent = atStep.slice(-RULES.demoteWindow);
    const struggles = recent.filter(isStruggle).length;
    const lastN = atStep.slice(-RULES.promoteAfter);
    if (struggles >= RULES.demoteStruggles && step > 0) { step--; why = `최근 ${recent.length}판 중 ${struggles}판 어려워함`; }
    else if (since >= RULES.promoteAfter && lastN.length === RULES.promoteAfter &&
             lastN.every(h => isSmooth(h, sylOf(h.wordId))) && step < STEPS.length - 1) {
      step++; why = `${RULES.promoteAfter}판 연속 순조로움`;
    }
  }
  if (step !== s.step) {
    return { step, sinceChange: 0, history, changes: [...s.changes, { at: r.at, from: s.step, to: step, why }].slice(-50) };
  }
  return { ...s, sinceChange: since, history };
}
