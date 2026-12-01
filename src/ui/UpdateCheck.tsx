// 시작 화면 오른쪽 아래: 지금 버전이 최신인지 보여 주고, 눌러서 바로 확인·적용(2026-12, 보호자 설정에서 옮김).
// 시작 화면은 놀이 전이라 새 버전을 찾으면 받는 대로 적용되고 화면이 새로 고쳐진다(기록·작품은 그대로).
import { useEffect, useState } from 'react';
import { onPwa, checkUpdate, applyUpdate, buildTime, justUpdated, type PwaState } from '../pwa';
import { Sfx } from '../audio/sfx';

type View = 'checking' | 'latest' | 'getting' | 'ready' | 'offline' | 'fresh';

const fmt = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function UpdateCheck() {
  const [pwa, setPwa] = useState<PwaState>('unsupported');
  const [view, setView] = useState<View>(() => (justUpdated() ? 'fresh' : 'checking'));
  useEffect(() => onPwa(setPwa), []);

  const run = async () => {
    setView('checking');
    const [r] = await Promise.all([checkUpdate(), new Promise(res => setTimeout(res, 600))]);   // 너무 빨리 끝나 깜빡이지 않게
    setView(r === 'found' ? 'getting' : r === 'offline' ? 'offline' : 'latest');
  };
  // 시작 화면이 열리면 한 번 조용히 확인(방금 업데이트됐으면 잠깐 알려 준 뒤)
  useEffect(() => {
    const t = setTimeout(() => void run(), view === 'fresh' ? 4000 : 800);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 서비스 워커 상태가 바뀌면 따라간다
  useEffect(() => {
    if (pwa === 'installing') setView(v => (v === 'fresh' ? v : 'getting'));
    if (pwa === 'update') setView('ready');
  }, [pwa]);

  if (pwa === 'unsupported' || pwa === 'error') return null;   // 미리보기 등 서비스 워커가 없는 곳
  const built = fmt(buildTime());
  const text: Record<View, string> = {
    checking: '새 버전 확인 중…',
    latest: '최신 버전이에요',
    getting: '새 버전을 받는 중…',
    ready: '새 버전으로 바꾸기',
    offline: '인터넷이 없어 확인하지 못했어요',
    fresh: '새 버전으로 바뀌었어요!',
  };
  const onTap = () => {
    Sfx.pop();
    if (view === 'ready') applyUpdate();
    else if (view !== 'checking' && view !== 'getting') void run();
  };
  return (
    <button type="button" className={`upd upd-${view}`} onClick={onTap} aria-live="polite"
      aria-label={`${text[view]}${view === 'latest' || view === 'offline' ? ' · 눌러서 다시 확인' : ''}`}>
      <span className="upd-dot" aria-hidden="true" />
      <span className="upd-txt">
        <b>{text[view]}</b>
        <small>{view === 'latest' || view === 'offline' ? `눌러서 다시 확인 · ${built}` : view === 'ready' ? '눌러 주세요 · 기록은 그대로예요' : built}</small>
      </span>
    </button>
  );
}
