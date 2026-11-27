import { useEffect, useState } from 'react';
import { StartScreen } from './screens/StartScreen';
import { HomeScreen, type Room } from './screens/HomeScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { MatchScreen } from './screens/MatchScreen';
import { ParentPanel } from './parent/ParentPanel';
import { Voice } from './audio/voice';
import { Sfx, setSfxEnabled } from './audio/sfx';
import { unlockAudio } from './audio/context';
import { L } from './audio/lines';
import { load, save, defaultData, type SaveData, type Settings, type GameId } from './storage/store';
import { updateAdaptive, type RoundResult, type AdaptiveOpts } from './engines/adaptive';
import { STEPS, puzzleSmoothTime } from './engines/puzzle/difficulty';
import { MATCH_STEPS, matchSmoothTime } from './engines/match/difficulty';
import { WORDS, wordInfo } from './content/words';

const sylOf = (id: string) => { const w = WORDS.find(x => x.id === id); return w ? wordInfo(w).count : 2; };
export const GAME_OPTS: Record<GameId, AdaptiveOpts> = {
  puzzle: { maxStep: STEPS.length - 1, smoothTime: puzzleSmoothTime },
  match: { maxStep: MATCH_STEPS.length - 1, smoothTime: matchSmoothTime },
};

type ScreenId = 'start' | 'home' | Room;

export default function App() {
  const [data, setData] = useState<SaveData>(() => load(sylOf));
  const [screen, setScreen] = useState<ScreenId>('start');
  const [parent, setParent] = useState(false);

  useEffect(() => { Voice.init(); }, []);
  useEffect(() => {
    const s = data.settings;
    Voice.enabled = s.voice; Voice.rate = s.voiceRate; Voice.useFiles = s.useAudioFiles;
    setSfxEnabled(s.sfx);
    save(data);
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
  const goHome = () => { setScreen('home'); setTimeout(() => void Voice.say(L.homeBack), 250); };
  const game = { fastHints: data.settings.fastHints, paused: parent, onResult, onHome: goHome };

  return (
    <>
      {screen === 'start' && <StartScreen onStart={() => {
        unlockAudio(); Sfx.woof(); setScreen('home');
        void Voice.seq([L.greet, L.homeAsk], 250);
      }} />}
      {screen === 'home' && <HomeScreen onEnter={r => setScreen(r)} onOpenParent={() => { Voice.stop(); setParent(true); }} />}
      {screen === 'puzzle' && <PuzzleScreen step={stepOf('puzzle')} {...game} />}
      {screen === 'match' && <MatchScreen step={stepOf('match')} {...game} />}
      {parent && <ParentPanel data={data} onSettings={onSettings}
        onReset={() => setData(d => ({ ...defaultData(), settings: d.settings }))} onClose={() => setParent(false)} />}
    </>
  );
}
