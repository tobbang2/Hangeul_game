// 보상 연출: 강아지 축하 + 낱말 카드 + 짧은 색종이. 성능을 위해 큰 블러 없이, 색종이는 3.5초만.
// 소리 원칙(5.1차 4회 피드백): 칭찬 문장은 읽지 않고 배운 말만 한 번 읽는다.
// 축하·읽기는 보상 화면이 처음 열릴 때 딱 한 번(뒤 놀이 화면이 다시 그려져도 반복하지 않음),
// 버튼은 한 번 누르면 잠긴다(두 번 눌려 새 판이 둘 생기지 않게).
import { tapProps } from '../ui/tap';
import { useEffect, useRef, useState } from 'react';
import { Dog, Cat } from '../character/Dog';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import type { WordEntry } from '../content/words';
import { runConfetti } from './confetti';
import { rewardLines } from './rewardLines';
import './reward.css';

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export function Reward({ words, onNext, onHome, extra, say, skipWord = false }: { words: WordEntry[]; onNext: () => void; onHome: () => void; extra?: string; say?: string[]; skipWord?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cheer] = useState(() => L.cheers[Math.floor(Math.random() * L.cheers.length)]);
  const [btns, setBtns] = useState(false);
  const single = words.length === 1;
  // 처음 열릴 때의 말을 고정해 둔다: 부모가 새 배열을 넘겨도 다시 읽지 않는다
  const [lines] = useState(() => rewardLines(words, say, skipWord, extra));
  const left = useRef(false);

  useEffect(() => {
    Sfx.fanfare();
    const stop = canvas.current ? runConfetti(canvas.current, 3500) : () => {};
    // 앞에서 하던 말(완성 낱말)이 끝난 뒤 이어서 읽는다(끊지 않음)
    const t1 = setTimeout(() => void Voice.seq(lines, 260, { after: true }), 800);   // 축하 효과음이 잦아든 뒤
    const t2 = setTimeout(() => setBtns(true), 1400);
    return () => { stop(); clearTimeout(t1); clearTimeout(t2); };
  }, [lines]);

  /** 한 번만: 첫 누름 뒤로는 아무것도 하지 않는다 */
  const shownAt = useRef(Infinity);
  const downOk = useRef(false);
  useEffect(() => { if (btns) shownAt.current = performance.now(); }, [btns]);
  // 버튼이 나타난 뒤 0.25초 지나 버튼 위에서 시작한 누름만 받는다(보상이 뜨는 순간 계속 두드리던 손가락이 '또 할래'를 눌러 보상이 바로 사라지던 문제)
  const guard = { onPointerDown: () => { downOk.current = performance.now() - shownAt.current > 250; } };
  const once = (fn: () => void) => (e?: React.MouseEvent) => {
    if (left.current) return;
    if (e && e.detail > 0 && !downOk.current) return;   // 키보드 click(detail 0)은 그대로
    downOk.current = false;
    left.current = true;
    Voice.stop();
    fn();
  };
  const hear = (w: WordEntry) => { if (!left.current) void Voice.seq(single && !say ? [w.text, w.meaning] : [w.text]); };

  return (
    <div className="reward" role="dialog" aria-label="완성">
      <canvas ref={canvas} />
      <div className="rw-in">
        {/* 칭찬은 글자로만. 눌렀을 때만 읽는다 */}
        <button type="button" className="rw-bubble" {...tapProps(() => { if (!left.current) void Voice.say(cheer); })}>{cheer}</button>
        <div className="rw-pets">
          {/* 누르면 그 캐릭터 목소리로 칭찬(2026-12) */}
          <Dog mood="cheer" className={`rw-dog${single ? '' : ' small'}`} label="멍이" onTap={() => { if (!left.current) { Sfx.woof(); void Voice.say(pick(L.cheers)); } }} />
          <Cat mood="cheer" className={`rw-dog rw-cat${single ? '' : ' small'}`} label="냥이" onTap={() => { if (!left.current) { Sfx.meow(); void Voice.say(pick(L.catCheers)); } }} />
        </div>
        <div className={`rw-words${single ? '' : ' many'}`}>
          {words.map(w => (
            <button type="button" key={w.id} className="rw-word toy" {...tapProps(() => hear(w))}>
              <img src={w.art} alt="" draggable={false} />
              <span>{w.text}</span>
            </button>
          ))}
        </div>
        <div className={`rw-btns${btns ? ' show' : ''}`}>
          <button type="button" className="toy rw-home" aria-label="집으로" {...guard} onClick={once(() => { Sfx.pop(); onHome(); })}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
              <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
            </svg>
          </button>
          <button type="button" className="toy rw-next" {...guard} onClick={once(onNext)}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L36 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /></svg>
            또 할래!
          </button>
        </div>
      </div>
    </div>
  );
}
