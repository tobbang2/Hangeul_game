// 끝말잇기(5.1차): 앞 낱말의 끝소리(노란 자석 글자)로 시작하는 낱말 카드를 골라 꼬리 칸에 붙인다.
// 글자를 못 읽어도 할 수 있게 카드는 그림 + 소리. 쉬운 단계에서는 꼬리 글자와 카드 첫 글자를 같은 색으로 보여 모양으로도 찾게 한다.
// 조작: 카드를 끌어 꼬리 칸에 놓거나, 카드를 눌러(소리 듣기 + 고르기) 꼬리 칸을 누른다.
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
import type { Memory } from '../engines/schedule';
import type { RoundResult } from '../engines/adaptive';
import { CHAIN_STEPS } from '../engines/chain/difficulty';
import { buildGraph, cardWords, spokenFirst } from '../engines/chain/graph';
import { createChainRound, type ChainRound } from '../engines/chain/round';
import { syllables } from '../content/hangul';
import { WORDS, type WordEntry } from '../content/words';
import './puzzle.css';
import './chain.css';

interface Props { step: number; fastHints: boolean; paused: boolean; onResult: (r: RoundResult) => void; onHome: () => void; mem: Memory }

const CARD_COLORS = ['#FFF3BF', '#E7F5FF', '#FFE3EC', '#EBFBEE', '#F3F0FF', '#FFF4E6'];
const Speaker = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><path d="M21 11 Q25 16 21 21 M24.5 8 Q31 16 24.5 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
);

/** 낱말 글자(끝 글자 또는 첫 글자를 자석처럼 강조) */
function WordText({ text, mark }: { text: string; mark?: 'last' | 'first' }) {
  const s = syllables(text);
  return (
    <span className="cw-text">{s.map((c, i) => (
      <span key={i} className={(mark === 'last' && i === s.length - 1) || (mark === 'first' && i === 0) ? 'mag' : undefined}>{c}</span>
    ))}</span>
  );
}

export function ChainScreen({ step, fastHints, paused, onResult, onHome, mem }: Props) {
  const V = useScopedVoice();   // 화면이 닫히면 말하지 않는 목소리
  const memRef = useRef(mem);
  useEffect(() => { memRef.current = mem; }, [mem]);
  const graph = useMemo(() => buildGraph(WORDS), []);
  const pool = useMemo(() => cardWords(WORDS), []);
  const recent = useRef<string[]>([]);   // 최근 세 판쯤에 나온 낱말
  const [round, setRound] = useState<ChainRound<WordEntry> | null>(null);
  const [idx, setIdx] = useState(0);                     // 지금 단계(0 = 첫 낱말 다음 칸)
  const [landed, setLanded] = useState<string | null>(null); // 꼬리 칸에 막 붙은 카드
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [hot, setHot] = useState(false);
  const [shake, setShake] = useState<string | null>(null);
  const [pulse, setPulse] = useState<string | null>(null);  // 카드 id 또는 'slot'
  const [guide, setGuide] = useState<string | null>(null);
  const [reward, setReward] = useState(false);
  const roundRef = useRef<ChainRound<WordEntry> | null>(null);
  const idxRef = useRef(0);
  const busy = useRef(false);                            // 카드가 붙는 연출 중에는 입력을 받지 않음
  const doneRef = useRef(false), firstRound = useRef(true), hintToken = useRef(0);
  const slotEl = useRef<HTMLDivElement | null>(null);
  const active = useRef<{ pid: number; id: string; x0: number; y0: number; moved: boolean; rect: DOMRect | null } | null>(null);
  const stats = useRef({ start: 0, wrong: 0, wrongRow: 0, listens: 0, firstPick: undefined as boolean | undefined, stageWrong: 0, clean: 0, byHint: false });
  const { mood, flash: flashMood } = useDogMood();
  const s = CHAIN_STEPS[Math.min(step, CHAIN_STEPS.length - 1)];

  // 힌트 타이머는 한 번만 만들고, 부를 함수는 ref로 늘 최신 것을 쓴다
  const runHintRef = useRef<(level: number) => void>(() => {});
  const placeRef = useRef<(id: string, byHint?: boolean) => void>(() => {});
  const hints = useMemo(() => new HintScheduler(DEFAULT_HINTS, l => runHintRef.current(l)), []);
  const stage = round?.stages[idx];

  /** 이 단계 안내. full: "사과! 끝소리는 과!" + "과로 시작하는 말을 찾아볼까?"(방에 들어와 첫 판, 강아지 누름)
   *  lead: "사과! 끝소리는 과!"만(다음 단계·다음 판) / find: "과로 시작하는 말을 찾아볼까?"만(꼬리 칸 누름·힌트) */
  const prompt = (r: ChainRound<WordEntry>, i: number, kind: 'full' | 'lead' | 'find' = 'full') => {
    const st = r.stages[i];
    const lead = L.chainLead(r.words[i].text, st.target), find = L.chainFind(st.target);
    return kind === 'full' ? [lead, find] : kind === 'lead' ? [lead] : [find];
  };

  /** 끌던 카드 놓기(카드가 화면에서 사라지면 손 뗌 신호가 오지 않으므로 판·단계가 바뀔 때도) */
  const dropDrag = () => { active.current = null; setDrag(null); setHot(false); };

  /* ---------- 판 시작 ---------- */
  const newRound = useCallback(() => {
    const st = CHAIN_STEPS[Math.min(step, CHAIN_STEPS.length - 1)];
    const r = createChainRound(graph, pool, st, memRef.current, Math.random, Date.now(), recent.current);
    recent.current = [...recent.current, ...r.words.map(w => w.id)].slice(-16);
    doneRef.current = false; busy.current = false; hintToken.current++;
    stats.current = { start: performance.now(), wrong: 0, wrongRow: 0, listens: 0, firstPick: undefined, stageWrong: 0, clean: 0, byHint: false };
    roundRef.current = r; idxRef.current = 0;
    setRound(r); setIdx(0); setLanded(null); setSel(null); setGuide(null); setPulse(null); setReward(false); dropDrag();
    Voice.preload([L.chainIntro, L.together, ...r.words.map(w => w.text),
      ...r.stages.flatMap((x, i) => [L.chainLead(r.words[i].text, x.target), L.chainFind(x.target), ...x.options.map(o => o.text), ...x.options.map(o => L.chainStartsWith(o.text, spokenFirst(o)))])]);
    // 첫 판만 안내 + 끝소리 + 찾아볼까. 다음 판부터는 띠링 + "사과! 끝소리는 과!"만
    const first = firstRound.current;
    const intro = first ? [L.chainIntro, ...prompt(r, 0, 'full')] : prompt(r, 0, 'lead');
    firstRound.current = false;
    if (!first) Sfx.ting();
    setTimeout(() => { if (roundRef.current === r) void V.seq(intro, 260, { after: true }).then(() => { if (roundRef.current === r && !doneRef.current) hints.start(); }); }, 450);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, pool, step]);
  // 첫 판은 화면이 열릴 때 한 번만. (예전에는 [newRound]에 걸려 있어서, 판을 끝내 난이도 단계가 바뀌면
  // newRound가 새로 만들어지며 곧바로 다음 판이 시작돼 보상이 뜨지 않았다: 2026-11 보호자 발견)
  const newRoundRef = useRef(newRound); newRoundRef.current = newRound;
  useEffect(() => { const t = setTimeout(() => newRoundRef.current(), 0); return () => clearTimeout(t); }, []);

  /* ---------- 힌트 ---------- */
  const runHint = useCallback(async (level: number) => {
    const r = roundRef.current; if (!r || doneRef.current || busy.current) return;
    const st = r.stages[idxRef.current];
    const my = ++hintToken.current;
    Sfx.hint();
    if (level === 1) { flashMood('think', 3000); setPulse('slot'); void V.seq(prompt(r, idxRef.current, 'find'), 200).then(() => { if (my === hintToken.current) setPulse(null); }); }
    else if (level === 2) {
      // 카드를 하나씩 읽어 준다
      flashMood('think', 5000);
      for (const o of st.options) {
        if (my !== hintToken.current) break;
        setPulse(o.id);
        await V.say(o.text, { queue: true });
        await new Promise(res => setTimeout(res, 320));
      }
      if (my === hintToken.current) setPulse(null);
    } else if (level === 3) {
      // 정답 낱말의 수수께끼 + 카드 살짝 흔들기
      flashMood('wave', 4000); setGuide(st.answer.id);
      void V.seq([L.riddleOpen, L.riddle(st.answer)], 220);
    } else if (level === 4) {
      flashMood('happy', 2000);
      await V.say(L.together);
      if (my !== hintToken.current || doneRef.current) return;
      placeRef.current(st.answer.id, true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashMood]);
  useEffect(() => { runHintRef.current = l => { void runHint(l); }; }, [runHint]);
  useEffect(() => { hints.setTimes(fastHints ? FAST_HINTS : DEFAULT_HINTS); }, [fastHints, hints]);
  useEffect(() => { if (paused || reward) hints.pause(); else if (round && !doneRef.current) hints.resume(); }, [paused, reward, round, hints]);
  useEffect(() => { hints.revive(); return () => hints.dispose(); }, [hints]);   // 닫힌 뒤 늦게 끝난 안내가 힌트를 다시 켜지 않게
  useEffect(() => () => { roundRef.current = null; doneRef.current = true; }, []);   // 닫히면 남은 타이머도 무효

  /* ---------- 붙이기 ---------- */
  const finish = (r: ChainRound<WordEntry>) => {
    doneRef.current = true; hints.stop();
    const st = stats.current;
    onResult({
      game: 'chain', items: r.words.slice(1).map(w => w.id), size: r.stages.length, step: r.step.step,
      timeMs: Math.round(performance.now() - st.start), wrongDrops: st.wrong, hintLevel: hints.maxLevel,
      listens: st.listens, firstPickCorrect: st.firstPick ?? true, silentCorrect: st.clean, at: Date.now(),
    });
    flashMood('cheer', 3000);
    // 그사이 넘기기로 새 판이 시작되면 이 판의 보상은 띄우지 않는다
    setTimeout(() => { if (roundRef.current === r) setReward(true); }, 1200);
  };

  const place = (id: string, byHint = false) => {
    const r = roundRef.current; if (!r || doneRef.current || busy.current) return;
    const i = idxRef.current, st = r.stages[i];
    const w = st.options.find(o => o.id === id)!;
    const first = stats.current.firstPick === undefined;
    hintToken.current++; setPulse(null);
    if (id === st.answer.id) {
      if (first && !byHint) stats.current.firstPick = true;
      if (stats.current.stageWrong === 0 && !byHint) stats.current.clean++;
      stats.current.stageWrong = 0; stats.current.wrongRow = 0;
      busy.current = true; setLanded(id); setSel(null); setGuide(null);
      Sfx.ok(); flashMood('happy', 1400); hints.progress();
      const last = i === r.stages.length - 1;
      void V.say(w.text).then(() => {
        if (roundRef.current !== r) return;
        if (last) { busy.current = false; finish(r); return; }
        // 다음 칸으로: 붙은 낱말이 새 "지금 낱말"이 된다
        setTimeout(() => {
          if (roundRef.current !== r) return;
          idxRef.current = i + 1; setIdx(i + 1); setLanded(null); dropDrag(); busy.current = false;
          void V.seq(prompt(r, i + 1, 'lead'), 220);
          hints.progress();
        }, 350);
      });
      return;
    }
    if (first) stats.current.firstPick = false;
    stats.current.wrong++; stats.current.wrongRow++; stats.current.stageWrong++;
    Sfx.softNo(); flashMood('surprise', 900); hints.touch();
    setShake(id); setTimeout(() => setShake(null), 450); setSel(null);
    // "치과, 치, 소리로 시작하네!" 다음에 두 번 연달아 틀리면 찾을 소리를 다시 들려준다
    const say = L.chainStartsWith(w.text, spokenFirst(w));
    void V.seq(stats.current.wrongRow >= 2 ? [say, ...prompt(r, i, 'find')] : [say], 200);
    if (stats.current.wrongRow >= 2) stats.current.wrongRow = 0;
  };

  useEffect(() => { placeRef.current = place; });

  /* ---------- 끌기·누르기 ---------- */
  const inSlot = (x: number, y: number, rc: DOMRect | null) => !!rc && x > rc.left - 40 && x < rc.right + 40 && y > rc.top - 50 && y < rc.bottom + 50;
  const onDown = (e: React.PointerEvent, w: WordEntry) => {
    if (doneRef.current || busy.current) return;
    // 한 번에 한 손가락만. 다만 isPrimary(화면에 다른 손가락이 없음)면 앞의 끌기가 끝을 못 받은 것이므로 새로 시작한다(6차)
    if (active.current && !e.isPrimary) return;
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    active.current = { pid: e.pointerId, id: w.id, x0: e.clientX, y0: e.clientY, moved: false, rect: slotEl.current?.getBoundingClientRect() ?? null };
    hints.touch();
  };
  const onMove = (e: React.PointerEvent) => {
    const a = active.current; if (!a || a.pid !== e.pointerId) return;
    const dx = e.clientX - a.x0, dy = e.clientY - a.y0;
    if (!a.moved && Math.hypot(dx, dy) < 10) return;
    a.moved = true; setDrag({ id: a.id, dx, dy });
    setHot(inSlot(e.clientX, e.clientY, a.rect));
  };
  const onUp = (e: React.PointerEvent, w: WordEntry) => {
    const a = active.current; if (!a || a.pid !== e.pointerId) return;
    dropDrag();
    if (!a.moved) {
      // 누르기: 소리 듣고 고르기
      stats.current.listens++; void V.say(w.text);
      setSel(prev => (prev === w.id ? null : w.id));
      return;
    }
    if (inSlot(e.clientX, e.clientY, a.rect)) place(w.id);
  };
  const tapSlot = () => {
    const r = roundRef.current; if (!r || doneRef.current || busy.current) return;
    hints.touch();
    if (sel) { place(sel); return; }
    stats.current.listens++; void V.seq(prompt(r, idxRef.current, 'find'), 200);
  };
  const tapCurrent = () => {
    const r = roundRef.current; if (!r || busy.current) return;
    stats.current.listens++; hints.touch();
    const st = r.stages[idxRef.current];
    void V.say(st ? L.chainLead(r.words[idxRef.current].text, st.target) : r.words[idxRef.current].text);
  };
  const tapTrail = (w: WordEntry) => { hints.touch(); void V.say(w.text); };
  const tapDog = () => {
    const r = roundRef.current; if (!r) return;
    Sfx.woof(); flashMood('happy', 1200); stats.current.listens++; hints.touch();
    if (!doneRef.current && !busy.current) void V.seq(prompt(r, idxRef.current), 200);
  };

  if (!round || !stage) return <section className="screen play chain" />;
  const current = round.words[idx];
  const trail = round.words.slice(Math.max(0, idx - 2), idx);
  const answer = round.stages[idx].answer;

  const card = (w: WordEntry, i: number) => {
    const d = drag?.id === w.id ? drag : null;
    return (
      <div key={w.id}
        className={`ccard${d ? ' drag' : ''}${sel === w.id ? ' sel' : ''}${shake === w.id ? ' shake' : ''}${pulse === w.id ? ' pulse' : ''}${guide === w.id ? ' nudge' : ''}${s.cardText ? '' : ' ponly'}`}
        style={{ '--c': CARD_COLORS[(i + idx) % CARD_COLORS.length], transform: d ? `translate(${d.dx}px, ${d.dy}px)` : undefined } as React.CSSProperties}
        onPointerDown={e => onDown(e, w)} onPointerMove={onMove} onPointerUp={e => onUp(e, w)}
        onPointerCancel={e => { if (active.current?.pid === e.pointerId) dropDrag(); }}
        role="button" aria-label={`낱말 카드 ${w.text}`}>
        <img src={w.art} alt="" draggable={false} />
        {s.cardText ? <WordText text={w.text} mark={s.colorHint ? 'first' : undefined} /> : <span className="cw-speak"><Speaker /></span>}
      </div>
    );
  };

  return (
    <section className="screen play chain">
      <GameBar mood={mood} onDogTap={tapDog} onHome={() => { Sfx.pop(); hints.stop(); Voice.stop(); onHome(); }} onSkip={() => { if (doneRef.current && !reward) return; /* 축하 중에는 넘기지 않음 */ Sfx.pop(); hints.stop(); Voice.stop(); newRound(); }} />
      <div className="cstage">
        <div className="cprog" aria-hidden="true">
          {round.stages.map((_, i) => <i key={i} className={i < idx || (i === idx && landed) ? 'on' : i === idx ? 'now' : ''} />)}
        </div>
        <div className="crow">
          {trail.map(w => (
            <button type="button" key={w.id} className="cw trail toy" {...tapProps(() => tapTrail(w))} aria-label={w.text}>
              <img src={w.art} alt="" draggable={false} /><WordText text={w.text} />
            </button>
          ))}
          <button type="button" key={current.id} className="cw now toy" {...tapProps(tapCurrent)} aria-label={`${current.text} 끝소리 듣기`}>
            <img src={current.art} alt="" draggable={false} /><WordText text={current.text} mark="last" />
          </button>
          <span className="clink" aria-hidden="true" />
          <div ref={slotEl} onClick={tapSlot} role="button" aria-label="꼬리 칸"
            className={`cslot${hot ? ' hot' : ''}${pulse === 'slot' ? ' pulse' : ''}${landed ? ' filled' : ''}`}>
            {landed
              ? <div className="cw landed"><img src={answer.art} alt="" draggable={false} /><WordText text={answer.text} mark="first" /></div>
              : <span className="cmag">{stage.target}</span>}
          </div>
        </div>
        <div className="ctray">
          {stage.options.filter(o => o.id !== landed).map((o, i) => card(o, i))}
        </div>
      </div>
      {reward && <Reward key={round.words.map(w => w.id).join()} words={round.words} say={round.words.map(w => w.text)}
        onNext={() => newRound()} onHome={() => { Voice.stop(); onHome(); }} />}
    </section>
  );
}
