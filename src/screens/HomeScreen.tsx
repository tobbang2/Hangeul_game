// 홈: 놀이 집. 방을 누르면 방 이름을 말하고 들어간다. 보호자 설정은 여기에서만 들어간다.
import { Dog } from '../character/Dog';
import { useDogMood } from '../character/useDogMood';
import { ParentGate } from '../parent/ParentGate';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import './home.css';

export type Room = 'puzzle' | 'match' | 'color' | 'gallery';
const ROOM_LINE: Record<Room, string> = { puzzle: L.roomPuzzle, match: L.roomMatch, color: L.roomColor, gallery: L.roomGallery };

const PuzzleIcon = () => (
  <svg viewBox="0 0 120 90" aria-hidden="true">
    <g stroke="#3B2A4F" strokeWidth="4" strokeLinejoin="round">
      <rect x="10" y="22" width="46" height="46" rx="11" fill="#FFD9E6" transform="rotate(-6 33 45)" />
      <rect x="62" y="18" width="46" height="46" rx="11" fill="#FFEFB8" transform="rotate(5 85 41)" />
    </g>
    <text x="33" y="57" textAnchor="middle" fontSize="30" fill="#3B2A4F" transform="rotate(-6 33 45)">가</text>
    <text x="85" y="53" textAnchor="middle" fontSize="30" fill="#3B2A4F" transform="rotate(5 85 41)">나</text>
    <circle cx="33" cy="17" r="6" fill="#FF8A7A" stroke="#3B2A4F" strokeWidth="3.5" />
    <circle cx="86" cy="13" r="6" fill="#4FD1AE" stroke="#3B2A4F" strokeWidth="3.5" />
  </svg>
);
const MatchIcon = () => (
  <svg viewBox="0 0 120 90" aria-hidden="true">
    <path d="M42 46 C 58 30 64 62 80 46" fill="none" stroke="#3B2A4F" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 9" />
    <g stroke="#3B2A4F" strokeWidth="4" strokeLinejoin="round">
      <rect x="6" y="20" width="40" height="52" rx="10" fill="#fff" />
      <rect x="76" y="20" width="40" height="52" rx="10" fill="#D6EBFF" />
      <circle cx="26" cy="46" r="11" fill="#FF6B6B" />
    </g>
    <path d="M26 35 C 26 30 28 27 31 25" fill="none" stroke="#3B2A4F" strokeWidth="3.5" strokeLinecap="round" />
    <text x="96" y="56" textAnchor="middle" fontSize="26" fill="#3B2A4F">글</text>
    <circle cx="46" cy="46" r="5" fill="#FF9FCB" stroke="#3B2A4F" strokeWidth="3" />
    <circle cx="76" cy="46" r="5" fill="#FF9FCB" stroke="#3B2A4F" strokeWidth="3" />
  </svg>
);
const ColorIcon = () => (
  <svg viewBox="0 0 120 90" aria-hidden="true">
    <g stroke="#3B2A4F" strokeWidth="4" strokeLinejoin="round" transform="rotate(-30 60 45)">
      <rect x="22" y="34" width="62" height="22" rx="6" fill="#74C0FC" />
      <path d="M84 34 L 104 45 L 84 56 Z" fill="#FFE3C2" />
      <path d="M97 41 L 104 45 L 97 49 Z" fill="#74C0FC" />
      <rect x="22" y="34" width="14" height="22" rx="4" fill="#4A98E0" />
    </g>
    <path d="M14 76 C 30 64 44 82 60 70 S 90 66 104 74" fill="none" stroke="#74C0FC" strokeWidth="7" strokeLinecap="round" />
  </svg>
);
const FrameIcon = () => (
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <rect x="6" y="10" width="48" height="42" rx="7" fill="#FFB938" stroke="#3B2A4F" strokeWidth="4" />
    <rect x="13" y="17" width="34" height="28" rx="3" fill="#fff" stroke="#3B2A4F" strokeWidth="3" />
    <path d="M16 41 L26 29 L33 36 L38 31 L44 41 Z" fill="#4FD1AE" />
    <circle cx="37" cy="24" r="4" fill="#FF8A7A" />
    <circle cx="30" cy="8" r="4.5" fill="#fff" stroke="#3B2A4F" strokeWidth="3" />
  </svg>
);

export function HomeScreen({ onEnter, onOpenParent }: { onEnter: (r: Room) => void; onOpenParent: () => void }) {
  const { mood, flash } = useDogMood('wave');
  const enter = (r: Room) => {
    Sfx.pop();
    void Voice.say(ROOM_LINE[r]);
    onEnter(r);
  };
  return (
    <section className="screen home">
      <header className="bar"><ParentGate onOpen={onOpenParent} /></header>
      <div className="house-wrap">
        <div className="house">
          <div className="roof"><div className="sign">연아의 한글 놀이집</div></div>
          <div className="trim" />
          <div className="rooms">
            <button type="button" className="room r-puzzle" onClick={() => enter('puzzle')} aria-label="글자 자석 놀이">
              <span className="room-ic"><PuzzleIcon /></span><span className="room-name">자석 퍼즐</span>
            </button>
            <button type="button" className="room r-match" onClick={() => enter('match')} aria-label="짝 맞추기 놀이">
              <span className="room-ic"><MatchIcon /></span><span className="room-name">짝 맞추기</span>
            </button>
            <button type="button" className="room r-color" onClick={() => enter('color')} aria-label="색칠 놀이">
              <span className="room-ic"><ColorIcon /></span><span className="room-name">색칠하기</span>
            </button>
          </div>
        </div>
        <button type="button" className="toy gallery-btn" aria-label="그림 액자" onClick={() => enter('gallery')}>
          <FrameIcon /><span>그림 액자</span>
        </button>
        <Dog mood={mood} className="home-dog" label="강아지 친구"
          onTap={() => { Sfx.woof(); flash('happy', 1600); void Voice.say(L.dogHello[Math.floor(Math.random() * L.dogHello.length)]); }} />
      </div>
    </section>
  );
}
