// 보호자 확인: 작은 톱니 버튼을 2초 동안 누르고 있어야 열린다(아이가 우연히 열기 어렵게).
// 정식 버전의 확인 방식은 미정 사항(두 손가락 길게 누르기 등)으로 결정한다.
import { useRef, useState } from 'react';
import './parent.css';

const HOLD_MS = 2000;

export function ParentGate({ onOpen }: { onOpen: () => void }) {
  const [holding, setHolding] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    setHolding(true);
    t.current = setTimeout(() => { setHolding(false); onOpen(); }, HOLD_MS);
  };
  const cancel = () => { clearTimeout(t.current); setHolding(false); };
  return (
    <button type="button" className={`gate${holding ? ' holding' : ''}`} aria-label="보호자 설정 (2초 동안 누르기)"
      onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} onContextMenu={e => e.preventDefault()}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle className="ring" cx="22" cy="22" r="19" />
        <path d="M22 13.5 l2 .3 .7 2.4 2 .9 2.2-1.2 1.6 1.4 -1.1 2.3 .8 2 2.4.8 .2 2.1 -2.3.9 -.6 2.1 1.3 2.1 -1.5 1.5 -2.2-1.2 -2 .9 -.7 2.4 -2.1.2 -.9-2.3 -2.1-.7 -2.1 1.3 -1.5-1.6 1.2-2.1 -.9-2 -2.4-.8 -.1-2.1 2.3-.9 .7-2.1 -1.3-2.1 1.6-1.5 2.1 1.2 2-.9 .8-2.4 z" fill="currentColor" />
        <circle cx="22" cy="22" r="3.6" fill="#FFF5E1" />
      </svg>
    </button>
  );
}
