// 6차 안정화: 저장소·녹음이 잠깐 고장 나도 있던 것을 잃지 않는지
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { SaveData } from '../storage/store';
import type { RoundResult } from '../engines/adaptive';

const disk = { save: undefined as unknown, readFails: 0, writeFails: 0 };
vi.mock('../storage/idb', () => ({
  kvGet: async () => { if (disk.readFails > 0) { disk.readFails--; throw new Error('lost'); } return structuredClone(disk.save); },
  kvSet: async (_: string, v: unknown) => { if (disk.writeFails > 0) { disk.writeFails--; throw new Error('lost'); } disk.save = structuredClone(v); },
}));
const local = new Map<string, string>();
const syl = () => 2, FOREVER = 1e9;
const round = (at: number, o: Partial<RoundResult> = {}): RoundResult =>
  ({ game: 'puzzle', items: ['sagwa'], size: 2, step: 1, timeMs: 5000, wrongDrops: 0, hintLevel: 0, listens: 1, firstPickCorrect: true, at, ...o });

/** 앱을 새로 연 것처럼 모듈 상태를 비운다 */
const open = async () => { vi.resetModules(); return { ...(await import('../storage/store')), health: await import('../storage/health') }; };
const real = async (): Promise<SaveData> => {
  const d = (await open()).defaultData();
  d.usage = { '2026-12-20': 1000 }; d.settings.playReminder = 30; d.games.puzzle = { ...d.games.puzzle, step: 2, history: [round(100)] };
  return d;
};
beforeEach(() => {
  local.clear(); Object.assign(disk, { save: undefined, readFails: 0, writeFails: 0 });
  vi.stubGlobal('localStorage', { getItem: (k: string) => local.get(k) ?? null, setItem: (k: string, v: string) => { local.set(k, v); }, removeItem: (k: string) => { local.delete(k); } });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('놀이 기록 보호', () => {
  it('열 때 한 번 못 읽으면 다시 읽는다', async () => {
    disk.save = await real(); disk.readFails = 1;
    const s = await open();
    expect((await s.load(syl)).settings.playReminder).toBe(30);
    expect(s.health.saveNotices()).toEqual([]);
  });

  it('끝내 못 읽어도 기본값으로 덮어쓰지 않고, 다음에 열 때 그날 논 것을 합친다', async () => {
    disk.save = await real(); disk.readFails = FOREVER;
    const s = await open(), d = await s.load(syl);
    expect(d.settings.playReminder).toBe(0);
    s.save({ ...d, usage: { '2026-12-27': 500 }, games: { ...d.games, puzzle: { ...d.games.puzzle, history: [round(200, { items: ['namu'] })] } } });
    disk.readFails = 0;   // 저장소가 살아나도 이번에는 덮어쓰지 않는다
    await s.flush();
    expect((disk.save as SaveData).settings.playReminder).toBe(30);
    expect(s.health.saveNotices()).toMatchObject([{ kind: 'save', kept: true }]);

    const s2 = await open(), back = await s2.load(syl);
    expect(back.settings.playReminder).toBe(30);
    expect(back.games.puzzle.step).toBe(2);
    expect(back.games.puzzle.history.map(h => h.at)).toEqual([100, 200]);
    expect(back.words.puzzle.namu.seen).toBe(1);
    expect(back.usage).toEqual({ '2026-12-20': 1000, '2026-12-27': 500 });
    expect(disk.save).toEqual(back);
    expect(local.size).toBe(0);   // 임시 저장과 알림까지 정리
  });

  it('놀이 도중 저장이 안 되면 임시로 맡았다가 다음에 열 때 되살린다(설정까지)', async () => {
    disk.save = await real();
    const s = await open(), d = await s.load(syl);
    disk.writeFails = FOREVER;
    s.save({ ...d, usage: { ...d.usage, '2026-12-27': 700 }, settings: { ...d.settings, playReminder: 45 } }); await s.flush();
    disk.writeFails = 0;
    const back = await (await open()).load(syl);
    expect([back.settings.playReminder, back.usage['2026-12-27']]).toEqual([45, 700]);
    expect(disk.save).toEqual(back);
  });

  it('저장이 다시 되면 임시 저장과 알림을 지운다', async () => {
    const s = await open(), d = await s.load(syl);
    disk.writeFails = 1; s.save(d); await s.flush();
    expect(s.health.saveNotices().length).toBe(1);
    s.save(d); await s.flush();
    expect(s.health.saveNotices()).toEqual([]);
    expect(local.size).toBe(0);
  });

  it('6차 전에 임시 저장소에 묻혀 있던 기록도 되살린다', async () => {
    const d = await real(); disk.save = d;
    local.set('hangul-play/v1', JSON.stringify({ ...d, settings: { ...d.settings, playReminder: 15 }, usage: { '2026-12-20': 900, '2026-12-22': 300 } }));
    const back = await (await open()).load(syl);
    expect(back.usage).toEqual({ '2026-12-20': 1000, '2026-12-22': 300 });
    expect(back.settings.playReminder).toBe(30);   // 설정은 평소 저장이 기준
  });

  it('여러 번 합쳐도 같다', async () => {
    const s = await open(), a = await real(), b = s.defaultData();
    b.games.puzzle.history = [round(200)]; b.usage = { x: 5 };
    const once = s.mergeSaves(a, b);
    expect(s.mergeSaves(once, b)).toEqual(once);
    expect(s.mergeSaves(a, s.defaultData())).toEqual(a);
  });

  it('기록 지우기·백업 불러오기 뒤에는 옛 임시 저장이 되살아나지 않는다', async () => {
    disk.save = await real(); disk.readFails = FOREVER;
    const s = await open(), d = await s.load(syl);
    s.save({ ...d, usage: { y: 1 } }); await s.flush();
    s.adoptSave(); s.save(s.defaultData()); await s.flush();
    disk.readFails = 0;
    expect(await (await open()).load(syl)).toEqual(s.defaultData());
  });

  it('작품 저장 실패는 보호자가 확인할 때까지, 못 남긴 기록은 앱을 다시 열어도 알린다', async () => {
    const s = await open();
    s.health.reportSaveFail('art', new DOMException('x', 'QuotaExceededError'), { kept: false, what: '사과' });
    await s.load(syl); s.save(s.defaultData()); await s.flush();
    expect(s.health.saveNotices()).toMatchObject([{ kind: 'art', what: '사과', full: true }]);
    s.health.clearSaveNotices();
    expect(s.health.saveNotices()).toEqual([]);
    s.health.reportSaveFail('save', new Error('x'), { kept: false });
    await new Promise(r => setTimeout(r, 5));
    const s2 = await open(); await s2.load(syl); s2.save(s2.defaultData()); await s2.flush();
    expect(s2.health.saveNotices()).toMatchObject([{ kind: 'save', kept: false }]);
  });
});
