// 색칠 엔진(React 비의존).
// - 글자 모양을 흰색으로 칠한 "칠 층" 위에 source-atop으로만 그려서 글자 밖으로 색이 나가지 않는다(1세대 방식 계승).
// - 붓질을 기록해 두고, 실행 취소는 마지막 붓질을 빼고 다시 그린다. 8번마다 중간 저장점을 두어(최대 2개)
//   다시 그리는 양을 줄인다(전체 스냅숏을 매번 두는 것보다 메모리가 훨씬 적다).
// - 붓질마다 고정된 난수 씨앗을 써서 다시 그려도 반짝이·불어펜 모양이 같다.
// - 완성도는 1/6 해상도 마스크에서 "칠한 면적 / 글자 면적"으로 계산한다.
import type { Fx } from '../../content/colors';

export interface Stroke { fx: Fx; v?: string; color: string; w: number; seed: number; pts: number[] /* x0,y0,x1,y1,... */ }

const mulberry = (seed: number) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (h: string, t: number, to = [255, 255, 255]) => `rgb(${hexRgb(h).map((v, i) => Math.round(v + (to[i] - v) * t)).join(',')})`;
const BLACK = [0, 0, 0];
/** 두 색을 섞은 불투명 색(#rrggbb). 반투명 선을 짧게 이어 그리면 이음매마다 구슬 무늬가 생겨서, 불투명 색으로 대신한다. */
const mixHex = (h: string, t: number, to: string | number[] = [255, 255, 255]) => {
  const a = hexRgb(h), b = typeof to === 'string' ? hexRgb(to) : to;
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

export const FONT = '"Jua", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const COVER_SCALE = 1 / 6;
const RAINBOW = ['#FF4D5A', '#FF9A3C', '#FFD93D', '#55CF6A', '#3DB7FF', '#5868FF', '#A65CFF'];
const PEARL = ['#FFFFFF', '#FFE3F5', '#E3EEFF', '#E4FFF2', '#FFF4D6', '#F0E4FF'];
const FLAKES = ['#FFFFFF', '#FFFFFF', '#FFF3B0', '#FFC6E6', '#C6F1FF', '#E4D4FF', '#D7FFE9'];

/** 완성도 마스크에 칠해지는 폭(붓 폭 대비) */
const COVER_W: Partial<Record<string, number>> = { spray: 1.05, stamp: 0.8, neon: 1.05, water: 1.0, pencil: 0.62, pastel: 1.05, marker: 0.8 };

interface Glyph { fs: number; items: { ch: string; x: number; y: number }[]; F: number }
/** 여러 겹으로 그리는 붓의 한 겹(바깥 → 안쪽 순서) */
const ax0 = (q: { ax: number }, l: { ox?: number }) => q.ax + (l.ox ?? 0);
const ay0 = (q: { ay: number }, l: { oy?: number }) => q.ay + (l.oy ?? 0);
const bx0 = (q: { bx: number }, l: { ox?: number }) => q.bx + (l.ox ?? 0);
const by0 = (q: { by: number }, l: { oy?: number }) => q.by + (l.oy ?? 0);
interface Layer { w: number; style: string | CanvasPattern; ox?: number; oy?: number }
interface Seg { ax: number; ay: number; bx: number; by: number; len: number; layers: Layer[]; deco?: (c: CanvasRenderingContext2D) => void }
interface Cur { s: Stroke; rng: () => number; d: number; h0: number; next: number; k: number; lanes: number[]; hist: Seg[] }

export class ColoringEngine {
  W = 0; H = 0;
  strokes: Stroke[] = [];
  private g: Glyph | null = null;
  private bctx: CanvasRenderingContext2D;
  private pctx: CanvasRenderingContext2D;
  private cov = document.createElement('canvas');
  private cctx: CanvasRenderingContext2D;
  private total = 0;
  private pats = new Map<string, CanvasPattern>();
  private cur: Cur | null = null;
  private cps: { n: number; paint: HTMLCanvasElement; cov: HTMLCanvasElement }[] = [];
  private base: HTMLCanvasElement;
  private paint: HTMLCanvasElement;
  private wOverride = 0;
  static CP_EVERY = 8;
  static CP_KEEP = 2;

  constructor(base: HTMLCanvasElement, paint: HTMLCanvasElement) {
    this.base = base; this.paint = paint;
    this.bctx = base.getContext('2d')!;
    this.pctx = paint.getContext('2d')!;
    this.cctx = this.cov.getContext('2d', { willReadFrequently: true })!;
  }

  /** 글자 배치 방식 버전. 저장된 작품을 이어 칠할 때 같은 배치로 열기 위해 작품에 함께 저장한다. */
  static LAYOUT = 2;
  layoutVer = ColoringEngine.LAYOUT;

  /** 캔버스 크기와 낱말을 정하고 처음 상태로 그린다. */
  setup(text: string, W: number, H: number, strokes: Stroke[] = [], layoutVer = ColoringEngine.LAYOUT) {
    this.W = W; this.H = H; this.layoutVer = layoutVer;
    this.base.width = this.paint.width = W; this.base.height = this.paint.height = H;
    this.g = this.layout(text);
    this.drawBase();
    this.strokes = [];
    this.cps = [];
    this.replay(strokes);
  }

  /** 도구 미리보기: 글자 없이 작은 캔버스 전체에 붓질 하나를 그린다. */
  static preview(canvas: HTMLCanvasElement, fx: Fx, v: string | undefined, color: string) {
    const e = new ColoringEngine(document.createElement('canvas'), canvas);
    const W = canvas.width, H = canvas.height;
    e.W = W; e.H = H; e.wOverride = H * 0.42;
    e.pctx.setTransform(1, 0, 0, 1, 0, 0); e.pctx.globalCompositeOperation = 'source-over';
    e.pctx.clearRect(0, 0, W, H);
    e.pctx.fillStyle = '#fff'; e.pctx.fillRect(0, 0, W, H);
    e.cov.width = 2; e.cov.height = 2;
    e.begin(W * 0.12, H * 0.62, fx, color, v, 7);
    for (let i = 1; i <= 24; i++) { const t = i / 24; e.extend(W * (0.12 + 0.76 * t), H * (0.5 + Math.sin(t * Math.PI * 2) * 0.18)); }
    e.end();
  }

  /** 한 줄에 들어가도록 글자 크기를 정한다(글자 수가 많거나 폭이 좁으면 자동 축소). */
  private layout(text: string): Glyph {
    const ch = Array.from(text), W = this.W, H = this.H, c = this.bctx;
    const GAP = 0.06, OUT = 0.035 + 0.065 + 0.04;
    const measure = (f: number) => {
      c.font = `400 ${f}px ${FONT}`;
      return ch.map(k => { const m = c.measureText(k); const L = m.actualBoundingBoxLeft || 0, R = m.actualBoundingBoxRight || m.width; return { L, w: L + R, A: m.actualBoundingBoxAscent || f * 0.8, D: m.actualBoundingBoxDescent || f * 0.05 }; });
    };
    const size = (ms: ReturnType<typeof measure>, f: number) => {
      const top = Math.max(...ms.map(m => m.A)), bot = Math.max(...ms.map(m => m.D));
      return { w: ms.reduce((s, m) => s + m.w, 0) + f * GAP * (ms.length - 1) + f * OUT * 2, h: top + bot + f * OUT * 2, top, bot };
    };
    let fs = Math.min(H * 0.8, W * 0.8);
    let ms = measure(fs), sz = size(ms, fs);
    // v1: 가로 92%·세로 86%까지, v2: 여백을 줄여 96%·90%까지(글자를 더 크게)
    const [fw, fh] = this.layoutVer >= 2 ? [0.96, 0.9] : [0.92, 0.86];
    fs = Math.max(8, fs * Math.min((W * fw) / sz.w, (H * fh) / sz.h));
    ms = measure(fs); sz = size(ms, fs);
    let x = (W - (sz.w - fs * OUT * 2)) / 2;
    const y = H / 2 + (sz.top - sz.bot) / 2;
    const items = ch.map((k, i) => { const it = { ch: k, x: x + ms[i].L, y }; x += ms[i].w + fs * GAP; return it; });
    return { fs, items, F: fs * 0.035 };
  }

  private glyph(ctx: CanvasRenderingContext2D, fill: string | null, sw: number, stroke: string) {
    const g = this.g!;
    ctx.font = `400 ${g.fs}px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const it of g.items) {
      if (sw) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(it.ch, it.x, it.y); }
      if (fill) { ctx.fillStyle = fill; ctx.fillText(it.ch, it.x, it.y); }
    }
  }

  private drawBase() {
    const c = this.bctx, g = this.g!, O = g.F + g.fs * 0.065;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.W, this.H);
    c.save(); c.translate(0, g.fs * 0.04); this.glyph(c, 'rgba(59,42,79,.22)', O, 'rgba(59,42,79,.22)'); c.restore();
    this.glyph(c, '#3B2A4F', O, '#3B2A4F');
  }

  /** 칠 층과 완성도 마스크를 처음 상태로 */
  private resetPaint() {
    const c = this.pctx, g = this.g!;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.clearRect(0, 0, this.W, this.H);
    this.glyph(c, '#ffffff', g.F, '#ffffff');
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#F2EAFF';   // 도화지 점무늬
    const step = Math.max(14, g.fs * 0.07);
    for (let y = step / 2; y < this.H; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < this.W; x += step) { c.beginPath(); c.arc(x, y, step * 0.13, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    this.cov.width = Math.ceil(this.W * COVER_SCALE); this.cov.height = Math.ceil(this.H * COVER_SCALE);
    const k = this.cctx;
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, this.cov.width, this.cov.height);
    k.setTransform(COVER_SCALE, 0, 0, COVER_SCALE, 0, 0);
    this.glyph(k, '#ff0000', g.F, '#ff0000');
    const d = k.getImageData(0, 0, this.cov.width, this.cov.height).data;
    let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) t++;
    this.total = t;
  }

  /* ---------- 붓질 ---------- */
  brushWidth() { return this.wOverride || (this.g?.fs ?? 100) * 0.2; }

  private startCur(s: Stroke) {
    const r2 = mulberry(s.seed ^ 0x5bd1e995);
    this.cur = { s, rng: mulberry(s.seed), d: 0, h0: r2() * 360, next: 0, k: 0, lanes: Array.from({ length: 6 }, () => r2() - 0.5), hist: [] };
  }

  begin(x: number, y: number, fx: Fx, color: string, v?: string, seed = (Math.random() * 2 ** 31) | 0) {
    const s: Stroke = { fx, v, color, w: this.brushWidth(), seed, pts: [x, y] };
    this.strokes.push(s);
    this.startCur(s);
    this.seg(x, y, x, y);
  }
  extend(x: number, y: number) {
    const c = this.cur; if (!c) return;
    const p = c.s.pts, lx = p[p.length - 2], ly = p[p.length - 1];
    if (Math.hypot(x - lx, y - ly) < 1.5) return;
    p.push(x, y);
    this.seg(lx, ly, x, y);
  }
  /** 손가락을 대고 가만히 있을 때(불어펜): 같은 자리에 더 뿌린다. 기록에도 남겨 다시 그릴 때 같게. */
  dwell() {
    const c = this.cur; if (!c || c.s.fx !== 'spray') return;
    const p = c.s.pts, x = p[p.length - 2], y = p[p.length - 1];
    p.push(x, y);
    this.seg(x, y, x, y);
  }
  end() {
    const c = this.cur; if (!c) return;
    this.finish(c.s);
    this.cur = null;
    if (this.strokes.length % ColoringEngine.CP_EVERY === 0) this.checkpoint();
  }

  /** 붓질 끝 마무리: 반짝이는 별 몇 개, 무지개를 콕 찍기만 했으면 무지개 점 */
  private finish(s: Stroke) {
    const p = s.pts, x = p[p.length - 2], y = p[p.length - 1];
    if (s.fx === 'sparkle' || s.fx === 'glitter') this.burst(x, y);
    if (s.fx === 'ribbon' && p.length === 2) {
      const c = this.pctx, bw = s.w / RAINBOW.length;
      c.save(); c.globalCompositeOperation = 'source-atop';
      RAINBOW.forEach((cl, i) => { c.fillStyle = cl; c.beginPath(); c.arc(x, y, s.w / 2 - i * bw / 2, 0, 7); c.fill(); });
      c.restore();
    }
  }

  private copy(src: HTMLCanvasElement) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    c.getContext('2d')!.drawImage(src, 0, 0);
    return c;
  }
  private checkpoint() {
    if (this.wOverride) return;
    this.cps.push({ n: this.strokes.length, paint: this.copy(this.paint), cov: this.copy(this.cov) });
    while (this.cps.length > ColoringEngine.CP_KEEP) this.cps.shift();
  }

  undo(): boolean {
    if (!this.strokes.length) return false;
    const rest = this.strokes.slice(0, -1);
    this.cps = this.cps.filter(cp => cp.n <= rest.length);
    const cp = this.cps[this.cps.length - 1];
    if (cp) {   // 가까운 저장점에서 이어 그리기
      const restore = (dst: CanvasRenderingContext2D, src: HTMLCanvasElement) => {
        dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0); dst.globalCompositeOperation = 'copy'; dst.drawImage(src, 0, 0); dst.restore();
      };
      restore(this.pctx, cp.paint); restore(this.cctx, cp.cov);
      this.strokes = rest.slice(0, cp.n);
      this.draw(rest.slice(cp.n));
    } else {
      this.strokes = [];
      this.replay(rest);
    }
    return true;
  }
  clear() { this.strokes = []; this.cps = []; this.replay([]); }

  private replay(list: Stroke[]) {
    this.resetPaint();
    this.draw(list);
  }

  private draw(list: Stroke[]) {
    for (const s of list) {
      this.strokes.push(s);
      this.startCur(s);
      const p = s.pts;
      this.seg(p[0], p[1], p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) this.seg(p[i - 2], p[i - 1], p[i], p[i + 1]);
      this.finish(s);
      this.cur = null;
      if (this.strokes.length % ColoringEngine.CP_EVERY === 0 && !this.cps.some(c => c.n === this.strokes.length)) this.checkpoint();
    }
  }

  /* ---------- 질감 무늬(색마다 한 번 만들어 둠) ---------- */
  private pattern(kind: 'crayon' | 'pencil' | 'pastel', col: string) {
    const key = `${kind}${col}`;
    let pat = this.pats.get(key);
    if (pat) return pat;
    const S = kind === 'pencil' ? 64 : 96;
    const s = document.createElement('canvas'); s.width = s.height = S;
    const x = s.getContext('2d')!, r = mulberry(parseInt(col.slice(1), 16) ^ kind.length * 7919);
    if (kind === 'crayon') {   // 밀랍 질감: 흰 틈 + 사선 결
      x.fillStyle = col; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 520; i++) {
        x.fillStyle = r() < 0.62 ? `rgba(255,255,255,${0.18 + r() * 0.37})` : `rgba(0,0,0,${0.04 + r() * 0.08})`;
        x.fillRect(r() * S, r() * S, 1.5 + r() * 3, 1.2 + r() * 1.8);
      }
      x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1.5;
      for (let i = 0; i < 26; i++) { const y = r() * 120; x.beginPath(); x.moveTo(0, y); x.lineTo(S, y - 34); x.stroke(); }
    } else if (kind === 'pencil') {   // 색연필: 종이 결 사이로 흰 바탕이 비치는 가는 결
      x.fillStyle = col; x.fillRect(0, 0, S, S);
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.55})`; x.fillRect(r() * S, r() * S, 1 + r() * 1.4, 0.8 + r() * 1); }
      x.globalCompositeOperation = 'source-over';
    } else {   // 파스텔: 연하게 섞인 분필 가루
      x.fillStyle = mix(col, 0.18); x.fillRect(0, 0, S, S);
      for (let i = 0; i < 1400; i++) {
        const t = r();
        x.fillStyle = t < 0.45 ? `rgba(255,255,255,${0.2 + r() * 0.45})` : t < 0.75 ? mix(col, 0.05 + r() * 0.15, BLACK) : col;
        const z = 1 + r() * 2.4; x.fillRect(r() * S, r() * S, z, z);
      }
    }
    pat = this.pctx.createPattern(s, 'repeat')!;
    this.pats.set(key, pat);
    return pat;
  }

  private star4(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  }

  private burst(x: number, y: number) {
    const c = this.pctx, cur = this.cur!, w = cur.s.w, r = cur.rng;
    c.save(); c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 4; i++) { c.fillStyle = ['#ffffff', '#FFF6B0', '#FFE6F7'][Math.floor(r() * 3)]; this.star4(c, x + (r() - 0.5) * w, y + (r() - 0.5) * w, w * (0.12 + r() * 0.12)); }
    c.restore();
  }

  private stampShape(c: CanvasRenderingContext2D, kind: string, x: number, y: number, sz: number, rot: number) {
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
    if (kind === 'heart') {
      const r = sz;
      c.moveTo(0, r * 0.75);
      c.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.65, -r * 1.05, 0, -r * 0.42);
      c.bezierCurveTo(r * 0.65, -r * 1.05, r * 1.3, -r * 0.1, 0, r * 0.75);
    } else if (kind === 'flower') {
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; c.moveTo(Math.cos(a) * sz * 0.55 + sz * 0.42, Math.sin(a) * sz * 0.55); c.arc(Math.cos(a) * sz * 0.55, Math.sin(a) * sz * 0.55, sz * 0.42, 0, 7); }
    } else if (kind === 'dot') {
      c.arc(0, 0, sz * 0.8, 0, 7);
    } else {
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? sz * 0.45 : sz, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath();
    }
    c.fill(); c.stroke();
    if (kind === 'flower') { c.beginPath(); c.fillStyle = '#FFE066'; c.arc(0, 0, sz * 0.32, 0, 7); c.fill(); c.stroke(); }
    c.restore();
  }

  /**
   * 여러 겹 붓: 새 조각의 바깥 겹이 바로 앞 조각들의 안쪽 겹을 덮어 초승달 무늬가 생기므로,
   * 바깥 겹은 새 조각만 그리고, 안쪽 겹들은 최근 조각들(붓 폭만큼)까지 다시 그린다. 모두 불투명이라 다시 그려도 같다.
   */
  private layered(c: CanvasRenderingContext2D, cur: Cur, sg: Seg) {
    const h = cur.hist;
    h.push(sg);
    const reach = sg.layers[0].w * 2;
    let sum = 0, from = h.length - 1;
    while (from > 0 && sum < reach) { sum += h[from].len || 1; from--; }
    if (from > 0) h.splice(0, from);
    // 바깥 겹: 새 조각만, 둥근 끝
    const L0 = sg.layers[0];
    c.lineCap = 'round'; c.strokeStyle = L0.style; c.lineWidth = L0.w;
    c.beginPath(); c.moveTo(ax0(sg, L0), ay0(sg, L0)); c.lineTo(bx0(sg, L0) + (sg.len ? 0 : 0.01), by0(sg, L0)); c.stroke();
    // 안쪽 겹: 최근 조각들을 한 줄로 이어 다시 그림. 옛 쪽 끝은 각지게(뒤쪽을 덮지 않게), 새 쪽 끝만 둥글게.
    // 넓은 겹일수록 조금 앞에서 시작해, 각진 끝의 경계선이 더 안쪽 겹에 덮이게 한다(이음 자국 방지).
    c.lineJoin = 'round';
    const n = sg.layers.length;
    for (let i = 1; i < n; i++) {
      const l = sg.layers[i];
      c.strokeStyle = l.style; c.fillStyle = l.style; c.lineWidth = l.w; c.lineCap = 'butt';
      c.beginPath();
      const skip = h[0].len ? Math.min(h.length - 1, n - 1 - i) : 0;   // 붓질 시작점이 창 안에 있으면 그대로
      h.slice(skip).forEach((q, k) => {
        const ql = q.layers[i] ?? l;
        if (k === 0) c.moveTo(ax0(q, ql), ay0(q, ql)); else c.lineTo(ax0(q, ql), ay0(q, ql));
        c.lineTo(bx0(q, ql), by0(q, ql));
      });
      c.stroke();
      const last = h[h.length - 1], ll = last.layers[i] ?? l;
      c.beginPath(); c.arc(bx0(last, ll), by0(last, ll), l.w / 2, 0, 7); c.fill();
      if (!h[0].len) { const fl = h[0].layers[i] ?? l; c.beginPath(); c.arc(ax0(h[0], fl), ay0(h[0], fl), l.w / 2, 0, 7); c.fill(); }   // 시작점
    }
    c.lineCap = 'round';
    for (const q of h) q.deco?.(c);   // 반짝이 가루 등은 겹 위에 다시 얹는다(정해진 값이라 다시 그려도 같은 자리)
  }

  private seg(ax: number, ay: number, bx: number, by: number) {
    const c = this.pctx, cur = this.cur!, s = cur.s, w = s.w, col = s.color, r = cur.rng;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    const nx = len ? -dy / len : 0, ny = len ? dx / len : 0;   // 진행 방향에 수직
    c.save();
    c.globalCompositeOperation = 'source-atop';   // 글자 안쪽에만
    c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (ox = 0, oy = 0) => { c.beginPath(); c.moveTo(ax + ox, ay + oy); c.lineTo(bx + ox + (len ? 0 : 0.01), by + oy); c.stroke(); };
    const fx = s.fx === 'draw' ? (s.v ?? 'crayon') : s.fx;

    switch (fx) {
      case 'crayon': {
        c.strokeStyle = this.pattern('crayon', col); c.lineWidth = w; line();
        break;
      }
      case 'pencil': {   // 색연필: 가는 가닥이 같은 자리를 따라가며 종이 결 위에 쌓임
        const pw = w * 0.66;
        c.strokeStyle = this.pattern('pencil', col);
        cur.lanes.forEach((lane, k) => {
          const o = lane * pw * 0.85 + (r() - 0.5) * pw * 0.03;
          c.lineWidth = pw * (0.2 + (k % 3) * 0.05); line(nx * o, ny * o);
        });
        break;
      }
      case 'pastel': {   // 파스텔: 연한 가루 테두리 + 진한 가운데
        this.layered(c, cur, { ax, ay, bx, by, len, layers: [
          { w: w * 1.12, style: this.pattern('pastel', mixHex(col, 0.5)) },
          { w: w * 0.8, style: this.pattern('pastel', col) },
        ] });
        break;
      }
      case 'marker': {   // 사인펜: 또렷한 색 + 결 따라 가는 줄
        this.layered(c, cur, { ax, ay, bx, by, len, layers: [
          { w: w * 0.8, style: col },
          { w: w * 0.1, style: mixHex(col, 0.22), ox: nx * w * 0.18, oy: ny * w * 0.18 },
          { w: w * 0.1, style: mixHex(col, 0.12, BLACK), ox: -nx * w * 0.22, oy: -ny * w * 0.22 },
        ] });
        break;
      }
      case 'glitter': {   // 펄 글리터: 진주빛 바탕 + 무지갯빛 윤 + 반짝이 가루
        cur.d += len;
        const base = mixHex(col, 0.32);
        const pf = cur.d / (w * 1.2), p0 = Math.floor(pf);   // 진주빛이 이웃 색으로 부드럽게 바뀜
        const pearl = mixHex(PEARL[p0 % PEARL.length], pf - p0, PEARL[(p0 + 1) % PEARL.length]);
        // 가루 위치·색은 지금 정해 두고(난수 순서 고정), 그리기는 겹 위에서 반복
        const flakes: [number, number, number, string, number][] = [];
        const nf = Math.ceil(len * 1.1 + 5);
        for (let i = 0; i < nf; i++) {
          const t = r(), a = r() * Math.PI * 2, rr = Math.sqrt(r()) * w * 0.5;
          const z = w * (0.02 + r() * 0.04), pick = r(), al = 0.65 + r() * 0.35;
          const fc = pick < 0.7 ? FLAKES[Math.floor(r() * FLAKES.length)] : pick < 0.85 ? mixHex(col, 0.6) : mixHex(col, 0.25, BLACK);
          flakes.push([ax + dx * t + Math.cos(a) * rr, ay + dy * t + Math.sin(a) * rr, z, fc, al]);
        }
        let star: [number, number, number] | null = null;
        if (len > 0 && r() < Math.min(0.9, len / (w * 2.2))) star = [ax + dx * r() + (r() - 0.5) * w * 0.7, ay + dy * r() + (r() - 0.5) * w * 0.7, w * (0.08 + r() * 0.1)];
        this.layered(c, cur, { ax, ay, bx, by, len, layers: [
          { w, style: base },
          { w: w * 0.6, style: mixHex(base, 0.5, pearl) },
          { w: w * 0.14, style: mixHex(base, 0.75), ox: nx * w * 0.2, oy: ny * w * 0.2 },
        ], deco: q => {
          for (const [x, y, z, fc, al] of flakes) { q.globalAlpha = al; q.fillStyle = fc; q.fillRect(x - z / 2, y - z / 2, z, z); }
          q.globalAlpha = 1;
          if (star) { q.fillStyle = '#ffffff'; this.star4(q, star[0], star[1], star[2]); }
        } });
        break;
      }
      case 'ribbon': {   // 한 번 그으면 일곱 빛깔 띠가 나란히
        const bw = w / RAINBOW.length;
        if (len) {
          c.lineWidth = bw * 1.35;
          RAINBOW.forEach((cl, i) => { const o = (i - (RAINBOW.length - 1) / 2) * bw; c.strokeStyle = cl; line(nx * o, ny * o); });
        }
        break;
      }
      case 'spray': {   // 불어펜: 가운데가 진한 고운 점
        const R = w * 0.72, steps = Math.max(1, Math.ceil(len / (w * 0.14)));
        for (let k = 0; k < steps; k++) {
          const t = (k + 1) / steps, px = ax + dx * t, py = ay + dy * t;
          for (let i = 0; i < 30; i++) {
            const a = r() * Math.PI * 2, rr = ((r() + r() + r()) / 3) * R * (0.35 + r() * 0.95);
            const z = w * (0.016 + r() * 0.03);
            c.globalAlpha = 0.5 + r() * 0.45;
            c.fillStyle = r() < 0.8 ? col : mix(col, 0.25 * (r() < 0.5 ? 1 : 0), r() < 0.5 ? undefined : BLACK);
            c.beginPath(); c.arc(px + Math.cos(a) * rr, py + Math.sin(a) * rr, z, 0, 7); c.fill();
          }
        }
        break;
      }
      case 'neon': {   // 빛나는 네온: 바깥 번짐 + 밝은 속
        this.layered(c, cur, { ax, ay, bx, by, len, layers: [
          { w: w * 1.4, style: mixHex(col, 0.84) }, { w: w * 1.08, style: mixHex(col, 0.6) }, { w: w * 0.72, style: col },
          { w: w * 0.32, style: mixHex(col, 0.65) }, { w: w * 0.12, style: '#ffffff' },
        ] });
        break;
      }
      case 'water': {   // 물감: 가장자리가 살짝 진한 '젖은 테두리' + 맑은 속 + 가끔 물자국
        const o = (r() - 0.5) * w * 0.06;
        this.layered(c, cur, { ax, ay, bx, by, len, layers: [
          { w: w * 1.04, style: mixHex(col, 0.18) },
          { w: w * 0.86, style: mixHex(col, 0.48), ox: nx * o, oy: ny * o },
          { w: w * 0.5, style: mixHex(col, 0.56), ox: nx * o * 2, oy: ny * o * 2 },
        ] });
        if (len && r() < len / (w * 2.5)) {
          c.fillStyle = mixHex(col, 0.62);
          c.beginPath(); c.arc(bx + (r() - 0.5) * w * 0.4, by + (r() - 0.5) * w * 0.4, w * (0.06 + r() * 0.1), 0, 7); c.fill();
        }
        break;
      }
      case 'stamp': {   // 도장: 일정 간격으로 모양을 찍음(색은 연하게·진하게 번갈아)
        const gap = w * 0.85;
        const shades = [col, mix(col, 0.45), mix(col, 0.22, BLACK)];
        c.lineWidth = w * 0.05; c.strokeStyle = '#ffffff';
        const put = (x: number, y: number) => {
          c.fillStyle = shades[cur.k++ % shades.length];
          this.stampShape(c, s.v ?? 'star', x, y, w * (0.36 + r() * 0.12), (r() - 0.5) * 0.9);
        };
        if (!len) { if (cur.next === 0) { put(ax, ay); cur.next = gap; } break; }
        const d0 = cur.d; cur.d += len;
        while (cur.next <= cur.d) { const t = (cur.next - d0) / len; put(ax + dx * t, ay + dy * t); cur.next += gap; }
        break;
      }
      /* ----- 3차 초기 작품을 다시 열 때 쓰는 옛 효과 ----- */
      case 'rainbow': {
        cur.d += len;
        c.strokeStyle = `hsl(${(cur.d * 0.22 + cur.h0) % 360},95%,62%)`; c.lineWidth = w; line();
        break;
      }
      case 'sparkle': {
        c.strokeStyle = col; c.lineWidth = w; line();
        c.strokeStyle = mix(col, 0.3); c.lineWidth = w * 0.5; c.globalAlpha = 0.55; line(); c.globalAlpha = 1;
        if (len > 0 && r() < Math.min(1, len / (w * 0.7))) {
          const ux = dx / len, uy = dy / len, back = w * (0.9 + r() * 0.5), side = (r() - 0.5) * w * 0.9;
          c.fillStyle = ['#ffffff', '#FFF6B0', '#FFE066', '#ffffff'][Math.floor(r() * 4)];
          this.star4(c, bx - ux * back - uy * side, by - uy * back + ux * side, w * (0.12 + r() * 0.14));
        }
        break;
      }
      case 'gloss': default: {
        const sp = Math.max(2, w * 0.12), n = Math.max(1, Math.ceil(len / sp));
        const light = mix(col, 0.5), dark = mix(col, 0.2, BLACK);
        for (let i = 1; i <= n; i++) {
          const x = ax + dx * i / n, y = ay + dy * i / n;
          const gr = c.createRadialGradient(x - w * 0.17, y - w * 0.17, w * 0.04, x, y, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.28, light); gr.addColorStop(0.65, col); gr.addColorStop(1, dark);
          c.fillStyle = gr; c.beginPath(); c.arc(x, y, w / 2, 0, 7); c.fill();
        }
      }
    }
    c.restore();
    if (this.wOverride) return;   // 미리보기는 완성도 계산 안 함
    const k = this.cctx;   // 완성도 마스크에도 같은 붓질
    k.save(); k.setTransform(COVER_SCALE, 0, 0, COVER_SCALE, 0, 0);
    k.globalCompositeOperation = 'source-atop'; k.strokeStyle = '#0000ff'; k.lineWidth = w * (COVER_W[fx] ?? 1); k.lineCap = 'round';
    k.beginPath(); k.moveTo(ax, ay); k.lineTo(bx + (len ? 0 : 0.01), by); k.stroke();
    k.restore();
  }

  /* ---------- 완성도(5.1차: 글자 안쪽 기준 + 글자별) ----------
     - 글자 테두리 한 칸(1/6 해상도로 약 6px)은 세지 않는다: 가장자리 몇 픽셀 때문에 99%에 못 닿아 막히지 않게.
     - 화소마다 몇 번째 글자인지 표시해 두고, 글자별로 칠한 비율을 따로 센다(김밥: '김' 다 칠하면 "김"). */
  private labels: Int16Array = new Int16Array(0);
  private innerTotal: number[] = [];
  private labelKey = '';
  private buildLabels() {
    const g = this.g!, w = this.cov.width, h = this.cov.height;
    const key = `${w}x${h}:${g.fs}:${g.items.map(i => i.ch + i.x).join(',')}`;
    if (key === this.labelKey) return;
    this.labelKey = key;
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const k = tmp.getContext('2d', { willReadFrequently: true })!;
    const own = new Int16Array(w * h).fill(-1);
    g.items.forEach((it, idx) => {
      k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h);
      k.setTransform(COVER_SCALE, 0, 0, COVER_SCALE, 0, 0);
      k.font = `400 ${g.fs}px ${FONT}`; k.textAlign = 'left'; k.textBaseline = 'alphabetic'; k.lineJoin = 'round'; k.lineCap = 'round';
      k.lineWidth = g.F; k.strokeStyle = '#ff0000'; k.fillStyle = '#ff0000';
      k.strokeText(it.ch, it.x, it.y); k.fillText(it.ch, it.x, it.y);
      const d = k.getImageData(0, 0, w, h).data;
      for (let i = 0, p = 3; i < own.length; i++, p += 4) if (d[p] > 200) own[i] = idx;
    });
    // 안쪽: 자기와 이웃 8칸이 모두 같은 글자인 화소
    const lab = new Int16Array(w * h).fill(-1), tot = g.items.map(() => 0);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, o = own[i];
      if (o < 0) continue;
      if (own[i - 1] !== o || own[i + 1] !== o || own[i - w] !== o || own[i + w] !== o ||
          own[i - w - 1] !== o || own[i - w + 1] !== o || own[i + w - 1] !== o || own[i + w + 1] !== o) continue;
      lab[i] = o; tot[o]++;
    }
    // 글자가 아주 작아 안쪽이 거의 없으면 테두리까지 센다
    g.items.forEach((_, idx) => {
      if (tot[idx] >= 12) return;
      tot[idx] = 0;
      for (let i = 0; i < own.length; i++) if (own[i] === idx) { lab[i] = idx; tot[idx]++; }
    });
    this.labels = lab; this.innerTotal = tot;
  }
  private painted(d: Uint8ClampedArray, i: number) { const p = i * 4; return d[p + 3] > 200 && d[p + 2] > 140 && d[p] < 120; }

  /** 칠한 비율: 전체와 글자별(0~1) */
  coverage(): { all: number; each: number[] } {
    if (!this.g || !this.total) return { all: 0, each: [] };
    this.buildLabels();
    const d = this.cctx.getImageData(0, 0, this.cov.width, this.cov.height).data;
    const hit = this.innerTotal.map(() => 0), lab = this.labels;
    for (let i = 0; i < lab.length; i++) { const o = lab[i]; if (o >= 0 && this.painted(d, i)) hit[o]++; }
    const T = this.innerTotal.reduce((a, b) => a + b, 0), H = hit.reduce((a, b) => a + b, 0);
    return { all: T ? H / T : 0, each: hit.map((h, i) => (this.innerTotal[i] ? h / this.innerTotal[i] : 1)) };
  }
  /** 칠한 비율(0~1, 글자 안쪽 기준) */
  ratio(): number { return this.coverage().all; }

  /** 아직 안 칠한 곳 몇 군데(도화지 좌표). 거의 다 칠했을 때 반짝여 알려 주는 데 쓴다. */
  missing(max = 6): { x: number; y: number }[] {
    if (!this.g) return [];
    this.buildLabels();
    const w = this.cov.width, d = this.cctx.getImageData(0, 0, w, this.cov.height).data, lab = this.labels;
    const cell = 6, seen = new Set<number>(), out: { x: number; y: number }[] = [];
    for (let i = 0; i < lab.length && out.length < max; i++) {
      if (lab[i] < 0 || this.painted(d, i)) continue;
      const x = i % w, y = (i / w) | 0, c = ((y / cell) | 0) * 10000 + ((x / cell) | 0);
      if (seen.has(c)) continue;
      seen.add(c);
      out.push({ x: (x + 0.5) / COVER_SCALE, y: (y + 0.5) / COVER_SCALE });
    }
    return out;
  }

  /** 작품 이미지: 종이 + 칠 + 외곽선을 합쳐 지정한 너비로 */
  snapshot(maxW: number): HTMLCanvasElement {
    const k = Math.min(1, maxW / this.W), out = document.createElement('canvas');
    out.width = Math.round(this.W * k); out.height = Math.round(this.H * k);
    const c = out.getContext('2d')!;
    c.fillStyle = '#FFFDF8'; c.fillRect(0, 0, out.width, out.height);
    c.drawImage(this.base, 0, 0, out.width, out.height);
    c.drawImage(this.paint, 0, 0, out.width, out.height);
    return out;
  }
}
