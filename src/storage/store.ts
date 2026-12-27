// 저장소: 설정과 게임별 난이도·기록. 3차부터 IndexedDB(kv 'save')에 저장하고,
// 1·2차의 localStorage 데이터는 처음 한 번 읽어서 옮긴다. IndexedDB를 못 쓰면 localStorage에 맡겨 두고 다음에 합친다(6차).
// schema 버전을 두고, 옛 버전은 읽을 때 새 버전으로 옮긴다(업데이트 후에도 기록 유지).
import { newAdaptive, isSmooth, isStruggle, type AdaptiveState, type RoundResult } from '../engines/adaptive';
import { INITIAL_STEP as PUZZLE_START, STEPS, puzzleSmoothTime } from '../engines/puzzle/difficulty';
import { MATCH_INITIAL_STEP, MATCH_STEPS, matchSmoothTime } from '../engines/match/difficulty';
import { SENT_INITIAL_STEP, SENT_STEPS, sentenceSmoothTime } from '../engines/sentence/difficulty';
import { CHAIN_INITIAL_STEP, CHAIN_STEPS, chainSmoothTime } from '../engines/chain/difficulty';
import { kvGet, kvSet } from './idb';
import { reportSaveFail, saveRecovered } from './health';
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

const KEY = 'hangul-play/v1';   // 1·2차 저장(그리고 6차 전에 IndexedDB 저장이 실패했을 때 남긴 것)
const RESCUE_KEY = 'hangul-play/rescue';   // 6차: IndexedDB에 못 쓴 저장을 잠시 맡아 두는 곳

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

/* ---------- 읽기·쓰기 ---------- */
/**
 * 두 저장을 합친다: 설정·난이도는 main, 놀이 판은 양쪽 모두(같은 판은 한 번만), 놀이 시간은 날마다 큰 쪽.
 * 여러 번 합쳐도 결과가 같다(합치는 도중 앱이 꺼져도 안전).
 */
export function mergeSaves(main: SaveData, other: SaveData): SaveData {
  const games = { ...main.games }, words = { ...main.words };
  for (const g of Object.keys(games) as GameId[]) {
    const have = new Set(games[g].history.map(h => h.at));
    const extra = other.games[g].history.filter(h => !have.has(h.at)).sort((a, b) => a.at - b.at);
    if (!extra.length) continue;
    games[g] = { ...games[g], history: [...games[g].history, ...extra].sort((a, b) => a.at - b.at).slice(-300) };
    // 낱말 기억은 그 뒤에 더 나중 기록이 없는 낱말만 고친다
    for (const r of extra) words[g] = recordRound(words[g], { ...r, items: r.items.filter(id => (words[g][id]?.last ?? 0) < r.at) });
  }
  const usage = { ...main.usage };
  for (const [day, ms] of Object.entries(other.usage)) usage[day] = Math.max(usage[day] ?? 0, ms);
  return { ...main, games, words, usage };
}

/** full: 기존 기록까지 다 들어 있는가(아니면 IndexedDB의 기록에 합쳐야 한다) */
interface Rescue { full: boolean; data: SaveData }
const readLocal = <T>(key: string, f: (v: unknown) => T): T | null => {
  try { const raw = localStorage.getItem(key); return raw ? f(JSON.parse(raw)) : null; } catch { return null; }
};
const clearLocal = () => { try { localStorage.removeItem(RESCUE_KEY); localStorage.removeItem(KEY); } catch { /* 무시 */ } };

/** 지금 앱이 든 데이터가 기기에 있던 기록을 모두 담고 있는가. 아니면 IndexedDB를 덮어쓰지 않는다. */
let full = false;
const RETRY_MS = [0, 500];

/**
 * 저장된 데이터 읽기: IndexedDB → (없으면) localStorage → 기본값.
 * '기록이 없음'과 '읽지 못함'을 구분한다. 읽지 못했으면 이번에는 임시 저장소에만 쓰고, 다음에 읽힐 때 합친다
 * (예전에는 한 번만 못 읽어도 빈 기본값으로 덮어썼다: 6차).
 */
export async function load(sylOf: (id: string) => number): Promise<SaveData> {
  let main: SaveData | null = null, ok = false, err: unknown;
  for (const ms of RETRY_MS) {
    if (ms) await new Promise(r => setTimeout(r, ms));
    try { const v = await kvGet<unknown>('save'); main = v ? migrate(v, sylOf) : null; ok = true; break; } catch (e) { err = e; }
  }
  const rescue = readLocal<Rescue>(RESCUE_KEY, v => { const r = v as Rescue; return { full: !!r.full, data: migrate(r.data, sylOf) }; });
  const old = readLocal(KEY, v => migrate(v, sylOf));
  if (!ok) {
    full = rescue?.full ?? false;
    reportSaveFail('save', err, { kept: true });
    return rescue?.data ?? old ?? defaultData();
  }
  full = true;
  let d = main && rescue && !rescue.full ? mergeSaves(main, rescue.data) : rescue?.data ?? main;
  if (old) d = d ? mergeSaves(d, old) : old;
  if (rescue || old) { try { await kvSet('save', d); clearLocal(); } catch { /* 옮기기 실패: 임시 저장소에 그대로 둔다 */ } }
  saveRecovered();
  return d ?? defaultData();
}

/** 지금 데이터가 기준이 된다(백업 불러오기·기록 지우기): 이후 저장은 기존 기록을 바꾼다 */
export function adoptSave() { full = true; clearLocal(); }

let timer: ReturnType<typeof setTimeout> | undefined;
let pending: SaveData | null = null;
let writing: Promise<void> = Promise.resolve();
/** 저장(0.3초 모아서). 실패해도 놀이는 계속하고, 임시 저장소(localStorage)에 남겨 다음에 열 때 되살린다. */
export function save(d: SaveData) {
  pending = d;
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}
export function flush(): Promise<void> {
  const d = pending; pending = null;
  if (d) writing = writing.then(() => write(d));   // 차례대로: 늦게 실패한 옛 저장이 새 저장을 덮지 않게
  return writing;
}
async function write(d: SaveData) {
  let err: unknown;
  if (full) {
    try { await kvSet('save', d); clearLocal(); saveRecovered(); return; } catch (e) { err = e; }
  }
  let kept = true;
  try { localStorage.setItem(RESCUE_KEY, JSON.stringify({ full, data: d } satisfies Rescue)); } catch (e) { kept = false; err ??= e; }
  reportSaveFail('save', err, { kept });
}
