// 보호자 패널(시험판): 게임별 난이도·기록, 음성, 힌트 속도. 아이에게는 보이지 않는다.
import { errorLog, ERROR_LOG_KEY } from '../ui/SafeScreen';
import { useEffect, useState } from 'react';
import type { SaveData, Settings, DifficultyMode, GameId, PuzzleMode } from '../storage/store';
import { STEPS } from '../engines/puzzle/difficulty';
import { MATCH_STEPS } from '../engines/match/difficulty';
import { SENT_STEPS } from '../engines/sentence/difficulty';
import { CHAIN_STEPS } from '../engines/chain/difficulty';
import { buildGraph } from '../engines/chain/graph';
import { SENTENCES } from '../content/sentences';
import { WORDS } from '../content/words';
import { Voice, type SpeechLog } from '../audio/voice';
import { L, puzzleWords } from '../audio/lines';
import { ArtPanel } from './ArtPanel';
import { Overview } from './Overview';
import { AppSection } from './AppSection';
import { SaveNotice } from '../ui/SaveNotice';
import { boxCounts, SCHEDULE } from '../engines/schedule';
import './parent.css';

const LABELS: Record<GameId, string[]> = { puzzle: STEPS.map(s => s.label), match: MATCH_STEPS.map(s => s.label), sentence: SENT_STEPS.map(s => s.label), chain: CHAIN_STEPS.map(s => s.label) };
const GAME_NAME: Record<GameId, string> = { puzzle: '낱말 퍼즐', match: '짝 맞추기', sentence: '문장 퍼즐', chain: '끝말잇기' };
const CHAIN_TOTAL = buildGraph(WORDS).words.length;
const RULE_NOTE = '자동: 3판 연속 순조로우면 한 칸 올리고, 최근 3판 중 2판을 어려워하면 한 칸 내립니다. 올린 직후 첫 판에서 크게 어려워하면 바로 되돌립니다. 바뀐 난이도는 다음 판부터 적용됩니다.';
const nameOf = (id: string) => WORDS.find(w => w.id === id)?.text ?? SENTENCES.find(x => x.id === id)?.text ?? id;
const sec = (ms: number) => `${Math.round(ms / 1000)}초`;
const HINT_NAMES = ['없음', '다시 듣기', '하나씩 듣기', '알려 주기', '함께 하기'];

function GameSection({ g, data, onSettings }: { g: GameId; data: SaveData; onSettings: (s: Partial<Settings>) => void }) {
  const mode = data.settings.difficulty[g], st = data.games[g], labels = LABELS[g];
  const current = labels[mode === 'auto' ? st.step : mode];
  const recent = st.history.slice(-12).reverse();
  const n = st.history.length;
  const firstRate = n ? Math.round((st.history.filter(h => h.firstPickCorrect).length / n) * 100) : null;
  const silent = g === 'match' || g === 'chain' ? st.history.reduce((a, h) => a + (h.silentCorrect ?? 0), 0) : 0;
  const pairs = g === 'match' || g === 'chain' ? st.history.reduce((a, h) => a + h.size, 0) : 0;
  const setMode = (m: DifficultyMode) => onSettings({ difficulty: { ...data.settings.difficulty, [g]: m } });
  return (
    <>
      <section>
        <h3>{GAME_NAME[g]} 난이도</h3>
        <p className="p-note">지금: <b>{current}</b>{mode === 'auto' ? ' (자동 조절 중)' : ' (직접 지정)'}</p>
        <div className="seg">
          <button type="button" className={mode === 'auto' ? 'on' : ''} onClick={() => setMode('auto')}>자동</button>
          {labels.map((l, i) => <button type="button" key={l} className={mode === i ? 'on' : ''} onClick={() => setMode(i)}>{l}</button>)}
        </div>
        <p className="p-note">{RULE_NOTE}</p>
      </section>
      <section>
        <h3>{GAME_NAME[g]} 최근 기록</h3>
        {firstRate !== null && g === 'puzzle' && <p className="p-note">처음 집은 조각을 바로 맞힌 비율 <b>{firstRate}%</b> ({n}판). 글자를 알아보기 시작하면 이 비율이 올라갑니다.</p>}
        {g === 'match' && pairs > 0 && <p className="p-note">글자 카드를 듣지 않고 맞게 이은 쌍 <b>{silent} / {pairs}</b>. 소리 없이 글자를 알아보기 시작했다는 신호예요.</p>}
        {g === 'chain' && pairs > 0 && <p className="p-note">끝소리를 듣고 한 번에 맞게 이은 횟수 <b>{silent} / {pairs}</b>. 소리로 시작하는 낱말을 골라내는 힘(음운 인식)의 지표예요.</p>}
        {recent.length ? (
          <table className="p-table">
            <thead><tr><th>낱말</th><th>단계</th><th>시간</th><th>잘못</th><th>힌트</th><th>듣기</th><th>{g === 'puzzle' ? '첫 조각' : g === 'chain' ? '한 번에 이음' : '안 듣고 맞힘'}</th></tr></thead>
            <tbody>{recent.map(h => (
              <tr key={h.at}><td>{h.items.map(nameOf).join(', ')}</td><td>{labels[h.step]}</td><td className="n">{sec(h.timeMs)}</td><td className="n">{h.wrongDrops}</td>
                <td>{HINT_NAMES[h.hintLevel]}</td><td className="n">{h.listens}</td><td>{g === 'puzzle' ? (h.firstPickCorrect ? '바로 맞힘' : '-') : g === 'chain' ? `${h.silentCorrect ?? 0} / ${h.size}` : `${h.silentCorrect ?? 0}쌍`}</td></tr>
            ))}</tbody>
          </table>
        ) : <p className="p-note">아직 기록이 없어요.</p>}
        <WordSection g={g} data={data} />
        {st.changes.length > 0 && (
          <>
            <h4>난이도 변경 이력</h4>
            <ul className="p-list">{st.changes.slice(-8).reverse().map(c => (
              <li key={c.at}>{new Date(c.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · {labels[c.from]} → {labels[c.to]} · {c.why}</li>
            ))}</ul>
          </>
        )}
      </section>
    </>
  );
}

const BOX_NAMES = ['아직 안 나옴', '배우는 중', '익숙해지는 중', '', '', '익숙함'];
/** 낱말 익힘 현황(간격 반복 상자). 상자 2~4는 "익숙해지는 중"으로 묶어 보여 준다. */
function WordSection({ g, data }: { g: GameId; data: SaveData }) {
  const mem = data.words[g];
  const total = g === 'puzzle' ? puzzleWords(WORDS).length : g === 'sentence' ? SENTENCES.length : g === 'chain' ? CHAIN_TOTAL : WORDS.filter(w => w.games.match).length;
  const unit = g === 'sentence' ? '문장' : '낱말';
  const c = boxCounts(mem, total);
  const rows = [[BOX_NAMES[0], c[0]], [BOX_NAMES[1], c[1]], [BOX_NAMES[2], c[2] + c[3] + c[4]], [BOX_NAMES[5], c[5]]] as const;
  const learning = Object.entries(mem).filter(([, m]) => m.box === 1).sort((a, b) => b[1].last - a[1].last).slice(0, 12).map(([id]) => nameOf(id));
  return (
    <>
      <h4>{unit} 익힘</h4>
      <div className="p-boxes">{rows.map(([n, v]) => <div key={n}><b>{v}</b><span>{n}</span></div>)}</div>
      {learning.length > 0 && <p className="p-note">다시 연습하는 {unit}: {learning.join(', ')}</p>}
      <p className="p-note">순조롭게 풀면 다음 출제 간격이 10분 → 1일 → 3일 → 7일 → 21일로 늘고, 어려워하면 10분 뒤 다시 나와요. 새 낱말은 약 {Math.round(SCHEDULE.newRatio * 100)}% 비율로 섞고, 배우는 중인 낱말이 {SCHEDULE.maxLearning}개를 넘으면 잠시 멈춰요.</p>
    </>
  );
}

type Tab = GameId | 'overview' | 'art' | 'settings';
export function ParentPanel({ data, onSettings, onReset, onClose, sylOf, onImported }:
  { data: SaveData; onSettings: (s: Partial<Settings>) => void; onReset: () => void; onClose: () => void; sylOf: (id: string) => number; onImported: (d: SaveData) => void }) {
  const s = data.settings;
  const [tab, setTab] = useState<Tab>('overview');
  const [confirmReset, setConfirmReset] = useState(false);
  const files = Voice.fileCount();
  return (
    <div className="panel-wrap" role="dialog" aria-label="보호자 설정">
      <div className="panel scrollable">
        <header className="panel-head">
          <h2>보호자 설정 <small>6차</small></h2>
          <button type="button" className="p-btn primary" onClick={onClose}>닫기</button>
        </header>
        <SaveNotice />

        <div className="seg tabs">
          <button type="button" className={tab === 'overview' ? 'on' : ''} onClick={() => setTab('overview')}>한눈에</button>
          {(['puzzle', 'sentence', 'match', 'chain'] as GameId[]).map(g => <button type="button" key={g} className={tab === g ? 'on' : ''} onClick={() => setTab(g)}>{GAME_NAME[g]}</button>)}
          <button type="button" className={tab === 'art' ? 'on' : ''} onClick={() => setTab('art')}>작품·백업</button>
          <button type="button" className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>설정·앱</button>
        </div>
        {tab === 'overview' && <Overview data={data} />}
        {tab === 'art' && <ArtPanel data={data} sylOf={sylOf} onImported={onImported} />}
        {(tab === 'puzzle' || tab === 'sentence' || tab === 'match' || tab === 'chain') && <GameSection g={tab} data={data} onSettings={onSettings} />}
        {tab === 'settings' && <>
        <section>
          <h3>자석 퍼즐 입구</h3>
          <div className="seg">
            {([['choose', '아이가 고르기'], ['word', '낱말 퍼즐만'], ['sentence', '문장 퍼즐만']] as [PuzzleMode, string][]).map(([m, n]) =>
              <button type="button" key={m} className={s.puzzleMode === m ? 'on' : ''} onClick={() => onSettings({ puzzleMode: m })}>{n}</button>)}
          </div>
          <p className="p-note">'아이가 고르기'면 자석 퍼즐 방에 들어갈 때 낱말·문장 카드 두 장이 나옵니다. 게임 중 화면에는 아무것도 더하지 않습니다.</p>
        </section>

        <section>
          <h3>음성·소리 시험</h3>
          <label className="p-row"><input type="checkbox" checked={s.voice} onChange={e => onSettings({ voice: e.target.checked })} /> 음성 안내</label>
          <div className="seg">
            <button type="button" className={s.useAudioFiles ? 'on' : ''} onClick={() => onSettings({ useAudioFiles: true })}>녹음 우선</button>
            <button type="button" className={!s.useAudioFiles ? 'on' : ''} onClick={() => onSettings({ useAudioFiles: false })}>iPad 음성만</button>
          </div>
          <p className="p-note">'iPad 음성만'으로 바꾸면 녹음 파일을 전혀 쓰지 않습니다. 소리가 이상할 때 녹음 문제인지 앱 문제인지 가려 보는 용도예요.</p>
          <label className="p-row"><input type="checkbox" checked={s.captions} onChange={e => onSettings({ captions: e.target.checked })} /> 말 확인 자막(앱이 말할 때 화면 아래에 문장과 출처를 띄움)</label>
          <p className="p-note">녹음된 음성 파일: <b>{files ? `${files}개` : '없음'}</b>{files ? '' : ' → iPad 내장 음성으로 읽어 줍니다.'}</p>
          <label className="p-row">iPad 음성 속도 <input type="range" min="0.7" max="1.1" step="0.05" value={s.voiceRate} onChange={e => onSettings({ voiceRate: Number(e.target.value) })} /> <span className="n">{s.voiceRate.toFixed(2)}</span></label>
          <div className="p-row">
            <button type="button" className="p-btn" onClick={() => void Voice.seq(L.test)}>음성 테스트</button>
            <span className="p-note">iPad 음성: {Voice.voice ? `${Voice.voice.name} (${Voice.voice.lang})` : '한국어 음성을 찾지 못함'} · 한국어 음성 {Voice.koreanVoices().length}개</span>
          </div>
          <SpeechLogView />
          <ErrorLogView />
        </section>

        <section>
          <h3>효과음·힌트</h3>
          <label className="p-row"><input type="checkbox" checked={s.sfx} onChange={e => onSettings({ sfx: e.target.checked })} /> 효과음</label>
          <label className="p-row"><input type="checkbox" checked={s.fastHints} onChange={e => onSettings({ fastHints: e.target.checked })} /> 힌트 빠르게 (보호자 확인용: 약 3.5초마다)</label>
          <p className="p-note">기본 힌트는 조작이 없을 때 10초 → 10초 → 10초 → 12초 간격으로 한 단계씩 나옵니다. 맞게 놓거나 이으면 처음부터 다시 셉니다.</p>
        </section>

        <section>
          <h3>놀이 시간 알림</h3>
          <div className="seg">
            {[0, 15, 20, 30, 45].map(m => <button type="button" key={m} className={s.playReminder === m ? 'on' : ''} onClick={() => onSettings({ playReminder: m })}>{m ? `${m}분` : '끔'}</button>)}
          </div>
          <p className="p-note">정한 시간만큼 놀면, 다음에 집 화면으로 돌아올 때 강아지가 "눈도 잠깐 쉬어 볼까?" 하고 한 번 말해요. 놀이를 강제로 멈추지는 않아요.</p>
        </section>

        <AppSection />

        <section>
          <h3>기록</h3>
          {confirmReset
            ? <div className="p-row"><span>모든 게임의 기록·난이도·낱말 기억·놀이 시간을 지울까요?</span><button type="button" className="p-btn danger" onClick={() => { onReset(); setConfirmReset(false); }}>지우기</button><button type="button" className="p-btn" onClick={() => setConfirmReset(false)}>취소</button></div>
            : <button type="button" className="p-btn" onClick={() => setConfirmReset(true)}>기록 지우기</button>}
          <p className="p-note">놀이 기록을 지워도 색칠 놀이 작품은 남습니다(작품은 '작품·백업'에서 지웁니다). 모든 데이터는 이 기기 안에만 있고 외부로 보내지 않습니다.</p>
        </section>
        </>}
      </div>
    </div>
  );
}

const SRC_NAME: Record<SpeechLog['source'], string> = { file: '녹음', tts: 'iPad 음성', none: '소리 없음' };
const STATUS_NAME: Record<SpeechLog['status'], string> = { playing: '나오는 중', done: '끝까지', cut: '중간에 끊김' };
/** 최근 말 기록 30개(보호자 '소리 시험'): 언제, 무엇을, 어디서, 끝까지 나왔는지 */
function ErrorLogView() {
  const list = errorLog();
  if (!list.length) return null;
  return (
    <div className="p-errors">
      <h4>놀이 중 멈춘 기록(최근 {list.length}개, 기기 안에만 저장)</h4>
      <ul>{list.map((e, i) => <li key={i}>{new Date(e.at).toLocaleString('ko-KR')} · {e.where} · {e.msg}</li>)}</ul>
      <button type="button" className="p-btn" onClick={() => { localStorage.removeItem(ERROR_LOG_KEY); location.reload(); }}>기록 지우기</button>
    </div>
  );
}

function SpeechLogView() {
  const [rows, setRows] = useState<SpeechLog[]>(() => [...Voice.log].reverse());
  useEffect(() => {
    const refresh = () => setRows([...Voice.log].reverse());
    const off = Voice.onLog(() => setTimeout(refresh, 0));
    const t = setInterval(refresh, 1000);
    return () => { off(); clearInterval(t); };
  }, []);
  return (
    <>
      <h4>최근 말 기록 <small className="p-sub">놀이 화면에서 돌아와 보면 방금 무슨 말을 했는지 알 수 있어요</small></h4>
      {rows.length ? (
        <table className="p-table">
          <thead><tr><th>시각</th><th>문장</th><th>출처</th><th>반응</th><th>결과</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.at + r.text}><td className="n">{new Date(r.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
              <td>{r.text}</td><td>{SRC_NAME[r.source]}</td><td className="n">{r.delay != null ? `${r.delay}ms` : ''}</td><td>{STATUS_NAME[r.status]}</td></tr>
          ))}</tbody>
        </table>
      ) : <p className="p-note">아직 기록이 없어요.</p>}
    </>
  );
}
