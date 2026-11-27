import { describe, it, expect } from 'vitest';
import { makeZip, readZip } from '../storage/zip';
import { allLines, L, norm } from '../audio/lines';
import { WORD_DATA } from '../content/wordData';
import { COLOR_NAMES, TOOL_NAMES, PRESETS, toneColor, toneName } from '../content/colors';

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
    COLOR_NAMES.forEach(n => expect(lines.has(n)).toBe(true));
    TOOL_NAMES.forEach(n => expect(lines.has(n)).toBe(true));
    expect(PRESETS.length).toBe(14);
    expect(new Set(COLOR_NAMES).size).toBe(COLOR_NAMES.length);
    WORD_DATA.forEach(w => L.colorIntro(w.text).forEach(t => expect(lines.has(norm(t))).toBe(true)));
    [L.colorName, L.colorAlmost, L.colorMore, L.colorSaved, L.galleryIntro, L.galleryEmpty, L.roomColor, L.roomGallery].forEach(t => expect(lines.has(norm(t))).toBe(true));
  });
});

describe('연하게·진하게 슬라이더', () => {
  const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255); };
  it('가운데는 기본 색, 왼쪽일수록 밝고 오른쪽일수록 어둡다', () => {
    for (const p of PRESETS) {
      expect(toneColor(p, 0.5)).toBe(p.c);
      const ts = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map(t => lum(toneColor(p, t)));
      ts.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(ts[i] + 0.5));
      expect(ts[0] - ts[6]).toBeGreaterThan(120);
    }
  });
  it('회색은 흰색부터 검정까지', () => {
    const g = PRESETS.find(p => p.n === '회색')!;
    expect(toneColor(g, 0)).toBe('#ffffff');
    expect(lum(toneColor(g, 1))).toBeLessThan(35);
    expect([toneName(g, 0), toneName(g, 0.5), toneName(g, 1)]).toEqual(['흰색', '회색', '검정']);
  });
});
