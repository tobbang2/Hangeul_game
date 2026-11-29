import { describe, it, expect } from 'vitest';
import { makeDirector, TAGS } from '../audio/direction';
import { allLines, L } from '../audio/lines';
import { WORD_DATA } from '../content/wordData';

describe('녹음 연출(ElevenLabs 태그·문장부호)', () => {
  const d = makeDirector(WORD_DATA);
  const all = allLines(WORD_DATA);
  it('글자·낱말·문장 퍼즐은 태그도 문장부호 변화도 없다', () => {
    for (const l of all.filter(x => ['음절', '낱말', '문장', '덩어리'].includes(x.kind))) {
      const r = d(l); expect(r.tag).toBe(''); expect(r.spoken).toBe(l.text);
    }
  });
  it('태그는 정해진 다섯 가지만, 설명·대사에는 모두 붙는다', () => {
    const allowed = new Set(Object.values(TAGS));
    for (const l of all) { const r = d(l); if (r.tag) expect(allowed.has(r.tag as never)).toBe(true); }
    for (const l of all.filter(x => x.kind === '뜻' || x.kind === '수수께끼')) expect(d(l).tag).not.toBe('');
  });
  it('문장부호는 숨 고르기(…)만 더하고 글자는 바꾸지 않는다', () => {
    for (const l of all) { const r = d(l); expect(r.spoken.replace(/\s?…\s?/g, ' ').replace(/\s+/g, ' ').trim()).toBe(l.text.replace(/\s+/g, ' ').trim()); }
    expect(d({ kind: '수수께끼', text: '귀가 길어요. 높이 뛰어요.' }).spoken).toBe('귀가 길어요. … 높이 뛰어요.');
    expect(d({ kind: '칭찬', text: L.cheers[0] }).tag).toBe(TAGS.excited);
    expect(d({ kind: '안내', text: L.restAsk }).tag).toBe(TAGS.soft);
  });
});
