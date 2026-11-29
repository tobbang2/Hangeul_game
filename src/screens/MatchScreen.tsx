// 짝 맞추기 화면. 왼쪽(그림 또는 수수께끼)과 오른쪽(낱말 카드)을 선으로 잇는다.
// 끌어서 잇기 + "하나 누르고 다른 하나 누르기" 둘 다 된다. 낱말 카드는 누르면 소리가 난다.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useDogMood } from '../character/useDogMood';
import { Voice } from '../audio/voice';
import { useScopedVoice } from '../audio/useScopedVoice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { WORDS, type WordEntry } from '../content/words';
import { MATCH_STEPS } from '../engines/match/difficulty';
import { createMatchRound, type MatchRound } from '../engines/match/round';
import { createPicker, type Memory } from '../engines/schedule';
import type { RoundResult } from '../engines/adaptive';
import { HintScheduler, DEFAULT_HINTS, FAST_HINTS } from '../engines/hints';
import { Reward } from '../reward/Reward';
import { GameBar } from '../ui/GameBar';
import './puzzle.css';
import './match.css';

const PASTEL = ['#FFD9E6', '#CFF3E6', '#FFEFB8', '#D6EBFF', '#E8DEFF'];
type Side = 'L' | 'R';
interface Line { key: string; wid: string; x1: number; y1: number; x2: number; y2: number; kind: 'ok' | 'bad' }
interface Props { step: number; fastHints: boolean; paused: boolean; onResult: (r: RoundResult) => void; onHome: () => void; mem: Memory }

export function MatchScreen({ step, fastHints, paused, onResult, onHome, mem }: Props) {
  const V = useScopedVoice();   // 화면이 닫히면 말하지 않는 목소리
  const memRef = useRef(mem);
  useEffect(() => { memRef.current = mem; }, [mem]);
  const deck = useMemo(() => createPicker<WordEntry>(() => memRef.current), []);
  const [round, setRound] = useState<MatchRound<WordEntry> | null>(null);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [lines, setLines] = useState<Line[]>([]);
  const [sel, setSel] = useState<{ side: Side; id: string } | null>(null);
  const [target, setTarget] = useState<{ side: Side; id: string } | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [pulse, setPulse] = useState<string[]>([]);   // "L:id" / "R:id"
  const [reward, setReward] = useState(false);
  const [fresh, setFresh] = useState(false);
  const { mood, flash, hold } = useDogMood();

  const boardRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const liveRef = useRef<SVGGElement>(null);
  const cardEls = useRef(new Map<string, HTMLDivElement>());
  const roundRef = useRef<MatchRound<WordEntry> | null>(null);
  const doneRef = useRef<Set<string>>(new Set());
  const finished = useRef(false);
  const drag = useRef<null | { id: number; side: Side; wid: string; x0: number; y0: number; moved: boolean }>(null);
  const stats = useRef({ start: 0, wrong: 0, wrongRow: 0, listens: 0, first: undefined as boolean | undefined, heard: new Set<string>(), silent: 0, silentItems: [] as string[] });
  const hintToken = useRef(0);
  const firstRound = useRef(true);
  roundRef.current = round;

  const k = (side: Side, id: string) => `${side}:${id}`;

  /* ---------- 좌표 ---------- */
  const dotOf = useCallback((side: Side, id: string) => {
    const el = cardEls.current.get(k(side, id))?.querySelector('.dot'), sv = svgRef.current;
    if (!el || !sv) return { x: 0, y: 0 };
    const a = el.getBoundingClientRect(), b = sv.getBoundingClientRect();
    return { x: a.left + a.width / 2 - b.left, y: a.top + a.height / 2 - b.top };
  }, []);
  const lineFor = useCallback((id: string, kind: Line['kind'], key = `${id}-${kind}-${Date.now()}`): Line => {
    const a = dotOf('L', id), b = dotOf('R', id);
    return { key, wid: id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, kind };
  }, [dotOf]);
  const setLive = (a: { x: number; y: number } | null, b?: { x: number; y: number }) => {
    const g = liveRef.current; if (!g) return;
    g.style.display = a ? '' : 'none';
    if (!a || !b) return;
    const [l, c1, c2] = Array.from(g.children);
    l.setAttribute('x1', `${a.x}`); l.setAttribute('y1', `${a.y}`); l.setAttribute('x2', `${b.x}`); l.setAttribute('y2', `${b.y}`);
    c1.setAttribute('cx', `${a.x}`); c1.setAttribute('cy', `${a.y}`); c2.setAttribute('cx', `${b.x}`); c2.setAttribute('cy', `${b.y}`);
  };

  /* ---------- 힌트 ---------- */
  const hints = useMemo(() => new HintScheduler(DEFAULT_HINTS, () => {}), []);
  const unsolved = () => (roundRef.current?.left ?? []).filter(w => !doneRef.current.has(w.id));
  const speakCard = (side: Side, w: WordEntry, mode: MatchRound['mode']) => {
    if (side === 'R') { stats.current.heard.add(w.id); return V.say(w.text); }
    if (mode === 'riddle') return V.seq([L.riddleOpen, L.riddle(w)], 200);
    return Promise.resolve();
  };

  const runHint = useCallback(async (level: number) => {
    const r = roundRef.current; if (!r || finished.current) return;
    const my = ++hintToken.current;
    Sfx.hint();
    const todo = unsolved();
    if (!todo.length) return;
    if (level === 1) {
      flash('think', 3000);
      void V.seq([r.mode === 'riddle' ? L.matchIntroRiddle : L.matchIntro, L.matchTapWords], 200);
    } else if (level === 2) {
      flash('think', 5000);
      // 남은 낱말 카드를 하나씩 읽어 준다
      for (const w of r.right.filter(x => !doneRef.current.has(x.id))) {
        if (my !== hintToken.current) break;
        setPulse([k('R', w.id)]);
        await V.say(w.text, { queue: true });
        await new Promise(res => setTimeout(res, 300));
      }
      if (my === hintToken.current) setPulse([]);
    } else if (level === 3) {
      const w = todo[0];
      flash('wave', 3500);
      setPulse([k('L', w.id), k('R', w.id)]);
      if (r.mode === 'riddle') void V.seq([L.riddle(w), ...L.matchFind(w.text)], 250);
      else void V.seq(L.matchFind(w.text), 120);
    } else if (level === 4) {
      const w = todo[0];
      flash('happy', 2000);
      setPulse([k('L', w.id), k('R', w.id)]);
      await V.say(L.together);
      if (my !== hintToken.current || finished.current) return;
      connect('L', w.id, 'R', w.id, true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);
  useEffect(() => { hints.onHint = l => { void runHint(l); }; }, [hints, runHint]);
  useEffect(() => { hints.setTimes(fastHints ? FAST_HINTS : DEFAULT_HINTS); }, [fastHints, hints]);
  useEffect(() => { if (paused || reward) hints.pause(); else if (round && !finished.current) hints.resume(); }, [paused, reward, round, hints]);
  useEffect(() => { hints.revive(); return () => hints.dispose(); }, [hints]);   // 닫힌 뒤 늦게 끝난 안내가 힌트를 다시 켜지 않게
  useEffect(() => () => { finished.current = true; }, []);   // 닫히면 남은 타이머도 무효

  /* ---------- 판 시작 ---------- */
  const newRound = useCallback(() => {
    const s = MATCH_STEPS[step];
    const pool = WORDS.filter(w => w.games.match && (s.mode !== 'riddle' || (w.riddle?.length ?? 0) > 0));
    const r = createMatchRound(pool, s, () => deck.take(pool));
    finished.current = false; doneRef.current = new Set(); hintToken.current++;
    stats.current = { start: performance.now(), wrong: 0, wrongRow: 0, listens: 0, first: undefined, heard: new Set(), silent: 0, silentItems: [] };
    drag.current = null;
    setDone(new Set()); setLines([]); setSel(null); setTarget(null); setWrong([]); setPulse([]); setReward(false); hold('idle');
    setRound(r);
    const intro = r.mode === 'riddle' ? L.matchIntroRiddle : L.matchIntro;
    Voice.preload([intro, L.matchTapWords, L.together, ...r.words.flatMap(w => [w.text, ...L.matchFind(w.text), L.riddle(w)]), L.riddleOpen]);
    // 안내는 방에 들어와 첫 판에만. 다음 판부터는 띠링 + 카드가 톡 튀어나오기만(말 없음)
    const first = firstRound.current;
    firstRound.current = false;
    setFresh(!first);
    if (first) void V.say(intro, { after: true }).then(() => { if (roundRef.current === r && !finished.current) hints.start(); });
    else { Sfx.ting(); hints.start(); }
  }, [step, deck, hints, hold, V]);
  useEffect(() => { const t = setTimeout(newRound, 700); return () => clearTimeout(t); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 화면 회전·크기 변경 시 이어 둔 선 다시 그리기
  const relayout = useCallback(() => setLines(ls => ls.filter(l => l.kind === 'ok').map(l => lineFor(l.wid, 'ok', l.key))), [lineFor]);
  useLayoutEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = () => { clearTimeout(t); t = setTimeout(relayout, 150); };
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('resize', on); clearTimeout(t); };
  }, [relayout]);

  /* ---------- 잇기 ---------- */
  const finish = (r: MatchRound<WordEntry>) => {
    finished.current = true;
    hints.stop();
    const st = stats.current;
    onResult({
      game: 'match', items: r.words.map(w => w.id), size: r.words.length, step: r.step,
      timeMs: Math.round(performance.now() - st.start), wrongDrops: st.wrong, hintLevel: hints.maxLevel,
      listens: st.listens, firstPickCorrect: !!st.first, silentCorrect: st.silent, silentItems: st.silentItems, at: Date.now(),
    });
    hold('cheer');
    // 그사이 넘기기로 새 판이 시작되면 이 판의 보상은 띄우지 않는다
    setTimeout(() => { if (roundRef.current === r) setReward(true); }, 1500);
  };

  function connect(sa: Side, a: string, _sb: Side, b: string, byHelper = false) {
    const r = roundRef.current; if (!r || finished.current) return;
    const leftId = sa === 'L' ? a : b, rightId = sa === 'L' ? b : a;
    const ok = leftId === rightId;
    if (stats.current.first === undefined && !byHelper) stats.current.first = ok;
    setSel(null); setTarget(null); setPulse([]); hintToken.current++;
    if (ok) {
      if (!byHelper && !stats.current.heard.has(rightId)) { stats.current.silent++; stats.current.silentItems.push(rightId); }
      const nd = new Set(doneRef.current).add(leftId);
      doneRef.current = nd; setDone(nd);
      setLines(ls => [...ls, lineFor(leftId, 'ok', `${leftId}-ok`)]);
      stats.current.wrongRow = 0;
      Sfx.ok(); void V.say(r.words.find(w => w.id === leftId)!.text);
      hints.progress();
      if (nd.size === r.words.length) finish(r);
      else flash('happy', 1200);
    } else {
      stats.current.wrong++; stats.current.wrongRow++;
      const p1 = dotOf('L', leftId), p2 = dotOf('R', rightId), key = `x${Date.now()}`;
      setLines(ls => [...ls, { key, wid: leftId, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, kind: 'bad' }]);
      setTimeout(() => setLines(ls => ls.filter(l => l.key !== key)), 800);
      setWrong([k('L', leftId), k('R', rightId)]); setTimeout(() => setWrong([]), 480);
      Sfx.softNo(); flash('surprise', 900);
      hints.touch();
    }
  }

  const cardAt = (x: number, y: number, notSide: Side) => {
    const pad = 26;
    for (const [key, el] of cardEls.current) {
      const [side, id] = key.split(':') as [Side, string];
      if (side === notSide || doneRef.current.has(id)) continue;
      const q = el.getBoundingClientRect();
      if (x > q.left - pad && x < q.right + pad && y > q.top - pad && y < q.bottom + pad) return { side, id };
    }
    return null;
  };

  const onDown = (e: React.PointerEvent, side: Side, w: WordEntry) => {
    const r = roundRef.current;
    if (!r || finished.current || drag.current || doneRef.current.has(w.id)) return;
    e.preventDefault();
    try { boardRef.current?.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    drag.current = { id: e.pointerId, side, wid: w.id, x0: e.clientX, y0: e.clientY, moved: false };
    hints.touch();
    // 글자 카드·수수께끼 카드·그림 카드 모두 누르면 소리(그림 카드는 그 낱말 이름)
    stats.current.listens++;
    if (side === 'R' || r.mode === 'riddle') void speakCard(side, w, r.mode); else void V.say(w.text);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 12) return;
    d.moved = true;
    const sv = svgRef.current!.getBoundingClientRect();
    setLive(dotOf(d.side, d.wid), { x: e.clientX - sv.left, y: e.clientY - sv.top });
    const t = cardAt(e.clientX, e.clientY, d.side);
    setTarget(prev => (prev?.id === t?.id && prev?.side === t?.side ? prev : t));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setLive(null); setTarget(null);
    if (d.moved) {
      const t = cardAt(e.clientX, e.clientY, d.side);
      if (t) connect(d.side, d.wid, t.side, t.id);
      return;
    }
    // 눌러서 잇기: 반대쪽 카드가 골라져 있으면 연결, 아니면 이 카드를 고른다
    if (sel && sel.side !== d.side) connect(sel.side, sel.id, d.side, d.wid);
    else setSel(sel?.side === d.side && sel.id === d.wid ? null : { side: d.side, id: d.wid });
  };

  if (!round) return <section className="screen play match" />;

  const card = (side: Side, w: WordEntry, i: number) => {
    const key = k(side, w.id), isDone = done.has(w.id);
    const cls = ['mcard', side === 'L' ? (round.mode === 'riddle' ? 'riddle' : 'mpic') : 'word',
      isDone && 'done', (sel?.side === side && sel.id === w.id) && 'on', (target?.side === side && target.id === w.id) && 'on',
      wrong.includes(key) && 'wrong', pulse.includes(key) && 'pulse'].filter(Boolean).join(' ');
    return (
      <div key={key} ref={el => { if (el) cardEls.current.set(key, el); else cardEls.current.delete(key); }}
        className={cls} style={{ '--c': PASTEL[(i + round.words[0].id.length) % PASTEL.length] } as React.CSSProperties}
        onPointerDown={e => onDown(e, side, w)} role="button"
        aria-label={side === 'R' ? `글자 카드 ${w.text}` : round.mode === 'riddle' ? '수수께끼 카드' : '그림 카드'}>
        {side === 'R' && <span className="mword">{w.text}</span>}
        {side === 'L' && round.mode === 'picture' && <img src={w.art} alt="" draggable={false} />}
        {side === 'L' && round.mode === 'riddle' && (isDone
          ? <img src={w.art} alt="" draggable={false} className="reveal" />
          : <span className="qmark" aria-hidden="true"><b>?</b><svg viewBox="0 0 32 32"><path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" /><path d="M21 11 Q25 16 21 21 M24.5 8 Q31 16 24.5 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg></span>)}
        <i className="dot" />
      </div>
    );
  };

  return (
    <section className="screen play match">
      <GameBar mood={mood} onDogTap={() => { stats.current.listens++; hints.touch(); Sfx.woof(); flash('happy', 1200); void V.say(round.mode === 'riddle' ? L.matchIntroRiddle : L.matchIntro); }}
        onHome={() => { Sfx.pop(); hints.stop(); Voice.stop(); onHome(); }} onSkip={() => { if (finished.current && !reward) return; /* 축하 중에는 넘기지 않음 */ Sfx.pop(); hints.stop(); Voice.stop(); newRound(); }} />
      <div className="stage">
        <div className={`mboard n${round.words.length}`} ref={boardRef} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div key={`l-${round.words.map(w => w.id).join()}`} className={`mcol left${fresh ? ' fresh-pop' : ''}`}>{round.left.map((w, i) => card('L', w, i))}</div>
          <div className="mcol right">{round.right.map((w, i) => card('R', w, i))}</div>
          <svg className="mlines" ref={svgRef} aria-hidden="true">
            {lines.map(l => (
              <g key={l.key} className={l.kind}>
                <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
                <circle cx={l.x1} cy={l.y1} r="11" /><circle cx={l.x2} cy={l.y2} r="11" />
              </g>
            ))}
            <g className="live" ref={liveRef} style={{ display: 'none' }}><line /><circle r="11" /><circle r="11" /></g>
          </svg>
        </div>
      </div>
      {reward && <Reward key={round.words.map(w => w.id).join()} words={round.words} onNext={newRound} onHome={() => { Voice.stop(); onHome(); }} />}
    </section>
  );
}
