// 상단 바의 강아지: 홈 버튼과 오른쪽 버튼 사이 길을 어슬렁거리며 걷는다.
// 말할 때나 게임이 표정을 바꿀 때(힌트·칭찬·놀람)는 그 자리에 멈춰 정면을 보고 손을 흔든다.
// 걷는 위치는 화면 다시 그리기 없이 transform으로만 바꾼다(성능).
import { useEffect, useRef, useState } from 'react';
import { Dog, type Mood } from './Dog';
import { Voice } from '../audio/voice';
import './dogstrip.css';

const SPEED = 70;                  // px/초
const PAUSE: [number, number] = [1200, 3600];   // 목적지에서 쉬는 시간(ms)

export function DogStrip({ mood, onTap, label = '강아지 친구' }: { mood: Mood; onTap?: () => void; label?: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const [talking, setTalking] = useState(false);
  const [gait, setGait] = useState<'stand' | 'left' | 'right'>('stand');
  const attention = talking || mood !== 'idle';
  const attRef = useRef(attention); attRef.current = attention;

  useEffect(() => Voice.onSpeaking(setTalking), []);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const tr = trackRef.current, wk = walkerRef.current;
    if (!tr || !wk) return;
    let x = 0, target = 0, pauseUntil = performance.now() + 800, last = performance.now(), raf = 0, cur: typeof gait = 'stand';
    const maxX = () => Math.max(0, tr.clientWidth - wk.offsetWidth);
    x = maxX() * 0.5; target = x;
    const set = (g: typeof gait) => { if (g !== cur) { cur = g; setGait(g); } };
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const mx = maxX();
      if (x > mx) x = mx;
      if (attRef.current || reduce) {
        set('stand');
        pauseUntil = t + 900;   // 말이 끝나도 잠깐 그대로 서 있다가 다시 걷기
      } else if (t < pauseUntil) {
        set('stand');
      } else {
        if (Math.abs(target - x) < 2) {
          pauseUntil = t + PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]);
          // 다음 목적지: 너무 가깝지 않은 곳
          let n = Math.random() * mx, guard = 0;
          while (Math.abs(n - x) < mx * 0.2 && guard++ < 8) n = Math.random() * mx;
          target = n;
          set('stand');
        } else {
          const d = Math.sign(target - x);
          x += d * Math.min(Math.abs(target - x), SPEED * dt);
          set(d > 0 ? 'right' : 'left');
        }
      }
      wk.style.transform = `translateX(${x}px)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // 말하는데 게임이 특별한 표정을 주지 않았으면 손을 흔든다
  const shown: Mood = mood !== 'idle' ? mood : talking ? 'wave' : 'idle';
  return (
    <div className="dog-track" ref={trackRef}>
      <div className={`dog-walker ${gait === 'stand' ? '' : `walking ${gait}`}`} ref={walkerRef}>
        <Dog mood={shown} onTap={onTap} label={label} className="strip-dog" />
      </div>
    </div>
  );
}
