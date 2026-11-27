// 슬라이스용 저장소: 설정과 퍼즐 난이도 상태를 localStorage에 저장한다.
// 정식 버전에서는 기록·작품을 IndexedDB로 옮기고 백업/복원을 붙인다(스키마 버전 필드 유지).
import type { AdaptiveState } from '../engines/puzzle/adaptive';
import { INITIAL_STEP } from '../engines/puzzle/difficulty';

export type DifficultyMode = 'auto' | 0 | 1 | 2 | 3;

export interface Settings {
  voice: boolean;
  voiceRate: number;
  sfx: boolean;
  useAudioFiles: boolean;
  fastHints: boolean;
  difficulty: DifficultyMode;
}

export interface SaveData { schema: 1; settings: Settings; puzzle: AdaptiveState }

const KEY = 'hangul-play/v1';

export const defaultData = (): SaveData => ({
  schema: 1,
  settings: { voice: true, voiceRate: 0.9, sfx: true, useAudioFiles: true, fastHints: false, difficulty: 'auto' },
  puzzle: { step: INITIAL_STEP, sinceChange: 0, history: [], changes: [] },
});

export function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultData();
    const d = JSON.parse(raw) as SaveData;
    if (d.schema !== 1) return defaultData();
    const def = defaultData();
    return { ...def, ...d, settings: { ...def.settings, ...d.settings }, puzzle: { ...def.puzzle, ...d.puzzle } };
  } catch { return defaultData(); }
}

export function save(d: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 저장 실패해도 놀이는 계속 */ }
}
