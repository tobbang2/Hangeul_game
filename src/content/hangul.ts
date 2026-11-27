// 한글 음절 분해·조합과 "소리가 비슷한 음절" 계산.
// 낱말 데이터에 일일이 적지 않고 유니코드 규칙으로 계산한다.
import { KS2350 } from './ks2350';

const BASE = 0xac00;
const V_COUNT = 21;
const T_COUNT = 28;

export interface Jamo { l: number; v: number; t: number }

export const syllables = (word: string): string[] => Array.from(word);

export function isHangulSyllable(ch: string): boolean {
  const c = ch.codePointAt(0) ?? 0;
  return c >= BASE && c <= 0xd7a3;
}

export function decompose(ch: string): Jamo | null {
  if (!isHangulSyllable(ch)) return null;
  const i = (ch.codePointAt(0) as number) - BASE;
  return { l: Math.floor(i / (V_COUNT * T_COUNT)), v: Math.floor((i % (V_COUNT * T_COUNT)) / T_COUNT), t: i % T_COUNT };
}

export function compose({ l, v, t }: Jamo): string {
  return String.fromCodePoint(BASE + (l * V_COUNT + v) * T_COUNT + t);
}

export const hasBatchim = (ch: string) => (decompose(ch)?.t ?? 0) !== 0;

// 겹받침 종성 인덱스: ㄳ ㄵ ㄶ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅄ
const DOUBLE_T = new Set([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]);
export const hasDoubleBatchim = (ch: string) => DOUBLE_T.has(decompose(ch)?.t ?? 0);

/* ---------- 비슷한 소리 ----------
   듣기로 구별해야 하므로 "실제로 소리가 다른" 짝만 쓴다.
   - ㅐ/ㅔ 처럼 소리로 구별되지 않는 짝은 제외
   - 받침은 소리가 분명한 ㄱ ㄴ ㄹ ㅁ ㅇ 만 사용 */
// 초성 인덱스: ㄱ0 ㄲ1 ㄴ2 ㄷ3 ㄸ4 ㄹ5 ㅁ6 ㅂ7 ㅃ8 ㅅ9 ㅆ10 ㅇ11 ㅈ12 ㅉ13 ㅊ14 ㅋ15 ㅌ16 ㅍ17 ㅎ18
const L_PAIRS: number[][] = [[0, 15, 1], [3, 16, 4], [7, 17, 8], [12, 14, 13], [9, 10], [2, 6]];
// 중성 인덱스: ㅏ0 ㅐ1 ㅑ2 ㅒ3 ㅓ4 ㅔ5 ㅕ6 ㅖ7 ㅗ8 ㅘ9 ㅙ10 ㅚ11 ㅛ12 ㅜ13 ㅝ14 ㅞ15 ㅟ16 ㅠ17 ㅡ18 ㅢ19 ㅣ20
const V_PAIRS: number[][] = [[0, 4], [8, 13], [0, 2], [4, 6], [8, 12], [13, 17], [18, 20]];
// 종성: 없음0 ㄱ1 ㄴ4 ㄹ8 ㅁ16 ㅇ21
const T_CLEAR = [0, 1, 4, 8, 16, 21];

const partners = (groups: number[][], x: number) =>
  groups.filter(g => g.includes(x)).flatMap(g => g.filter(y => y !== x));

export type SimilarKind = 'batchim' | 'vowel' | 'initial';

/** 한 음절과 소리가 한 군데만 다른 음절들(자주 쓰는 2350자 안에서만). */
export function similarSyllables(ch: string): { s: string; kind: SimilarKind }[] {
  const j = decompose(ch);
  if (!j) return [];
  const out: { s: string; kind: SimilarKind }[] = [];
  const push = (n: Jamo, kind: SimilarKind) => {
    const s = compose(n);
    if (s !== ch && KS2350.has(s) && !out.some(o => o.s === s)) out.push({ s, kind });
  };
  if (T_CLEAR.includes(j.t)) T_CLEAR.forEach(t => push({ ...j, t }, 'batchim'));
  partners(V_PAIRS, j.v).forEach(v => push({ ...j, v }, 'vowel'));
  partners(L_PAIRS, j.l).forEach(l => push({ ...j, l }, 'initial'));
  return out;
}

/** 두 음절이 소리상 한 군데만 다른지(헷갈리기 쉬운지). */
export function soundsSimilar(a: string, b: string): boolean {
  return similarSyllables(a).some(x => x.s === b);
}

/** 서로 뚜렷이 다른 음절인지: 초성도 모음도 다르다. */
export function clearlyDifferent(a: string, b: string): boolean {
  const x = decompose(a), y = decompose(b);
  if (!x || !y) return a !== b;
  return x.l !== y.l && x.v !== y.v;
}
