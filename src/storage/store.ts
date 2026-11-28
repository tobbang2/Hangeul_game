// 저장소: 설정과 게임별 난이도·기록. 3차부터 IndexedDB(kv 'save')에 저장하고,
// 1·2차의 localStorage 데이터는 처음 한 번 읽어서 옮긴다. IndexedDB를 못 쓰면 localStorage로 계속한다.
// schema 버전을 두고, 옛 버전은 읽을 때 새 버전으로 옮긴다(업데이트 후에도 기록 유지).
import { newAdaptive, isSmooth, isStruggle, type AdaptiveState, type RoundResult } from '../engines/adaptive';
import { INITIAL_STEP as PUZZLE_START, STEPS, puzzleSmoothTime } from '../engines/puzzle/difficulty';
import { MATCH_INITIAL_STEP, MATCH_STEPS, matchSmoothTime } from '../engines/match/difficulty';
import { SENT_INITIAL_STEP, SENT_STEPS, sentenceSmoothTime } from '../engines/sentence/difficulty';
import { CHAIN_INITIAL_STEP, CHAIN_STEPS, chainSmoothTime } from '../engines/chain/difficulty';
import { kvGet, kvSet } from './idb';
import { recordWord, outcomeOf, type Memory } from '../engines/schedule';

export type GameId = 'puzzle' | 'match' | 'sentence' | 'chain';
/** 자석 퍼즐 입구: 아이가 고르기 / 낱말만 / 문장만 */
export type PuzzleMode = 'choose' | 'word' | 'sentence';
export type DifficultyMode = 'auto' | number;

export interface Settings {
  voice: boolean;
  voiceRate: number;
  sfx: boolean;
  useAudioFiles: boolean;
  fastHints: boolean;
  difficulty: Record<GameId, DifficultyMode>;
  puzzleMode: PuzzleMode;
  /** 놀이 시간 알림(분, 0 = 끔): 이만큼 놀면 집 화면에서 강아지가 쉬자고 한 번 말한다 */
  playReminder: number;
  /** 보호자 '소리 시험': 앱이 말할 때 화면 아래에 문장과 출처를 띄운다 */
  captions: boolean;
}

/** schema 3(4차): 게임별 낱말 기억(간격 반복) 추가 · schema 4(5.1차): 끝말잇기(chain) 칸 추가 */
export interface SaveData {
  schema: 4; settings: Settings; games: Record<GameId, AdaptiveState>; words: Record<GameId, Memory>;
  /** 5차: 날짜별 놀이 시간(ms, 'YYYY-MM-DD'). 최근 120일만 */
  usage: Record<string, number>;
}
type SaveV2 = Omit<SaveData, 'schema' | 'words'> & { schema: 2 };
type SaveV3 = Omit<SaveData, 'schema' | 'games' | 'words' | 'settings'> & { schema: 3; settings: Omit<Settings, 'difficulty'> & { difficulty: Partial<Record<GameId, DifficultyMode>> };
  games: Partial<Record<GameId, AdaptiveState>>; words: Partial<Record<GameId, Memory>> };

export const GAME_OPTS = {
  puzzle: { maxStep: STEPS.length - 1, smoothTime: puzzleSmoothTime },
  match: { maxStep: MATCH_STEPS.length - 1, smoothTime: matchSmoothTime },
  sentence: { maxStep: SENT_STEPS.length - 1, smoothTime: sentenceSmoothTime },
  chain: { maxStep: CHAIN_STEPS.length - 1, smoothTime: chainSmoothTime },
};

/** 로컬 날짜 키 */
export const dayKey = (t: number = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** 놀이 시간 더하기(최근 120일만 남김) */
export function addUsage(u: Record<string, number>, ms: number, now = Date.now()): Record<string, number> {
  const k = dayKey(now), next = { ...u, [k]: (u[k] ?? 0) + ms };
  const keys = Object.keys(next).sort();
  return keys.length > 120 ? Object.fromEntries(keys.slice(-120).map(x => [x, next[x]])) : next;
}
/** 오늘 받은 별 = 오늘 끝낸 판 수(게임 모두) */
export const starsToday = (d: SaveData, now = Date.now()) =>
  (Object.values(d.games) as AdaptiveState[]).reduce((a, g) => a + g.history.filter(h => dayKey(h.at) === dayKey(now)).length, 0);

/** 한 판 결과를 낱말 기억에 반영 */
export function recordRound(mem: Memory, r: RoundResult): Memory {
  const out = outcomeOf(isSmooth(r, GAME_OPTS[r.game]), isStruggle(r));
  return r.items.reduce((m, id) => recordWord(m, id, out, r.at), mem);
}

const KEY = 'hangul-play/v1';   // 키는 그대로 두고 schema로 버전을 구분한다

export const defaultData = (): SaveData => ({
  schema: 4,
  settings: { voice: true, voiceRate: 0.9, sfx: true, useAudioFiles: true, fastHints: false, difficulty: { puzzle: 'auto', match: 'auto', sentence: 'auto', chain: 'auto' }, puzzleMode: 'choose', playReminder: 0, captions: false },
  games: { puzzle: newAdaptive(PUZZLE_START), match: newAdaptive(MATCH_INITIAL_STEP), sentence: newAdaptive(SENT_INITIAL_STEP), chain: newAdaptive(CHAIN_INITIAL_STEP) },
  words: { puzzle: {}, match: {}, sentence: {}, chain: {} },
  usage: {},
});

/* ---------- 마이그레이션 ---------- */
interface V1 {
  schema: 1;
  settings: Omit<Settings, 'difficulty'> & { difficulty: DifficultyMode };
  puzzle: Omit<AdaptiveState, 'history'> & { history: (Omit<RoundResult, 'game' | 'items' | 'size'> & { wordId: string })[] };
}

export function migrate(raw: unknown, sylOf: (id: string) => number): SaveData {
  const def = defaultData();
  let d = raw as { schema?: number } | null;
  if (d?.schema === 1) {
    const v = d as V1;
    d = {
      schema: 2,
      settings: { ...def.settings, ...v.settings, difficulty: { ...def.settings.difficulty, puzzle: v.settings.difficulty ?? 'auto' } },
      games: {
        puzzle: { ...v.puzzle, history: v.puzzle.history.map(({ wordId, ...h }) => ({ ...h, game: 'puzzle', items: [wordId], size: sylOf(wordId) })) },
        match: def.games.match,
      },
    } as SaveV2;
  }
  if (d?.schema === 2) {
    // 2 → 3: 지난 기록을 다시 읽어 낱말 기억을 만든다(이미 익힌 낱말을 처음부터 다시 내지 않게)
    const v = d as SaveV2;
    const games = { ...def.games, puzzle: { ...def.games.puzzle, ...v.games?.puzzle }, match: { ...def.games.match, ...v.games?.match } };
    d = {
      ...v, schema: 3, games,
      words: { puzzle: games.puzzle.history.reduce(recordRound, {}), match: games.match.history.reduce(recordRound, {}), sentence: {} },
    } as SaveV3;
  }
  if (d?.schema === 3) {
    // 3 → 4: 끝말잇기 칸을 더한다(4.5차 문장 퍼즐 칸이 없던 저장도 여기서 채움)
    const v = d as SaveV3;
    d = { ...v, schema: 4 } as unknown as SaveData;
  }
  if (d?.schema === 4) {
    const v = d as SaveData;
    const ids: GameId[] = ['puzzle', 'match', 'sentence', 'chain'];
    return {
      ...def, ...v, schema: 4,
      settings: { ...def.settings, ...v.settings, difficulty: { ...def.settings.difficulty, ...v.settings?.difficulty } },
      // 없는 게임 칸은 기본값으로 채운다
      games: Object.fromEntries(ids.map(g => [g, { ...def.games[g], ...v.games?.[g] }])) as SaveData['games'],
      words: Object.fromEntries(ids.map(g => [g, { ...v.words?.[g] }])) as SaveData['words'],
      usage: { ...v.usage },
    };
  }
  return def;
}

/** 저장된 데이터 읽기: IndexedDB → (없으면) 옛 localStorage → 기본값 */
export async function load(sylOf: (id: string) => number): Promise<SaveData> {
  try {
    const v = await kvGet<unknown>('save');
    if (v) return migrate(v, sylOf);
  } catch { /* IndexedDB를 못 쓰면 아래 localStorage로 */ }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = migrate(JSON.parse(raw), sylOf);
      try { await kvSet('save', d); localStorage.removeItem(KEY); } catch { /* 옮기기 실패: localStorage 유지 */ }
      return d;
    }
  } catch { /* 무시 */ }
  return defaultData();
}

let timer: ReturnType<typeof setTimeout> | undefined;
let pending: SaveData | null = null;
/** 저장(0.3초 모아서). 실패해도 놀이는 계속하고, localStorage에 대신 남긴다. */
export function save(d: SaveData) {
  pending = d;
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}
export async function flush() {
  const d = pending; pending = null;
  if (!d) return;
  try { await kvSet('save', d); }
  catch { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 저장 공간 없음 */ } }
}
