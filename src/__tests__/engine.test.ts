import { describe, it, expect } from 'vitest';
import { decompose, compose, similarSyllables, soundsSimilar, clearlyDifferent } from '../content/hangul';
import { createRound, createDeck, pickDistractors } from '../engines/puzzle/round';
import { STEPS } from '../engines/puzzle/difficulty';
import { updateAdaptive, type AdaptiveState, type RoundResult } from '../engines/adaptive';
import { puzzleSmoothTime } from '../engines/puzzle/difficulty';
import type { WordData } from '../content/wordData';

const W = (text: string): WordData => ({ id: text, text, pos: 'noun', category: 'animal', meaning: '', tier: 'core', tags: [], pronunciationMatches: true, assetStatus: 'draft', games: { coloring: true, puzzle: true, match: true } });
let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('한글 분해·조합', () => {
  it('왕복', () => { for (const c of '가방무당벌레닭') expect(compose(decompose(c)!)).toBe(c); });
  it('비슷한 음절', () => {
    const s = similarSyllables('가').map(x => x.s);
    expect(s).toEqual(expect.arrayContaining(['각', '간', '거', '갸', '카', '까']));
    expect(s).not.toContain('개'); // ㅐ는 짝에 없음
    expect(similarSyllables('게').map(x => x.s)).not.toContain('개'); // ㅐ/ㅔ는 소리로 구별 불가
    expect(soundsSimilar('고', '구')).toBe(true);
    expect(clearlyDifferent('나', '고')).toBe(true);
    expect(clearlyDifferent('나', '노')).toBe(false);
  });
});

describe('퍼즐 판 만들기', () => {
  for (const p of STEPS) it(`단계 ${p.step}: 방해 음절은 낱말에 없는 글자, 개수 일치`, () => {
    for (const t of ['가방', '바나나', '무당벌레', '해파리']) {
      const r = createRound(W(t), p, rng);
      const own = Array.from(t);
      const d = r.tiles.filter(x => x.distractor).map(x => x.syllable);
      expect(d.length).toBe(p.distractors);
      d.forEach(s => expect(own).not.toContain(s));
      expect(new Set(d).size).toBe(d.length);
      expect(r.tiles.length).toBe(own.length + p.distractors);
      if (p.distractorKind === 'similar') expect(d.every(s => own.some(o => soundsSimilar(o, s)))).toBe(true);
      if (p.distractorKind === 'clear') expect(d.every(s => own.every(o => clearlyDifferent(o, s)))).toBe(true);
    }
  });
  it('빈칸 힌트 사다리', () => {
    expect(createRound(W('해파리'), STEPS[0], rng).slots.map(s => s.ghost)).toEqual(['strong', 'strong', 'strong']);
    expect(createRound(W('해파리'), STEPS[2], rng).slots.map(s => s.ghost)).toEqual(['faint', 'none', 'none']);
    expect(createRound(W('해파리'), STEPS[3], rng).slots.map(s => s.ghost)).toEqual(['none', 'none', 'none']);
  });
  it('바나나처럼 같은 음절이 두 번이어도 방해 음절에 섞이지 않음', () => {
    expect(pickDistractors('바나나', STEPS[3], rng)).not.toContain('나');
  });
});

describe('덱', () => {
  it('같은 낱말이 연달아 나오지 않음', () => {
    const pool = ['가방', '나비', '고래'].map(W), d = createDeck<WordData>(rng);
    let last = ''; for (let i = 0; i < 60; i++) { const w = d.take(pool).text; expect(w).not.toBe(last); last = w; }
  });
});

describe('자동 난이도', () => {
  const r = (o: Partial<RoundResult>): RoundResult => ({ game: 'puzzle', items: ['가방'], size: 2, step: 1, timeMs: 10000, wrongDrops: 0, hintLevel: 0, listens: 2, firstPickCorrect: false, at: 0, ...o });
  const syl = { maxStep: 3, smoothTime: puzzleSmoothTime };
  const s0: AdaptiveState = { step: 1, sinceChange: 0, history: [], changes: [] };
  it('3판 연속 순조로우면 올림', () => {
    let s = s0; for (let i = 0; i < 3; i++) s = updateAdaptive(s, r({}), syl);
    expect(s.step).toBe(2);
  });
  it('2판 어려우면 내림', () => {
    let s = s0; s = updateAdaptive(s, r({ hintLevel: 3 }), syl); s = updateAdaptive(s, r({ wrongDrops: 5 }), syl);
    expect(s.step).toBe(0);
  });
  it('올린 직후 첫 판에서 어려워하면 바로 되돌림', () => {
    let s = s0; for (let i = 0; i < 3; i++) s = updateAdaptive(s, r({}), syl);
    s = updateAdaptive(s, r({ step: 2, hintLevel: 4 }), syl);
    expect(s.step).toBe(1);
  });
  it('섞인 결과면 그대로', () => {
    let s = s0; [r({}), r({ wrongDrops: 2 }), r({})].forEach(x => { s = updateAdaptive(s, x, syl); });
    expect(s.step).toBe(1);
  });
});
