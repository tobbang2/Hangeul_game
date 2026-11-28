// 낱말 데이터(순수 데이터: 그림 import 없음). 음성 생성 스크립트 등 Node에서도 읽는다.
// 계산할 수 있는 값(음절, 받침 등)은 여기 적지 않고 wordInfo()로 구한다.
import { syllables, hasBatchim, hasDoubleBatchim } from './hangul';
import { WORD_TABLE } from './wordList';

const all = { coloring: true, puzzle: true, match: true };

export type Category = 'animal' | 'sea' | 'insect' | 'plant' | 'object' | 'food' | 'vehicle' | 'toy' | 'action' | 'feeling' | 'quality' | 'concept'
  | 'person' | 'body' | 'place' | 'mimetic';
export type AssetStatus = 'placeholder' | 'draft' | 'final';

export type Tier = 'core' | 'ext';

export interface WordData {
  id: string;               // 동음이의어는 bae-pear, bae-boat 처럼 뜻을 붙인다
  text: string;             // 표기
  pos: 'noun' | 'verb' | 'adjective' | 'adverb';
  category: Category;
  tier: Tier;               // 기본(먼저 소개) / 확장
  meaning: string;          // 강아지가 들려줄 짧은 설명
  riddle?: string[];        // 수수께끼 단서(쉬운 것 → 결정적인 것)
  pron?: string;            // 표준 발음(표기와 다를 때만)
  pronunciationMatches: boolean; // 표기와 발음이 같은가(= pron 없음). 퍼즐은 같은 낱말만 쓴다
  scene?: 'dog';            // 강아지가 연기하는 그림(행동·감정·성질·몸)
  polite?: string;          // 해요체(동사·형용사, 문장 퍼즐 블록): 먹다 → 먹어요
  tags: string[];           // 성질(food, drink, wear …)과 동사의 틀(s:ani, o:food, p:place …)
  assetStatus: AssetStatus;
  games: { coloring: boolean; puzzle: boolean; match: boolean };
}

const CAT: Record<string, Category> = {
  an: 'animal', se: 'sea', in: 'insect', pl: 'plant', fo: 'food', ob: 'object', ve: 'vehicle', to: 'toy',
  ac: 'action', fe: 'feeling', qu: 'quality', co: 'concept', pe: 'person', bo: 'body', pa: 'place', mi: 'mimetic',
};
/** 범주에서 저절로 따라오는 성질 */
const CAT_TAGS: Partial<Record<Category, string[]>> = {
  animal: ['ani'], sea: ['ani'], insect: ['ani'], person: ['ani', 'person'], food: ['food'], vehicle: ['ride'],
};
const POS: Record<string, WordData['pos']> = { n: 'noun', v: 'verb', a: 'adjective', d: 'adverb' };

/** 원본 표(wordList.ts) 한 줄 → WordData */
export function parseRow(line: string): WordData {
  const [id, text, cat, pos, tier, pron, meaning, riddle, polite, tagStr] = line.split('|').map(x => x.trim());
  const category = CAT[cat];
  if (!id || !text || !category || !POS[pos] || !meaning) throw new Error(`낱말 표 오류: ${line}`);
  return {
    id, text, category, pos: POS[pos], tier: tier === 'x' ? 'ext' : 'core', meaning,
    riddle: riddle ? riddle.split('/').map(x => x.trim()).filter(Boolean) : undefined,
    pron: pron && pron !== '-' ? pron : undefined,
    pronunciationMatches: !pron || pron === '-',
    scene: category === 'action' || category === 'feeling' || category === 'quality' || category === 'body' ? 'dog' : undefined,
    polite: polite && polite !== '-' ? polite : undefined,
    tags: [...(CAT_TAGS[category] ?? []), ...(tagStr ? tagStr.split(',').map(x => x.trim()).filter(Boolean) : [])]
      .filter(t => !(t === 'food' && tagStr?.includes('drink'))),
    assetStatus: 'draft',
    games: { ...all },
  };
}

export const WORD_DATA: WordData[] = WORD_TABLE.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).map(parseRow);

/** 같은 표기의 다른 낱말(배: 과일/탈것). 한 판에 함께 내지 않는다. */
export const sameText = (a: WordData, b: WordData) => a !== b && a.text === b.text;

export function wordInfo(w: { text: string }) {
  const syl = syllables(w.text);
  return {
    syllables: syl,
    count: syl.length,
    batchimCount: syl.filter(hasBatchim).length,
    doubleBatchim: syl.some(hasDoubleBatchim),
  };
}
