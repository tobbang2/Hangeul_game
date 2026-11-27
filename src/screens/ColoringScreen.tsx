// 색칠 놀이 화면. 칠하기·실행 취소·완성도는 engines/coloring/engine.ts가 맡는다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dog } from '../character/Dog';
import { useDogMood } from '../character/useDogMood';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { COLORS, FX_NAMES, type Fx } from '../content/colors';
import { WORDS, type WordEntry } from '../content/words';
import { NAME_ITEM } from '../content/special';
import { ColoringEngine, FONT, type Stroke } from '../engines/coloring/engine';
import { createDeck } from '../engines/puzzle/round';
import { saveArtwork, type ArtworkRec } from '../storage/artworks';
import { Reward } from '../reward/Reward';
import './coloring.css';

const POOL: WordEntry[] = [...WORDS.filter(w => w.games.coloring), NAME_ITEM];
const DONE_SHOW = 0.6;     // "다 했어요" 버튼이 나타나는 비율
const ALMOST = 0.75;       // 강아지가 "거의 다 칠했어" 하는 비율
const AUTO_DONE = 0.95;    // 이만큼 칠하면 저절로 완성
const MAX_PX = 4_200_000;  // 캔버스 화소 상한(A12X 메모리 고려)
const FXS: Fx[] = ['crayon', 'sparkle', 'rainbow', 'gloss'];

interface Props { resume?: ArtworkRec | null; onHome: () => void }

export function ColoringScreen({ resume, onHome }: Props) {
  const deck = useMemo(() => createDeck<WordEntry>(), []);
  const [word, setWord] = useState<WordEntry | null>(null);
  const [colorIdx, setColorIdx] = useState(11);
  const [fx, setFx] = useState<Fx>('crayon');
  const [ratio, setRatio] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [reward, setReward] = useState(false);
  const [shine, setShine] = useState(false);
  const { mood, flash, hold } = useDogMood();

  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const swRef = useRef<HTMLDivElement>(null);
  const eng = useRef<ColoringEngine | null>(null);
  const active = useRef<number | null>(null);
  const state = useRef({ done: false, almostSaid: false, lastCheck: 0, artId: undefined as string | undefined, cleared: null as Stroke[] | null });
  const wordRef = useRef<WordEntry | null>(null);
  const fxRef = useRef<Fx>('crayon'); fxRef.current = fx;
  const colorRef = useRef(11); colorRef.current = colorIdx;

  /* ---------- 캔버스 맞추기 ---------- */
  const fit = useCallback(() => {
    const e = eng.current, st = stageRef.current, wr = wrapRef.current;
    if (!e || !st || !wr || !e.W) return;
    const aw = Math.max(50, st.clientWidth - 10), ah = Math.max(50, st.clientHeight - 14), a = e.W / e.H;
    let w: number, h: number;
    if (aw / ah > a) { h = ah; w = h * a; } else { w = aw; h = w / a; }
    wr.style.width = `${Math.floor(w)}px`; wr.style.height = `${Math.floor(h)}px`;
  }, []);

  const setup = useCallback(async (w: WordEntry, strokes: Stroke[] = []) => {
    const st = stageRef.current, b = baseRef.current, p = paintRef.current;
    if (!st || !b || !p) return;
    try { await document.fonts.load(`400 100px ${FONT}`, w.text); } catch { /* 글꼴이 늦으면 대체 글꼴 */ }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = Math.round(Math.max(120, st.clientWidth - 10) * dpr), H = Math.round(Math.max(120, st.clientHeight - 14) * dpr);
    if (W * H > MAX_PX) { const k = Math.sqrt(MAX_PX / (W * H)); W = Math.round(W * k); H = Math.round(H * k); }
    eng.current ??= new ColoringEngine(b, p);
    if (location.hash === '#debug') (window as unknown as { __eng: ColoringEngine }).__eng = eng.current;   // 시험용
    eng.current.setup(w.text, W, H, strokes);
    fit();
    const r = eng.current.ratio();
    setRatio(r); setCanUndo(strokes.length > 0);
  }, [fit]);

  const start = useCallback((w?: WordEntry, strokes?: Stroke[], artId?: string) => {
    const next = w ?? deck.take(POOL);
    wordRef.current = next;
    state.current = { done: false, almostSaid: false, lastCheck: 0, artId, cleared: null };
    setWord(next); setReward(false); setShine(false); hold('idle');
    requestAnimationFrame(() => void setup(next, strokes ?? []));
    void Voice.say(next.id === NAME_ITEM.id ? L.colorName : L.colorIntro(next.text));
  }, [deck, setup, hold]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (resume) start(POOL.find(w => w.id === resume.wordId) ?? NAME_ITEM, resume.strokes as Stroke[], resume.id);
      else start();
    }, 600);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = () => { clearTimeout(t); t = setTimeout(fit, 150); };
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('resize', on); clearTimeout(t); };
  }, [fit]);

  /* ---------- 완성 ---------- */
  const finish = useCallback(async () => {
    const e = eng.current, w = wordRef.current;
    if (!e || !w || state.current.done) return;
    state.current.done = true; active.current = null;
    Sfx.sparkle(); setShine(true); hold('cheer');
    try {
      const rec = await saveArtwork({ id: state.current.artId, wordId: w.id, text: w.text, image: e.snapshot(1600), thumb: e.snapshot(360), strokes: e.strokes });
      state.current.artId = rec.id;
    } catch { /* 저장 실패해도 축하는 한다 */ }
    setTimeout(() => setReward(true), 700);
  }, [hold]);

  const check = useCallback(() => {
    const e = eng.current; if (!e || state.current.done) return;
    const r = e.ratio();
    setRatio(prev => {
      const before = Math.floor(Math.min(1, prev / AUTO_DONE) * 5), after = Math.floor(Math.min(1, r / AUTO_DONE) * 5);
      if (after > before) Sfx.hint();
      return r;
    });
    if (r >= ALMOST && !state.current.almostSaid) {
      state.current.almostSaid = true;
      flash('happy', 2500);
      void Voice.seq([L.colorAlmost, L.colorDoneAsk], 200);
    }
    if (r >= AUTO_DONE) void finish();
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
    const p = pos(ev);
    eng.current.begin(p.x, p.y, fxRef.current, COLORS[colorRef.current].c);
    setCanUndo(true);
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
    eng.current?.end();
    check();
  };

  const undo = () => {
    const e = eng.current; if (!e || state.current.done) return;
    Sfx.pop();
    if (!e.strokes.length && state.current.cleared) {   // 전체 지우기를 되돌리기
      e.setup(wordRef.current!.text, e.W, e.H, state.current.cleared); state.current.cleared = null;
    } else if (!e.undo()) return;
    setCanUndo(e.strokes.length > 0 || !!state.current.cleared);
    setRatio(e.ratio());
  };
  const clearAll = () => {
    const e = eng.current; if (!e || state.current.done || !e.strokes.length) return;
    Sfx.softNo();
    state.current.cleared = e.strokes.slice();   // 실수해도 되돌릴 수 있게 보관
    e.clear(); setRatio(0); setCanUndo(true);
  };
  const pickColor = (i: number) => {
    setColorIdx(i); Sfx.pop(); void Voice.say(COLORS[i].n);
    if (fx === 'rainbow') setFx('crayon');   // 무지개에서 색을 고르면 크레파스로
  };
  const pickFx = (f: Fx) => { setFx(f); Sfx.pop(); void Voice.say(FX_NAMES[f]); };
  const scrollPal = (d: number) => { const s = swRef.current; if (s) { Sfx.pop(); s.scrollBy({ left: d * s.clientWidth * 0.7, behavior: 'smooth' }); } };

  const stars = Math.floor(Math.min(1, ratio / AUTO_DONE) * 5 + 1e-6);
  const cur = COLORS[colorIdx].c;

  return (
    <section className="screen play coloring" style={{ '--cur': cur } as React.CSSProperties}>
      <header className="bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={() => { Sfx.pop(); Voice.stop(); onHome(); }}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /><rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" /></svg>
        </button>
        {word && (
          <button type="button" className="toy cpic" aria-label={`${word.text} 듣기`} onClick={() => { Sfx.pop(); void Voice.seq([word.text, word.meaning]); }}>
            <img src={word.art} alt="" draggable={false} />
          </button>
        )}
        <div className="cstars" aria-label={`칠한 정도 별 ${stars}개`}>{[0, 1, 2, 3, 4].map(i => <span key={i} className={i < stars ? 'on' : ''}>★</span>)}</div>
        <div className="spacer" />
        <button type="button" className="toy tool-btn" aria-label="방금 칠한 것 지우기" disabled={!canUndo} onClick={undo}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 12 L8 22 L18 32" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M9 22 H28 a11 11 0 0 1 0 22 H22" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
        </button>
        <button type="button" className="toy tool-btn" aria-label="모두 지우기" onClick={clearAll}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 16 H36 L33 40 H15 Z" fill="#FFE3E0" stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round" /><path d="M9 16 H39 M19 16 V10 H29 V16" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" className={`toy done-btn${ratio >= DONE_SHOW ? ' show' : ''}`} aria-label="다 했어요" onClick={() => void finish()}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 25 L20 34 L38 14" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" className="toy skip" aria-label="다른 낱말" onClick={() => { Sfx.pop(); start(); }}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L34 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><rect x="36" y="10" width="6" height="28" rx="3" fill="currentColor" /></svg>
        </button>
      </header>

      <div className="cstage" ref={stageRef}>
        <div className={`cwrap${shine ? ' shine' : ''}`} ref={wrapRef}>
          <canvas ref={baseRef} />
          <canvas ref={paintRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
        </div>
      </div>

      <div className="dock">
        <Dog mood={mood} className="cdog" label="강아지 친구"
          onTap={() => { Sfx.woof(); flash('happy', 1200); if (word) void Voice.say(word.text); }} />
        <div className="fx">
          {FXS.map(f => (
            <button type="button" key={f} className={`toy fxb${fx === f ? ' sel' : ''}`} onClick={() => pickFx(f)} aria-label={FX_NAMES[f]}>
              <span className={`sw sw-${f}`}>{f === 'sparkle' ? '✦' : ''}</span>{FX_NAMES[f].replace(' 반짝', '')}
            </button>
          ))}
        </div>
        <div className="palette">
          <button type="button" className="pal-arrow" aria-label="앞 색깔" onClick={() => scrollPal(-1)}>◀</button>
          <div className="swatches scrollable" ref={swRef}>
            {COLORS.map((c, i) => (
              <button type="button" key={c.n} className={`swatch${i === colorIdx ? ' sel' : ''}`} style={{ background: c.c }} aria-label={c.n} onClick={() => pickColor(i)} />
            ))}
          </div>
          <button type="button" className="pal-arrow" aria-label="다음 색깔" onClick={() => scrollPal(1)}>▶</button>
        </div>
      </div>
      {reward && word && <Reward words={[word]} extra={L.colorSaved} onNext={() => start()} onHome={() => { Voice.stop(); onHome(); }} />}
    </section>
  );
}
