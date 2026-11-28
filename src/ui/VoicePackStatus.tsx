// 녹음 음성 받기 상태(5.1차). 시작 화면과 보호자 화면에서 보여 준다.
// 받는 중에는 진행 막대, 다 받으면 "준비 완료"(누르면 녹음으로 인사), 실패하면 "다시 받기".
import { Voice } from '../audio/voice';
import { usePackState } from './usePackState';
import { unlockAudio } from '../audio/context';
import { L } from '../audio/lines';
import './voicepack.css';

const mb = (b: number) => (b / 1024 / 1024).toFixed(1);

export function VoicePackStatus({ compact = false }: { compact?: boolean }) {
  const s = usePackState();
  if (s.status === 'none') return null;
  const pct = s.total ? Math.floor((s.loaded / s.total) * 100) : 0;
  const hear = () => { unlockAudio(); void Voice.say(L.test[3]); };
  return (
    <div className={`vpack ${s.status}${compact ? ' compact' : ''}`} role="status" aria-live="polite">
      {(s.status === 'checking') && <span className="vp-text">녹음 음성 확인 중…</span>}
      {(s.status === 'missing' || s.status === 'downloading') && <>
        <span className="vp-text">녹음 음성 받는 중 <b>{pct}%</b> <small>{mb(s.loaded)} / {mb(s.total)}MB</small></span>
        <span className="vp-bar"><i style={{ width: `${pct}%` }} /></span>
        <small className="vp-note">다 받으면 인터넷 없이도 소리가 바로 나와요. 받는 동안 놀아도 괜찮아요.</small>
      </>}
      {s.status === 'ready' && (
        <button type="button" className="vp-ready" onClick={hear} aria-label="녹음 음성 듣기">
          <span className="vp-check" aria-hidden="true">✓</span>
          <span className="vp-text">녹음 음성 {s.clips.toLocaleString('ko-KR')}개 준비 완료</span>
          <small>{mb(s.total)}MB · 눌러서 들어 보기</small>
        </button>
      )}
      {s.status === 'error' && <>
        <span className="vp-text">녹음 음성을 다 받지 못했어요 <small>{pct}%</small></span>
        <button type="button" className="vp-retry" onClick={() => void Voice.downloadPacks()}>다시 받기</button>
        <small className="vp-note">인터넷 연결을 확인해 주세요. 그동안 빠진 소리는 iPad 음성으로 읽어 줘요.</small>
      </>}
    </div>
  );
}
