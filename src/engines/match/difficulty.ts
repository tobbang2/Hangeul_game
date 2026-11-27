// 짝 맞추기 난이도. 아이는 글자를 못 읽으므로 낱말 카드는 눌러서 소리로 확인한다.
// 도전은 "비슷한 것끼리 구별하기"와 "수수께끼 듣고 추론하기"로 만든다.

export type MatchMode = 'picture' | 'riddle';   // 왼쪽 카드: 그림 / 수수께끼
export type PairSelect = 'distinct' | 'distinctFirst' | 'confusable';

export interface MatchStep {
  step: number;
  level: 'easy' | 'normal' | 'challenge';
  label: string;
  pairs: number;
  mode: MatchMode;
  select: PairSelect;
}

export const MATCH_STEPS: MatchStep[] = [
  { step: 0, level: 'easy',      label: '쉬움 · 2쌍',          pairs: 2, mode: 'picture', select: 'distinct' },
  { step: 1, level: 'normal',    label: '보통 · 3쌍',          pairs: 3, mode: 'picture', select: 'distinctFirst' },
  { step: 2, level: 'challenge', label: '도전 · 4쌍 비슷한 것',  pairs: 4, mode: 'picture', select: 'confusable' },
  { step: 3, level: 'challenge', label: '도전 · 수수께끼',       pairs: 3, mode: 'riddle',  select: 'distinctFirst' },
];

/** 기존 앱의 짝 맞추기(3쌍, 첫 글자가 서로 다른 낱말)를 소리 도움으로 해결 → 보통에서 시작 */
export const MATCH_INITIAL_STEP = 1;

/** "순조롭게" 푼 시간 상한: 10초 + 쌍당 10초(수수께끼는 쌍당 18초) */
export const matchSmoothTime = (r: { size: number; step: number }) =>
  10000 + r.size * (MATCH_STEPS[r.step]?.mode === 'riddle' ? 18000 : 10000);
