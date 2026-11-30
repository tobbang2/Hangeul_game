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
  it('태그는 [playfully] 하나만(2026-11-30 크레딧 절약), 수수께끼에 붙고 뜻에는 없다', () => {
    for (const l of all) { const r = d(l); if (r.tag) expect(r.tag).toBe('[playfully]'); }
    for (const l of all.filter(x => x.kind === '수수께끼')) expect(d(l).tag).toBe('[playfully]');
    for (const l of all.filter(x => x.kind === '뜻')) expect(d(l).tag).toBe('');
  });
  it('녹음하는 글은 화면 글자 그대로(문장부호 다듬기 없음), 칭찬·쉬자는 태그 없음', () => {
    for (const l of all) expect(d(l).spoken).toBe(l.text);
    expect(d({ kind: '칭찬', text: L.cheers[0] }).tag).toBe(TAGS.warm);
    expect(d({ kind: '안내', text: L.restAsk }).tag).toBe(TAGS.warm);
  });
});
