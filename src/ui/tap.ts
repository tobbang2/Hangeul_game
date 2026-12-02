// 누르는 순간 소리 내기(2026-11 iPad: 손을 뗄 때 나는 click 소리는 아이에게 '느리게' 느껴진다).
// 손가락이 닿는 pointerdown에서 바로 실행하고, 이어서 오는 click은 무시한다(키보드·접근성 click은 그대로).
import type React from 'react';

const downAt = new WeakMap<EventTarget, number>();

export function tapProps(fn: () => void): { onPointerDown: (e: React.PointerEvent) => void; onClick: (e: React.MouseEvent) => void } {
  return {
    onPointerDown: e => {
      if (e.button > 0 || !e.isPrimary) return;
      downAt.set(e.currentTarget, performance.now());
      fn();
    },
    onClick: e => {
      const t = downAt.get(e.currentTarget);
      if (t != null && performance.now() - t < 1500) { downAt.delete(e.currentTarget); return; }
      fn();
    },
  };
}

/**
 * 손을 뗄 때 실행하되, 누르는 동안 손가락이 조금 움직여도 버튼 위에서 떼면 받는다(2026-12 홈 버튼 '반응이 늦음').
 * iOS의 click은 손가락이 10px쯤만 미끄러져도, 꾹 누르고 있어도 사라져서 '안 눌린' 것처럼 된다.
 * 집으로·넘기기처럼 실수로 눌리면 안 되는 버튼용(누르는 순간이 아니라 뗄 때).
 */
export function releaseProps(fn: () => void): { onPointerDown: (e: React.PointerEvent) => void; onPointerUp: (e: React.PointerEvent) => void; onPointerCancel: (e: React.PointerEvent) => void; onClick: (e: React.MouseEvent) => void } {
  return {
    onPointerDown: e => {
      if (e.button > 0 || !e.isPrimary) return;
      downAt.set(e.currentTarget, performance.now());
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    },
    onPointerUp: e => {
      const t = downAt.get(e.currentTarget);
      if (t == null) return;
      const r = e.currentTarget.getBoundingClientRect(), pad = 24;   // 버튼 둘레 24px까지는 버튼 위로 본다
      const inside = e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
      downAt.set(e.currentTarget, -performance.now());   // 이 누름은 여기서 끝: 뒤따르는 click은 무시(바깥에서 뗀 경우도)
      if (inside) fn();
    },
    onPointerCancel: e => { downAt.delete(e.currentTarget); },
    onClick: e => {
      const t = downAt.get(e.currentTarget);
      if (t != null && t < 0 && performance.now() + t < 1500) { downAt.delete(e.currentTarget); return; }   // 방금 pointerup에서 처리함(또는 바깥에서 떼어 취소)
      if (t != null && t > 0) return;   // 누르는 중(아직 떼지 않음)
      fn();   // 키보드·접근성 click
    },
  };
}
