// 저장소(시험판): 설정과 게임별 난이도·기록을 localStorage에 저장한다.
// schema 버전을 두고, 옛 버전은 읽을 때 새 버전으로 옮긴다(업데이트 후에도 기록 유지).
// 정식 버전(3차)에서 기록·작품을 IndexedDB로 옮기고 백업/복원을 붙인다.
import { newAdaptive, type AdaptiveState, type RoundResult } from '../engines/adaptive';
import { INITIAL_STEP as PUZZLE_START } from '../engines/puzzle/difficulty';
import { MATCH_INITIAL_STEP } from '../engines/match/difficulty';

export type GameId = 'puzzle' | 'match';
export type DifficultyMode = 'auto' | number;

export interface Settings {
  voice: boolean;
  voiceRate: number;
  sfx: boolean;
  useAudioFiles: boolean;
  fastHints: boolean;
  difficulty: Record<GameId, DifficultyMode>;
}

export interface SaveData { schema: 2; settings: Settings; games: Record<GameId, AdaptiveState> }

const KEY = 'hangul-play/v1';   // 키는 그대로 두고 schema로 버전을 구분한다

export const defaultData = (): SaveData => ({
  schema: 2,
  settings: { voice: true, voiceRate: 0.9, sfx: true, useAudioFiles: true, fastHints: false, difficulty: { puzzle: 'auto', match: 'auto' } },
  games: { puzzle: newAdaptive(PUZZLE_START), match: newAdaptive(MATCH_INITIAL_STEP) },
});

/* ---------- 마이그레이션 ---------- */
interface V1 {
  schema: 1;
  settings: Omit<Settings, 'difficulty'> & { difficulty: DifficultyMode };
  puzzle: Omit<AdaptiveState, 'history'> & { history: (Omit<RoundResult, 'game' | 'items' | 'size'> & { wordId: string })[] };
}

export function migrate(raw: unknown, sylOf: (id: string) => number): SaveData {
  const def = defaultData();
  const d = raw as { schema?: number };
  if (d?.schema === 1) {
    const v = raw as V1;
    return {
      schema: 2,
      settings: { ...def.settings, ...v.settings, difficulty: { puzzle: v.settings.difficulty ?? 'auto', match: 'auto' } },
      games: {
        puzzle: { ...v.puzzle, history: v.puzzle.history.map(({ wordId, ...h }) => ({ ...h, game: 'puzzle', items: [wordId], size: sylOf(wordId) })) },
        match: def.games.match,
      },
    };
  }
  if (d?.schema === 2) {
    const v = raw as SaveData;
    return {
      ...def, ...v,
      settings: { ...def.settings, ...v.settings, difficulty: { ...def.settings.difficulty, ...v.settings?.difficulty } },
      games: { puzzle: { ...def.games.puzzle, ...v.games?.puzzle }, match: { ...def.games.match, ...v.games?.match } },
    };
  }
  return def;
}

export function load(sylOf: (id: string) => number): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw), sylOf) : defaultData();
  } catch { return defaultData(); }
}

export function save(d: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 저장 실패해도 놀이는 계속 */ }
}
