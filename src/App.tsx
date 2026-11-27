import { useEffect, useState } from 'react';
import { StartScreen } from './screens/StartScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { ParentPanel } from './parent/ParentPanel';
import { Voice } from './audio/voice';
import { Sfx, setSfxEnabled } from './audio/sfx';
import { unlockAudio } from './audio/context';
import { load, save, defaultData, type SaveData, type Settings } from './storage/store';
import { updateAdaptive, type RoundResult } from './engines/puzzle/adaptive';
import { WORDS, wordInfo } from './content/words';

const sylOf = (id: string) => { const w = WORDS.find(x => x.id === id); return w ? wordInfo(w).count : 2; };

export default function App() {
  const [data, setData] = useState<SaveData>(load);
  const [started, setStarted] = useState(false);
  const [parent, setParent] = useState(false);

  useEffect(() => { Voice.init(); }, []);
  useEffect(() => {
    const s = data.settings;
    Voice.enabled = s.voice; Voice.rate = s.voiceRate; Voice.useFiles = s.useAudioFiles;
    setSfxEnabled(s.sfx);
    save(data);
  }, [data]);

  const step = data.settings.difficulty === 'auto' ? data.puzzle.step : data.settings.difficulty;

  const onResult = (r: RoundResult) => setData(d => {
    if (d.settings.difficulty === 'auto') return { ...d, puzzle: updateAdaptive(d.puzzle, r, sylOf) };
    return { ...d, puzzle: { ...d.puzzle, history: [...d.puzzle.history, r].slice(-200) } };
  });
  const onSettings = (s: Partial<Settings>) => setData(d => ({ ...d, settings: { ...d.settings, ...s } }));

  if (!started) {
    return <StartScreen onStart={() => { unlockAudio(); Sfx.woof(); setStarted(true); }} />;
  }
  return (
    <>
      <PuzzleScreen step={step} fastHints={data.settings.fastHints} greet paused={parent}
        onResult={onResult} onOpenParent={() => { Voice.stop(); setParent(true); }} />
      {parent && <ParentPanel data={data} onSettings={onSettings}
        onReset={() => setData(d => ({ ...defaultData(), settings: d.settings }))} onClose={() => setParent(false)} />}
    </>
  );
}
