import { describe, it, expect } from 'vitest';
import { WORD_DATA } from '../content/wordData';
import { SENTENCES, parseSentence, particle, checkSentence, frameOf, wordById } from '../content/sentences';
import { createSentenceRound, canPlace, isCanonical, nextMove, pickDistractor, sentencePool } from '../engines/sentence/round';
import { SENT_STEPS, sentenceSmoothTime } from '../engines/sentence/difficulty';
import { migrate, defaultData } from '../storage/store';
import { allLines, norm, NAME } from '../audio/lines';

let seed = 5; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('4.5차 낱말', () => {
  it('동사·형용사는 모두 해요체가 있고, 명사는 없음', () => {
    for (const w of WORD_DATA) {
      if (w.pos === 'verb' || w.pos === 'adjective') expect(w.polite, w.text).toMatch(/요$/);
      else expect(w.polite).toBeUndefined();
    }
  });
  it('새 범주와 동음이의어(배 셋, 눈 둘)', () => {
    for (const c of ['person', 'body', 'place', 'mimetic']) expect(WORD_DATA.some(w => w.category === c)).toBe(true);
    expect(WORD_DATA.filter(w => w.text === '배').map(w => w.id).sort()).toEqual(['bae-belly', 'bae-boat', 'bae-pear']);
    expect(WORD_DATA.filter(w => w.text === '눈').length).toBe(2);
  });
  it('뜻은 5~6세 수준: 대부분 두 문장 이상 또는 이유·연결 표현', () => {
    const rich = WORD_DATA.filter(w => /[.!?] .+/.test(w.meaning) || /(서|고|는데|면|지만|려고|도록) /.test(w.meaning)).length;
    expect(rich / WORD_DATA.length).toBeGreaterThan(0.7);
  });
});

describe('문장 만들기', () => {
  it('조사 자동', () => {
    expect(particle('토끼', 'S')).toBe('가'); expect(particle('곰', 'S')).toBe('이');
    expect(particle('사과', 'O')).toBe('를'); expect(particle('당근', 'O')).toBe('을');
    expect(particle('붓', 'T')).toBe('으로'); expect(particle('연필', 'T')).toBe('로'); expect(particle('가위', 'T')).toBe('로');
    expect(particle('밭', 'P')).toBe('에서'); expect(particle('상자', 'A')).toBe('에');
  });
  it('문장 글자', () => {
    expect(parseSentence('S:tokki P:bat O:danggeun V:meokda').text).toBe('토끼가 밭에서 당근을 먹어요.');
    expect(parseSentence('S:yeona O:sagwa V:meokda').text).toBe(`${NAME}가 사과를 먹어요.`);
    expect(parseSentence('S:hwaga T:but O:geurim V:geurida').text).toBe('화가가 붓으로 그림을 그려요.');
  });
  it('문장 목록 약 200개, 모두 뜻이 맞음', () => {
    expect(SENTENCES.length).toBeGreaterThanOrEqual(200);
    SENTENCES.forEach(s => expect(checkSentence(s), s.text).toEqual([]));
    expect(new Set(SENTENCES.map(s => s.id)).size).toBe(SENTENCES.length);
  });
  it('뜻 검사가 틀린 문장을 잡음', () => {
    expect(checkSentence(parseSentence('S:tokki O:uyu V:meokda'))).not.toEqual([]);      // 우유는 마시는 것
    expect(checkSentence(parseSentence('S:sagwa O:tokki V:meokda'))).not.toEqual([]);    // 사과는 먹는 주체가 아님
    expect(checkSentence(parseSentence('S:halmeoni O:bap V:meokda'))).not.toEqual([]);   // 높임말 필요
    expect(checkSentence(parseSentence('S:appa V:meokda'))).not.toEqual([]);             // 목적어 필요
  });
  it('단계별 풀 30개 이상', () => SENT_STEPS.forEach(s => expect(sentencePool(s).length, s.label).toBeGreaterThanOrEqual(30)));
});

describe('문장 퍼즐 한 판', () => {
  it('엉뚱한 블록은 동사와 뜻이 안 맞고, 어느 칸에도 못 놓음', () => {
    const st = SENT_STEPS[2];
    for (const s of sentencePool(st)) {
      const r = createSentenceRound(s, st, rng);
      const d = r.tray.filter(b => b.distractor);
      expect(d.length).toBe(1);
      const need = frameOf(wordById(s.blocks.at(-1)!.wordId)!).o;
      expect(wordById(d[0].wordId)!.tags).not.toContain(need);
      for (let i = 0; i < s.size; i++) expect(canPlace(r, Array(s.size).fill(undefined), i, d[0].key)).toBe(false);
    }
    expect(pickDistractor(SENTENCES.find(s => s.hasObject)!, rng)).not.toBeNull();
  });
  it('기본 단계는 정해진 순서만, 글자 중심 단계는 서술어가 끝이면 어떤 순서든', () => {
    const s = parseSentence('S:tokki P:bat O:danggeun V:meokda');
    const fixed = createSentenceRound(s, SENT_STEPS[3], rng);
    expect(fixed.orders.length).toBe(1);
    expect(canPlace(fixed, [undefined, undefined, undefined, undefined], 0, 'b2')).toBe(false);
    const free = createSentenceRound(s, SENT_STEPS[4], rng);
    expect(free.orders.length).toBe(6);   // 앞 세 덩어리 3! = 6
    expect(canPlace(free, [undefined, undefined, undefined, undefined], 0, 'b2')).toBe(true);    // "당근을 …"으로 시작
    expect(canPlace(free, [undefined, undefined, undefined, undefined], 0, 'b3')).toBe(false);   // 서술어는 맨 앞에 못 옴
    expect(isCanonical(free, ['b0', 'b1', 'b2', 'b3'])).toBe(true);
    expect(isCanonical(free, ['b2', 'b0', 'b1', 'b3'])).toBe(false);
  });
  it('도움: 놓인 블록과 맞는 다음 수', () => {
    const s = parseSentence('S:goyangi O:uyu V:masida');
    const r = createSentenceRound(s, SENT_STEPS[1], rng);
    expect(nextMove(r, [undefined, undefined, undefined])).toEqual({ slot: 0, key: 'b0' });
    expect(nextMove(r, ['b0', undefined, undefined])).toEqual({ slot: 1, key: 'b1' });
  });
  it('처음부터 정답 순서로 놓여 있지 않음', () => {
    for (let i = 0; i < 50; i++) {
      const r = createSentenceRound(SENTENCES[i], SENT_STEPS[1], rng);
      expect(r.tray.map(b => b.key).join()).not.toBe(r.orders[0].join());
    }
  });
  it('기대 시간은 블록 수·단계에 따라', () => {
    const base = { game: 'sentence' as const, items: [], timeMs: 0, wrongDrops: 0, hintLevel: 0, listens: 1, firstPickCorrect: true, at: 0 };
    expect(sentenceSmoothTime({ ...base, size: 4, step: 4 })).toBeGreaterThan(sentenceSmoothTime({ ...base, size: 2, step: 0 }));
  });
});

describe('저장·음성', () => {
  it('schema 3 그대로, 문장 퍼즐 칸은 없으면 채움', () => {
    const old = { ...defaultData() } as unknown as Record<string, Record<string, unknown>>;
    delete old.games.sentence; delete old.words.sentence;
    delete (old.settings as Record<string, unknown>).puzzleMode;
    const d = migrate(old, () => 2);
    expect(d.games.sentence.step).toBe(0);
    expect(d.words.sentence).toEqual({});
    expect(d.settings.puzzleMode).toBe('choose');
  });
  it('문장은 통째로, 블록은 따로 녹음 목록에', () => {
    const lines = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    for (const s of SENTENCES) {
      expect(lines.has(norm(s.text))).toBe(true);
      s.blocks.forEach(b => expect(lines.has(norm(b.text))).toBe(true));
    }
  });
});
