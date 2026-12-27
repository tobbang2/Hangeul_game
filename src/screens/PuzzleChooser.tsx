// 자석 퍼즐 입구: 낱말 퍼즐 / 문장 퍼즐 카드 두 장. 보호자 설정이 '아이가 고르기'일 때만 나온다.
import { useEffect, useRef } from 'react';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { releaseProps } from '../ui/tap';
import { L } from '../audio/lines';
import './sentence.css';

export function PuzzleChooser({ onPick, onHome }: { onPick: (m: 'word' | 'sentence') => void; onHome: () => void }) {
  // 고른 뒤 0.35초 뒤에 들어간다. 그사이 집으로 나가면 들어가지 않는다(나중에 엉뚱하게 그 퍼즐로 바로 들어가던 문제)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const pick = (m: 'word' | 'sentence') => {
    if (timer.current) return;
    Sfx.pop();
    void Voice.say(m === 'word' ? L.chooseWord : L.chooseSentence);
    timer.current = setTimeout(() => onPick(m), 350);
  };
  return (
    <section className="screen pchooser">
      <header className="bar">
        <button type="button" className="toy home-btn" aria-label="집으로" {...releaseProps(() => { Sfx.pop(); Voice.stop(); onHome(); })}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
      </header>
      <div className="choose">
        <button type="button" className="ccard r-word" onClick={() => pick('word')} aria-label="낱말 퍼즐">
          <span className="cprev">
            <span className="ct" style={{ background: '#FFE066' }}>사</span>
            <span className="ct" style={{ background: '#8CE99A' }}>과</span>
          </span>
          <span className="cname">낱말</span>
        </button>
        <button type="button" className="ccard r-sentence" onClick={() => pick('sentence')} aria-label="문장 퍼즐">
          <span className="cprev">
            <span className="cb" style={{ background: '#D0EBFF' }}>토끼가</span>
            <span className="cb" style={{ background: '#FFDEEB' }}>달려요</span>
          </span>
          <span className="cname">문장</span>
        </button>
      </div>
    </section>
  );
}
