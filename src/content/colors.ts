// 색칠 팔레트: 기본 색 14가지(프리셋) + "연하게 ↔ 진하게" 슬라이더.
// 슬라이더는 밝기(명도)와 선명함(채도)을 함께 바꾼다: 연할수록 밝고 부드럽게, 진할수록 어둡고 짙게.
// 고르거나 슬라이더를 놓으면 "연한 하늘색", "진한 파랑"처럼 읽어 주어 색 구분과 연하다/진하다 개념을 익힌다.
export interface Preset { n: string; c: string; names?: [string, string, string]; full?: boolean; metal?: boolean }

export const PRESETS: Preset[] = [
  { n: '빨강', c: '#F23B3B' }, { n: '주황', c: '#FF8A1F' }, { n: '노랑', c: '#FFD21F' }, { n: '연두', c: '#9BDB3A' },
  { n: '초록', c: '#26A74A' }, { n: '청록', c: '#12A6A0' }, { n: '하늘색', c: '#4DB8FF' }, { n: '파랑', c: '#2E5BE0' },
  { n: '보라', c: '#8A4BE0' }, { n: '분홍', c: '#FF5FA8' }, { n: '살구색', c: '#FFB98A' }, { n: '갈색', c: '#9A5B2A' },
  { n: '회색', c: '#9C99A8', names: ['흰색', '회색', '검정'], full: true },
  { n: '금색', c: '#E2B33C', metal: true },
];
export const DEFAULT_PRESET = PRESETS.findIndex(p => p.n === '분홍');
export const TONE_BASE = 0.5;   // 슬라이더 가운데 = 기본 색

/* ---------- 색 계산(HSL) ---------- */
const toHsl = (hex: string) => {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
};
const toHex = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return '#' + [f(0), f(8), f(4)].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
};

/** t: 0 = 가장 연하게, 0.5 = 기본, 1 = 가장 진하게 */
export function toneColor(p: Preset, t: number): string {
  const { h, s, l } = toHsl(p.c);
  if (Math.abs(t - TONE_BASE) < 0.02) return p.c;
  if (t < TONE_BASE) {
    const k = (TONE_BASE - t) / TONE_BASE, top = p.full ? 1 : 0.89;   // 너무 하얘서 안 보이지 않게 0.89까지
    return toHex(h, s * (1 - 0.32 * k), l + (top - l) * k);
  }
  const k = (t - TONE_BASE) / (1 - TONE_BASE), bottom = p.full ? 0.1 : Math.max(0.1, l * 0.36);
  return toHex(h, Math.min(1, s * (1 + 0.12 * k)), l - (l - bottom) * k);
}

/** 슬라이더 위치에 따른 이름(연한 / 기본 / 진한 세 구간) */
export function toneName(p: Preset, t: number): string {
  const z = t < 0.32 ? 0 : t > 0.68 ? 2 : 1;
  if (p.names) return p.names[z];
  return z === 0 ? `연한 ${p.n}` : z === 2 ? `진한 ${p.n}` : p.n;
}

/** 읽어 줄 수 있는 색 이름 전체(녹음 목록용) */
export const COLOR_NAMES = PRESETS.flatMap(p => [0, 0.5, 1].map(t => toneName(p, t)));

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
