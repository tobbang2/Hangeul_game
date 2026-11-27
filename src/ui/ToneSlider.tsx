// 연하게(위) ↔ 진하게(아래) 세로 슬라이더. 아이 손가락에 맞게 손잡이를 크게, 길 어디를 눌러도 그 자리로 간다.
import { useRef } from 'react';

interface Props { value: number; colors: { top: string; mid: string; bottom: string; thumb: string }; onChange: (t: number) => void; onRelease: (t: number) => void }

export function ToneSlider({ value, colors, onChange, onRelease }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const at = (y: number) => {
    const r = ref.current!.getBoundingClientRect(), pad = 22;
    return Math.max(0, Math.min(1, (y - r.top - pad) / (r.height - pad * 2)));
  };
  return (
    <div className="tone" ref={ref} role="slider" aria-label="연하게 진하게" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}
      style={{ '--tt': colors.top, '--tm': colors.mid, '--tb': colors.bottom, '--th': colors.thumb, '--tv': value } as React.CSSProperties}
      onPointerDown={e => {
        if (active.current !== null) return;
        e.preventDefault(); active.current = e.pointerId;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
        onChange(at(e.clientY));
      }}
      onPointerMove={e => { if (active.current === e.pointerId) onChange(at(e.clientY)); }}
      onPointerUp={e => { if (active.current === e.pointerId) { active.current = null; onRelease(at(e.clientY)); } }}
      onPointerCancel={() => { active.current = null; }}
      onKeyDown={e => {
        if (e.key === 'ArrowUp') { const v = Math.max(0, value - 0.1); onChange(v); onRelease(v); }
        if (e.key === 'ArrowDown') { const v = Math.min(1, value + 0.1); onChange(v); onRelease(v); }
      }}
      tabIndex={0}>
      <span className="tone-end light" aria-hidden="true" />
      <span className="tone-track" aria-hidden="true" />
      <span className="tone-thumb" aria-hidden="true" />
      <span className="tone-end dark" aria-hidden="true" />
    </div>
  );
}
