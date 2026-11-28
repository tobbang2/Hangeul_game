// 낱말 데이터 검증(순수 함수). 테스트와 scripts/validate-content.ts가 함께 쓴다.
// (한 글자 낱말은 '해요'의 해처럼 겹치는 경우가 많아 수수께끼 포함 검사를 하지 않는다)
// 필수 항목, ID 중복, 그림 존재·구조, 글꼴(2350자) 밖 글자, 발음 표기 누락, 수수께끼 규칙, 게임×단계별 출제 풀 크기.
import type { WordData } from './wordData';
import { wordInfo } from './wordData';
import { soundChanges } from './hangul';
import { KS2350 } from './ks2350';
import { STEPS } from '../engines/puzzle/difficulty';
import { MATCH_STEPS } from '../engines/match/difficulty';
import { SENT_STEPS } from '../engines/sentence/difficulty';
import { sentencePool } from '../engines/sentence/round';
import { SENTENCES, checkSentence } from './sentences';

export const MIN_POOL = 30;
export const MAX_SVG_BYTES = 6000;

export interface PoolRow { game: string; step: string; size: number }
export interface Report { errors: string[]; warnings: string[]; pools: PoolRow[] }

export function puzzlePool(words: WordData[], step: number) {
  const p = STEPS[step];
  return words.filter(w => w.games.puzzle && w.pronunciationMatches && wordInfo(w).count >= p.minSyl && wordInfo(w).count <= p.maxSyl);
}
export function matchPool(words: WordData[], step: number) {
  const s = MATCH_STEPS[step];
  return words.filter(w => w.games.match && (s.mode !== 'riddle' || (w.riddle?.length ?? 0) > 0));
}

export function validateContent(words: WordData[], svgs: Record<string, string>): Report {
  const errors: string[] = [], warnings: string[] = [];
  const ids = new Set<string>();
  for (const w of words) {
    const at = `${w.id}(${w.text})`;
    if (ids.has(w.id)) errors.push(`ID 중복: ${at}`);
    ids.add(w.id);
    if (!/^[a-z][a-z0-9-]*$/.test(w.id)) errors.push(`ID 형식: ${at}`);
    if (!w.meaning.trim()) errors.push(`뜻 없음: ${at}`);
    for (const c of w.text) if (!KS2350.has(c)) errors.push(`글꼴(2350자) 밖 글자 '${c}': ${at}`);
    const ch = soundChanges(w.text, w.pos !== 'noun');
    if (ch.length && !w.pron) errors.push(`이어 읽으면 소리가 바뀌는데 발음 표기 없음: ${at} (${ch.join(', ')})`);
    if (w.riddle) {
      if (w.riddle.length < 2 || w.riddle.length > 3) errors.push(`수수께끼 단서는 2~3개: ${at}`);
      if (w.text.length > 1 && w.riddle.some(r => r.includes(w.text))) errors.push(`수수께끼에 정답 낱말이 들어 있음: ${at}`);
    }
    const svg = svgs[w.id];
    if (!svg) { errors.push(`그림 없음: ${at}`); continue; }
    if (!svg.includes('viewBox="0 0 240 240"')) errors.push(`그림 viewBox가 240×240이 아님: ${at}`);
    for (const g of ['body', 'detail']) if (!svg.includes(`id="${g}"`)) errors.push(`그림에 #${g} 그룹 없음: ${at}`);
    if (svg.length > MAX_SVG_BYTES) warnings.push(`그림이 큼(${svg.length}B): ${at}`);
  }
  // 문장 퍼즐: 뜻 검사(동사의 틀), 중복, 블록 그림
  const sids = new Set<string>();
  for (const s of SENTENCES) {
    if (sids.has(s.id)) errors.push(`문장 중복: ${s.text}`);
    sids.add(s.id);
    checkSentence(s).forEach(e => errors.push(`문장 '${s.text}': ${e}`));
    s.blocks.forEach(b => { if (!svgs[b.wordId]) errors.push(`문장 블록 그림 없음: ${b.wordId}`); });
  }
  const used = new Set([...ids, ...SENTENCES.flatMap(s => s.blocks.map(b => b.wordId))]);
  for (const id of Object.keys(svgs)) if (!used.has(id)) warnings.push(`쓰이지 않는 그림: ${id}.svg`);

  const pools: PoolRow[] = [
    ...STEPS.map((p, i) => ({ game: '퍼즐', step: p.label, size: puzzlePool(words, i).length })),
    ...MATCH_STEPS.map((s, i) => ({ game: '짝 맞추기', step: s.label, size: matchPool(words, i).length })),
    ...SENT_STEPS.map(st => ({ game: '문장 퍼즐', step: st.label, size: sentencePool(st).length })),
    { game: '색칠', step: '전체', size: words.filter(w => w.games.coloring).length },
  ];
  pools.forEach(r => { if (r.size < MIN_POOL) errors.push(`출제 풀이 ${MIN_POOL}개 미만: ${r.game} ${r.step} = ${r.size}`); });
  return { errors, warnings, pools };
}
