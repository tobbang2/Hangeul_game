// 따라 그리기 판: 낱말을 한 글자씩 크게 보여 주고, 획마다 점선 길·화살표·번호를 따라 그리게 한다.
// 지금 획만 번호와 점선이 보이고, 다 그리면 다음 번호가 나타난다(보호자 결정 2026-11).
// 판정은 engines/trace/strokes.ts(StrokeTracker), 여기는 그리기와 터치만.
import { useCallback, useEffect, useRef, useState } from 'react';
import { syllableStrokes, StrokeTracker, pointAt, isClosed, type Syllable } from '../engines/trace/strokes';
import { Sfx } from '../audio/sfx';

const INK = '#3B2A4F', ROAD = '#FFFDF7', DASH = '#9C88B5', NUM = '#FF7A6B';
const IDLE_SHOW_MS = 6000;   // 이만큼 가만히 있으면 점이 길을 따라 한 번 지나가며 보여 준다

interface Props {
  text: string;
  color: string;
  /** 글자 하나를 다 그렸을 때(i: 몇째 글자) */
  onSyllable: (i: number) => void;
  /** 낱말 전체를 다 그렸을 때 */
  onDone: () => void;
  /** 획을 하나 그렸을 때(강독 기분 등) */
  onStroke?: () => void;
  paused?: boolean;
}

export function TraceBoard({ text, color, onSyllable, onDone, onStroke, paused }: Props) {
  const chars = Array.from(text);
  const [si, setSi] = useState(0);          // 지금 글자
  const [k, setK] = useState(0);            // 지금 획
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const syl = useRef<Syllable>(syllableStrokes(chars[0] ?? ''));
  const tr = useRef<StrokeTracker | null>(null);
  const fills = useRef<string[]>([]);       // 다 그린 획의 색
  const done = useRef<string[][]>([]);      // 글자마다 다 그린 획의 색(낱말을 다 쓰면 한꺼번에 보여 준다)
  const [whole, setWhole] = useState(false); // 낱말을 다 써서 전체를 보여 주는 중
  const geo = useRef({ s: 1, ox: 0, oy: 0, dpr: 1 });
  const active = useRef<number | null>(null);
  const busy = useRef(false);               // 글자 넘어가는 중에는 입력을 받지 않는다
  const lastMove = useRef(performance.now());
  const demo = useRef<number | null>(null); // 시범 점의 진행(길이 단위)
  const colorRef = useRef(color); colorRef.current = color;
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);   // 닫히면(새 낱말·넘기기) 다음 글자 타이머도 취소

  /* ---------- 그리기 ---------- */
  const draw = useCallback(() => {
    const c = cv.current; if (!c) return;
    const g = c.getContext('2d')!; const { s, ox, oy, dpr } = geo.current;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (whole) {
      // 다 쓴 낱말: 글자들을 칠한 색 그대로 나란히(2026-12 보호자 결정)
      const W = c.width / dpr, H = c.height / dpr, n = chars.length;
      const side = Math.min(W / n, H) * 0.94, k2 = side / 100, x0 = (W - side * n) / 2, y0 = (H - side) / 2;
      chars.forEach((ch, ci) => {
        const sy = syllableStrokes(ch);
        g.setTransform(k2 * dpr, 0, 0, k2 * dpr, (x0 + ci * side) * dpr, y0 * dpr);
        g.lineCap = 'round'; g.lineJoin = 'round';
        const ln = (p: number[][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
        g.strokeStyle = INK; g.lineWidth = sy.width + 2.6; sy.strokes.forEach(ln);
        g.strokeStyle = ROAD; g.lineWidth = sy.width; sy.strokes.forEach(ln);
        sy.strokes.forEach((p, i) => { g.strokeStyle = done.current[ci]?.[i] ?? colorRef.current; g.lineWidth = sy.width * 0.82; ln(p); });
      });
      return;
    }
    g.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
    const { strokes, width: w } = syl.current, cur = k;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (p: number[][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    // 글자 모양: 잉크 테두리 → 흰 길
    g.strokeStyle = INK; g.lineWidth = w + 2.6; strokes.forEach(line);
    g.strokeStyle = ROAD; g.lineWidth = w; strokes.forEach(line);
    // 다 그린 획
    strokes.forEach((p, i) => { if (i < cur) { g.strokeStyle = fills.current[i] ?? colorRef.current; g.lineWidth = w * 0.82; line(p); } });
    const t = tr.current; if (!t || cur >= strokes.length) return;
    const p = strokes[cur];
    // 지금 획: 점선 길
    g.save(); g.setLineDash([1.9, 2.3]); g.strokeStyle = DASH; g.lineWidth = 1.3; line(p); g.restore();
    // 그린 만큼 색칠
    const tp = t.path;   // 동그라미는 아이가 고른 방향의 길
    if (t.progress > 0) {
      g.strokeStyle = colorRef.current; g.lineWidth = w * 0.82; g.beginPath();
      let first = true;
      for (let i = 0; i < tp.length; i++) {
        if (t.L[i] > t.progress) { const e = pointAt(tp, t.L, t.progress); g.lineTo(e.x, e.y); break; }
        if (first) { g.moveTo(tp[i][0], tp[i][1]); first = false; } else g.lineTo(tp[i][0], tp[i][1]);
      }
      g.stroke();
    }
    // 화살표(진행 방향): 곧은 획은 점선 맨 끝 바깥에 걸쳐서, 동그라미는 반쯤(끝이 시작 번호와 겹치므로)
    const closed = isClosed(p);
    if (t.progress < t.total - w * 0.6) {
      const e = pointAt(tp, t.L, closed ? t.total * 0.45 : t.total), a = w * 0.34;
      const tx = e.x + e.dx * (closed ? 0 : a * 0.9), ty = e.y + e.dy * (closed ? 0 : a * 0.9);   // 끝점보다 조금 바깥이 뾰족한 끝
      g.strokeStyle = NUM; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(tx - e.dx * a - e.dy * a * 0.8, ty - e.dy * a + e.dx * a * 0.8); g.lineTo(tx, ty);
      g.lineTo(tx - e.dx * a + e.dy * a * 0.8, ty - e.dy * a - e.dx * a * 0.8); g.stroke();
    }
    // 시범 점
    if (demo.current != null) {
      const e = pointAt(tp, t.L, demo.current);
      g.fillStyle = 'rgba(255,122,107,.85)'; g.beginPath(); g.arc(e.x, e.y, w * 0.36, 0, Math.PI * 2); g.fill();
    }
    // 시작 번호 동그라미(그리기 시작하면 감춘다)
    if (t.progress < w * 0.8) {
      const r = Math.max(3.4, w * 0.5), [x, y] = p[0];
      g.fillStyle = NUM; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 0.9; g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${r * 1.25}px "Jua", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(cur + 1), x, y + r * 0.08);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, whole, text]);

  /** 캔버스 크기와 글자 칸(정사각형) 맞추기 */
  const fit = useCallback(() => {
    const c = cv.current, wr = wrap.current; if (!c || !wr) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = wr.clientWidth, H = wr.clientHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const side = Math.min(W, H) * 0.94, s = side / 100;
    geo.current = { s, ox: (W - side) / 2, oy: (H - side) / 2, dpr };
    draw();
  }, [draw]);

  useEffect(() => {
    const wr = wrap.current; if (!wr) return;
    const ro = new ResizeObserver(() => fit()); ro.observe(wr);
    return () => ro.disconnect();
  }, [fit]);

  // 글자·획이 바뀌면 판정기를 새로
  useEffect(() => {
    syl.current = syllableStrokes(chars[si] ?? '');
    const p = syl.current.strokes[k];
    tr.current = p ? new StrokeTracker(p, syl.current.width) : null;
    lastMove.current = performance.now(); demo.current = null;
    draw();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [si, k, text]);
  useEffect(() => { draw(); }, [color, draw]);

  // 새 낱말은 화면 쪽에서 key를 바꿔 새로 만든다(앞 낱말의 글자 번호가 남아 없는 글자를 찾던 오류, 2026-11)

  // 가만히 있으면 시범 점이 길을 따라 한 번 지나간다
  useEffect(() => {
    let raf = 0, t0 = 0;
    const tick = (now: number) => {
      const t = tr.current;
      if (t && !paused && !busy.current && active.current == null && t.progress < t.w) {
        if (demo.current == null && now - lastMove.current > IDLE_SHOW_MS) { demo.current = 0; t0 = now; }
        if (demo.current != null) {
          demo.current = ((now - t0) / 1400) * t.total;
          if (demo.current > t.total) { demo.current = null; lastMove.current = now; }
          draw();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw, paused]);

  /* ---------- 터치 ---------- */
  const toBox = (ev: { clientX: number; clientY: number }) => {
    const r = cv.current!.getBoundingClientRect(), { s, ox, oy } = geo.current;
    return { x: (ev.clientX - r.left - ox) / s, y: (ev.clientY - r.top - oy) / s };
  };
  const strokeDone = () => {
    const strokes = syl.current.strokes;
    fills.current[k] = colorRef.current;
    Sfx.snap(); onStroke?.();
    active.current = null;
    if (k + 1 < strokes.length) { setK(k + 1); return; }
    // 글자 하나 끝: 마지막 획까지 칠한 채로 보여 준다(k를 획 수로 올려 모든 획을 '다 그린 획'으로 그림)
    busy.current = true;
    tr.current = null; setK(strokes.length);
    done.current[si] = [...fills.current];
    onSyllable(si);
    if (si + 1 < chars.length) {
      timer.current = window.setTimeout(() => { fills.current = []; busy.current = false; setK(0); setSi(si + 1); Sfx.ting(); }, 1300);
    } else {
      // 마지막 글자: 잠깐 그 글자를 보여 준 뒤 낱말 전체를 나란히
      timer.current = window.setTimeout(() => setWhole(true), 700);
      onDone();
    }
  };
  const onDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const t = tr.current;
    if (!t || busy.current || paused || active.current !== null) return;
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* 무시 */ }
    active.current = ev.pointerId; lastMove.current = performance.now(); demo.current = null;
    const p = toBox(ev);
    if (t.down(p.x, p.y)) { Sfx.pick(); draw(); if (t.done) strokeDone(); }
  };
  const onMove = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const t = tr.current; if (!t || active.current !== ev.pointerId || busy.current) return;
    lastMove.current = performance.now();
    const list = ev.nativeEvent.getCoalescedEvents?.() ?? [];
    let moved = false;
    for (const e of (list.length ? list : [ev.nativeEvent])) { const p = toBox(e); if (t.move(p.x, p.y)) moved = true; }
    if (moved) draw();
    if (t.done) strokeDone();
  };
  const onUp = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (active.current !== ev.pointerId) return;
    active.current = null; tr.current?.up(); lastMove.current = performance.now();
  };

  return (
    <div className="trace">
      <div className="t-word" aria-hidden="true">
        {chars.map((c, i) => <span key={i} className={i < si || whole ? 'done' : i === si ? 'now' : ''}>{c}</span>)}
      </div>
      <div className="t-wrap" ref={wrap}>
        <canvas ref={cv} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-label={`${chars[si] ?? ''} 따라 그리기`} />
      </div>
    </div>
  );
}
