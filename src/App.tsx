import { useEffect, useRef, useState } from 'react';
import { StartScreen } from './screens/StartScreen';
import { HomeScreen, type Room } from './screens/HomeScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { MatchScreen } from './screens/MatchScreen';
import { ColoringScreen } from './screens/ColoringScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { ParentPanel } from './parent/ParentPanel';
import { Voice } from './audio/voice';
import { Sfx, setSfxEnabled } from './audio/sfx';
import { unlockAudio } from './audio/context';
import { L } from './audio/lines';
import { load, save, flush, defaultData, type SaveData, type Settings, type GameId } from './storage/store';
import { persist } from './storage/idb';
import type { ArtworkRec } from './storage/artworks';
import { updateAdaptive, type RoundResult, type AdaptiveOpts } from './engines/adaptive';
import { STEPS, puzzleSmoothTime } from './engines/puzzle/difficulty';
import { MATCH_STEPS, matchSmoothTime } from './engines/match/difficulty';
import { WORDS, wordInfo } from './content/words';

const sylOf = (id: string) => { const w = WORDS.find(x => x.id === id); return w ? wordInfo(w).count : 2; };
const GAME_OPTS: Record<GameId, AdaptiveOpts> = {
  puzzle: { maxStep: STEPS.length - 1, smoothTime: puzzleSmoothTime },
  match: { maxStep: MATCH_STEPS.length - 1, smoothTime: matchSmoothTime },
};

type ScreenId = 'start' | 'home' | Room;

export default function App() {
  const [data, setData] = useState<SaveData>(defaultData);
  const loaded = useRef(false);
  const [screen, setScreen] = useState<ScreenId>('start');
  const [parent, setParent] = useState(false);
  const [resume, setResume] = useState<ArtworkRec | null>(null);

  useEffect(() => {
    Voice.init();
    load(sylOf).then(d => { loaded.current = true; setData(d); });
    const bye = () => { void flush(); };
    document.addEventListener('visibilitychange', bye);
    window.addEventListener('pagehide', bye);
    return () => { document.removeEventListener('visibilitychange', bye); window.removeEventListener('pagehide', bye); };
  }, []);
  useEffect(() => {
    const s = data.settings;
    Voice.enabled = s.voice; Voice.rate = s.voiceRate; Voice.useFiles = s.useAudioFiles;
    setSfxEnabled(s.sfx);
    if (loaded.current) save(data);   // 불러오기 전 기본값으로 덮어쓰지 않게
  }, [data]);

  const stepOf = (g: GameId) => { const m = data.settings.difficulty[g]; return m === 'auto' ? data.games[g].step : m; };
  const onResult = (r: RoundResult) => setData(d => {
    const g = r.game, st = d.games[g];
    const next = d.settings.difficulty[g] === 'auto'
      ? updateAdaptive(st, r, GAME_OPTS[g])
      : { ...st, history: [...st.history, r].slice(-300) };
    return { ...d, games: { ...d.games, [g]: next } };
  });
  const onSettings = (s: Partial<Settings>) => setData(d => ({ ...d, settings: { ...d.settings, ...s } }));
  const goHome = () => { setResume(null); setScreen('home'); setTimeout(() => void Voice.say(L.homeBack), 250); };
  const game = { fastHints: data.settings.fastHints, paused: parent, onResult, onHome: goHome };

  return (
    <>
      {screen === 'start' && <StartScreen onStart={() => {
        unlockAudio(); Sfx.woof(); void persist(); setScreen('home');
        void Voice.seq([L.greet, L.homeAsk], 250);
      }} />}
      {screen === 'home' && <HomeScreen onEnter={r => setScreen(r)} onOpenParent={() => { Voice.stop(); setParent(true); }} />}
      {screen === 'puzzle' && <PuzzleScreen step={stepOf('puzzle')} {...game} />}
      {screen === 'match' && <MatchScreen step={stepOf('match')} {...game} />}
      {screen === 'color' && <ColoringScreen key={resume?.id ?? 'new'} resume={resume} onHome={goHome} />}
      {screen === 'gallery' && <GalleryScreen onHome={goHome} onColor={() => setScreen('color')}
        onResume={a => { setResume(a); setScreen('color'); }} />}
      {parent && <ParentPanel data={data} sylOf={sylOf} onSettings={onSettings} onImported={d => setData(d)}
        onReset={() => setData(d => ({ ...defaultData(), settings: d.settings }))} onClose={() => setParent(false)} />}
    </>
  );
}
