// 끝말잇기 난이도(5.1차). 아이는 글자를 못 읽으므로 처음에는 "글자 모양 맞추기"(같은 색 글자)로 돕고,
// 단계가 오를수록 소리만 듣고 첫소리를 가려내도록 도움을 거둔다.
// 오답 종류: far(전혀 다른 소리) · inside(찾는 글자가 첫 글자가 아닌 곳에 있음: 사과 다음 '치과')
//            similar(첫 글자가 비슷한 소리: 자 ↔ 차)

export type ChainDistractor = 'far' | 'inside' | 'similar';

export interface ChainStep {
  step: number;
  level: 'easy' | 'normal' | 'challenge';
  label: string;
  links: number;            // 이을 횟수(낱말 수 = links + 1)
  cards: number;            // 한 번에 보이는 카드 수(정답 1장 포함)
  distractors: ChainDistractor[]; // 오답 카드 종류(앞에서부터 하나씩, 모자라면 far)
  colorHint: boolean;       // 꼬리 글자와 카드 첫 글자를 같은 색으로
  cardText: boolean;        // 카드에 글자를 보여 줄지(마지막 단계는 그림만)
}

export const CHAIN_STEPS: ChainStep[] = [
  { step: 0, level: 'easy',      label: '쉬움 · 셋 잇기 · 카드 2장',      links: 2, cards: 2, distractors: ['far'],                    colorHint: true,  cardText: true },
  { step: 1, level: 'easy',      label: '쉬움 · 넷 잇기 · 카드 3장',      links: 3, cards: 3, distractors: ['far', 'far'],             colorHint: true,  cardText: true },
  { step: 2, level: 'normal',    label: '보통 · 다섯 잇기 · 색 도움 없음',  links: 4, cards: 3, distractors: ['inside', 'far'],          colorHint: false, cardText: true },
  { step: 3, level: 'challenge', label: '도전 · 다섯 잇기 · 비슷한 소리',   links: 4, cards: 4, distractors: ['inside', 'similar', 'far'], colorHint: false, cardText: true },
  { step: 4, level: 'challenge', label: '도전 · 여섯 잇기 · 그림만',       links: 5, cards: 4, distractors: ['inside', 'similar', 'far'], colorHint: false, cardText: false },
];

export const CHAIN_INITIAL_STEP = 0;

/** "순조롭게" 푼 시간 상한: 10초 + 한 번 이을 때마다 12초 */
export const chainSmoothTime = (r: { size: number }) => 10000 + r.size * 12000;
