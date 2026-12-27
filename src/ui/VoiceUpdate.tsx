// 시작 화면 오른쪽 아래(앱 업데이트 단추 위): 녹음 음성 상태와 '다시 받기'(2026-12, 보호자 화면에서 옮김).
// 녹음 버전은 앱 버전과 함께 바뀌므로(pack.json은 앱 파일), '최신'은 앱이 최신이고 녹음을 다 받아 둔 상태다.
// 다시 받기는 크게(약 120MB) 받으므로 한 번 더 눌러야 시작한다(5초 안에).
import { useEffect, useRef, useState } from 'react';
import { Voice } from '../audio/voice';
import { usePackState } from './usePackState';
import { onPwa, type PwaState } from '../pwa';
import { Sfx } from '../audio/sfx';

const mb = (b: number) => (b / 1024 / 1024).toFixed(0);

export function VoiceUpdate() {
  const s = usePackState();
  const [pwa, setPwa] = useState<PwaState>('unsupported');
  const [ask, setAsk] = useState(false);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => onPwa(setPwa), []);
  useEffect(() => () => window.clearTimeout(t.current), []);
  if (s.status === 'none') return null;

  const pct = s.total ? Math.floor((s.loaded / s.total) * 100) : 0;
  let view: string, title: string, sub: string;
  if (s.status === 'checking') { view = 'checking'; title = '녹음 음성 확인 중…'; sub = ''; }
  else if (s.status === 'missing' || s.status === 'downloading') { view = 'getting'; title = `녹음 받는 중 ${pct}%`; sub = `${mb(s.loaded)} / ${mb(s.total)}MB · 받는 동안 놀아도 돼요`; }
  else if (s.status === 'error') { view = 'offline'; title = '녹음을 다 받지 못했어요'; sub = `${pct}% · 눌러서 다시 받기`; }
  else if (ask) { view = 'ready'; title = '녹음을 다시 받을까요?'; sub = `한 번 더 누르면 ${mb(s.total)}MB를 새로 받아요`; }
  else if (pwa === 'update' || pwa === 'installing') { view = 'getting'; title = '새 녹음은 앱과 함께 와요'; sub = `지금 ${s.clips.toLocaleString('ko-KR')}개 · 아래에서 앱을 바꾸면 이어서 받아요`; }
  else if (s.refreshFailed) { view = 'offline'; title = '새로 받지 못했어요'; sub = '있던 녹음은 그대로예요 · 눌러서 다시'; }
  else { view = 'latest'; title = '녹음 음성 최신이에요'; sub = `${s.clips.toLocaleString('ko-KR')}개 · ${mb(s.total)}MB · 눌러서 다시 받기`; }

  const onTap = () => {
    Sfx.pop();
    if (s.status === 'error') { void Voice.downloadPacks(); return; }
    if (s.status !== 'ready') return;
    if (!ask) { setAsk(true); window.clearTimeout(t.current); t.current = window.setTimeout(() => setAsk(false), 5000); return; }
    setAsk(false); window.clearTimeout(t.current);
    void Voice.downloadPacks(true);
  };
  return (
    <button type="button" className={`upd upd-${view}`} onClick={onTap} aria-live="polite" aria-label={`${title} · ${sub}`}>
      <span className="upd-dot" aria-hidden="true" />
      <span className="upd-txt"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {(s.status === 'missing' || s.status === 'downloading') && <span className="upd-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>}
    </button>
  );
}
