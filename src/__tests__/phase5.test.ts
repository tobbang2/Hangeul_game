import { describe, it, expect } from 'vitest';
import { defaultData, migrate, addUsage, dayKey, starsToday, type SaveData } from '../storage/store';
import { readingTrend, silentWords, usageDays, weekStart, roundsThisWeek, learnedCounts, puzzleClean, sentenceClean } from '../parent/stats';
import type { RoundResult } from '../engines/adaptive';
import { allLines, norm, L } from '../audio/lines';
import { WORD_DATA } from '../content/wordData';
import swTemplate from '../../scripts/sw-template.js?raw';
import { fillSw } from '../../scripts/sw-fill';

const NOW = new Date(2026, 10, 28, 15, 0).getTime();   // 2026-11-28(토) 15시
const DAY = 86_400_000;
const r = (game: RoundResult['game'], o: Partial<RoundResult>): RoundResult =>
  ({ game, items: ['sagwa'], size: 2, step: 0, timeMs: 5000, wrongDrops: 0, hintLevel: 0, listens: 1, firstPickCorrect: true, at: NOW, ...o });
const withHist = (f: (d: SaveData) => void) => { const d = defaultData(); f(d); return d; };

describe('놀이 시간·별', () => {
  it('날짜별로 더하고 120일만 남김', () => {
    let u: Record<string, number> = {};
    for (let i = 0; i < 130; i++) u = addUsage(u, 60000, NOW - i * DAY);
    expect(Object.keys(u).length).toBe(120);
    expect(u[dayKey(NOW)]).toBe(60000);
    expect(addUsage(u, 15000, NOW)[dayKey(NOW)]).toBe(75000);
  });
  it('최근 14일 분 단위', () => {
    const d = withHist(x => { x.usage = { [dayKey(NOW)]: 12 * 60000, [dayKey(NOW - DAY)]: 30 * 60000 }; });
    const days = usageDays(d, 14, NOW);
    expect(days.length).toBe(14);
    expect(days.at(-1)!.min).toBe(12); expect(days.at(-2)!.min).toBe(30); expect(days[0].min).toBe(0);
  });
  it('오늘 별 = 오늘 끝낸 판(게임 모두)', () => {
    const d = withHist(x => {
      x.games.puzzle.history = [r('puzzle', {}), r('puzzle', { at: NOW - DAY })];
      x.games.sentence.history = [r('sentence', {})];
      x.games.match.history = [r('match', {}), r('match', {})];
    });
    expect(starsToday(d, NOW)).toBe(4);
  });
});

describe('읽기 발현 지표', () => {
  it('주는 월요일부터', () => {
    const w = new Date(weekStart(NOW));
    expect(w.getDay()).toBe(1); expect(w.getDate()).toBe(23);
  });
  it('게임마다 정의대로 센다', () => {
    const d = withHist(x => {
      x.games.match.history = [r('match', { size: 3, silentCorrect: 2, silentItems: ['gom', 'tokki'] }), r('match', { size: 2, silentCorrect: 0, at: NOW - 7 * DAY })];
      x.games.puzzle.history = [r('puzzle', { step: 2 }), r('puzzle', { step: 3, wrongDrops: 1 }), r('puzzle', { step: 0 })];   // 도전 단계만 센다
      x.games.sentence.history = [r('sentence', { step: 4, listens: 1 }), r('sentence', { step: 4, listens: 3 }), r('sentence', { step: 1 })];
    });
    const t = readingTrend(d, 8, NOW);
    expect(t.match.at(-1)).toMatchObject({ hit: 2, total: 3 });
    expect(t.match.at(-2)).toMatchObject({ hit: 0, total: 2 });
    expect(t.puzzle.at(-1)).toMatchObject({ hit: 1, total: 2 });
    expect(t.sentence.at(-1)).toMatchObject({ hit: 1, total: 2 });
    expect(silentWords(d).map(s => s.id).sort()).toEqual(['gom', 'sagwa', 'tokki']);
    expect(roundsThisWeek(d, NOW)).toEqual({ puzzle: 3, sentence: 3, match: 1, chain: 0 });
  });
  it('도움 판정', () => {
    expect(puzzleClean(r('puzzle', { step: 2 }))).toBe(true);
    expect(puzzleClean(r('puzzle', { step: 2, hintLevel: 1 }))).toBe(false);
    expect(sentenceClean(r('sentence', { step: 4, listens: 2 }))).toBe(false);
  });
  it('익힌 수는 상자 3 이상', () => {
    const d = withHist(x => { x.words.match = { a: { box: 3, seen: 3, last: 0, due: 0 }, b: { box: 1, seen: 1, last: 0, due: 0 } }; });
    expect(learnedCounts(d).match).toBe(1);
  });
});

describe('저장(5차)', () => {
  it('놀이 시간·알림 설정이 없던 저장도 그대로 열림', () => {
    const old = JSON.parse(JSON.stringify(defaultData())) as Record<string, Record<string, unknown>>;
    delete (old as Record<string, unknown>).usage; delete old.settings.playReminder;
    const d = migrate(old, () => 2);
    expect(d.usage).toEqual({});
    expect(d.settings.playReminder).toBe(0);
  });
});

describe('PWA·음성', () => {
  it('서비스 워커 틀: 업데이트는 SKIP_WAITING 메시지로만, 데이터는 건드리지 않음', () => {
    expect(swTemplate).toContain('__VERSION__');
    expect(swTemplate).toContain('__FILES__');
    expect(swTemplate).toMatch(/d\.type === 'SKIP_WAITING'\) self\.skipWaiting\(\)/);
    expect(swTemplate.match(/skipWaiting\(\)/g)!.length).toBe(1);   // 설치 때 자동으로 바꾸지 않는다
    expect(swTemplate).not.toMatch(/indexedDB/);
  });
  it('채운 서비스 워커에 빈 자리가 없고 문법이 맞음(주석이 아니라 코드 자리를 채움)', () => {
    const sw = fillSw(swTemplate, 'abc123', ['./', './index.html']);
    expect(sw).not.toMatch(/__VERSION__|__FILES__/);
    expect(sw).toContain("const VERSION = 'abc123';");
    expect(sw).toContain('const FILES = ["./","./index.html"];');
    expect(() => new Function(sw)).not.toThrow();
    expect(sw).toContain('ignoreVary: true');   // Vary: Origin 서버에서도 오프라인으로 찾기
  });
  it('새 안내 문장도 녹음 목록에', () => {
    const lines = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    expect(lines.has(norm(L.restAsk))).toBe(true);
    expect('starJar' in L).toBe(false);   // 5.1차: 별 주머니 축하 말은 없앴다
  });
});
