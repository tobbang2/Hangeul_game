// 색칠 엔진(React 비의존).
// - 글자 모양을 흰색으로 칠한 "칠 층" 위에 source-atop으로만 그려서 글자 밖으로 색이 나가지 않는다(1세대 방식 계승).
// - 붓질을 기록해 두고, 실행 취소는 마지막 붓질을 빼고 다시 그린다. 8번마다 중간 저장점을 두어(최대 2개)
//   다시 그리는 양을 줄인다(전체 스냅숏을 매번 두는 것보다 메모리가 훨씬 적다).
// - 붓질마다 고정된 난수 씨앗을 써서 다시 그려도 반짝이·무지개 모양이 같다.
// - 완성도는 1/6 해상도 마스크에서 "칠한 면적 / 글자 면적"으로 계산한다.
import type { Fx } from '../../content/colors';

export interface Stroke { fx: Fx; color: string; w: number; seed: number; pts: number[] /* x0,y0,x1,y1,... */ }

const mulberry = (seed: number) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (h: string, t: number, to = [255, 255, 255]) => `rgb(${hexRgb(h).map((v, i) => Math.round(v + (to[i] - v) * t)).join(',')})`;

export const FONT = '"Jua", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const COVER_SCALE = 1 / 6;

interface Glyph { fs: number; items: { ch: string; x: number; y: number }[]; F: number }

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
  private cur: { s: Stroke; rng: () => number; d: number; h0: number } | null = null;
  private cps: { n: number; paint: HTMLCanvasElement; cov: HTMLCanvasElement }[] = [];
  static CP_EVERY = 8;
  static CP_KEEP = 2;
  private base: HTMLCanvasElement;
  private paint: HTMLCanvasElement;

  constructor(base: HTMLCanvasElement, paint: HTMLCanvasElement) {
    this.base = base; this.paint = paint;
    this.bctx = base.getContext('2d')!;
    this.pctx = paint.getContext('2d')!;
    this.cctx = this.cov.getContext('2d', { willReadFrequently: true })!;
  }

  /** 캔버스 크기와 낱말을 정하고 처음 상태로 그린다. */
  setup(text: string, W: number, H: number, strokes: Stroke[] = []) {
    this.W = W; this.H = H;
    this.base.width = this.paint.width = W; this.base.height = this.paint.height = H;
    this.g = this.layout(text);
    this.drawBase();
    this.strokes = [];
    this.cps = [];
    this.replay(strokes);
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
    fs = Math.max(8, fs * Math.min((W * 0.92) / sz.w, (H * 0.86) / sz.h));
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
  brushWidth() { return (this.g?.fs ?? 100) * 0.2; }

  begin(x: number, y: number, fx: Fx, color: string) {
    const seed = (Math.random() * 2 ** 31) | 0;
    const s: Stroke = { fx, color, w: this.brushWidth(), seed, pts: [x, y] };
    this.strokes.push(s);
    this.cur = { s, rng: mulberry(seed), d: 0, h0: mulberry(seed ^ 0x5bd1e995)() * 360 };
    this.seg(x, y, x, y);
  }
  extend(x: number, y: number) {
    const c = this.cur; if (!c) return;
    const p = c.s.pts, lx = p[p.length - 2], ly = p[p.length - 1];
    if (Math.hypot(x - lx, y - ly) < 1.5) return;
    p.push(x, y);
    this.seg(lx, ly, x, y);
  }
  end() {
    const c = this.cur; if (!c) return;
    const p = c.s.pts;
    if (c.s.fx === 'sparkle') this.burst(p[p.length - 2], p[p.length - 1]);
    this.cur = null;
    if (this.strokes.length % ColoringEngine.CP_EVERY === 0) this.checkpoint();
  }

  private copy(src: HTMLCanvasElement) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    c.getContext('2d')!.drawImage(src, 0, 0);
    return c;
  }
  private checkpoint() {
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
      this.cur = { s, rng: mulberry(s.seed), d: 0, h0: mulberry(s.seed ^ 0x5bd1e995)() * 360 };
      const p = s.pts;
      this.seg(p[0], p[1], p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) this.seg(p[i - 2], p[i - 1], p[i], p[i + 1]);
      if (s.fx === 'sparkle') this.burst(p[p.length - 2], p[p.length - 1]);
      this.cur = null;
      if (this.strokes.length % ColoringEngine.CP_EVERY === 0 && !this.cps.some(c => c.n === this.strokes.length)) this.checkpoint();
    }
  }

  private crayon(col: string) {
    let pat = this.pats.get(col);
    if (pat) return pat;
    const s = document.createElement('canvas'); s.width = s.height = 96;
    const x = s.getContext('2d')!, r = mulberry(parseInt(col.slice(1), 16));
    x.fillStyle = col; x.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 520; i++) {
      x.fillStyle = r() < 0.62 ? `rgba(255,255,255,${0.18 + r() * 0.37})` : `rgba(0,0,0,${0.04 + r() * 0.08})`;
      x.fillRect(r() * 96, r() * 96, 1.5 + r() * 3, 1.2 + r() * 1.8);
    }
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const y = r() * 120; x.beginPath(); x.moveTo(0, y); x.lineTo(96, y - 34); x.stroke(); }
    pat = this.pctx.createPattern(s, 'repeat')!;
    this.pats.set(col, pat);
    return pat;
  }

  private star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  }

  private burst(x: number, y: number) {
    const c = this.pctx, cur = this.cur!, w = cur.s.w, r = cur.rng;
    c.save(); c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 4; i++) { c.fillStyle = ['#ffffff', '#FFF6B0', '#FFE066'][Math.floor(r() * 3)]; this.star(c, x + (r() - 0.5) * w, y + (r() - 0.5) * w, w * (0.12 + r() * 0.12)); }
    c.restore();
  }

  private seg(ax: number, ay: number, bx: number, by: number) {
    const c = this.pctx, cur = this.cur!, s = cur.s, w = s.w, col = s.color, r = cur.rng;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    c.save();
    c.globalCompositeOperation = 'source-atop';   // 글자 안쪽에만
    c.lineCap = 'round'; c.lineJoin = 'round';
    const line = () => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx + (len ? 0 : 0.01), by); c.stroke(); };
    if (s.fx === 'crayon') {
      c.globalAlpha = 0.92; c.strokeStyle = this.crayon(col); c.lineWidth = w; line();
    } else if (s.fx === 'rainbow') {
      cur.d += len;
      c.strokeStyle = `hsl(${(cur.d * 0.22 + cur.h0) % 360},95%,62%)`; c.lineWidth = w; line();
    } else if (s.fx === 'sparkle') {
      c.strokeStyle = col; c.lineWidth = w; line();
      c.strokeStyle = mix(col, 0.3); c.lineWidth = w * 0.5; c.globalAlpha = 0.55; line(); c.globalAlpha = 1;
      if (len > 0 && r() < Math.min(1, len / (w * 0.7))) {   // 지나간 자리(뒤쪽)에 반짝이
        const ux = dx / len, uy = dy / len, back = w * (0.9 + r() * 0.5), side = (r() - 0.5) * w * 0.9;
        const sx = bx - ux * back - uy * side, sy = by - uy * back + ux * side;
        c.fillStyle = ['#ffffff', '#FFF6B0', '#FFE066', '#ffffff'][Math.floor(r() * 4)];
        this.star(c, sx, sy, w * (0.12 + r() * 0.14));
      }
    } else {   // gloss: 젤리처럼 볼록한 도장을 촘촘히
      const sp = Math.max(2, w * 0.12), n = Math.max(1, Math.ceil(len / sp));
      const light = mix(col, 0.5), dark = mix(col, 0.2, [0, 0, 0]);
      for (let i = 1; i <= n; i++) {
        const x = ax + dx * i / n, y = ay + dy * i / n;
        const gr = c.createRadialGradient(x - w * 0.17, y - w * 0.17, w * 0.04, x, y, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.28, light); gr.addColorStop(0.65, col); gr.addColorStop(1, dark);
        c.fillStyle = gr; c.beginPath(); c.arc(x, y, w / 2, 0, 7); c.fill();
      }
    }
    c.restore();
    const k = this.cctx;   // 완성도 마스크에도 같은 붓질
    k.save(); k.setTransform(COVER_SCALE, 0, 0, COVER_SCALE, 0, 0);
    k.globalCompositeOperation = 'source-atop'; k.strokeStyle = '#0000ff'; k.lineWidth = w; k.lineCap = 'round';
    k.beginPath(); k.moveTo(ax, ay); k.lineTo(bx + (len ? 0 : 0.01), by); k.stroke();
    k.restore();
  }

  /** 칠한 비율(0~1) */
  ratio(): number {
    if (!this.total) return 0;
    const d = this.cctx.getImageData(0, 0, this.cov.width, this.cov.height).data;
    let p = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 2] > 140 && d[i] < 120) p++;
    return p / this.total;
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
