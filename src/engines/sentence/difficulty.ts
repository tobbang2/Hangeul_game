// 문장 퍼즐 난이도 단계. 블록(덩어리) 수로 올리고, 위 단계에서는 엉뚱한 블록·그림 줄이기·자유 어순을 더한다.
import type { RoundResult } from '../adaptive';

export interface SentStep {
  step: number;
  level: 'easy' | 'normal' | 'challenge';
  label: string;
  blocks: [number, number];   // 문장 블록 수 범위
  pictures: boolean;          // 블록에 그림(거짓이면 글자 + 듣기 단추)
  distractors: number;        // 엉뚱한 블록 수(목적어 자리에 뜻이 안 맞는 낱말)
  colorHint: boolean;         // 빈칸과 블록을 역할 색으로(처음 단계 도움)
  freeOrder: boolean;         // 서술어가 끝이면 다른 어순도 정답(조사가 역할을 알려 주니까)
  needObject: boolean;        // 목적어가 있는 문장만(엉뚱한 블록을 만들려고)
}

export const SENT_STEPS: SentStep[] = [
  { step: 0, level: 'easy', label: '쉬움 · 두 덩어리', blocks: [2, 2], pictures: true, distractors: 0, colorHint: true, freeOrder: false, needObject: false },
  { step: 1, level: 'normal', label: '보통 · 세 덩어리', blocks: [3, 3], pictures: true, distractors: 0, colorHint: true, freeOrder: false, needObject: false },
  { step: 2, level: 'normal', label: '보통 · 엉뚱한 덩어리 하나', blocks: [3, 3], pictures: true, distractors: 1, colorHint: false, freeOrder: false, needObject: true },
  { step: 3, level: 'challenge', label: '도전 · 네 덩어리', blocks: [4, 4], pictures: true, distractors: 0, colorHint: false, freeOrder: false, needObject: false },
  { step: 4, level: 'challenge', label: '도전 · 글자 중심', blocks: [3, 4], pictures: false, distractors: 1, colorHint: false, freeOrder: true, needObject: true },
];
export const SENT_INITIAL_STEP = 0;

/** 순조롭게 풀었다고 볼 시간: 블록마다 4초 + 엉뚱한 블록·글자 중심 단계 여유 */
export const sentenceSmoothTime = (r: RoundResult) => {
  const s = SENT_STEPS[r.step] ?? SENT_STEPS[0];
  return 6000 + r.size * 4000 + s.distractors * 3000 + (s.pictures ? 0 : 4000);
};
