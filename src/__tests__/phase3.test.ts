import { describe, it, expect } from 'vitest';
import { makeZip, readZip } from '../storage/zip';
import { allLines, L, norm } from '../audio/lines';
import { WORD_DATA } from '../content/wordData';
import { COLORS, TOOL_NAMES, PALETTE } from '../content/colors';

describe('백업 zip', () => {
  it('만들고 다시 읽으면 내용이 같음(한글 이름 포함)', async () => {
    const files = [
      { name: 'backup.json', data: new TextEncoder().encode(JSON.stringify({ a: '연아', n: 1 })) },
      { name: 'art/1-t.jpg', data: new Uint8Array([255, 216, 1, 2, 3, 255, 217]) },
      { name: '그림/큰.jpg', data: new Uint8Array(5000).map((_, i) => i % 251) },
    ];
    const back = readZip(await makeZip(files).arrayBuffer());
    expect(back.map(f => f.name)).toEqual(files.map(f => f.name));
    back.forEach((f, i) => expect(Array.from(f.data)).toEqual(Array.from(files[i].data)));
  });
  it('zip이 아니면 알기 쉬운 오류', () => { expect(() => readZip(new Uint8Array([1, 2, 3]).buffer)).toThrow('백업 파일이 아닙니다'); });
});

describe('색칠 문장', () => {
  const lines = new Set(allLines(WORD_DATA).map(l => norm(l.text)));
  it('색 이름·효과 이름·낱말별 색칠 안내가 녹음 목록에 있음', () => {
    COLORS.forEach(c => expect(lines.has(c.n)).toBe(true));
    TOOL_NAMES.forEach(n => expect(lines.has(n)).toBe(true));
    expect(COLORS.length).toBe(42);
    expect(new Set(COLORS.map(c => c.n)).size).toBe(COLORS.length);
    expect(PALETTE.every(row => row.length === 3)).toBe(true);
    WORD_DATA.forEach(w => expect(lines.has(norm(L.colorIntro(w.text)))).toBe(true));
    [L.colorName, L.colorAlmost, L.colorMore, L.colorSaved, L.galleryIntro, L.galleryEmpty, L.roomColor, L.roomGallery].forEach(t => expect(lines.has(norm(t))).toBe(true));
  });
});
