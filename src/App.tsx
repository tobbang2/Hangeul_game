import { useCallback, useEffect, useRef, useState } from 'react';
import { StartScreen } from './screens/StartScreen';
import { HomeScreen, type Room } from './screens/HomeScreen';
import { PuzzleScreen } from './screens/PuzzleScreen';
import { MatchScreen } from './screens/MatchScreen';
import { SentenceScreen } from './screens/SentenceScreen';
import { ChainScreen } from './screens/ChainScreen';
import { PuzzleChooser } from './screens/PuzzleChooser';
import { ColoringScreen } from './screens/ColoringScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { ParentPanel } from './parent/ParentPanel';
import { Captions } from './ui/Captions';
import { Voice } from './audio/voice';
import { Sfx, setSfxEnabled } from './audio/sfx';
import { unlockAudio } from './audio/context';
import { L } from './audio/lines';
import { load, save, flush, defaultData, recordRound, GAME_OPTS, addUsage, starsToday, type SaveData, type Settings } from './storage/store';
import { setIdleScreen } from './pwa';
import { persist } from './storage/idb';
import type { ArtworkRec } from './storage/artworks';
import { updateAdaptive, type RoundResult } from './engines/adaptive';
import { WORDS, wordInfo } from './content/words';

const sylOf = (id: string) => { const w = WORDS.find(x => x.id === id); return w ? wordInfo(w).count : 2; };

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

  const [puzzleSub, setPuzzleSub] = useState<'word' | 'sentence' | null>(null);

  // 앱 업데이트는 놀이 전(시작 화면)에만 적용
  // 보호자 설정이 열려 있으면 적용하지 않는다(설정 화면이 갑자기 닫히지 않게)
  useEffect(() => { setIdleScreen(screen === 'start' && !parent); }, [screen, parent]);

  // 놀이 시간: 화면이 보이고 보호자 화면이 닫혀 있을 때 15초마다 더한다
  const session = useRef({ ms: 0, reminded: false });
  useEffect(() => {
    if (screen === 'start') return;
    const t = setInterval(() => {
      if (document.hidden || parent) return;
      session.current.ms += 15000;
      setData(d => ({ ...d, usage: addUsage(d.usage, 15000) }));
    }, 15000);
    return () => clearInterval(t);
  }, [screen, parent]);
  // 놀이 시간 알림: 정한 시간을 넘기면 집 화면으로 돌아왔을 때 한 번만 쉬자고 말한다
  const reminderDue = data.settings.playReminder > 0 && session.current.ms >= data.settings.playReminder * 60000 && !session.current.reminded;

  // 별 주머니: 오늘 끝낸 판 수. 집에 돌아왔을 때 5개를 새로 넘겼으면 축하
  const stars = starsToday(data);
  const lastStars = useRef(stars);
  const [celebrate, setCelebrate] = useState(false);
  const celebrated = useCallback(() => setCelebrate(false), []);
  useEffect(() => {
    if (screen !== 'home') return;
    if (Math.floor(stars / 5) > Math.floor(lastStars.current / 5)) setCelebrate(true);
    lastStars.current = stars;
  }, [screen, stars]);
  const stepOf = (g: 'puzzle' | 'match' | 'sentence' | 'chain') => { const m = data.settings.difficulty[g]; return m === 'auto' ? data.games[g].step : m; };
  const onResult = (r: RoundResult) => setData(d => {
    const g = r.game, st = d.games[g];
    const next = d.settings.difficulty[g] === 'auto'
      ? updateAdaptive(st, r, GAME_OPTS[g])
      : { ...st, history: [...st.history, r].slice(-300) };
    return { ...d, games: { ...d.games, [g]: next }, words: { ...d.words, [g]: recordRound(d.words[g], r) } };
  });
  const onSettings = (s: Partial<Settings>) => setData(d => ({ ...d, settings: { ...d.settings, ...s } }));
  const goHome = () => {
    setResume(null); setPuzzleSub(null); setScreen('home');
    if (reminderDue) { session.current.reminded = true; setTimeout(() => void Voice.say(L.restAsk), 350); }
  };
  const game = { fastHints: data.settings.fastHints, paused: parent, onResult, onHome: goHome };

  return (
    <>
      {data.settings.captions && <Captions />}
      {screen === 'start' && <StartScreen onOpenParent={() => { Voice.stop(); setParent(true); }} onStart={() => {
        unlockAudio(); Sfx.woof(); void persist(); setScreen('home');
        void Voice.say(L.greet);
      }} />}
      {screen === 'home' && <HomeScreen stars={stars} celebrate={celebrate} onCelebrated={celebrated} onEnter={r => setScreen(r)} onOpenParent={() => { Voice.stop(); setParent(true); }} />}
      {screen === 'puzzle' && (() => {
        // 자석 퍼즐 입구: 보호자 설정이 '아이가 고르기'면 카드 두 장, 아니면 바로 정해진 퍼즐로
        const mode = data.settings.puzzleMode === 'choose' ? puzzleSub : data.settings.puzzleMode;
        if (!mode) return <PuzzleChooser onPick={setPuzzleSub} onHome={goHome} />;
        return mode === 'sentence'
          ? <SentenceScreen step={stepOf('sentence')} mem={data.words.sentence} {...game} />
          : <PuzzleScreen step={stepOf('puzzle')} mem={data.words.puzzle} {...game} />;
      })()}
      {screen === 'match' && <MatchScreen step={stepOf('match')} mem={data.words.match} {...game} />}
      {screen === 'chain' && <ChainScreen step={stepOf('chain')} mem={data.words.chain} {...game} />}
      {screen === 'color' && <ColoringScreen key={resume?.id ?? 'new'} resume={resume} onHome={goHome} />}
      {screen === 'gallery' && <GalleryScreen onHome={goHome} onColor={() => setScreen('color')}
        onResume={a => { setResume(a); setScreen('color'); }} />}
      {parent && <ParentPanel data={data} sylOf={sylOf} onSettings={onSettings} onImported={d => setData(d)}
        onReset={() => setData(d => ({ ...defaultData(), settings: d.settings }))} onClose={() => setParent(false)} />}
    </>
  );
}
