// 보호자: 앱 정보(5차) — 오프라인 준비 상태, 업데이트 적용, 홈 화면 앱 안내.
import { useEffect, useState } from 'react';
import { onPwa, offlineStatus, applyUpdate, buildTime, type PwaState } from '../pwa';
import { VoicePackStatus } from '../ui/VoicePackStatus';
import { usePackState } from '../ui/usePackState';
import { Voice } from '../audio/voice';

const STATE: Record<PwaState, string> = {
  unsupported: '이 환경에서는 오프라인 저장을 쓸 수 없어요(미리보기 화면 등). 홈 화면 앱으로 열면 동작합니다.',
  installing: '앱 파일을 기기에 저장하는 중이에요. 인터넷을 켠 채로 잠시 기다려 주세요.',
  ready: '앱 파일 오프라인 준비 완료(녹음 음성은 아래에서 따로 확인).',
  update: '새 버전을 받아 두었어요. 놀이 중에는 바꾸지 않고, 다음에 앱을 열 때(시작 화면) 적용돼요.',
  error: '오프라인 저장에 실패했어요. 인터넷 연결을 확인한 뒤 앱을 다시 열어 주세요.',
};

export function AppSection() {
  const [st, setSt] = useState<PwaState>('unsupported');
  const [prog, setProg] = useState<{ version: string; total: number; cached: number } | null>(null);
  useEffect(() => onPwa(setSt), []);
  useEffect(() => {
    let alive = true;
    const tick = () => offlineStatus().then(p => { if (alive) setProg(p); });
    tick();
    const t = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(t); };
  }, [st]);
  const built = buildTime() ? new Date(buildTime()).toLocaleString('ko-KR', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <section>
      <h3>앱 정보·오프라인</h3>
      <p className="p-note">{STATE[st]}</p>
      {prog && <p className="p-note">저장한 파일 <b>{prog.cached} / {prog.total}</b> · 버전 {prog.version}{built ? ` · 만든 때 ${built}` : ''}</p>}
      <h4>녹음 음성</h4>
      <VoicePackStatus compact />
      <VoiceRedownload />
      {st === 'update' && <div className="p-row"><button type="button" className="p-btn primary" onClick={applyUpdate}>지금 새 버전 적용</button><span className="p-note">화면이 새로 고쳐져요. 놀이 기록과 작품은 그대로예요.</span></div>}
      <h4>홈 화면 앱으로 쓰기(권장)</h4>
      <ol className="p-list">
        <li>iPad 사파리에서 이 앱 주소를 열고, 위쪽 <b>공유</b> 단추 → <b>홈 화면에 추가</b>.</li>
        <li>그 뒤로는 홈 화면의 강아지 아이콘으로 열어 주세요. 처음 한 번 인터넷이 연결된 상태로 열면 시작 화면에서 녹음 음성을 받아요(약 26MB, 진행 막대가 보여요). '준비 완료'가 보이면 인터넷 없이도 돼요.</li>
        <li>홈 화면 앱은 사파리와 저장 공간이 따로예요. <b>아이콘을 지우면 기록과 작품도 함께 지워지니</b>, 지우기 전에 '작품·백업'에서 백업 파일을 만들어 두세요.</li>
      </ol>
    </section>
  );
}

/** 녹음을 처음부터 다시 받기(소리가 이상할 때) */
function VoiceRedownload() {
  const s = usePackState();
  const [ask, setAsk] = useState(false);
  if (s.status === 'none' || s.status === 'downloading') return null;
  return ask
    ? <div className="p-row"><span>저장한 녹음을 지우고 다시 받을까요?(약 {(s.total / 1024 / 1024).toFixed(0)}MB)</span>
        <button type="button" className="p-btn primary" onClick={() => { setAsk(false); void Voice.downloadPacks(true); }}>다시 받기</button>
        <button type="button" className="p-btn" onClick={() => setAsk(false)}>취소</button></div>
    : <div className="p-row"><button type="button" className="p-btn" onClick={() => setAsk(true)}>녹음 다시 받기</button><span className="p-note">소리가 끊기거나 이상할 때. 놀이 기록과 작품은 그대로예요.</span></div>;
}
