// 문장 퍼즐(4.5차): 문장을 듣고 덩어리(조사가 붙은 낱말 블록)를 말한 순서대로 빈칸에 붙인다.
// 블록에는 그림과 글자가 함께 있어 아직 글자를 못 읽어도 할 수 있고, 위 단계에서는 그림을 빼서 글자에 기대게 한다.
// 조작: 블록을 끌어 빈칸에 놓거나, 블록을 눌러(소리 듣기 + 고르기) 빈칸을 누른다.
import { tapProps } from '../ui/tap';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBar } from '../ui/GameBar';
import { Reward } from '../reward/Reward';
import { Voice } from '../audio/voice';
import { useScopedVoice } from '../audio/useScopedVoice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { useDogMood } from '../character/useDogMood';
import { HintScheduler, DEFAULT_HINTS, FAST_HINTS } from '../engines/hints';
import { createPicker, type Memory } from '../engines/schedule';
import { SENT_STEPS } from '../engines/sentence/difficulty';
import { createSentenceRound, sentencePool, canPlace, isCanonical, nextMove, type SentenceRound, type TrayBlock } from '../engines/sentence/round';
import { ROLE_Q, type Sentence, wordById } from '../content/sentences';
import { WORDS, artOf, type WordEntry } from '../content/words';
import type { RoundResult } from '../engines/adaptive';
import './sentence.css';

interface Props { step: number; fastHints: boolean; paused: boolean; onResult: (r: RoundResult) => void; onHome: () => void; mem: Memory }

const ROLE_COLOR: Record<string, string> = { S: '#D0EBFF', O: '#FFE8CC', P: '#D3F9D8', A: '#D3F9D8', T: '#E5DBFF', V: '#FFDEEB' };
const BLOCK_COLORS = ['#FFF3BF', '#E7F5FF', '#FFE3EC', '#EBFBEE', '#F3F0FF', '#FFF4E6'];
const Speaker = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><path d="M21 11 Q25 16 21 21 M24.5 8 Q31 16 24.5 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
);

export function SentenceScreen({ step, fastHints, paused, onResult, onHome, mem }: Props) {
  const V = useScopedVoice();   // 화면이 닫히면 말하지 않는 목소리
  const memRef = useRef(mem);
  useEffect(() => { memRef.current = mem; }, [mem]);
  const deck = useMemo(() => createPicker<Sentence>(() => memRef.current), []);
  const [round, setRound] = useState<SentenceRound | null>(null);
  const [placed, setPlaced] = useState<(string | undefined)[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ key: string; dx: number; dy: number } | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [pulse, setPulse] = useState<number | null>(null);
  const [guide, setGuide] = useState<{ slot: number; key: string } | null>(null);
  const [wave, setWave] = useState(false);
  const [reward, setReward] = useState<string[] | null>(null);
  const [fresh, setFresh] = useState(false);
  const roundRef = useRef<SentenceRound | null>(null);
  const placedRef = useRef<(string | undefined)[]>([]);
  useEffect(() => { roundRef.current = round; placedRef.current = placed; }, [round, placed]);
  const slotEls = useRef<(HTMLDivElement | null)[]>([]);
  const active = useRef<{ pid: number; key: string; x0: number; y0: number; moved: boolean; rects: DOMRect[] } | null>(null);
  const stats = useRef({ start: 0, wrong: 0, listens: 0, firstPick: undefined as boolean | undefined, wrongRow: 0, oddSaid: false });
  const doneRef = useRef(false), firstRound = useRef(true), hintToken = useRef(0);
  const { mood, flash: flashMood } = useDogMood();
  const s = SENT_STEPS[Math.min(step, SENT_STEPS.length - 1)];

  const hints = useMemo(() => new HintScheduler(DEFAULT_HINTS, () => {}), []);

  /** 끌던 덩어리 놓기(덩어리가 화면에서 사라지면 손 뗌 신호가 오지 않으므로 판이 바뀌거나 힌트가 대신 붙일 때도) */
  const dropDrag = () => { active.current = null; setDrag(null); setHot(null); };

  /* ---------- 판 시작 ---------- */
  const newRound = useCallback(() => {
    const st = SENT_STEPS[Math.min(step, SENT_STEPS.length - 1)];
    const sentence = deck.take(sentencePool(st));
    const r = createSentenceRound(sentence, st);
    doneRef.current = false; hintToken.current++;
    stats.current = { start: performance.now(), wrong: 0, listens: 1, firstPick: undefined, wrongRow: 0, oddSaid: false };
    roundRef.current = r; placedRef.current = Array(sentence.size).fill(undefined);
    setRound(r); setPlaced(Array(sentence.size).fill(undefined)); setSel(null); setGuide(null); setPulse(null); setWave(false); setReward(null); dropDrag();
    Voice.preload([sentence.text, ...r.tray.map(b => b.text), L.sentIntro, L.sentOdd]);
    // 첫 판만 안내 + 문장. 다음 판부터는 띠링 + 그림 카드가 톡 튀어나온 뒤 문장만
    const first = firstRound.current;
    const intro = first ? [L.sentIntro, sentence.text] : [sentence.text];
    firstRound.current = false;
    setFresh(!first);
    if (!first) Sfx.ting();
    setTimeout(() => { if (roundRef.current === r) void V.seq(intro, 300, { after: true }).then(() => { if (roundRef.current === r && !doneRef.current) hints.start(); }); }, 450);
  // hints는 아래에서 만든다(같은 렌더)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, step]);
  // 첫 판은 화면이 열릴 때 한 번만. (예전에는 [newRound]에 걸려 있어서, 판을 끝내 난이도 단계가 바뀌면
  // newRound가 새로 만들어지며 곧바로 다음 판이 시작돼 보상이 뜨지 않았다: 2026-11 보호자 발견)
  const newRoundRef = useRef(newRound); newRoundRef.current = newRound;
  useEffect(() => { const t = setTimeout(() => newRoundRef.current(), 0); return () => clearTimeout(t); }, []);

  /* ---------- 힌트 ---------- */
  const runHint = useCallback(async (level: number) => {
    const r = roundRef.current; if (!r || doneRef.current) return;
    const my = ++hintToken.current;
    Sfx.hint();
    if (level === 1) { flashMood('think', 2600); void V.say(r.sentence.text); }
    else if (level === 2) {
      // 덩어리마다 끊어서 천천히, 빈칸을 차례로 반짝
      flashMood('think', 5000);
      for (let i = 0; i < r.orders[0].length; i++) {
        if (my !== hintToken.current) break;
        setPulse(i);
        const b = r.tray.find(t => t.key === r.orders[0][i])!;
        await V.say(b.text, { queue: i > 0, rate: 0.8 });
        await new Promise(res => setTimeout(res, 280));
      }
      if (my === hintToken.current) setPulse(null);
    } else if (level === 3) {
      const m = nextMove(r, placedRef.current); if (!m) return;
      const b = r.tray.find(t => t.key === m.key)!;
      setGuide(m); flashMood('wave', 3000);
      void V.seq(r.step.freeOrder ? [b.text, L.hereThis] : [ROLE_Q[b.role], b.text], 200);
    } else if (level === 4) {
      const m = nextMove(r, placedRef.current); if (!m) return;
      flashMood('happy', 2000);
      await V.say(L.together);
      if (my !== hintToken.current || doneRef.current) return;
      put(m.key, m.slot, true);
    }
  // put은 아래(같은 렌더)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashMood]);
  useEffect(() => { hints.onHint = l => { void runHint(l); }; }, [hints, runHint]);
  useEffect(() => { hints.setTimes(fastHints ? FAST_HINTS : DEFAULT_HINTS); }, [fastHints, hints]);
  useEffect(() => { if (paused || reward) hints.pause(); else if (round && !doneRef.current) hints.resume(); }, [paused, reward, round, hints]);
  useEffect(() => { hints.revive(); return () => hints.dispose(); }, [hints]);   // 닫힌 뒤 늦게 끝난 안내가 힌트를 다시 켜지 않게
  useEffect(() => () => { roundRef.current = null; doneRef.current = true; }, []);   // 닫히면 남은 타이머도 무효

  /* ---------- 놓기 ---------- */
  const finish = (r: SentenceRound, final: string[]) => {
    doneRef.current = true; hints.stop(); setWave(true); setGuide(null); setSel(null);
    Sfx.dingdong(); flashMood('cheer', 3000);
    const canon = isCanonical(r, final);
    const spoken = final.map(k => r.tray.find(b => b.key === k)!.text).join(' ') + '.';
    onResult({
      game: 'sentence', items: [r.sentence.id], size: r.sentence.size, step: r.step.step,
      timeMs: performance.now() - stats.current.start, wrongDrops: stats.current.wrong, hintLevel: hints.maxLevel,
      listens: stats.current.listens, firstPickCorrect: stats.current.firstPick ?? true, at: Date.now(),
    });
    // 그사이 넘기기로 새 판이 시작되면 이 판의 보상은 띄우지 않는다
    setTimeout(() => { if (roundRef.current === r) setReward(canon ? [r.sentence.text] : [spoken, L.sentAnyOrder, r.sentence.text]); }, 900);
  };

  const put = (key: string, slot: number, byHint = false) => {
    const r = roundRef.current; if (!r || doneRef.current) return false;
    const cur = placedRef.current;
    if (cur[slot] !== undefined) return false;
    const b = r.tray.find(t => t.key === key)!;
    const first = stats.current.firstPick === undefined;
    if (canPlace(r, cur, slot, key)) {
      if (first && !byHint) stats.current.firstPick = true;
      const next = [...cur]; next[slot] = key;
      placedRef.current = next; setPlaced(next);
      if (active.current?.key === key) dropDrag();
      Sfx.snap(); stats.current.wrongRow = 0; setGuide(null); setSel(null);
      hintToken.current++; setPulse(null); hints.progress();
      void V.say(b.text);
      if (next.every(k => k !== undefined)) finish(r, next as string[]);
      return true;
    }
    if (first) stats.current.firstPick = false;
    stats.current.wrong++; stats.current.wrongRow++;
    Sfx.softNo(); flashMood('surprise', 900);
    setShake(key); setTimeout(() => setShake(null), 450);
    if (b.distractor && !stats.current.oddSaid) { stats.current.oddSaid = true; void V.say(L.sentOdd, { after: true }); }
    return false;
  };

  /* ---------- 끌기·누르기 ---------- */
  const slotAt = (x: number, y: number, rects: DOMRect[]) => rects.findIndex(rc => rc && x > rc.left - 20 && x < rc.right + 20 && y > rc.top - 30 && y < rc.bottom + 30);
  const onDown = (e: React.PointerEvent, b: TrayBlock) => {
    if (doneRef.current) return;
    // 한 번에 한 손가락만. 다만 isPrimary(화면에 다른 손가락이 없음)면 앞의 끌기가 끝을 못 받은 것이므로 새로 시작한다(6차)
    if (active.current && !e.isPrimary) return;
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    active.current = { pid: e.pointerId, key: b.key, x0: e.clientX, y0: e.clientY, moved: false, rects: slotEls.current.map(el => el?.getBoundingClientRect() as DOMRect) };
    hints.touch();
  };
  const onMove = (e: React.PointerEvent) => {
    const a = active.current; if (!a || a.pid !== e.pointerId) return;
    const dx = e.clientX - a.x0, dy = e.clientY - a.y0;
    if (!a.moved && Math.hypot(dx, dy) < 10) return;
    a.moved = true; setDrag({ key: a.key, dx, dy });
    const i = slotAt(e.clientX, e.clientY, a.rects);
    setHot(i >= 0 && placedRef.current[i] === undefined ? i : null);
  };
  const onUp = (e: React.PointerEvent, b: TrayBlock) => {
    const a = active.current; if (!a || a.pid !== e.pointerId) return;
    dropDrag();
    if (!a.moved) {
      // 누르기: 소리 듣고 고르기
      stats.current.listens++; void V.say(b.text);
      setSel(prev => (prev === b.key ? null : b.key));
      return;
    }
    const i = slotAt(e.clientX, e.clientY, a.rects);
    if (i >= 0) put(b.key, i);
  };
  const tapSlot = (i: number) => {
    hints.touch();
    const k = placedRef.current[i];
    if (k) { const b = roundRef.current!.tray.find(t => t.key === k)!; stats.current.listens++; void V.say(b.text); return; }
    if (sel) put(sel, i);
    else if (!s.freeOrder && roundRef.current) { const role = roundRef.current.tray.find(t => t.key === roundRef.current!.orders[0][i])!.role; void V.say(ROLE_Q[role]); }
  };
  const hearSentence = () => {
    if (!round) return;
    stats.current.listens++; hints.touch(); void V.say(round.sentence.text);
  };
  const tapDog = () => {
    if (!round) return;
    Sfx.woof(); flashMood('happy', 1200); stats.current.listens++; hints.touch();
    if (!doneRef.current) void V.say(round.sentence.text);
  };

  if (!round) return <section className="screen play sentence" />;
  const used = new Set(placed.filter(Boolean));
  const canonRoles = round.orders[0].map(k => round.tray.find(b => b.key === k)!.role);
  const n = round.sentence.size, total = round.tray.length;
  const cols = Math.max(n, total);

  const blockView = (b: TrayBlock, inSlot: boolean) => {
    const w = wordById(b.wordId);
    const art = artOf(b.wordId);
    const color = s.colorHint ? ROLE_COLOR[b.role] : BLOCK_COLORS[round.tray.indexOf(b) % BLOCK_COLORS.length];
    const d = drag?.key === b.key ? drag : null;
    return (
      <div key={b.key}
        className={`sblock${inSlot ? ' placed' : ''}${s.pictures ? '' : ' textonly'}${d ? ' drag' : ''}${sel === b.key ? ' sel' : ''}${shake === b.key ? ' shake' : ''}${guide?.key === b.key && !inSlot ? ' nudge' : ''}`}
        style={{ '--c': color, transform: d ? `translate(${d.dx}px, ${d.dy}px)` : undefined } as React.CSSProperties}
        onPointerDown={inSlot ? undefined : e => onDown(e, b)}
        onPointerMove={inSlot ? undefined : onMove}
        onPointerUp={inSlot ? undefined : e => onUp(e, b)}
        onPointerCancel={inSlot ? undefined : e => { if (active.current?.pid === e.pointerId) dropDrag(); }}
        aria-label={b.text}>
        {s.pictures && art && <img src={art} alt="" draggable={false} />}
        {!s.pictures && <span className="sb-speak"><Speaker /></span>}
        <span className="sb-text">{b.text}</span>
        {w && !art && <span className="sb-text small">{w.text}</span>}
      </div>
    );
  };

  return (
    <section className="screen play sentence">
      <GameBar mood={mood} onDogTap={tapDog} onHome={() => { Sfx.pop(); hints.stop(); Voice.stop(); onHome(); }} onSkip={() => { if (doneRef.current && !reward) return; /* 축하 중에는 넘기지 않음 */ Sfx.pop(); hints.stop(); Voice.stop(); newRound(); }} />
      <div className="sstage" style={{ '--cols': cols } as React.CSSProperties}>
        <button type="button" key={round.sentence.id} className={`scard toy${fresh ? ' fresh-pop' : ''}`} {...tapProps(hearSentence)} aria-label="문장 듣기">
          {s.pictures && <span className="scard-pics">{round.orders[0].map(k => {
            const b = round.tray.find(t => t.key === k)!;
            return <img key={k} src={artOf(b.wordId)} alt="" draggable={false} />;
          })}</span>}
          <span className="scard-speak"><Speaker /></span>
        </button>
        <div className={`sslots${wave ? ' wave' : ''}`}>
          {Array.from({ length: n }, (_, i) => {
            const k = placed[i];
            const role = canonRoles[i];
            return (
              <div key={i} ref={el => { slotEls.current[i] = el; }} onClick={() => tapSlot(i)}
                className={`sslot${hot === i ? ' hot' : ''}${pulse === i ? ' pulse' : ''}${guide?.slot === i ? ' guide' : ''}${k ? ' filled' : ''}`}
                style={s.colorHint ? { '--rc': ROLE_COLOR[role] } as React.CSSProperties : undefined}>
                {!k && !s.freeOrder && <span className="sq">{ROLE_Q[role]}</span>}
                {k && blockView(round.tray.find(b => b.key === k)!, true)}
              </div>
            );
          })}
        </div>
        <div className="stray">
          {round.tray.filter(b => !used.has(b.key)).map(b => blockView(b, false))}
        </div>
      </div>
      {reward && <Reward key={round.sentence.id} words={round.sentence.blocks.map(b => ({ ...(WORDS.find(w => w.id === b.wordId) ?? wordById(b.wordId)!), id: b.wordId + b.role, text: b.text, art: artOf(b.wordId) }) as WordEntry)}
        say={reward} onNext={() => newRound()} onHome={() => { Voice.stop(); onHome(); }} />}
    </section>
  );
}
