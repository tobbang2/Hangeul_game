// 색칠 팔레트. 색을 고르면 이름을 읽어 준다(색 어휘 학습).
export const COLORS = [
  { n: '빨강', c: '#FF4757' }, { n: '주황', c: '#FF9F43' }, { n: '노랑', c: '#FFD93D' }, { n: '연두', c: '#A3E048' },
  { n: '초록', c: '#2ECC71' }, { n: '민트', c: '#3DDBC4' }, { n: '하늘색', c: '#5BC0FF' }, { n: '파랑', c: '#3D7BFF' },
  { n: '남색', c: '#3A3FB0' }, { n: '보라', c: '#9B59F6' }, { n: '연보라', c: '#C9A7FF' }, { n: '분홍', c: '#FF7EB8' },
  { n: '자주', c: '#D63384' }, { n: '살구색', c: '#FFB38A' }, { n: '갈색', c: '#A0673A' }, { n: '검정', c: '#3A2D44' },
];

export type Fx = 'crayon' | 'sparkle' | 'rainbow' | 'gloss';
export const FX_NAMES: Record<Fx, string> = { crayon: '크레파스', sparkle: '반짝반짝', rainbow: '무지개', gloss: '윤기 반짝' };
