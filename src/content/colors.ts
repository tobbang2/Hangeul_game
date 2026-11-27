// 색칠 팔레트: 색마다 연한·기본·진한 3단계. 고르면 "연한 하늘색"처럼 읽어 주어
// 색 구분력과 색 이름(연하다/진하다)을 함께 익힌다.
export type Tone = 'light' | 'base' | 'dark';
export interface PaletteColor { n: string; c: string; metal?: boolean }

const hue = (name: string, light: string, base: string, dark: string): PaletteColor[] =>
  [{ n: `연한 ${name}`, c: light }, { n: name, c: base }, { n: `진한 ${name}`, c: dark }];

/** 한 줄(묶음)에 세 칸. 마지막 두 줄은 무채색과 반짝이는 금속색. */
export const PALETTE: PaletteColor[][] = [
  hue('빨강', '#FF9C9C', '#F23B3B', '#B01E2A'),
  hue('주황', '#FFC38C', '#FF8A1F', '#C85A00'),
  hue('노랑', '#FFF09A', '#FFD21F', '#D9A400'),
  hue('연두', '#CDEF94', '#9BDB3A', '#5E9E14'),
  hue('초록', '#8FD9A2', '#26A74A', '#136B2C'),
  hue('청록', '#8EE3DD', '#12A6A0', '#0A6B68'),
  hue('하늘색', '#B3E2FF', '#4DB8FF', '#1A86D1'),
  hue('파랑', '#98AEF2', '#2E5BE0', '#1A2F8F'),
  hue('보라', '#CDB3F5', '#8A4BE0', '#55229E'),
  hue('분홍', '#FFB8D8', '#FF5FA8', '#C21A6E'),
  hue('살구색', '#FFE0CA', '#FFB98A', '#E08A55'),
  hue('갈색', '#D9B08A', '#9A5B2A', '#5E3412'),
  [{ n: '흰색', c: '#FFFFFF' }, { n: '회색', c: '#9C99A8' }, { n: '검정', c: '#2D2733' }],
  [{ n: '금색', c: '#E2B33C', metal: true }, { n: '은색', c: '#BFC5D0', metal: true }, { n: '구리색', c: '#C27A45', metal: true }],
];
export const COLORS: PaletteColor[] = PALETTE.flat();
export const DEFAULT_COLOR = COLORS.findIndex(c => c.n === '분홍');

/* ---------- 도구 ---------- */
export type Tool = 'draw' | 'glitter' | 'ribbon' | 'spray' | 'neon' | 'water' | 'stamp';
export type Texture = 'crayon' | 'pencil' | 'pastel' | 'marker';
export type Stamp = 'star' | 'heart' | 'flower' | 'dot';
/** 붓질에 저장되는 효과 이름. crayon·sparkle·rainbow·gloss는 3차 초기에 저장된 작품을 다시 열기 위한 옛 이름. */
export type Fx = Tool | 'crayon' | 'sparkle' | 'rainbow' | 'gloss';

export const TOOLS: { id: Tool; n: string }[] = [
  { id: 'draw', n: '그리기' }, { id: 'glitter', n: '펄 반짝이' }, { id: 'ribbon', n: '무지개' },
  { id: 'spray', n: '불어펜' }, { id: 'neon', n: '네온펜' }, { id: 'water', n: '물감' }, { id: 'stamp', n: '도장' },
];
export const TEXTURES: { id: Texture; n: string }[] = [
  { id: 'crayon', n: '크레파스' }, { id: 'pencil', n: '색연필' }, { id: 'pastel', n: '파스텔' }, { id: 'marker', n: '사인펜' },
];
export const STAMPS: { id: Stamp; n: string }[] = [
  { id: 'star', n: '별 도장' }, { id: 'heart', n: '하트 도장' }, { id: 'flower', n: '꽃 도장' }, { id: 'dot', n: '동그라미 도장' },
];
/** 강아지가 읽어 주는 도구 이름 전체(녹음 목록용) */
export const TOOL_NAMES = [...TOOLS.filter(t => t.id !== 'draw' && t.id !== 'stamp').map(t => t.n), ...TEXTURES.map(t => t.n), ...STAMPS.map(s => s.n)];
