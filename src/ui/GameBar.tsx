// 게임 화면 공통 상단: 왼쪽 집 버튼, 가운데 강아지가 걸어 다니는 길, 오른쪽 다음 문제 버튼(글자 없이 그림으로)
import { DogStrip } from '../character/DogStrip';
import type { Mood } from '../character/Dog';
import { releaseProps } from './tap';
export function GameBar({ onHome, onSkip, mood, onDogTap }: { onHome: () => void; onSkip: () => void; mood: Mood; onDogTap: () => void }) {
  return (
    <header className="bar game-bar">
      <button type="button" className="toy home-btn" aria-label="집으로" {...releaseProps(onHome)}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
          <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
        </svg>
      </button>
      <DogStrip mood={mood} onTap={onDogTap} />
      <button type="button" className="toy skip" aria-label="다른 문제" {...releaseProps(onSkip)}>
        <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 10 L34 24 L14 38 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><rect x="36" y="10" width="6" height="28" rx="3" fill="currentColor" /></svg>
      </button>
    </header>
  );
}
