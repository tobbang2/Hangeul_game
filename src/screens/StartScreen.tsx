import { Dog, Cat } from '../character/Dog';
import { Voice } from '../audio/voice';
import { unlockAudio } from '../audio/context';
import { L } from '../audio/lines';
import { VoicePackStatus } from '../ui/VoicePackStatus';
import { ParentGate } from '../parent/ParentGate';
import { UpdateCheck } from '../ui/UpdateCheck';
import { VoiceUpdate } from '../ui/VoiceUpdate';
import { InstallHint } from '../ui/InstallHint';
import { usePackState } from '../ui/usePackState';
import './start.css';

const TITLE = L.title;
/** 글자 자석을 누르면 그 글자를 읽어 준다(놀이 시작 전이라 여기서 소리를 깨운다) */
const sayChar = (ch: string) => { unlockAudio(); void Voice.say(ch); };
const COLORS = ['#FF8A7A', '#4FD1AE', '#FFB938', '#74C0FC', '#B9A2FF', '#FF9FCB'];

export function StartScreen({ onStart, onOpenParent }: { onStart: () => void; onOpenParent: () => void }) {
  let i = 0;
  const packs = usePackState();
  return (
    <section className="screen start painted">
      <header className="start-bar"><ParentGate onOpen={onOpenParent} /></header>
      <div className="start-in">
        <div className="start-pets">
          <Dog mood="wave" talkWithVoice={false} className="start-dog" />
          <Cat mood="wave" className="start-dog start-cat" />
        </div>
        <h1 className="title" aria-label={TITLE}>
          {Array.from(TITLE).map((ch, k) => ch === ' '
            ? <span key={k} className="gap" />
            : <span key={k} className="mag" role="button" onPointerDown={() => sayChar(ch)} style={{ '--c': COLORS[i % 6], '--r': `${i++ % 2 ? 3 : -3}deg` } as React.CSSProperties}>{ch}</span>)}
        </h1>
        <button type="button" className="toy start-btn" onClick={onStart}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 8 L33 20 L13 32 Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /></svg>
          놀이 시작
        </button>
        <p className="start-note">소리를 켜 주세요 · 글자를 누르면 읽어 줘요</p>
        {/* 가운데에는 처음 받을 때(진행 막대)·실패만 크게. 다 받은 뒤 상태는 오른쪽 아래 녹음 단추에서 */}
        {packs.status !== 'ready' && <VoicePackStatus />}
      </div>
      <InstallHint />
      <div className="start-corner"><VoiceUpdate /><UpdateCheck /></div>
    </section>
  );
}
