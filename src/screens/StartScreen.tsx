import { Dog } from '../character/Dog';
import { VoicePackStatus } from '../ui/VoicePackStatus';
import './start.css';

const TITLE = '연아의 한글 놀이집';
const COLORS = ['#FF8A7A', '#4FD1AE', '#FFB938', '#74C0FC', '#B9A2FF', '#FF9FCB'];

export function StartScreen({ onStart }: { onStart: () => void }) {
  let i = 0;
  return (
    <section className="screen start">
      <div className="start-in">
        <Dog mood="wave" talkWithVoice={false} className="start-dog" />
        <h1 className="title" aria-label={TITLE}>
          {Array.from(TITLE).map((ch, k) => ch === ' '
            ? <span key={k} className="gap" />
            : <span key={k} className="mag" style={{ '--c': COLORS[i % 6], '--r': `${i++ % 2 ? 3 : -3}deg` } as React.CSSProperties}>{ch}</span>)}
        </h1>
        <button type="button" className="toy start-btn" onClick={onStart}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 8 L33 20 L13 32 Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /></svg>
          놀이 시작
        </button>
        <p className="start-note">소리를 켜 주세요</p>
        <VoicePackStatus />
      </div>
    </section>
  );
}
