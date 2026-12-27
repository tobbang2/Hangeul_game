// 주제 낱말 90개(전통·명절, 흉내말, 반대말·성질, 부엌·욕실, 동물 친구, 자연·우주, 맛있는 음식, 악기, 옷·꾸미기)
import { describe, it, expect } from 'vitest';
import themeExtra from '../content/words/theme-extra';
import themeMore from '../content/words/theme-more';
import { WORD_DATA, parseRow } from '../content/wordData';
import { AVOID_TOGETHER, OPPOSITES } from '../content/wordList';
import { allLines, L, norm } from '../audio/lines';

const rows = `${themeExtra.trim()}\n${themeMore.trim()}`.split('\n').map(parseRow);
const ids = new Set(WORD_DATA.map(w => w.id));

describe('주제 낱말 90개', () => {
  it('90개 모두 전체 목록에 있고, 앞의 낱말과 겹치지 않음', () => {
    expect(rows.length).toBe(90);
    expect(WORD_DATA.length).toBe(532);
    for (const r of rows) expect(WORD_DATA.filter(w => w.text === r.text).length).toBe(1);
  });
  it('성질 낱말은 해요체가 있고 반대말 짝이 있음', () => {
    const paired = new Set(OPPOSITES.flat());
    for (const r of rows.filter(x => x.category === 'quality')) { expect(r.polite).toMatch(/요$/); expect(paired.has(r.id)).toBe(true); }
  });
  it('함께 내지 않는 짝·반대말 짝의 id가 모두 실제 낱말', () => {
    for (const id of [...AVOID_TOGETHER, ...OPPOSITES].flat()) expect(ids.has(id)).toBe(true);
  });
  it('낱말·뜻·수수께끼가 모두 녹음 목록에 들어감', () => {
    const all = new Set(allLines(WORD_DATA).map(l => norm(l.text)));
    for (const r of rows) for (const t of [r.text, r.meaning, L.riddle(r)]) expect(all.has(norm(t))).toBe(true);
  });
});
