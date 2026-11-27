// 보상 연출: 강아지 축하 + 낱말 카드 + 짧은 색종이. 성능을 위해 큰 블러 없이, 색종이는 3.5초만.
import { useEffect, useRef, useState } from 'react';
import { Dog } from '../character/Dog';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import type { WordEntry } from '../content/words';
import { runConfetti } from './confetti';
import './reward.css';

const CHEERS = ['우와! 연아 최고야!', '정말 잘했어, 연아!', '짝짝짝! 멋지다!', '연아 대단해!', '다 맞혔다! 만세!'];

export function Reward({ word, onNext }: { word: WordEntry; onNext: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cheer] = useState(() => CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  const [btns, setBtns] = useState(false);

  useEffect(() => {
    Sfx.fanfare();
    const stop = canvas.current ? runConfetti(canvas.current, 3500) : () => {};
    const t1 = setTimeout(() => void Voice.seq([cheer, `${word.text}. ${word.meaning}`], 260), 500);
    const t2 = setTimeout(() => setBtns(true), 1400);
    return () => { stop(); clearTimeout(t1); clearTimeout(t2); };
  }, [cheer, word]);

  return (
    <div className="reward" role="dialog" aria-label="완성">
      <canvas ref={canvas} />
      <div className="rw-in">
        <div className="rw-bubble">{cheer}</div>
        <Dog mood="cheer" className="rw-dog" />
        <button type="button" className="rw-word toy" onClick={() => { Sfx.pop(); void Voice.seq([word.text, word.meaning]); }}>
          <img src={word.art} alt="" draggable={false} />
          <span>{word.text}</span>
        </button>
        <div className={`rw-btns${btns ? ' show' : ''}`}>
          <button type="button" className="toy rw-next" onClick={() => { Sfx.pop(); Voice.stop(); onNext(); }}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L36 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /></svg>
            또 할래!
          </button>
        </div>
      </div>
    </div>
  );
}
