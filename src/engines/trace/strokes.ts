// 따라 그리기: 한글 음절을 획 순서대로 나눈 길(점선 안내·번호·화살표의 바탕).
// 좌표는 음절 칸 0~100(오른쪽·아래로 커짐). 획은 꺾은선(점 목록)이고, ㅇ은 위에서 시작해 시계 반대 방향 원.
// 획순은 초등 교과서 필순을 따른다(가로획 왼→오, 세로획 위→아래, ㅇ은 위에서 왼쪽으로).

export type Pt = [number, number];
export type Path = Pt[];
type Box = [number, number, number, number];   // x0, y0, x1, y1

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** 원(시작은 맨 위, 화면에서 시계 반대 방향 = 먼저 왼쪽으로) */
function ring(cx: number, cy: number, rx: number, ry: number, n = 36): Path {
  const p: Path = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2; p.push([cx - rx * Math.sin(t), cy - ry * Math.cos(t)]); }
  return p;
}

/** 자음 틀(칸 0~1). 획 순서대로. */
const CONS: Record<string, Path[]> = {
  'ㄱ': [[[0.1, 0.12], [0.86, 0.12], [0.86, 0.92]]],
  'ㄴ': [[[0.14, 0.08], [0.14, 0.88], [0.92, 0.88]]],
  'ㄷ': [[[0.12, 0.12], [0.88, 0.12]], [[0.14, 0.12], [0.14, 0.88], [0.92, 0.88]]],
  'ㄹ': [[[0.12, 0.1], [0.86, 0.1], [0.86, 0.48]], [[0.14, 0.48], [0.86, 0.48]], [[0.14, 0.48], [0.14, 0.9], [0.92, 0.9]]],
  'ㅁ': [[[0.14, 0.1], [0.14, 0.9]], [[0.14, 0.1], [0.86, 0.1], [0.86, 0.9]], [[0.14, 0.9], [0.86, 0.9]]],
  'ㅂ': [[[0.16, 0.06], [0.16, 0.9]], [[0.84, 0.06], [0.84, 0.9]], [[0.16, 0.47], [0.84, 0.47]], [[0.16, 0.9], [0.84, 0.9]]],
  'ㅅ': [[[0.5, 0.08], [0.1, 0.92]], [[0.33, 0.43], [0.92, 0.92]]],
  'ㅇ': [ring(0.5, 0.5, 0.38, 0.38)],
  'ㅈ': [[[0.12, 0.12], [0.86, 0.12], [0.12, 0.92]], [[0.5, 0.5], [0.92, 0.92]]],
  'ㅊ': [[[0.5, 0.0], [0.5, 0.17]], [[0.12, 0.3], [0.86, 0.3], [0.12, 0.94]], [[0.5, 0.62], [0.92, 0.94]]],
  'ㅋ': [[[0.1, 0.12], [0.86, 0.12], [0.86, 0.92]], [[0.12, 0.5], [0.86, 0.5]]],
  'ㅌ': [[[0.12, 0.1], [0.88, 0.1]], [[0.14, 0.48], [0.88, 0.48]], [[0.14, 0.1], [0.14, 0.88], [0.92, 0.88]]],
  'ㅍ': [[[0.08, 0.12], [0.92, 0.12]], [[0.32, 0.12], [0.32, 0.88]], [[0.68, 0.12], [0.68, 0.88]], [[0.08, 0.88], [0.92, 0.88]]],
  'ㅎ': [[[0.5, 0.0], [0.5, 0.14]], [[0.12, 0.27], [0.88, 0.27]], ring(0.5, 0.66, 0.3, 0.28)],
};
/** 겹자음(쌍자음·겹받침): 왼쪽 반 다음 오른쪽 반 */
const PAIRS: Record<string, [string, string]> = {
  'ㄲ': ['ㄱ', 'ㄱ'], 'ㄸ': ['ㄷ', 'ㄷ'], 'ㅃ': ['ㅂ', 'ㅂ'], 'ㅆ': ['ㅅ', 'ㅅ'], 'ㅉ': ['ㅈ', 'ㅈ'],
  'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'],
};

/** 세로 모음 틀(칸 0~1, 긴 세로획이 위아래를 다 쓴다) */
const VERT: Record<string, Path[]> = {
  'ㅏ': [[[0.35, 0], [0.35, 1]], [[0.35, 0.5], [0.85, 0.5]]],
  'ㅑ': [[[0.35, 0], [0.35, 1]], [[0.35, 0.36], [0.85, 0.36]], [[0.35, 0.64], [0.85, 0.64]]],
  'ㅓ': [[[0.12, 0.5], [0.62, 0.5]], [[0.62, 0], [0.62, 1]]],
  'ㅕ': [[[0.12, 0.36], [0.62, 0.36]], [[0.12, 0.64], [0.62, 0.64]], [[0.62, 0], [0.62, 1]]],
  'ㅣ': [[[0.5, 0], [0.5, 1]]],
  'ㅐ': [[[0.24, 0], [0.24, 1]], [[0.24, 0.5], [0.6, 0.5]], [[0.78, 0], [0.78, 1]]],
  'ㅔ': [[[0.06, 0.5], [0.42, 0.5]], [[0.42, 0], [0.42, 1]], [[0.8, 0], [0.8, 1]]],
  'ㅒ': [[[0.24, 0], [0.24, 1]], [[0.24, 0.38], [0.6, 0.38]], [[0.24, 0.62], [0.6, 0.62]], [[0.78, 0], [0.78, 1]]],
  'ㅖ': [[[0.06, 0.38], [0.42, 0.38]], [[0.06, 0.62], [0.42, 0.62]], [[0.42, 0], [0.42, 1]], [[0.8, 0], [0.8, 1]]],
};
/** 겹모음 ㅝ·ㅞ 안의 ㅓ·ㅔ: 짧은 가로획은 아래쪽(0.72), ㅜ 가로획보다 낮게 */
const VERT_LOW_STUB: Record<string, Path[]> = {
  'ㅓ': [[[0.16, 0.72], [0.7, 0.72]], [[0.7, 0], [0.7, 1]]],
  'ㅔ': [[[0.1, 0.72], [0.44, 0.72]], [[0.44, 0], [0.44, 1]], [[0.82, 0], [0.82, 1]]],
};
/** 가로 모음 틀(칸 0~1, 긴 가로획이 좌우를 다 쓴다) */
const HORZ: Record<string, Path[]> = {
  'ㅗ': [[[0.5, 0.08], [0.5, 0.62]], [[0, 0.62], [1, 0.62]]],
  'ㅛ': [[[0.34, 0.08], [0.34, 0.62]], [[0.66, 0.08], [0.66, 0.62]], [[0, 0.62], [1, 0.62]]],
  'ㅜ': [[[0, 0.36], [1, 0.36]], [[0.5, 0.36], [0.5, 0.94]]],
  'ㅠ': [[[0, 0.36], [1, 0.36]], [[0.34, 0.36], [0.34, 0.94]], [[0.66, 0.36], [0.66, 0.94]]],
  'ㅡ': [[[0, 0.5], [1, 0.5]]],
};
/** 겹모음: 가로 부분 + 세로 부분 */
const COMP: Record<string, [string, string]> = {
  'ㅘ': ['ㅗ', 'ㅏ'], 'ㅙ': ['ㅗ', 'ㅐ'], 'ㅚ': ['ㅗ', 'ㅣ'], 'ㅝ': ['ㅜ', 'ㅓ'], 'ㅞ': ['ㅜ', 'ㅔ'], 'ㅟ': ['ㅜ', 'ㅣ'], 'ㅢ': ['ㅡ', 'ㅣ'],
};
const WIDE = 'ㅐㅔㅒㅖ';

function place(paths: Path[], [x0, y0, x1, y1]: Box): Path[] {
  return paths.map(p => p.map(([x, y]) => [x0 + x * (x1 - x0), y0 + y * (y1 - y0)] as Pt));
}
/** 동그라미는 칸 모양과 상관없이 동그랗게(늘어난 타원이 되지 않게) */
function round(box: Box, cx: number, cy: number, r: number): Path {
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, R = Math.min(w, h * 1.1) * r;
  return ring(x0 + cx * w, y0 + cy * h, R, Math.min(R * 1.05, h * r));
}
function single(j: string, box: Box): Path[] {
  if (j === 'ㅇ') return [round(box, 0.5, 0.5, 0.4)];
  if (j === 'ㅎ') return [...place(CONS['ㅎ'].slice(0, 2), box), round(box, 0.5, 0.66, 0.3)];
  return place(CONS[j] ?? [], box);
}
function cons(j: string, box: Box): Path[] {
  const pair = PAIRS[j];
  if (!pair) return single(j, box);
  const [x0, y0, x1, y1] = box, m = (x0 + x1) / 2, g = (x1 - x0) * 0.04;
  return [...single(pair[0], [x0, y0, m - g, y1]), ...single(pair[1], [m + g, y0, x1, y1])];
}

export interface Jamo { cho: string; jung: string; jong: string }
export function split(ch: string): Jamo | null {
  const c = (ch ?? '').charCodeAt(0) - 0xac00;
  if (!(c >= 0 && c <= 11171)) return null;   // 빈 글자(NaN)도 여기서 걸러진다
  return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
}

export interface Syllable { ch: string; strokes: Path[]; width: number }

/** 한 음절의 획(순서대로)과 길 굵기 */
export function syllableStrokes(ch: string): Syllable {
  const j = split(ch);
  if (!j) return { ch, strokes: [], width: 9 };
  const fin = !!j.jong;
  const out: Path[] = [];
  const finBox: Box = [18, 70, 82, 96];
  if (VERT[j.jung]) {
    const wide = WIDE.includes(j.jung);
    const ib: Box = fin ? (wide ? [6, 6, 44, 54] : [8, 6, 50, 54]) : (wide ? [6, 16, 44, 84] : [8, 14, 52, 86]);
    const vb: Box = fin ? (wide ? [46, 2, 96, 62] : [54, 2, 92, 62]) : (wide ? [46, 3, 96, 97] : [54, 3, 92, 97]);
    out.push(...cons(j.cho, ib), ...place(VERT[j.jung], vb));
  } else if (HORZ[j.jung]) {
    const ib: Box = fin ? [26, 3, 74, 32] : [22, 6, 78, 50];
    const vb: Box = fin ? [5, 30, 95, 62] : [5, 50, 95, 94];
    out.push(...cons(j.cho, ib), ...place(HORZ[j.jung], vb));
  } else {
    const [h, v] = COMP[j.jung];
    if (v === 'ㅓ' || v === 'ㅔ') {
      // ㅝ·ㅞ: 글꼴처럼 ㅜ 가로획이 위(가운데쯤), ㅓ·ㅔ의 짧은 획은 그보다 아래에서 세로획 왼쪽에 붙는다.
      // ㅜ 가로획은 세로획 앞에서 끝나고, ㅜ의 내리긋는 획은 짧은 획보다 왼쪽(2026-12 보호자 지적으로 다시 그림)
      const e = v === 'ㅔ';
      const ib: Box = fin ? [8, 1, 48, 22] : [8, 3, 52, 38];
      const hb: Box = fin ? [4, 20, e ? 52 : 58, 58] : [4, 36, e ? 56 : 66, 96];
      const vb: Box = fin ? [44, 2, 95, 62] : [44, 2, 95, 98];
      out.push(...cons(j.cho, ib), ...place(HORZ[h], hb), ...place(VERT_LOW_STUB[v], vb));
    } else {
      const ib: Box = fin ? [8, 3, 50, 30] : [8, 6, 52, 40];
      const hb: Box = fin ? [4, 28, 64, 60] : [4, 40, 66, 84];
      const vb: Box = fin ? [62, 2, 95, 62] : [62, 2, 95, 98];
      out.push(...cons(j.cho, ib), ...place(HORZ[h], hb), ...place(VERT[v], vb));
    }
  }
  if (fin) out.push(...cons(j.jong, finBox));
  // 칸이 작아지는 받침 글자·복잡한 글자는 길을 조금 가늘게
  const width = fin ? 7.5 : out.length > 5 ? 8 : 9;
  return { ch, strokes: out, width };
}

/* ---------- 길 위 위치 계산 ---------- */

export function lengths(p: Path): number[] {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return L;
}

/** 길 위 s 지점(시작부터의 거리)의 좌표와 진행 방향 */
export function pointAt(p: Path, L: number[], s: number): { x: number; y: number; dx: number; dy: number } {
  const total = L[L.length - 1];
  s = Math.max(0, Math.min(total, s));
  let i = 1;
  while (i < p.length - 1 && L[i] < s) i++;
  const a = p[i - 1], b = p[i], seg = L[i] - L[i - 1] || 1, t = (s - L[i - 1]) / seg;
  const dx = (b[0] - a[0]) / seg, dy = (b[1] - a[1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dx, dy };
}

/** 점에서 가장 가까운 길 위 지점. [lo, hi] 구간(시작부터의 거리)만 본다: 원처럼 끝과 시작이 만나는 길에서 건너뛰지 않게 */
export function project(p: Path, L: number[], x: number, y: number, lo = 0, hi = Infinity): { s: number; d: number } {
  let best = { s: 0, d: Infinity };
  for (let i = 1; i < p.length; i++) {
    const s0 = L[i - 1], s1 = L[i], a = Math.max(s0, lo), b = Math.min(s1, hi);
    if (a > b) continue;
    const seg = s1 - s0 || 1e-6;
    const ax = p[i - 1][0], ay = p[i - 1][1], vx = (p[i][0] - ax) / seg, vy = (p[i][1] - ay) / seg;
    let s = s0 + ((x - ax) * vx + (y - ay) * vy);
    s = Math.max(a, Math.min(b, s));
    const px = ax + vx * (s - s0), py = ay + vy * (s - s0), d = Math.hypot(x - px, y - py);
    if (d < best.d) best = { s, d };
  }
  return best;
}

/** 한 방향으로 길 하나를 따라가는 판정(손가락이 길 위에서 시작 쪽부터 이어서 나아갈 때만 앞으로 간다) */
class PathTracker {
  readonly L: number[];
  readonly total: number;
  progress = 0;
  on = false;
  readonly path: Path;
  readonly w: number;
  constructor(path: Path, w: number) { this.path = path; this.w = w; this.L = lengths(path); this.total = this.L[this.L.length - 1]; }
  get done() { return this.progress >= this.total - this.w * 0.5; }
  down(x: number, y: number): boolean {
    const q = project(this.path, this.L, x, y, Math.max(0, this.progress - this.w), this.progress + this.w * 1.6);
    this.on = q.d < this.w * 1.25;
    if (this.on && q.s > this.progress) this.progress = q.s;
    return this.on;
  }
  move(x: number, y: number): boolean {
    if (this.done) return false;
    const q = project(this.path, this.L, x, y, Math.max(0, this.progress - this.w), this.progress + this.w * 1.8);
    if (q.d < this.w * (this.on ? 1.35 : 1.15)) {
      this.on = true;
      if (q.s > this.progress) { this.progress = q.s; return true; }
      return false;
    }
    this.on = false;
    return false;
  }
}

/** 시작점과 끝점이 만나는 길(ㅇ·ㅎ의 동그라미) */
export const isClosed = (p: Path) => Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1;

/**
 * 획 하나 따라 그리기 판정. 길을 벗어나면 멈추고(벌 없음), 다시 길 위 지금 자리 근처로 오면 이어 간다.
 * 동그라미(ㅇ)는 시계 방향·반대 방향 모두 된다(2026-12 보호자 결정): 두 방향을 함께 보다가 한쪽으로 한 굵기 넘게 나아가면 그 방향으로 정한다.
 * path·L·progress는 지금 앞선 방향의 것(그리기용).
 */
export class StrokeTracker {
  private dirs: PathTracker[];
  readonly w: number;
  readonly total: number;
  constructor(path: Path, w: number) {
    this.w = w;
    this.dirs = [new PathTracker(path, w)];
    if (isClosed(path)) this.dirs.push(new PathTracker([...path].reverse(), w));
    this.total = this.dirs[0].total;
  }
  private get lead() { return this.dirs.reduce((a, b) => (b.progress > a.progress ? b : a)); }
  get path() { return this.lead.path; }
  get L() { return this.lead.L; }
  get progress() { return this.lead.progress; }
  get done() { return this.dirs.some(d => d.done); }
  get tracking() { return this.dirs.some(d => d.on); }
  private settle() {
    if (this.dirs.length > 1) { const l = this.lead; if (this.dirs.every(d => d === l || l.progress - d.progress > this.w * 1.2)) this.dirs = [l]; }
  }
  /** 손가락을 댔다: 시작점(또는 이어서 할 자리) 근처의 길 위여야 한다 */
  down(x: number, y: number): boolean {
    let ok = false;
    for (const d of this.dirs) if (d.down(x, y)) ok = true;
    this.settle();
    return ok;
  }
  move(x: number, y: number): boolean {
    if (this.done) return false;
    let moved = false;
    for (const d of this.dirs) if (d.move(x, y)) moved = true;
    this.settle();
    return moved;
  }
  up() { for (const d of this.dirs) d.on = false; }
}
