// Safari 탭으로 열었을 때 보호자에게: 홈 화면에 추가해야 기록·녹음이 지워지지 않는다(2026-12).
// iPad Safari는 한동안 열지 않은 '사이트'의 저장 데이터를 지울 수 있지만, 홈 화면 앱은 그렇지 않다.
// 홈 화면 앱(standalone)이면 보이지 않는다. '닫기'를 누르면 이번에 연 동안만 숨긴다.
import { useState } from 'react';

const isStandalone = () => {
  try {
    return (navigator as Navigator & { standalone?: boolean }).standalone === true
      || window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: fullscreen)').matches;
  } catch { return false; }
};
const KEY = 'hangul-install-hint-closed';

export function InstallHint() {
  const [closed, setClosed] = useState(() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } });
  if (closed || isStandalone()) return null;
  return (
    <div className="install-hint" role="note">
      <span className="ih-icon" aria-hidden="true">📲</span>
      <span className="ih-text">
        <b>홈 화면에 추가해 주세요</b>
        <small>Safari 공유 단추(□↑) → '홈 화면에 추가' → 아이콘으로 열기. 이렇게 열어야 놀이 기록·작품·녹음이 지워지지 않아요.</small>
      </span>
      <button type="button" className="ih-close" aria-label="안내 닫기" onClick={() => { try { sessionStorage.setItem(KEY, '1'); } catch { /* 무시 */ } setClosed(true); }}>닫기</button>
    </div>
  );
}
