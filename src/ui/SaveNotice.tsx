// 보호자 화면 맨 위: 저장하지 못한 것이 있을 때만 보인다(6차). 아이 화면에는 보호자 버튼의 작은 표시뿐이다.
import { useSyncExternalStore } from 'react';
import { clearSaveNotices, onSaveNotices, saveNotices, type SaveNotice as Notice } from '../storage/health';

export const useSaveNotices = () => useSyncExternalStore(onSaveNotices, saveNotices);

const when = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const textOf = (n: Notice) => n.kind === 'art'
  ? `색칠 작품 '${n.what ?? ''}'을(를) 저장하지 못했어요. 이 작품은 그림 액자에 없어요.`
  : n.kept ? '놀이 기록을 평소 자리에 저장하지 못해 임시로 맡아 두었어요. 앱을 완전히 닫았다가 다시 열면 합쳐져요.'
    : '놀이 기록을 저장하지 못했어요. 이때 논 기록은 남지 않았을 수 있어요.';

export function SaveNotice() {
  const list = useSaveNotices();
  if (!list.length) return null;
  return (
    <section className="p-alert" role="alert">
      <h3>저장하지 못한 것이 있어요</h3>
      <ul className="p-list">{list.map(n => <li key={`${n.kind}${n.at}`}>{when(n.at)} · {textOf(n)}</li>)}</ul>
      {list.some(n => n.full) && <p className="p-note">iPad 저장 공간이 부족해요. 설정 → 일반 → iPad 저장 공간에서 자리를 비워 주세요.</p>}
      <p className="p-note">'작품·백업'에서 백업 파일을 하나 만들어 두면 안전해요.</p>
      <button type="button" className="p-btn" onClick={clearSaveNotices}>확인했어요</button>
    </section>
  );
}
