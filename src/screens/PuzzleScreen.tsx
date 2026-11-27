// 자석 퍼즐 화면. 규칙·출제·난이도는 engines/에, 이 파일은 화면과 터치만 다룬다.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dog, type Mood } from '../character/Dog';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { WORDS, wordInfo, type WordEntry } from '../content/words';
import { syllables } from '../content/hangul';
import { STEPS } from '../engines/puzzle/difficulty';
import { createRound, createDeck, shuffle, type PuzzleRound, type Tile } from '../engines/puzzle/round';
import type { RoundResult } from '../engines/puzzle/adaptive';
import { HintScheduler, DEFAULT_HINTS, FAST_HINTS } from '../engines/hints';
import { Reward } from '../reward/Reward';
import { ParentGate } from '../parent/ParentGate';
import './puzzle.css';

const TILE_COLORS = ['#FFD9E6', '#CFF3E6', '#FFEFB8', '#D6EBFF', '#E8DEFF', '#FFE0CC', '#E2F5C8'];
const ALL_SYLLABLES = Array.from(new Set(WORDS.flatMap(w => syllables(w.text))));

interface Pos { x: number; y: number }   // 자석판(트레이) 안의 % 위치
interface Props {
  step: number;
  fastHints: boolean;
  greet: boolean;
  paused: boolean;
  onResult: (r: RoundResult) => void;
  onOpenParent: () => void;
}

export function PuzzleScreen({ step, fastHints, greet, paused, onResult, onOpenParent }: Props) {
  const deck = useMemo(() => createDeck(), []);
  const [round, setRound] = useState<PuzzleRound | null>(null);
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [pos, setPos] = useState<Record<string, Pos>>({});
  const [ts, setTs] = useState(120);
  const [hot, setHot] = useState<number | null>(null);
  const [pulse, setPulse] = useState<number | null>(null);
  const [guide, setGuide] = useState<number | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [wave, setWave] = useState(false);
  const [reward, setReward] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [settled, setSettled] = useState<Set<string>>(() => new Set());

  const boardRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const slotEls = useRef<(HTMLDivElement | null)[]>([]);
  const tileEls = useRef(new Map<string, HTMLDivElement>());
  const active = useRef<null | { id: number; tile: Tile; x0: number; y0: number; dx: number; dy: number; rects: DOMRect[] }>(null);
  const stats = useRef({ start: 0, wrong: 0, listens: 0, firstPick: undefined as boolean | undefined, wrongRow: 0 });
  const moodTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const roundRef = useRef<PuzzleRound | null>(null);
  const placedRef = useRef<Record<number, string>>({});
  const doneRef = useRef(false);
  const hintToken = useRef(0);
  roundRef.current = round; placedRef.current = placed;

  const flashMood = useCallback((m: Mood, ms = 1400) => {
    clearTimeout(moodTimer.current);
    setMood(m);
    moodTimer.current = setTimeout(() => setMood('idle'), ms);
  }, []);

  /* ---------- 힌트 ---------- */
  const hints = useMemo(() => new HintScheduler(DEFAULT_HINTS, () => {}), []);
  const firstEmpty = () => {
    const r = roundRef.current; if (!r) return -1;
    return r.slots.findIndex(s => !placedRef.current[s.index]);
  };
  const freeTileFor = (slotIdx: number) => {
    const r = roundRef.current; if (!r) return null;
    const used = new Set(Object.values(placedRef.current));
    return r.tiles.find(t => !used.has(t.id) && t.syllable === r.slots[slotIdx].syllable) ?? null;
  };

  const runHint = useCallback(async (level: number) => {
    const r = roundRef.current; if (!r || doneRef.current) return;
    const my = ++hintToken.current;
    Sfx.hint();
    if (level === 1) {
      flashMood('think', 2600);
      void Voice.say(`${r.word.text}! 어디에 붙일까?`);
    } else if (level === 2) {
      flashMood('think', 4000);
      for (const s of r.slots) {
        if (my !== hintToken.current) break;
        setPulse(s.index);
        await Voice.say(s.syllable, { queue: s.index > 0, rate: 0.75 });
        await new Promise(res => setTimeout(res, 260));
      }
      if (my === hintToken.current) setPulse(null);
    } else if (level === 3) {
      const i = firstEmpty(); if (i < 0) return;
      const t = freeTileFor(i);
      setGuide(i); setNudge(t?.id ?? null);
      flashMood('wave', 3000);
      void Voice.say(`${r.slots[i].syllable}! 여기에 붙여 볼까?`);
    } else if (level === 4) {
      const i = firstEmpty(); if (i < 0) return;
      const t = freeTileFor(i); if (!t) return;
      flashMood('happy', 2000);
      await Voice.say('같이 해 볼까?');
      if (my !== hintToken.current || doneRef.current) return;
      autoPlace(t, i);
    }
  // autoPlace는 아래에서 정의(같은 렌더 안의 함수)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashMood]);

  useEffect(() => {
    hints.onHint = l => { void runHint(l); };
  }, [hints, runHint]);
  useEffect(() => { hints.setTimes(fastHints ? FAST_HINTS : DEFAULT_HINTS); }, [fastHints, hints]);
  useEffect(() => { if (paused || reward) hints.pause(); else if (round && !doneRef.current) hints.resume(); }, [paused, reward, round, hints]);
  useEffect(() => () => hints.stop(), [hints]);

  const clearHintUi = () => { hintToken.current++; setPulse(null); setGuide(null); setNudge(null); };

  /* ---------- 판 시작 ---------- */
  const layoutSize = useCallback((r: PuzzleRound | null) => {
    const b = boardRef.current; if (!b || !r) return;
    const W = b.clientWidth, H = b.clientHeight, n = r.slots.length;
    const portrait = window.innerHeight > window.innerWidth;
    const byW = (W - 64) / (1.55 + n * 1.2 + 0.3);
    const byH = H * (portrait ? 0.2 : 0.25);
    setTs(Math.round(Math.max(84, Math.min(150, byW, byH))));
  }, []);

  const scatter = useCallback((r: PuzzleRound, size: number) => {
    const tray = trayRef.current; if (!tray) return;
    const tw = tray.clientWidth, th = tray.clientHeight, ps = size;
    const portrait = window.innerHeight > window.innerWidth;
    const leftPad = portrait ? Math.min(tw * 0.26, 210) : 0;   // 세로: 왼쪽 아래 강아지 자리 비우기
    const uw = tw - leftPad;
    let cols = Math.max(1, Math.floor(uw / (ps * 1.35))), rows = Math.max(1, Math.floor(th / (ps * 1.25)));
    while (cols * rows < r.tiles.length) { if (uw / cols > th / rows) cols++; else rows++; }
    const cw = uw / cols, ch = th / rows;
    const cells = shuffle(Array.from({ length: cols * rows }, (_, k) => [k % cols, Math.floor(k / cols)] as const));
    const next: Record<string, Pos> = {};
    r.tiles.forEach((t, i) => {
      const [c, rr] = cells[i];
      let x = leftPad + c * cw + (cw - ps) / 2 + Math.max(0, (cw - ps) / 2) * (Math.random() * 1.2 - 0.6);
      let y = rr * ch + (ch - ps) / 2 + Math.max(0, (ch - ps) / 2) * (Math.random() * 1.2 - 0.6);
      x = Math.max(0, Math.min(tw - ps, x)); y = Math.max(0, Math.min(th - ps, y));
      next[t.id] = { x: (x / tw) * 100, y: (y / th) * 100 };
    });
    setPos(next);
  }, []);

  const newRound = useCallback((intro?: string) => {
    const p = STEPS[step];
    const pool = WORDS.filter(w => w.games.puzzle && w.pronunciationMatches && wordInfo(w).count >= p.minSyl && wordInfo(w).count <= p.maxSyl);
    const prefer = p.level === 'challenge' ? (w: WordEntry) => wordInfo(w).count >= 3 : undefined;
    const word = deck.take(pool, prefer);
    const r = createRound(word, p, Math.random, ALL_SYLLABLES);
    doneRef.current = false;
    clearHintUi();
    active.current = null;
    stats.current = { start: performance.now(), wrong: 0, listens: 0, firstPick: undefined, wrongRow: 0 };
    setPlaced({}); setPos({}); setHot(null); setDragId(null); setSettled(new Set()); setShake(null); setWave(false); setReward(false); setMood('idle');
    setRound(r);
    const lines = [...(intro ? [intro] : []), `${word.text}! 글자 자석을 붙여 볼까?`];
    void Voice.seq(lines, 220).then(() => { if (!doneRef.current) hints.start(); });
  }, [step, deck, hints]);

  useEffect(() => { newRound(greet ? '연아야, 안녕! 나랑 글자 자석 놀이 하자!' : undefined); /* 첫 판 */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => { layoutSize(round); }, [round, layoutSize]);
  useEffect(() => { if (round && !Object.keys(pos).length) requestAnimationFrame(() => scatter(round, ts)); }, [round, ts, pos, scatter]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = () => { clearTimeout(t); t = setTimeout(() => { layoutSize(roundRef.current); }, 150); };
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('resize', on); clearTimeout(t); };
  }, [layoutSize]);

  /* ---------- 놓기 ---------- */
  const place = useCallback((tile: Tile, slotIdx: number) => {
    const r = roundRef.current; if (!r) return;
    const next = { ...placedRef.current, [slotIdx]: tile.id };
    placedRef.current = next;
    setPlaced(next);
    clearHintUi();
    Sfx.snap(); void Voice.say(tile.syllable);
    stats.current.wrongRow = 0;
    hints.progress();
    if (r.slots.every(s => next[s.index])) finish(r);
    else flashMood('happy', 1100);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hints, flashMood]);

  const finish = (r: PuzzleRound) => {
    doneRef.current = true;
    hints.stop();
    const st = stats.current;
    onResult({
      wordId: r.word.id, step: r.step, timeMs: Math.round(performance.now() - st.start), wrongDrops: st.wrong,
      hintLevel: hints.maxLevel, listens: st.listens, firstPickCorrect: !!st.firstPick, at: Date.now(),
    });
    setMood('cheer');
    setTimeout(() => { setWave(true); Sfx.dingdong(); }, 350);
    const syl = r.slots.map(s => s.syllable);
    void Voice.seq([...syl, r.word.text], 120);
    setTimeout(() => setReward(true), 2300 + syl.length * 350);
  };

  const autoPlace = (tile: Tile, slotIdx: number) => {
    const el = tileEls.current.get(tile.id), sl = slotEls.current[slotIdx];
    if (!el || !sl) { place(tile, slotIdx); return; }
    const a = el.getBoundingClientRect(), b = sl.getBoundingClientRect();
    el.classList.add('flying');
    el.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) rotate(0deg)`;
    setTimeout(() => { el.classList.remove('flying'); el.style.transform = ''; place(tile, slotIdx); }, 650);
  };

  /* ---------- 끌기 ---------- */
  const nearSlots = (x: number, y: number, rects: DOMRect[]) => {
    const used = placedRef.current;
    return rects.map((q, i) => ({ i, q }))
      .filter(({ i, q }) => !used[i] && x > q.left - q.width * 0.5 && x < q.right + q.width * 0.5 && y > q.top - q.height * 0.5 && y < q.bottom + q.height * 0.5)
      .map(({ i, q }) => ({ i, d: Math.hypot(x - (q.left + q.width / 2), y - (q.top + q.height / 2)) }))
      .sort((a, b) => a.d - b.d);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>, tile: Tile) => {
    if (doneRef.current || active.current) return;   // 한 번에 한 손가락만
    e.preventDefault();
    const el = e.currentTarget;
    try { el.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    active.current = { id: e.pointerId, tile, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, rects: slotEls.current.map(s => s!.getBoundingClientRect()) };
    el.classList.remove('back'); setDragId(tile.id);
    el.style.transform = 'translate(0px,0px) rotate(0deg) scale(1.12)';
    setNudge(null);
    stats.current.listens++;
    Sfx.pick(); void Voice.say(tile.syllable);
    hints.touch();
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = active.current; if (!a || a.id !== e.pointerId) return;
    a.dx = e.clientX - a.x0; a.dy = e.clientY - a.y0;
    e.currentTarget.style.transform = `translate(${a.dx}px,${a.dy}px) rotate(0deg) scale(1.12)`;
    const r = e.currentTarget.getBoundingClientRect();
    const n = nearSlots(r.left + r.width / 2, r.top + r.height / 2, a.rects);
    const h = n.length ? n[0].i : null;
    setHot(prev => (prev === h ? prev : h));
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = active.current; if (!a || a.id !== e.pointerId) return;
    active.current = null;
    const el = e.currentTarget, tile = a.tile, r = roundRef.current!;
    setDragId(null);
    setHot(null);
    hints.touch();
    const moved = Math.hypot(a.dx, a.dy) > 12;
    if (!moved) { el.classList.add('back'); el.style.transform = ''; return; } // 눌러서 소리만 듣기
    const rc = el.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    const cand = nearSlots(cx, cy, a.rects);
    const good = cand.find(c => r.slots[c.i].syllable === tile.syllable);
    const first = stats.current.firstPick === undefined;
    if (good) {
      if (first) stats.current.firstPick = true;
      el.style.transform = '';
      place(tile, good.i);
      return;
    }
    if (cand.length) {
      if (first) stats.current.firstPick = false;
      stats.current.wrong++; stats.current.wrongRow++;
      Sfx.softNo();
      setShake(cand[0].i); setTimeout(() => setShake(null), 450);
      flashMood('surprise', 900);
      if (stats.current.wrongRow >= 2) { stats.current.wrongRow = 0; setTimeout(() => void Voice.say('음, 다른 자리일까?'), 350); }
      el.classList.add('back'); el.style.transform = '';
      return;
    }
    // 자석판 위 아무 곳에나 붙여 두기
    const tray = trayRef.current!, tr = tray.getBoundingClientRect();
    const p = pos[tile.id];
    if (p && cy > tr.top - ts * 0.3 && cy < tr.bottom + ts * 0.3) {
      const nx = Math.max(0, Math.min(tr.width - ts, (p.x / 100) * tr.width + a.dx));
      const ny = Math.max(0, Math.min(tr.height - ts, (p.y / 100) * tr.height + a.dy));
      const np = { x: (nx / tr.width) * 100, y: (ny / tr.height) * 100 };
      el.style.left = `${np.x}%`; el.style.top = `${np.y}%`; el.style.transform = '';
      setPos(prev => ({ ...prev, [tile.id]: np }));
      Sfx.thunk();
    } else { el.classList.add('back'); el.style.transform = ''; }
  };

  /* ---------- 소리 듣기 ---------- */
  const hearWord = () => {
    if (!round) return;
    stats.current.listens++; hints.touch();
    Sfx.pop(); void Voice.say(round.word.text);
  };
  const tapDog = () => {
    if (!round) return;
    stats.current.listens++; hints.touch();
    Sfx.woof(); flashMood('happy', 1200);
    if (!doneRef.current) void Voice.say(`${round.word.text}!`);
  };

  if (!round) return <section className="screen play" />;
  const used = new Set(Object.values(placed));
  const tileById = new Map(round.tiles.map(t => [t.id, t]));
  const colorOf = (t: Tile) => TILE_COLORS[round.tiles.indexOf(t) % TILE_COLORS.length];

  const tileView = (t: Tile, inSlot: boolean) => (
    <div
      key={t.id}
      ref={el => { if (el) tileEls.current.set(t.id, el); else tileEls.current.delete(t.id); }}
      className={`tile${inSlot ? ' placed' : settled.has(t.id) ? '' : ' in'}${dragId === t.id ? ' drag' : ''}${nudge === t.id ? ' nudge' : ''}`}
      onAnimationEnd={inSlot ? undefined : e => { if (e.animationName === 'tile-in') setSettled(prev => new Set(prev).add(t.id)); }}
      style={{
        '--c': colorOf(t), '--r': `${((t.id.charCodeAt(t.id.length - 1) % 9) - 4) * 1.6}deg`,
        ...(inSlot ? {} : { left: `${pos[t.id]?.x ?? 0}%`, top: `${pos[t.id]?.y ?? 0}%`, visibility: pos[t.id] ? 'visible' : 'hidden', animationDelay: `${round.tiles.indexOf(t) * 60}ms` }),
      } as React.CSSProperties}
      onPointerDown={inSlot ? undefined : e => onDown(e, t)}
      onPointerMove={inSlot ? undefined : onMove}
      onPointerUp={inSlot ? undefined : onUp}
      onPointerCancel={inSlot ? undefined : onUp}
      onClick={inSlot ? () => { stats.current.listens++; void Voice.say(t.syllable); } : undefined}
    >{t.syllable}</div>
  );

  return (
    <section className="screen play">
      <header className="bar">
        <ParentGate onOpen={onOpenParent} />
        <div className="spacer" />
        <button type="button" className="toy skip" aria-label="다른 낱말" onClick={() => { Sfx.pop(); hints.stop(); newRound(); }}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L34 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><rect x="36" y="10" width="6" height="28" rx="3" fill="currentColor" /></svg>
        </button>
      </header>
      <div className="stage">
        <div className="dogzone">
          <Dog mood={mood} onTap={tapDog} className="play-dog" label="강아지 친구: 낱말 다시 듣기" />
        </div>
        <div className="board" ref={boardRef} style={{ '--ts': `${ts}px` } as React.CSSProperties}>
          <div className="question">
            <button type="button" className="pic" onClick={hearWord} aria-label={`그림: ${round.word.text} 듣기`}>
              <img src={round.word.art} alt="" draggable={false} />
              <span className="speaker" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><path d="M21 11 Q25 16 21 21 M24.5 8 Q31 16 24.5 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
              </span>
            </button>
            <div className={`slots${wave ? ' wave' : ''}`}>
              {round.slots.map(s => {
                const tid = placed[s.index];
                return (
                  <div key={s.index} ref={el => { slotEls.current[s.index] = el; }}
                    className={`slot${hot === s.index ? ' hot' : ''}${pulse === s.index ? ' pulse' : ''}${guide === s.index ? ' guide' : ''}${shake === s.index ? ' shake' : ''}${tid ? ' filled' : ''}`}>
                    {!tid && s.ghost !== 'none' && <span className={`ghost ${s.ghost}`}>{s.syllable}</span>}
                    {tid && tileView(tileById.get(tid)!, true)}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="tray" ref={trayRef}>
            {round.tiles.filter(t => !used.has(t.id)).map(t => tileView(t, false))}
          </div>
        </div>
      </div>
      {reward && <Reward word={round.word} onNext={() => newRound()} />}
    </section>
  );
}
