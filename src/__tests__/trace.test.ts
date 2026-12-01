import { describe, it, expect } from 'vitest';
import { syllableStrokes, StrokeTracker, split } from '../engines/trace/strokes';
import { WORDS } from '../content/words';
import { NAME_ITEM } from '../content/special';

const walk = (t: StrokeTracker, from = 0, to = t.total, step = 1.5) => {
  for (let s = from; s <= to; s += step) { const L = t.L, p = t.path; let i = 1; while (i < p.length - 1 && L[i] < s) i++;
    const a = p[i - 1], b = p[i], k = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); t.move(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); }
};

describe('따라 그리기 획', () => {
  it('획 수가 교과서 필순과 같다', () => {
    const n = (c: string) => syllableStrokes(c).strokes.length;
    expect([n('가'), n('나'), n('다'), n('라'), n('마'), n('바'), n('사'), n('아'), n('하')]).toEqual([3, 3, 4, 5, 5, 6, 4, 3, 5]);
    expect(n('꼬')).toBe(4); expect(n('왜')).toBe(1 + 2 + 3); expect(n('닭')).toBe(2 + 2 + 3 + 1);
  });
  it('따라 그리기 놀이의 모든 낱말이 획으로 나뉜다', () => {
    for (const w of [...WORDS.filter(x => x.games.coloring), NAME_ITEM]) for (const c of Array.from(w.text)) {
      expect(split(c), `${w.text}의 ${c}`).not.toBeNull();
      expect(syllableStrokes(c).strokes.length, `${w.text}의 ${c}`).toBeGreaterThan(0);
    }
  });
  it('시작점에서 끝까지 따라가면 완료, 끝에서 시작하면 안 된다', () => {
    const p = syllableStrokes('가').strokes[0];
    const t = new StrokeTracker(p, 9);
    expect(t.down(p[p.length - 1][0], p[p.length - 1][1])).toBe(false);   // 끝점부터는 못 한다
    expect(t.down(p[0][0], p[0][1])).toBe(true);
    walk(t);
    expect(t.done).toBe(true);
  });
  it('길을 크게 벗어나면 멈추고, 건너뛰어 끝으로 갈 수 없다', () => {
    const p = syllableStrokes('나').strokes[0];
    const t = new StrokeTracker(p, 9);
    t.down(p[0][0], p[0][1]);
    t.move(90, 10);                          // 엉뚱한 곳
    expect(t.progress).toBeLessThan(5);
    t.move(p[2][0], p[2][1]);                // 끝으로 순간 이동
    expect(t.done).toBe(false);
  });
  it('ㅇ은 한 바퀴를 다 돌아야 끝난다(시작점=끝점이어도)', () => {
    const p = syllableStrokes('아').strokes[0];
    const t = new StrokeTracker(p, 9);
    t.down(p[0][0], p[0][1]);
    walk(t, 0, t.total * 0.3);
    t.move(p[0][0] + 0.5, p[0][1]);          // 시작점(=끝점)으로 돌아와도
    expect(t.done).toBe(false);
    walk(t, t.total * 0.3);
    expect(t.done).toBe(true);
  });
  it('ㅇ은 시계 방향으로 돌아도 된다(2026-12), 곧은 획은 거꾸로 안 된다', () => {
    const p = syllableStrokes('아').strokes[0];
    const t = new StrokeTracker(p, 9);
    const rev = [...p].reverse();
    expect(t.down(rev[0][0], rev[0][1])).toBe(true);
    const r = new StrokeTracker(rev, 9);   // 거꾸로 길을 따라 손가락을 움직인다
    for (let s2 = 0; s2 <= r.total; s2 += 1.5) {
      let i = 1; while (i < rev.length - 1 && r.L[i] < s2) i++;
      const a = rev[i - 1], b = rev[i], k = (s2 - r.L[i - 1]) / ((r.L[i] - r.L[i - 1]) || 1);
      t.move(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
    }
    expect(t.done).toBe(true);
    const line = syllableStrokes('나').strokes[0];
    const u = new StrokeTracker(line, 9);
    expect(u.down(line[line.length - 1][0], line[line.length - 1][1])).toBe(false);
  });
});
