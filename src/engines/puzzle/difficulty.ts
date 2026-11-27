// 자석 퍼즐 난이도: 보호자에게는 3단계(쉬움·보통·도전), 안에서는 4개의 세부 단계로 조절한다.
// 빈칸 글자 힌트 사다리: 진하게 → 흐리게 → 첫 글자만 → 없음

export type Level = 'easy' | 'normal' | 'challenge';
export type Ghost = 'strong' | 'faint' | 'firstOnly' | 'none';
export type DistractorKind = 'clear' | 'random' | 'similar';

export interface StepParams {
  step: number;
  level: Level;
  label: string;          // 보호자 화면 표시용
  minSyl: number;
  maxSyl: number;
  ghost: Ghost;
  distractors: number;
  distractorKind: DistractorKind;
}

export const STEPS: StepParams[] = [
  { step: 0, level: 'easy',      label: '쉬움',            minSyl: 2, maxSyl: 2, ghost: 'strong',    distractors: 1, distractorKind: 'clear' },
  { step: 1, level: 'normal',    label: '보통',            minSyl: 2, maxSyl: 3, ghost: 'faint',     distractors: 2, distractorKind: 'random' },
  { step: 2, level: 'challenge', label: '도전 · 첫 글자만', minSyl: 2, maxSyl: 4, ghost: 'firstOnly', distractors: 2, distractorKind: 'similar' },
  { step: 3, level: 'challenge', label: '도전 · 글자 없음', minSyl: 2, maxSyl: 4, ghost: 'none',      distractors: 3, distractorKind: 'similar' },
];
// 참고: 정식 버전의 도전 단계는 3~4음절 중심이다. 슬라이스는 낱말이 10개뿐이라 2음절도 허용하고,
//       3~4음절을 우선 출제한다(deck의 prefer 옵션).

export const LEVEL_NAME: Record<Level, string> = { easy: '쉬움', normal: '보통', challenge: '도전' };

/** 기존 앱(빈칸 글자 표시, 2~3음절, 방해 2개)을 소리 도움으로 90% 이상 해결 → 보통에서 시작 */
export const INITIAL_STEP = 1;

/** 퍼즐을 "순조롭게" 푼 시간 상한: 15초 + 음절당 12초 */
export const puzzleSmoothTime = (r: { size: number }) => 15000 + 12000 * r.size;
