// 자동 난이도(게임 공통): 규칙 기반 + 급변 방지. 아이에게는 변화가 보이지 않는다.
// 게임마다 "기대 시간"과 단계 수만 다르게 넘긴다.

export interface RoundResult {
  game: 'puzzle' | 'match' | 'sentence' | 'chain';
  items: string[];         // 이번 판의 낱말 id(문장 퍼즐: 문장 id, 끝말잇기: 이어 붙인 낱말 id)
  size: number;            // 문제 크기(퍼즐: 음절 수, 짝 맞추기: 쌍 수, 문장: 블록 수, 끝말잇기: 이은 횟수)
  step: number;
  timeMs: number;
  wrongDrops: number;      // 잘못 놓음 / 잘못 이음
  hintLevel: number;       // 0 없음 ~ 4 함께 하기
  listens: number;         // 소리를 들은 횟수
  firstPickCorrect: boolean; // 퍼즐: 처음 집은 조각이 바로 맞음 / 짝: 첫 연결이 맞음
  silentCorrect?: number;  // 짝 맞추기: 낱말 카드를 듣지 않고 맞게 이은 수(읽기 발현 관찰용) · 끝말잇기: 한 번에 맞게 이은 수
  silentItems?: string[];  // 그 낱말 id(낱말별 읽기 발현 추이용, 5차)
  at: number;
}

export interface AdaptiveState {
  step: number;
  sinceChange: number;
  history: RoundResult[];
  changes: { at: number; from: number; to: number; why: string }[];
}

export interface AdaptiveOpts {
  maxStep: number;
  /** 이 판을 "순조롭게" 풀었다고 볼 시간 상한(ms) */
  smoothTime: (r: RoundResult) => number;
}

export const RULES = {
  promoteAfter: 3,      // 연속 순조로운 판 수
  demoteWindow: 3,      // 최근 판 중
  demoteStruggles: 2,   // 어려워한 판이 이만큼이면 내림
  smoothMaxWrong: 1,
  smoothMaxHint: 1,
  struggleHint: 3,
  struggleWrong: 4,
};

export const newAdaptive = (step: number): AdaptiveState => ({ step, sinceChange: 0, history: [], changes: [] });

export const isSmooth = (r: RoundResult, o: AdaptiveOpts) =>
  r.wrongDrops <= RULES.smoothMaxWrong && r.hintLevel <= RULES.smoothMaxHint && r.timeMs <= o.smoothTime(r);

export const isStruggle = (r: RoundResult) => r.hintLevel >= RULES.struggleHint || r.wrongDrops >= RULES.struggleWrong;

/** 한 판 결과를 반영해 다음 세부 단계를 정한다. */
export function updateAdaptive(s: AdaptiveState, r: RoundResult, o: AdaptiveOpts): AdaptiveState {
  const history = [...s.history, r].slice(-300);
  const atStep = history.filter(h => h.step === s.step).slice(-Math.max(RULES.promoteAfter, RULES.demoteWindow));
  const since = s.sinceChange + 1;
  let step = s.step, why = '';

  // 새 단계 첫 판에서 크게 어려워하면 바로 이전 단계로(힌트가 갑자기 사라진 느낌 방지)
  if (since === 1 && s.changes.length && isStruggle(r) && step > 0 && s.changes[s.changes.length - 1].to > s.changes[s.changes.length - 1].from) {
    step--; why = '올린 직후 첫 판에서 어려워함';
  } else {
    const recent = atStep.slice(-RULES.demoteWindow);
    const struggles = recent.filter(isStruggle).length;
    const lastN = atStep.slice(-RULES.promoteAfter);
    if (struggles >= RULES.demoteStruggles && step > 0) { step--; why = `최근 ${recent.length}판 중 ${struggles}판 어려워함`; }
    else if (since >= RULES.promoteAfter && lastN.length === RULES.promoteAfter && lastN.every(h => isSmooth(h, o)) && step < o.maxStep) {
      step++; why = `${RULES.promoteAfter}판 연속 순조로움`;
    }
  }
  if (step !== s.step) {
    return { step, sinceChange: 0, history, changes: [...s.changes, { at: r.at, from: s.step, to: step, why }].slice(-50) };
  }
  return { ...s, sinceChange: since, history };
}
