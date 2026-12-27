import { describe, it, expect } from 'vitest';
import { WORD_DATA } from '../content/wordData';
import { MATCH_STEPS } from '../engines/match/difficulty';
import { createMatchRound, distinct, confusable } from '../engines/match/round';
import { createDeck, createRound } from '../engines/puzzle/round';
import { STEPS } from '../engines/puzzle/difficulty';
import { allLines, puzzleSyllables, puzzleWords, L, norm, topic } from '../audio/lines';
import { syllables } from '../content/hangul';
import { migrate } from '../storage/store';

let seed = 11; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('짝 맞추기 판 만들기', () => {
  for (const s of MATCH_STEPS) it(`${s.label}: 쌍 수, 중복 없음, 일직선 배치 없음`, () => {
    const d = createDeck<typeof WORD_DATA[number]>(rng);
    for (let i = 0; i < 40; i++) {
      const r = createMatchRound(WORD_DATA, s, () => d.take(WORD_DATA), rng);
      expect(r.words.length).toBe(s.pairs);
      expect(new Set(r.words).size).toBe(s.pairs);
      expect(r.left.every((w, k) => w === r.right[k])).toBe(false);
      if (s.select === 'distinct') r.words.forEach((a, x) => r.words.forEach((b, y) => { if (x < y) expect(distinct(a, b)).toBe(true); }));
      if (s.select === 'distinctFirst') expect(new Set(r.words.map(w => syllables(w.text)[0])).size).toBe(s.pairs);
      if (s.select === 'confusable') expect(r.words.slice(1).some(w => confusable(r.words[0], w))).toBe(true);
    }
  });
});

describe('음성 문장 목록', () => {
  const lines = new Set(allLines(WORD_DATA).map(l => norm(l.text)));
  it('퍼즐에서 나올 수 있는 음절이 모두 녹음 목록에 있음', () => {
    const sy = new Set(puzzleSyllables(WORD_DATA));
    const pw = puzzleWords(WORD_DATA);   // 퍼즐 화면과 같은 기준(발음 일치·2음절 이상)
    const pool = pw.flatMap(x => syllables(x.text));   // 낱말이 늘어도 느려지지 않게 한 번만 만든다
    for (const w of pw) for (const p of STEPS) for (let i = 0; i < 20; i++) {
      createRound(w, p, rng, pool).tiles.forEach(t => { expect(sy.has(t.syllable)).toBe(true); expect(lines.has(t.syllable)).toBe(true); });
    }
  });
  it('낱말별 문장·뜻·수수께끼 포함', () => {
    // 5.1차: 낱말이 들어간 대사는 그 놀이에 나오는 낱말만 통째로(퍼즐은 발음이 같은 낱말만)
    for (const w of WORD_DATA) [...L.matchFind(w.text), ...L.colorIntro(w.text, w.pos === 'noun'), w.meaning, L.riddle(w)].forEach(t => expect(lines.has(norm(t))).toBe(true));
    for (const w of puzzleWords(WORD_DATA)) L.puzzleIntro(w.text).forEach(t => expect(lines.has(norm(t))).toBe(true));
  });
  it('은/는 조사', () => {
    expect(L.matchFind('기린')).toEqual(['기린은 어디 있을까?']);
    expect(L.matchFind('고래')).toEqual(['고래는 어디 있을까?']);
    expect(L.colorIntro('기린')).toEqual(['기린을 예쁘게 색칠해 볼까?']);
    expect(L.chainFind('과')).toBe('과로 시작하는 말을 찾아볼까?');
    expect(L.chainFind('발')).toBe('발로 시작하는 말을 찾아볼까?');
    expect(L.chainFind('국')).toBe('국으로 시작하는 말을 찾아볼까?');
    expect(topic('고래')).toBe('는'); expect(topic('기린')).toBe('은');
  });
});

describe('저장 마이그레이션 v1 → v3', () => {
  it('1차 기록과 설정을 잃지 않음', () => {
    const v1 = { schema: 1, settings: { voice: true, voiceRate: 0.8, sfx: false, useAudioFiles: true, fastHints: false, difficulty: 2 },
      puzzle: { step: 2, sinceChange: 1, changes: [], history: [{ wordId: 'girin', step: 1, timeMs: 2000, wrongDrops: 0, hintLevel: 0, listens: 2, firstPickCorrect: true, at: 1 }] } };
    const v2 = migrate(v1, () => 2);
    expect(v2.schema).toBe(4);
    expect(v2.settings.voiceRate).toBe(0.8);
    expect(v2.settings.difficulty).toEqual({ puzzle: 2, match: 'auto', sentence: 'auto', chain: 'auto' });
    expect(v2.games.puzzle.step).toBe(2);
    expect(v2.games.puzzle.history[0]).toMatchObject({ game: 'puzzle', items: ['girin'], size: 2 });
    expect(v2.games.match.step).toBe(1);
  });
  it('알 수 없는 데이터는 기본값', () => { expect(migrate({ foo: 1 }, () => 2).schema).toBe(4); });
});
