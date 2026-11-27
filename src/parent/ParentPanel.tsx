// 보호자 패널(시험판): 난이도, 음성, 힌트 속도, 최근 기록. 아이에게는 보이지 않는다.
import { useState } from 'react';
import type { SaveData, Settings, DifficultyMode } from '../storage/store';
import { STEPS } from '../engines/puzzle/difficulty';
import { WORDS } from '../content/words';
import { Voice } from '../audio/voice';
import './parent.css';

const MODES: { v: DifficultyMode; label: string }[] = [
  { v: 'auto', label: '자동' }, ...STEPS.map(s => ({ v: s.step as DifficultyMode, label: s.label })),
];
const nameOf = (id: string) => WORDS.find(w => w.id === id)?.text ?? id;
const sec = (ms: number) => `${Math.round(ms / 1000)}초`;
const HINT_NAMES = ['없음', '다시 읽기', '끊어 읽기', '자리 알려 주기', '함께 옮기기'];

export function ParentPanel({ data, onSettings, onReset, onClose }:
  { data: SaveData; onSettings: (s: Partial<Settings>) => void; onReset: () => void; onClose: () => void }) {
  const s = data.settings, p = data.puzzle;
  const [confirmReset, setConfirmReset] = useState(false);
  const recent = p.history.slice(-12).reverse();
  const voices = Voice.koreanVoices();
  const firstPickRate = p.history.length ? Math.round((p.history.filter(h => h.firstPickCorrect).length / p.history.length) * 100) : null;
  const current = STEPS[s.difficulty === 'auto' ? p.step : s.difficulty];

  return (
    <div className="panel-wrap" role="dialog" aria-label="보호자 설정">
      <div className="panel scrollable">
        <header className="panel-head">
          <h2>보호자 설정 <small>수직 슬라이스 시험판</small></h2>
          <button type="button" className="p-btn primary" onClick={onClose}>닫기</button>
        </header>

        <section>
          <h3>자석 퍼즐 난이도</h3>
          <p className="p-note">지금: <b>{current.label}</b>{s.difficulty === 'auto' ? ' (자동 조절 중)' : ' (직접 지정)'}</p>
          <div className="seg">
            {MODES.map(m => (
              <button type="button" key={String(m.v)} className={s.difficulty === m.v ? 'on' : ''} onClick={() => onSettings({ difficulty: m.v })}>{m.label}</button>
            ))}
          </div>
          <p className="p-note">자동: 3판 연속 순조로우면 한 칸 올리고, 최근 3판 중 2판을 어려워하면 한 칸 내립니다. 올린 직후 첫 판에서 크게 어려워하면 바로 되돌립니다. 바뀐 것은 다음 판부터 적용됩니다.</p>
        </section>

        <section>
          <h3>최근 놀이 기록</h3>
          {firstPickRate !== null && <p className="p-note">처음 집은 조각을 바로 맞힌 비율: <b>{firstPickRate}%</b> ({p.history.length}판). 글자를 알아보기 시작하면 이 비율이 올라갑니다.</p>}
          {recent.length ? (
            <table className="p-table">
              <thead><tr><th>낱말</th><th>단계</th><th>시간</th><th>잘못 놓음</th><th>힌트</th><th>소리 듣기</th><th>첫 조각</th></tr></thead>
              <tbody>{recent.map(h => (
                <tr key={h.at}><td>{nameOf(h.wordId)}</td><td>{STEPS[h.step].label}</td><td className="n">{sec(h.timeMs)}</td><td className="n">{h.wrongDrops}</td>
                  <td>{HINT_NAMES[h.hintLevel]}</td><td className="n">{h.listens}</td><td>{h.firstPickCorrect ? '바로 맞힘' : '-'}</td></tr>
              ))}</tbody>
            </table>
          ) : <p className="p-note">아직 기록이 없어요.</p>}
          {p.changes.length > 0 && (
            <>
              <h4>난이도 변경 이력</h4>
              <ul className="p-list">{p.changes.slice(-8).reverse().map(c => (
                <li key={c.at}>{new Date(c.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · {STEPS[c.from].label} → {STEPS[c.to].label} · {c.why}</li>
              ))}</ul>
            </>
          )}
        </section>

        <section>
          <h3>음성</h3>
          <label className="p-row"><input type="checkbox" checked={s.voice} onChange={e => onSettings({ voice: e.target.checked })} /> 음성 안내</label>
          <label className="p-row">속도 <input type="range" min="0.7" max="1.1" step="0.05" value={s.voiceRate} onChange={e => onSettings({ voiceRate: Number(e.target.value) })} /> <span className="n">{s.voiceRate.toFixed(2)}</span></label>
          <label className="p-row"><input type="checkbox" checked={s.useAudioFiles} onChange={e => onSettings({ useAudioFiles: e.target.checked })} /> 녹음된 음성 파일 먼저 사용 (끄면 iPad 음성만)</label>
          <div className="p-row">
            <button type="button" className="p-btn" onClick={() => void Voice.seq(['가방', '가', '방', '연아야, 안녕!'])}>음성 테스트</button>
            <span className="p-note">사용 중: {Voice.voice ? `${Voice.voice.name} (${Voice.voice.lang})` : '한국어 음성을 찾지 못함'} · 한국어 음성 {voices.length}개</span>
          </div>
          <p className="p-note">이번 시험판에는 녹음된 음성 파일이 아직 없어 iPad 내장 음성을 씁니다. iPad 설정 › 손쉬운 사용 › 읽기 및 말하기 › 음성 › 한국어에서 ‘유나(향상됨)’ 같은 고품질 음성을 내려받으면 더 자연스러워질 수 있습니다.</p>
        </section>

        <section>
          <h3>효과음·힌트</h3>
          <label className="p-row"><input type="checkbox" checked={s.sfx} onChange={e => onSettings({ sfx: e.target.checked })} /> 효과음</label>
          <label className="p-row"><input type="checkbox" checked={s.fastHints} onChange={e => onSettings({ fastHints: e.target.checked })} /> 힌트 빠르게 (보호자 확인용: 약 3.5초마다)</label>
          <p className="p-note">기본 힌트: 10초 동안 조작이 없으면 낱말 다시 읽기 → 10초 뒤 음절 끊어 읽기 → 10초 뒤 놓을 자리와 조각 알려 주기 → 12초 뒤 강아지가 한 조각을 함께 옮겨 줍니다. 맞는 조각을 놓으면 처음부터 다시 셉니다.</p>
        </section>

        <section>
          <h3>기록</h3>
          {confirmReset
            ? <div className="p-row"><span>기록과 난이도를 모두 지울까요?</span><button type="button" className="p-btn danger" onClick={() => { onReset(); setConfirmReset(false); }}>지우기</button><button type="button" className="p-btn" onClick={() => setConfirmReset(false)}>취소</button></div>
            : <button type="button" className="p-btn" onClick={() => setConfirmReset(true)}>기록 지우기</button>}
          <p className="p-note">기록은 이 기기의 이 페이지 안에만 저장됩니다(외부 전송 없음). 시험판이라 브라우저 데이터를 지우면 함께 지워질 수 있습니다.</p>
        </section>
      </div>
    </div>
  );
}
