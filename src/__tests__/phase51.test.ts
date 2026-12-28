// 5.1차: 끝말잇기 + 낱말 99개 + 강아지 이름 + 저장 schema 4
import { describe, it, expect, vi } from 'vitest';
import { HintScheduler } from '../engines/hints';
import { WORD_DATA } from '../content/wordData';
import { syllables } from '../content/hangul';
import { buildGraph, cardWords, canFollow, canLead, startWords, first, last, spokenFirst, confusable } from '../engines/chain/graph';
import { createChainRound, pickDistractors } from '../engines/chain/round';
import { CHAIN_STEPS } from '../engines/chain/difficulty';
import { defaultData, migrate } from '../storage/store';
import { allLines, chainLines, norm, L, DOG } from '../audio/lines';
import { chainListening, roundsThisWeek } from '../parent/stats';
import { rewardLines } from '../reward/rewardLines';
import type { WordEntry } from '../content/words';

const byText = (t: string) => WORD_DATA.find(w => w.text === t)!;
const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const g = buildGraph(WORD_DATA), pool = cardWords(WORD_DATA);

describe('낱말 99개 추가', () => {
  it('99개를 더해 442개 이상, 새 낱말 모두 명사', () => {
    expect(WORD_DATA.length).toBeGreaterThanOrEqual(442);
    for (const t of ['리본', '소나기', '박수', '라디오', '유치원', '주전자', '산타', '고릴라']) expect(byText(t)?.pos).toBe('noun');
  });
  it('가족 낱말 원칙: 누나·오빠·동생·가족은 넣지 않음', () => {
    for (const t of ['누나', '오빠', '동생', '가족']) expect(WORD_DATA.some(w => w.text === t)).toBe(false);
  });
});

describe('소리 기준 연결', () => {
  it('끝 글자가 바뀌어 들리는 낱말에서는 잇지 않음(국수 [국쑤], 박수 [박쑤])', () => {
    expect(canLead(byText('국수'))).toBe(false);
    expect(canLead(byText('박수'))).toBe(false);
    expect(g.next.get(byText('국수').id)).toEqual([]);
  });
  it('첫 글자가 바뀌어 들리는 낱말로는 잇지 않음(악어 [아거], 할아버지 [하라버지])', () => {
    expect(canFollow(byText('악어'))).toBe(false);
    expect(canFollow(byText('할아버지'))).toBe(false);
    expect([...g.next.values()].flat().some(w => w.text === '악어')).toBe(false);
  });
  it('이어지는 짝은 모두 끝 글자 = 첫 글자', () => {
    for (const [id, ns] of g.next) for (const n of ns) expect(first(n)).toBe(last(g.byId.get(id)!));
  });
  it('한 글자 낱말은 잇지 않음', () => {
    expect(g.words.every(w => syllables(w.text).length >= 2)).toBe(true);
  });
  it('단계마다 시작 낱말이 충분함(같은 판 반복 방지)', () => {
    for (const s of CHAIN_STEPS) expect(startWords(g, s.links).length).toBeGreaterThanOrEqual(50);
  });
});

describe('한 판 만들기', () => {
  it('막다른 길 없이 끝까지, 정답은 단계마다 하나', () => {
    for (const s of CHAIN_STEPS) for (let k = 0; k < 150; k++) {
      const r = createChainRound(g, pool, s, {}, seeded(k * 7 + s.step));
      expect(r.words.length).toBe(s.links + 1);
      expect(new Set(r.words.map(w => w.text)).size).toBe(r.words.length);
      r.stages.forEach((st, i) => {
        expect(st.target).toBe(last(r.words[i]));
        expect(first(st.answer)).toBe(st.target);
        expect(st.options.length).toBe(s.cards);
        // 찾는 소리로 시작하거나 그렇게 들리는 카드는 정답 하나뿐
        expect(st.options.filter(o => first(o) === st.target || spokenFirst(o) === st.target)).toEqual([st.answer]);
        // 그림이 겹치는 짝은 한 화면에 두지 않음
        st.options.forEach(a => st.options.forEach(b => expect(confusable(a, b)).toBe(false)));
      });
    }
  });
  it('오답 종류: 안쪽 글자(치과)·비슷한 소리', () => {
    const ds = pickDistractors('과', byText('과자'), ['inside', 'far'], pool, new Set(), seeded(3));
    expect(syllables(ds.find(d => d.kind === 'inside')!.w.text).slice(1)).toContain('과');   // 사과·치과처럼 뒤에 '과'
    const ds2 = pickDistractors('자', byText('자동차'), ['similar', 'far'], pool, new Set(), seeded(5));
    expect(ds2.map(d => d.kind)).toEqual(['similar', 'far']);
    expect(['작', '잔', '잘', '잠', '장', '저', '쟈', '차', '짜']).toContain(first(ds2[0].w));
  });
  it('새 낱말·복습 낱말을 더 자주(기억이 있으면 덜 나옴)', () => {
    const s = CHAIN_STEPS[0];
    const mem = Object.fromEntries(g.words.slice(0, 150).map(w => [w.id, { box: 5, seen: 3, last: 0, due: Date.now() + 9e9 }]));
    let known = 0;
    for (let k = 0; k < 300; k++) known += createChainRound(g, pool, s, mem, seeded(k)).words.filter(w => mem[w.id]).length;
    let base = 0;
    for (let k = 0; k < 300; k++) base += createChainRound(g, pool, s, {}, seeded(k)).words.filter(w => mem[w.id]).length;
    expect(known).toBeLessThan(base);
  });
});

describe('저장 schema 4', () => {
  it('기본값에 끝말잇기 칸', () => {
    const d = defaultData();
    expect(d.schema).toBe(4);
    expect(d.games.chain.step).toBe(0);
    expect(d.settings.difficulty.chain).toBe('auto');
  });
  it('3 → 4: 기록을 지키고 끝말잇기 칸을 더함', () => {
    const v3 = { ...defaultData(), schema: 3 } as unknown as Record<string, unknown>;
    const games = { ...(v3.games as object) } as Record<string, unknown>; delete games.chain; v3.games = games;
    const words = { ...(v3.words as object), puzzle: { sagwa: { box: 3, seen: 2, last: 1, due: 2 } } } as Record<string, unknown>; delete words.chain; v3.words = words;
    const settings = { ...(v3.settings as object), difficulty: { puzzle: 2, match: 'auto', sentence: 'auto' } } as Record<string, unknown>; v3.settings = settings;
    const d = migrate(v3, () => 2);
    expect(d.schema).toBe(4);
    expect(d.words.puzzle.sagwa.box).toBe(3);
    expect(d.settings.difficulty.puzzle).toBe(2);
    expect(d.settings.difficulty.chain).toBe('auto');
    expect(d.games.chain.history).toEqual([]);
    expect(d.words.chain).toEqual({});
  });
});

describe('음성 목록·보호자 화면', () => {
  it('끝말잇기 안내·글자 소리·강아지 이름이 녹음 목록에 들어감', () => {
    const all = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    for (const t of [L.roomChain, L.chainIntro, ...L.dogHello]) expect(all.has(norm(t))).toBe(true);
    const c = chainLines(WORD_DATA);
    for (const t of [...c.lead, ...c.find, ...c.starts]) expect(all.has(norm(t))).toBe(true);
    expect(c.lead).toContain('사과! 끝소리는 과!');
    expect(c.find).toContain('과로 시작하는 말을 찾아볼까?');
    expect(c.starts).toContain('치과는 치로 시작해.');
    expect(DOG).toBe('멍이');
    expect(L.chainIntro).toContain('멍이');
  });
  it('첫소리 듣기 지표: 한 번에 이은 수 / 이은 수', () => {
    const d = defaultData(), now = Date.now();
    d.games.chain.history.push({ game: 'chain', items: ['a'], size: 4, step: 2, timeMs: 1, wrongDrops: 1, hintLevel: 0, listens: 1, firstPickCorrect: true, silentCorrect: 3, at: now });
    expect(chainListening(d, now)).toEqual({ hit: 3, total: 4, rounds: 1 });
    expect(roundsThisWeek(d, now).chain).toBe(1);
  });
});

describe('녹음 묶음 따로 받기(5.1차)', () => {
  it('서비스 워커 미리 받기 목록에서 녹음 묶음만 뺀다', async () => {
    const { precacheList } = await import('../../scripts/vite-pwa');
    expect(precacheList(['index.html', 'sw.js', 'audio/pack.json', 'audio/pack-talk.mp3', 'audio/pack-guide.mp3', 'audio/voice.json', 'assets/a.js']))
      .toEqual(['index.html', 'audio/pack.json', 'audio/voice.json', 'assets/a.js']);
  });
  it('서비스 워커는 녹음 캐시(hangul-voice-)를 지우지도, 거기서 찾아 주지도 않는다(찾는 것은 앱이 직접)', async () => {
    const sw = (await import('../../scripts/sw-template.js?raw')).default as string;
    expect(sw).toContain("k.startsWith('hangul-play-')");
    expect(sw).not.toContain("startsWith('hangul-voice-')");
    expect(sw).not.toContain('caches.match(req');   // 다른 저장소의 옛 녹음을 내주지 않는다(2026-12-28)
  });
});

describe('5.1차 보호자 피드백: 소리·멘트·냥이', () => {
  it('고양이 이름 냥이, 인사에 둘 다', async () => {
    const { CAT } = await import('../content/name');
    expect(CAT).toBe('냥이');
    expect(L.greet).toContain('멍이'); expect(L.greet).toContain('냥이');
    expect(L.catHello.length).toBeGreaterThan(0);
  });
  it('줄인 멘트는 녹음 목록에서도 빠짐', () => {
    const all = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    for (const t of ['오늘은 어떤 놀이를 해 볼까?', '이번엔 뭐 하고 놀까?', '또 할래!', '와, 거의 다 칠했어!', '어? 다시 한번 들어 볼까?']) expect(all.has(t)).toBe(false);
  });
  it('색칠: 모든 색칠 낱말의 글자 소리와 완성 낱말이 녹음 목록에 있음', () => {
    const all = new Set(allLines(WORD_DATA).map(x => norm(x.text)));
    for (const w of WORD_DATA.filter(x => x.games.coloring)) { expect(all.has(norm(w.text))).toBe(true); for (const s of Array.from(w.text)) expect(all.has(s)).toBe(true); }
    expect(L.colorIntro('굽다', false)).toEqual(['굽다! 예쁘게 색칠해 볼까?']);
    expect(L.colorIntro('김밥')).toEqual(['김밥을 예쁘게 색칠해 볼까?']);
  });
});

describe('소리 시험 설정', () => {
  it('자막은 기본 꺼짐, 옛 저장에 없으면 기본값으로', () => {
    expect(defaultData().settings.captions).toBe(false);
    const old = defaultData() as unknown as { settings: Record<string, unknown> };
    delete old.settings.captions;
    expect(migrate(old, () => 2).settings.captions).toBe(false);
  });
});

describe('5.1차 4회: 보상 화면은 배운 말만', () => {
  const w = (text: string, meaning = `${text} 뜻`) => ({ id: text, text, meaning } as unknown as WordEntry);
  it('칭찬 문장 없이 낱말·뜻만 읽는다', () => {
    expect(rewardLines([w('감자')])).toEqual(['감자', '감자 뜻']);
    expect(rewardLines([w('감자')], undefined, true)).toEqual(['감자 뜻']);
    expect(rewardLines([w('사과'), w('배')])).toEqual(['사과', '배']);
    expect(rewardLines([w('사과')], ['사과가 빨개요.'])).toEqual(['사과가 빨개요.']);
    const all = [rewardLines([w('감자')]), rewardLines([w('사과'), w('배')])].flat();
    for (const c of L.cheers) expect(all).not.toContain(c);
  });
  it('끝까지 쭉 이었어·별 주머니 말은 없앴다', () => {
    expect('chainDone' in L).toBe(false);
    expect('starJar' in L).toBe(false);
  });
});

describe('5.1차 5회: 집으로 나간 뒤 힌트가 다시 켜지지 않는다', () => {
  it('dispose 뒤에는 start·resume이 힌트를 부르지 않는다', async () => {
    vi.useFakeTimers();
    const got: number[] = [];
    const h = new HintScheduler({ waits: [100, 100] }, l => got.push(l));
    h.start();
    h.dispose();
    h.start(); h.resume(); h.touch();   // 늦게 끝난 안내 말이 부르는 경우
    vi.advanceTimersByTime(1000);
    expect(got).toEqual([]);
    h.revive(); h.start();
    vi.advanceTimersByTime(150);
    expect(got).toEqual([1]);
    vi.useRealTimers();
  });
});
