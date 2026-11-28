// 보상 연출: 강아지 축하 + 낱말 카드 + 짧은 색종이. 성능을 위해 큰 블러 없이, 색종이는 3.5초만.
import { useEffect, useRef, useState } from 'react';
import { Dog, Cat } from '../character/Dog';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import type { WordEntry } from '../content/words';
import { runConfetti } from './confetti';
import './reward.css';

/** say: 칭찬 다음에 읽을 말(문장 퍼즐은 완성한 문장). 없으면 낱말(하나면 뜻까지)을 읽는다.
 *  skipWord: 놀이 화면에서 방금 낱말을 읽었으면(퍼즐·색칠) 낱말은 다시 읽지 않고 뜻만 */
export function Reward({ words, onNext, onHome, extra, say, skipWord = false }: { words: WordEntry[]; onNext: () => void; onHome: () => void; extra?: string; say?: string[]; skipWord?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cheer] = useState(() => L.cheers[Math.floor(Math.random() * L.cheers.length)]);
  const [btns, setBtns] = useState(false);
  const single = words.length === 1;

  useEffect(() => {
    Sfx.fanfare();
    const stop = canvas.current ? runConfetti(canvas.current, 3500) : () => {};
    // 낱말 하나면 뜻까지, 여럿이면 낱말을 차례로
    const lines = say ? [cheer, ...say] : [...(single ? [cheer, ...(skipWord ? [] : [words[0].text]), words[0].meaning] : [cheer, ...words.map(w => w.text)]), ...(extra ? [extra] : [])];
    // 앞에서 하던 말(마지막 낱말 등)이 끝난 뒤 이어서 칭찬한다(끊지 않음)
    const t1 = setTimeout(() => void Voice.seq(lines, 260, { after: true }), 800);   // 축하 효과음이 잦아든 뒤
    const t2 = setTimeout(() => setBtns(true), 1400);
    return () => { stop(); clearTimeout(t1); clearTimeout(t2); };
  }, [cheer, words, single, extra, say, skipWord]);

  const hear = (w: WordEntry) => { void Voice.seq(single && !say ? [w.text, w.meaning] : [w.text]); };

  return (
    <div className="reward" role="dialog" aria-label="완성">
      <canvas ref={canvas} />
      <div className="rw-in">
        <button type="button" className="rw-bubble" onClick={() => void Voice.say(cheer)}>{cheer}</button>
        <div className="rw-pets">
          <Dog mood="cheer" className={`rw-dog${single ? '' : ' small'}`} />
          <Cat mood="cheer" className={`rw-dog rw-cat${single ? '' : ' small'}`} />
        </div>
        <div className={`rw-words${single ? '' : ' many'}`}>
          {words.map(w => (
            <button type="button" key={w.id} className="rw-word toy" onClick={() => hear(w)}>
              <img src={w.art} alt="" draggable={false} />
              <span>{w.text}</span>
            </button>
          ))}
        </div>
        <div className={`rw-btns${btns ? ' show' : ''}`}>
          <button type="button" className="toy rw-home" aria-label="집으로" onClick={() => { Sfx.pop(); onHome(); }}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
              <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
            </svg>
          </button>
          <button type="button" className="toy rw-next" onClick={() => { Voice.stop(); onNext(); }}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L36 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /></svg>
            또 할래!
          </button>
        </div>
      </div>
    </div>
  );
}
