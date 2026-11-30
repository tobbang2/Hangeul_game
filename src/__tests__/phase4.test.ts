import { describe, it, expect } from 'vitest';
import { WORD_DATA, parseRow, sameText, type WordData } from '../content/wordData';
import { validateContent } from '../content/validate';
import { soundChanges } from '../content/hangul';
import { pickWord, recordWord, createPicker, boxCounts, INTERVAL, SCHEDULE, type Memory } from '../engines/schedule';
import { createMatchRound, compatible } from '../engines/match/round';
import { MATCH_STEPS } from '../engines/match/difficulty';
import { migrate, defaultData, recordRound } from '../storage/store';
import { allLines, norm, L } from '../audio/lines';
import type { RoundResult } from '../engines/adaptive';

let seed = 11; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const raw = import.meta.glob<string>('../assets/art/words/*.svg', { eager: true, query: '?raw', import: 'default' });
const svgs = Object.fromEntries(Object.entries(raw).map(([p, t]) => [p.split('/').pop()!.replace(/\.svg$/, ''), t]));

describe('4차 낱말 데이터', () => {
  it('약 350개(4.5차), 생물·사물이 가장 많고 동사도 충분', () => {
    expect(WORD_DATA.length).toBeGreaterThanOrEqual(330);
    const living = WORD_DATA.filter(w => ['animal', 'sea', 'insect', 'plant'].includes(w.category)).length;
    const objects = WORD_DATA.filter(w => ['object', 'food', 'vehicle', 'toy'].includes(w.category)).length;
    expect(living + objects).toBeGreaterThan(WORD_DATA.length * 0.6);
    expect(WORD_DATA.filter(w => w.pos === 'verb').length).toBeGreaterThanOrEqual(35);
    expect(WORD_DATA.filter(w => w.scene === 'dog').length).toBeGreaterThanOrEqual(20);   // 행동·감정·성질
  });
  it('검증 통과(그림·ID·글꼴·발음·풀 크기)', () => {
    const r = validateContent(WORD_DATA, svgs);
    expect(r.errors).toEqual([]);
    r.pools.forEach(p => expect(p.size).toBeGreaterThanOrEqual(30));
  });
  it('표 한 줄 읽기', () => {
    const w = parseRow('ageo|악어|an|n|x|아거|뜻|단서1/단서2');
    expect(w).toMatchObject({ id: 'ageo', category: 'animal', tier: 'ext', pron: '아거', pronunciationMatches: false, riddle: ['단서1', '단서2'] });
    expect(() => parseRow('x|y|zz|n|c|-|뜻|')).toThrow();
  });
  it('소리 바뀜 규칙', () => {
    expect(soundChanges('거북이')).not.toEqual([]);   // 연음
    expect(soundChanges('책상')).not.toEqual([]);     // 된소리
    expect(soundChanges('공룡')).not.toEqual([]);     // ㄹ→ㄴ
    expect(soundChanges('먹다', true)).not.toEqual([]);
    expect(soundChanges('고양이')).toEqual([]);
    expect(soundChanges('자동차')).toEqual([]);
  });
  it('동음이의어는 ID로 구분', () => {
    const bae = WORD_DATA.filter(w => w.text === '배');
    expect(bae.map(w => w.id).sort()).toEqual(['bae-belly', 'bae-boat', 'bae-pear']);
    expect(sameText(bae[0], bae[1])).toBe(true);
  });
});

describe('간격 반복 출제', () => {
  const pool = WORD_DATA.slice(0, 40);
  it('기록이 없으면 새 낱말, 기본 등급부터', () => {
    for (let i = 0; i < 20; i++) expect(pickWord(pool, {}, 0, rng).tier).toBe('core');
  });
  it('상자: 순조로움 ↑, 어려움 → 1', () => {
    let m: Memory = {};
    m = recordWord(m, 'a', 'smooth', 0); expect(m.a.box).toBe(2); expect(m.a.due).toBe(INTERVAL[2]);
    m = recordWord(m, 'a', 'smooth', 1); expect(m.a.box).toBe(3);
    m = recordWord(m, 'a', 'ok', 2); expect(m.a.box).toBe(3);
    m = recordWord(m, 'a', 'struggle', 3); expect(m.a.box).toBe(1);
    for (let i = 0; i < 10; i++) m = recordWord(m, 'a', 'smooth', 4);
    expect(m.a.box).toBe(5);
  });
  it('배우는 중이 많으면 새 낱말을 멈추고 복습', () => {
    const mem: Memory = {};
    pool.slice(0, SCHEDULE.maxLearning).forEach(w => { mem[w.id] = { box: 1, seen: 1, last: 0, due: 0 }; });
    for (let i = 0; i < 30; i++) expect(mem[pickWord(pool, mem, 1000, rng).id]).toBeDefined();
  });
  it('때가 된 낱말을 먼저 복습(익숙한 건 나중에)', () => {
    const mem: Memory = {};
    pool.forEach(w => { mem[w.id] = { box: 5, seen: 5, last: 0, due: 10 ** 12 }; });
    mem[pool[7].id] = { box: 2, seen: 2, last: 0, due: 5 };
    const got = new Set(Array.from({ length: 20 }, () => pickWord(pool, mem, 100, rng).id));
    expect(got).toEqual(new Set([pool[7].id]));
  });
  it('같은 낱말이 연달아 나오지 않음', () => {
    const p = createPicker(() => ({}), rng);
    let last = '';
    for (let i = 0; i < 60; i++) { const w = p.take(pool.slice(0, 5)); expect(w.id).not.toBe(last); last = w.id; }
  });
  it('보호자 요약: 상자별 수', () => {
    const c = boxCounts({ a: { box: 1, seen: 1, last: 0, due: 0 }, b: { box: 5, seen: 9, last: 0, due: 0 } }, 10);
    expect(c).toEqual([8, 1, 0, 0, 0, 1]);
  });
});

describe('짝 맞추기 한 판 규칙', () => {
  it('같은 표기(배·배) 함께 안 나옴, 강아지 연기 그림은 한 판에 하나', () => {
    const p = createPicker<WordData>(() => ({}), rng);
    for (const s of MATCH_STEPS) for (let i = 0; i < 150; i++) {
      const r = createMatchRound(WORD_DATA, s, () => p.take(WORD_DATA), rng);
      expect(r.words.length).toBe(s.pairs);
      expect(new Set(r.words.map(w => w.text)).size).toBe(r.words.length);
      expect(r.words.filter(w => w.scene === 'dog').length).toBeLessThanOrEqual(1);
    }
    const bae = WORD_DATA.filter(w => w.text === '배');
    expect(compatible([bae[0]], bae[1])).toBe(false);
  }, 30000);   // 여러 판을 만들어 보는 시험이라 CI(느린 기계)에서 5초를 넘기기도 한다
});

describe('저장 schema 3', () => {
  const r = (items: string[], hint: number, at: number): RoundResult =>
    ({ game: 'puzzle', items, size: 2, step: 1, timeMs: 9000, wrongDrops: 0, hintLevel: hint, listens: 1, firstPickCorrect: true, at });
  it('2 → 3: 지난 기록으로 낱말 기억을 만든다', () => {
    const v2 = { ...defaultData(), schema: 2, words: undefined } as unknown as Record<string, unknown>;
    (v2.games as { puzzle: { history: RoundResult[] } }).puzzle.history = [r(['sagwa'], 0, 1), r(['sagwa'], 0, 2), r(['gorae'], 4, 3)];
    const d = migrate(v2, () => 2);
    expect(d.schema).toBe(4);
    expect(d.words.puzzle.sagwa.box).toBe(3);
    expect(d.words.puzzle.gorae.box).toBe(1);
    expect(d.words.match).toEqual({});
  });
  it('한 판 결과 반영', () => {
    expect(recordRound({}, r(['tokki'], 0, 5)).tokki.box).toBe(2);
  });
});

describe('음성 목록', () => {
  it('낱말마다 이름·뜻·수수께끼, 낱말이 들어간 대사는 통째 문장(5.1차)', () => {
    const lines = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    for (const w of WORD_DATA) [w.text, w.meaning, L.riddle(w)].forEach(t => expect(lines.has(norm(t))).toBe(true));
    expect(lines.has('사과는 어디 있을까?')).toBe(true);
    expect(lines.has('사과! 글자 자석으로 만들어 볼까?')).toBe(true);
    expect(lines.has('어디 있을까?')).toBe(false);   // 조각 이어 붙이기는 더 쓰지 않음
  });
});
