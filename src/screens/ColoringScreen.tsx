// 따라 그리기 방: '따라 그리기'(획 순서 점선 길, TraceBoard)와 '색칠 놀이'(자유 색칠) 두 가지. 위 막대 단추로 바꾼다.
// 색칠 놀이의 칠하기·실행 취소·완성도는 engines/coloring/engine.ts가 맡는다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DogStrip } from '../character/DogStrip';
import { ToneSlider } from '../ui/ToneSlider';
import { useDogMood } from '../character/useDogMood';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { PRESETS, DEFAULT_PRESET, TONE_BASE, toneColor, toneName, TOOLS, TEXTURES, STAMPS, type Tool, type Texture, type Stamp, type Fx } from '../content/colors';
import { WORDS, type WordEntry } from '../content/words';
import { NAME_ITEM } from '../content/special';
import { ColoringEngine, FONT, type Stroke } from '../engines/coloring/engine';
import { createDeck } from '../engines/puzzle/round';
import { releaseProps } from '../ui/tap';
import { reportSaveFail } from '../storage/health';
import { saveArtwork, type ArtworkRec } from '../storage/artworks';
import { Reward } from '../reward/Reward';
import { TraceBoard } from './TraceBoard';
import './coloring.css';

export type DrawMode = 'trace' | 'color';
const MODE_KEY = 'hangul-draw-mode';
/** 마지막에 고른 놀이(기기 안에만 저장) */
export function getDrawMode(): DrawMode { try { return localStorage.getItem(MODE_KEY) === 'color' ? 'color' : 'trace'; } catch { return 'trace'; } }
export function setDrawMode(m: DrawMode) { try { localStorage.setItem(MODE_KEY, m); } catch { /* 무시 */ } }

const POOL: WordEntry[] = [...WORDS.filter(w => w.games.coloring), NAME_ITEM];
// 성공 2단계(5.1차 보호자 결정): 글자 하나는 안쪽 96%면 그 글자를 읽고,
// 모든 글자가 96% 이상이면서 낱말 전체가 97% 이상이면 완성(테두리 한 칸은 세지 않음)
const SYL_DONE = 0.96;
const AUTO_DONE = 0.97;
const GAP_HINT = 0.94;     // 이만큼 칠했으면 남은 빈 곳을 반짝여 알려 준다
const MAX_PX = 4_200_000;  // 캔버스 화소 상한(A12X 메모리 고려)
const DWELL_MS = 45;      // 불어펜: 가만히 대고 있으면 이 간격으로 더 뿌림

/** 도구 미리보기: 실제 엔진으로 작은 붓질을 그린다(색을 바꾸면 다시) */
function ToolPreview({ fx, v, color }: { fx: Fx; v?: string; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) ColoringEngine.preview(ref.current, fx, v, color); }, [fx, v, color]);
  return <canvas ref={ref} width={150} height={66} className="tprev" aria-hidden="true" />;
}

interface Props { resume?: ArtworkRec | null; onHome: () => void }

export function ColoringScreen({ resume, onHome }: Props) {
  const deck = useMemo(() => createDeck<WordEntry>(), []);
  const [word, setWord] = useState<WordEntry | null>(null);
  const [preset, setPreset] = useState(DEFAULT_PRESET);
  const [tone, setTone] = useState(TONE_BASE);
  const [tool, setTool] = useState<Tool>('draw');
  const [texture, setTexture] = useState<Texture>('crayon');
  const [stamp, setStamp] = useState<Stamp>('star');
  const [ratio, setRatio] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [reward, setReward] = useState(false);
  const [shine, setShine] = useState(false);
  const [gaps, setGaps] = useState<{ x: number; y: number }[]>([]);
  const { mood, flash, hold } = useDogMood();
  // 작품을 이어 칠할 때는 언제나 색칠 놀이
  const [mode, setMode] = useState<DrawMode>(() => (resume ? 'color' : getDrawMode()));
  const modeRef = useRef(mode); modeRef.current = mode;
  const [roundKey, setRoundKey] = useState(0);   // 판마다 따라 그리기 판을 새로 만든다

  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const eng = useRef<ColoringEngine | null>(null);
  const active = useRef<number | null>(null);
  const state = useRef({ done: false, sylDone: new Set<number>(), lastCheck: 0, artId: undefined as string | undefined, cleared: null as Stroke[] | null });
  const wordRef = useRef<WordEntry | null>(null);
  const curColor = toneColor(PRESETS[preset], tone);
  const brush = useRef({ tool, v: '' as string | undefined, color: curColor });
  brush.current = { tool, v: tool === 'draw' ? texture : tool === 'stamp' ? stamp : undefined, color: curColor };
  const lastToneName = useRef('');
  const firstWord = useRef(true);
  const dwellT = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  /* ---------- 캔버스 맞추기 ---------- */
  const fit = useCallback(() => {
    const e = eng.current, st = stageRef.current, wr = wrapRef.current;
    if (!e || !st || !wr || !e.W) return;
    const aw = Math.max(50, st.clientWidth - 10), ah = Math.max(50, st.clientHeight - 14), a = e.W / e.H;
    let w: number, h: number;
    if (aw / ah > a) { h = ah; w = h * a; } else { w = aw; h = w / a; }
    wr.style.width = `${Math.floor(w)}px`; wr.style.height = `${Math.floor(h)}px`;
  }, []);

  /** prev: 이어 칠할 작품의 원래 도화지 크기·배치 버전(있으면 같은 비율로 열고 붓질을 비율에 맞춰 옮김) */
  const setup = useCallback(async (w: WordEntry, strokes: Stroke[] = [], prev?: { W: number; H: number; ver: number }) => {
    const st = stageRef.current, b = baseRef.current, p = paintRef.current;
    if (!st || !b || !p) return;
    try { await document.fonts.load(`400 100px ${FONT}`, w.text); } catch { /* 글꼴이 늦으면 대체 글꼴 */ }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = Math.round(Math.max(120, st.clientWidth - 10) * dpr), H = Math.round(Math.max(120, st.clientHeight - 14) * dpr);
    if (prev) {   // 원래 비율 유지
      const a = prev.W / prev.H;
      if (W / H > a) W = Math.round(H * a); else H = Math.round(W / a);
    }
    if (W * H > MAX_PX) { const k = Math.sqrt(MAX_PX / (W * H)); W = Math.round(W * k); H = Math.round(H * k); }
    if (prev && strokes.length) {
      const k = W / prev.W;
      strokes = strokes.map(s => ({ ...s, w: s.w * k, pts: s.pts.map(v => v * k) }));
    }
    eng.current ??= new ColoringEngine(b, p);
    if (location.hash === '#debug') (window as unknown as { __eng: ColoringEngine }).__eng = eng.current;   // 시험용
    eng.current.setup(w.text, W, H, strokes, prev?.ver ?? ColoringEngine.LAYOUT);
    fit();
    const r = eng.current.ratio();
    setRatio(r); setCanUndo(strokes.length > 0);
  }, [fit]);

  const start = useCallback((w?: WordEntry, strokes?: Stroke[], artId?: string, prev?: { W: number; H: number; ver: number }) => {
    const next = w ?? deck.take(POOL);
    wordRef.current = next;
    state.current = { done: false, sylDone: new Set(), lastCheck: 0, artId, cleared: null };
    setRoundKey(n => n + 1);
    setWord(next); setReward(false); setShine(false); setGaps([]); hold('idle');
    requestAnimationFrame(() => void setup(next, strokes ?? [], prev));
    // 안내는 이 방에 들어와 첫 낱말에만, 다음부터는 낱말만
    const isName = next.id === NAME_ITEM.id, trace = modeRef.current === 'trace';
    const intro = isName ? [trace ? L.traceName : L.colorName]
      : firstWord.current ? (trace ? [next.text, L.traceIntro] : L.colorIntro(next.text, next.pos === 'noun')) : [next.text];
    firstWord.current = false;
    void Voice.seq(intro, 120, { after: true });
  }, [deck, setup, hold]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (resume) {
        // 3차 초기 작품은 도화지 크기를 저장하지 않았다: 그림 크기(1600px 이하면 원본 그대로)와 옛 배치(v1)로 추정
        const prev = resume.canvas ?? { W: resume.w, H: resume.h, ver: 1 };
        start(POOL.find(w => w.id === resume.wordId) ?? NAME_ITEM, resume.strokes as Stroke[], resume.id, prev);
      }
      else start();
    }, 600);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {   // 도화지 자리 크기가 바뀌면(회전·도구 줄 변화) 다시 맞춤
    const st = stageRef.current; if (!st) return;
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(fit, 60); });
    ro.observe(st);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [fit]);

  /* ---------- 완성 ---------- */
  const finish = useCallback(async () => {
    const e = eng.current, w = wordRef.current;
    if (!e || !w || state.current.done) return;
    state.current.done = true; active.current = null;
    Sfx.sparkle(); setShine(true); setGaps([]); hold('cheer');
    void Voice.say(w.text, { after: true });   // 다 칠하면 낱말 전체를 읽는다
    try {
      const rec = await saveArtwork({ id: state.current.artId, wordId: w.id, text: w.text, image: e.snapshot(1600), thumb: e.snapshot(360), strokes: e.strokes, canvas: { W: e.W, H: e.H, ver: e.layoutVer } });
      state.current.artId = rec.id;
    } catch (err) { reportSaveFail('art', err, { kept: false, what: w.text }); }   // 축하는 그대로 하고, 보호자에게만 알린다
    setTimeout(() => setReward(true), 700);
  }, [hold]);

  const check = useCallback(() => {
    const e = eng.current; if (!e || state.current.done) return;
    const cov = e.coverage(), r = cov.all, w = wordRef.current;
    setRatio(prev => {
      const before = Math.floor(Math.min(1, prev / AUTO_DONE) * 5), after = Math.floor(Math.min(1, r / AUTO_DONE) * 5);
      if (after > before) Sfx.hint();
      return r;
    });
    // 글자 하나를 다 칠하면 그 글자를 읽는다(순서 상관없이). 한 글자 낱말은 완성 때 낱말로만.
    const syl = w ? Array.from(w.text) : [];
    const fresh = cov.each.map((v, i) => (v >= SYL_DONE && !state.current.sylDone.has(i) ? i : -1)).filter(i => i >= 0);
    fresh.forEach(i => state.current.sylDone.add(i));
    if (fresh.length && syl.length > 1) { flash('happy', 1200); void Voice.say(syl[fresh[fresh.length - 1]]); }
    const allDone = cov.each.length > 0 && cov.each.every(v => v >= SYL_DONE) && r >= AUTO_DONE;
    if (allDone) { void finish(); return; }
    setGaps(r >= GAP_HINT ? e.missing(6).map(g => ({ x: g.x / e.W, y: g.y / e.H })) : []);
  }, [finish, flash]);

  /* ---------- 칠하기 ---------- */
  const pos = (ev: { clientX: number; clientY: number }) => {
    const c = paintRef.current!, r = c.getBoundingClientRect(), e = eng.current!;
    return { x: (ev.clientX - r.left) * e.W / r.width, y: (ev.clientY - r.top) * e.H / r.height };
  };
  const onDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (!eng.current || state.current.done || active.current !== null) return;   // 한 손가락만
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* 무시 */ }
    active.current = ev.pointerId;
    state.current.cleared = null;
    const p = pos(ev), b = brush.current;
    eng.current.begin(p.x, p.y, b.tool, b.color, b.v);
    setCanUndo(true);
    clearInterval(dwellT.current);
    if (b.tool === 'spray') dwellT.current = setInterval(() => eng.current?.dwell(), DWELL_MS);
  };
  const onMove = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (active.current !== ev.pointerId || !eng.current) return;
    const list = ev.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const e of (list.length ? list : [ev.nativeEvent])) { const p = pos(e); eng.current.extend(p.x, p.y); }
    const now = performance.now();
    if (now - state.current.lastCheck > 300) { state.current.lastCheck = now; check(); }
  };
  const onUp = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (active.current !== ev.pointerId) return;
    active.current = null;
    clearInterval(dwellT.current);
    eng.current?.end();
    check();
  };

  const undo = () => {
    const e = eng.current; if (!e || state.current.done) return;
    Sfx.pop();
    if (!e.strokes.length && state.current.cleared) {   // 전체 지우기를 되돌리기
      e.setup(wordRef.current!.text, e.W, e.H, state.current.cleared, e.layoutVer); state.current.cleared = null;
    } else if (!e.undo()) return;
    void Voice.say(L.undo);
    setCanUndo(e.strokes.length > 0 || !!state.current.cleared);
    setRatio(e.ratio());
  };
  const clearAll = () => {
    const e = eng.current; if (!e || state.current.done || !e.strokes.length) return;
    Sfx.softNo();
    state.current.cleared = e.strokes.slice();   // 실수해도 되돌릴 수 있게 보관
    e.clear(); setRatio(0); setCanUndo(true);
  };
  useEffect(() => () => clearInterval(dwellT.current), []);
  const pickColor = (i: number) => {
    // 동그라미를 고르면 슬라이더는 가운데(기본색)로 돌아간다: 고른 동그라미 색 = 칠해지는 색이라 헷갈리지 않게
    setPreset(i); setTone(TONE_BASE);
    const n = toneName(PRESETS[i], TONE_BASE); lastToneName.current = n; void Voice.say(n);
    if (tool === 'ribbon') setTool('draw');   // 무지개는 색을 쓰지 않으므로, 색을 고르면 그리기 도구로
  };
  const releaseTone = (t: number) => {
    setTone(t);
    const n = toneName(PRESETS[preset], t);
    if (n !== lastToneName.current) { lastToneName.current = n; void Voice.say(n); }
    if (tool === 'ribbon') setTool('draw');
  };
  const toolName = (t: Tool) => (t === 'draw' ? TEXTURES.find(x => x.id === texture)!.n : t === 'stamp' ? STAMPS.find(x => x.id === stamp)!.n : TOOLS.find(x => x.id === t)!.n);
  const pickTool = (t: Tool) => { setTool(t); void Voice.say(toolName(t)); };
  const pickTexture = (t: Texture) => { setTool('draw'); setTexture(t); void Voice.say(TEXTURES.find(x => x.id === t)!.n); };
  const pickStamp = (t: Stamp) => { setTool('stamp'); setStamp(t); void Voice.say(STAMPS.find(x => x.id === t)!.n); };

  /* ---------- 따라 그리기 ---------- */
  const switchMode = (m: DrawMode) => {
    if (m === mode || state.current.done) return;
    Sfx.pop(); setDrawMode(m); setMode(m); modeRef.current = m;
    Voice.stop();
    void Voice.say(m === 'trace' ? L.modeTrace : L.modeColor);
    firstWord.current = true;
    const w = wordRef.current;
    if (w) setTimeout(() => start(w), 50);   // 같은 낱말로 새로 시작
  };
  const traceSyllable = (i: number) => {
    const w = wordRef.current; if (!w) return;
    const syl = Array.from(w.text);
    flash('happy', 1100);
    if (syl.length > 1) void Voice.say(syl[i]);   // 한 글자 낱말은 완성 때 낱말로만
  };
  const traceDone = () => {
    const w = wordRef.current; if (!w || state.current.done) return;
    state.current.done = true;
    Sfx.sparkle(); hold('cheer');
    void Voice.say(w.text, { after: true });
    // 다 쓴 낱말을 나란히 보여 주는 동안(TraceBoard) 기다렸다가 보상
    setTimeout(() => { if (wordRef.current === w) setReward(true); }, 2800);
  };

  const stars = Math.floor(Math.min(1, ratio / AUTO_DONE) * 5 + 1e-6);
  const cur = curColor;

  return (
    <section className="screen play coloring" style={{ '--cur': cur } as React.CSSProperties}>
      <header className="bar game-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" {...releaseProps(() => { Sfx.pop(); Voice.stop(); onHome(); })}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /><rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" /></svg>
        </button>
        {word && (
          <button type="button" className="toy cpic" aria-label={`${word.text} 듣기`} onClick={() => { void Voice.seq([word.text, word.meaning]); }}>
            <img src={word.art} alt="" draggable={false} />
          </button>
        )}
        <div className="cmode" role="group" aria-label="놀이 고르기">
          <button type="button" className={`toy cm${mode === 'trace' ? ' sel' : ''}`} aria-label="따라 그리기" aria-pressed={mode === 'trace'} onClick={() => switchMode('trace')}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38 C14 22 22 30 26 18 S36 10 40 12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" /><circle cx="10" cy="38" r="5" fill="#FF7A6B" /><path d="M34 6 l8 8 l-4 4 l-8 -8 z" fill="currentColor" /></svg>
          </button>
          <button type="button" className={`toy cm${mode === 'color' ? ' sel' : ''}`} aria-label="색칠 놀이" aria-pressed={mode === 'color'} onClick={() => switchMode('color')}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6 C12 6 5 15 5 24 c0 10 8 17 16 17 c4 0 4-4 2-6 c-2-3 0-6 4-6 h6 c6 0 10-4 10-10 C43 12 34 6 24 6 z" fill="#FFF5E1" stroke="currentColor" strokeWidth="3.5" /><circle cx="15" cy="20" r="3.5" fill="#FF6B6B" /><circle cx="24" cy="14" r="3.5" fill="#FFC93C" /><circle cx="33" cy="19" r="3.5" fill="#4DB6FF" /><circle cx="14" cy="30" r="3.5" fill="#6BCB77" /></svg>
          </button>
        </div>
        {mode === 'color' && <div className="cstars" aria-label={`칠한 정도 별 ${stars}개`}>{[0, 1, 2, 3, 4].map(i => <span key={i} className={i < stars ? 'on' : ''}>★</span>)}</div>}
        <DogStrip mood={mood} onTap={() => { Sfx.woof(); flash('happy', 1200); if (word) void Voice.say(word.text); }} />
        {mode === 'color' && <>
        <button type="button" className="toy tool-btn" aria-label="방금 칠한 것 지우기" disabled={!canUndo} onClick={undo}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 12 L8 22 L18 32" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M9 22 H28 a11 11 0 0 1 0 22 H22" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
        </button>
        <button type="button" className="toy tool-btn" aria-label="모두 지우기" onClick={clearAll}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 16 H36 L33 40 H15 Z" fill="#FFE3E0" stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round" /><path d="M9 16 H39 M19 16 V10 H29 V16" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        </>}
        <button type="button" className="toy skip" aria-label="다른 낱말" {...releaseProps(() => { if (state.current.done) return; Sfx.pop(); Voice.stop(); start(); })}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L34 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><rect x="36" y="10" width="6" height="28" rx="3" fill="currentColor" /></svg>
        </button>
      </header>

      <div className="cbody">
        <div className="cstage" ref={stageRef}>
          {mode === 'trace' && word && <TraceBoard key={`${word.id}:${roundKey}`} text={word.text} color={cur} paused={reward} onSyllable={traceSyllable} onDone={traceDone} onStroke={() => flash('happy', 600)} />}
          <div className={`cwrap${shine ? ' shine' : ''}${mode === 'trace' ? ' off' : ''}`} ref={wrapRef}>
            <canvas ref={baseRef} />
            <canvas ref={paintRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
            {gaps.map((g, i) => (
              <i key={`${g.x}-${g.y}`} className="cgap" style={{ left: `${g.x * 100}%`, top: `${g.y * 100}%`, animationDelay: `${i * 0.12}s` }} aria-hidden="true" />
            ))}
          </div>
        </div>

        <div className="dock">
          {mode === 'color' && <>
          <div className="tool-row">
            {TOOLS.map(t => (
              <button type="button" key={t.id} className={`toy tb${tool === t.id ? ' sel' : ''}`} onClick={() => pickTool(t.id)} aria-label={toolName(t.id)}>
                <ToolPreview fx={t.id} v={t.id === 'draw' ? texture : t.id === 'stamp' ? stamp : undefined} color={cur} />
                <span>{t.id === 'draw' ? TEXTURES.find(x => x.id === texture)!.n : t.n}</span>
              </button>
            ))}
          </div>
          {/* 질감·도장 모양(2×2): 다른 도구일 때도 자리는 남겨 두어 도화지 크기가 흔들리지 않게 */}
          {(() => {
            const vt: 'draw' | 'stamp' = tool === 'stamp' ? 'stamp' : 'draw';
            const idle = tool !== 'draw' && tool !== 'stamp';
            return (
              <div className={`var-row${idle ? ' idle' : ''}`} aria-hidden={idle} aria-label={vt === 'draw' ? '질감 고르기' : '도장 모양 고르기'}>
                {(vt === 'draw' ? TEXTURES : STAMPS).map(x => {
                  const on = vt === 'draw' ? texture === x.id : stamp === x.id;
                  return (
                    <button type="button" key={x.id} className={`vb${on ? ' sel' : ''}`} aria-label={x.n} tabIndex={idle ? -1 : 0}
                      onClick={() => (vt === 'draw' ? pickTexture(x.id as Texture) : pickStamp(x.id as Stamp))}>
                      <ToolPreview fx={vt} v={x.id} color={cur} />
                      <span>{x.n.replace(' 도장', '')}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
          </>}
          <div className="colors">
            <div className="presets" aria-label="색깔">
              {PRESETS.map((p, i) => (
                <button type="button" key={p.n} className={`swatch${i === preset ? ' sel' : ''}${p.metal ? ' metal' : ''}`}
                  style={{ '--sw': i === preset ? cur : p.c } as React.CSSProperties} aria-label={toneName(p, tone)} onClick={() => pickColor(i)} />
              ))}
            </div>
            <ToneSlider value={tone} onChange={setTone} onRelease={releaseTone}
              colors={{ top: toneColor(PRESETS[preset], 0), mid: PRESETS[preset].c, bottom: toneColor(PRESETS[preset], 1), thumb: cur }} />
          </div>
        </div>
      </div>
      {reward && word && <Reward words={[word]} skipWord onNext={() => start()} onHome={() => { Voice.stop(); onHome(); }} />}
    </section>
  );
}
