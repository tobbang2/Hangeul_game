// 낱말 데이터(수직 슬라이스용 10개). 세 게임이 함께 쓰는 단일 원본이 될 구조다.
// 계산할 수 있는 값(음절, 받침 등)은 여기 적지 않고 wordInfo()로 구한다.
import { syllables, hasBatchim, hasDoubleBatchim } from './hangul';

import sagwa from '../assets/art/words/sagwa.svg';
import banana from '../assets/art/words/banana.svg';
import gabang from '../assets/art/words/gabang.svg';
import usan from '../assets/art/words/usan.svg';
import nabi from '../assets/art/words/nabi.svg';
import mudangbeolle from '../assets/art/words/mudangbeolle.svg';
import gorae from '../assets/art/words/gorae.svg';
import haepari from '../assets/art/words/haepari.svg';
import tokki from '../assets/art/words/tokki.svg';
import girin from '../assets/art/words/girin.svg';

export type Category = 'animal' | 'sea' | 'insect' | 'plant' | 'object' | 'food' | 'vehicle' | 'toy' | 'action' | 'feeling' | 'quality' | 'concept';
export type AssetStatus = 'placeholder' | 'draft' | 'final';

export interface WordEntry {
  id: string;               // 동음이의어는 bae-pear, bae-boat 처럼 뜻을 붙인다
  text: string;             // 표기
  pos: 'noun' | 'verb' | 'adjective';
  category: Category;
  meaning: string;          // 강아지가 들려줄 짧은 설명
  riddle?: string[];        // 수수께끼 단서(확장 문제 유형용)
  pronunciationMatches: boolean; // 표기와 발음이 같은가(사람이 검증)
  art: string;              // 대표 일러스트(단일 원본 SVG)
  assetStatus: AssetStatus;
  games: { coloring: boolean; puzzle: boolean; match: boolean };
}

const all = { coloring: true, puzzle: true, match: true };

export const WORDS: WordEntry[] = [
  { id: 'sagwa', text: '사과', pos: 'noun', category: 'food', art: sagwa, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '빨갛고 동그란 과일이야. 아삭아삭 맛있어!',
    riddle: ['나는 과일이에요.', '빨갛고 동그래요.', '아삭아삭 소리가 나요.'] },
  { id: 'banana', text: '바나나', pos: 'noun', category: 'food', art: banana, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '길쭉하고 노란 과일이야. 껍질을 까서 먹어.',
    riddle: ['나는 과일이에요.', '길쭉하고 노래요.', '원숭이가 좋아해요.'] },
  { id: 'gabang', text: '가방', pos: 'noun', category: 'object', art: gabang, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '물건을 넣고 다니는 거야. 등에 메고 가.',
    riddle: ['물건을 넣을 수 있어요.', '등에 메요.', '어린이집 갈 때 챙겨요.'] },
  { id: 'usan', text: '우산', pos: 'noun', category: 'object', art: usan, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '비가 올 때 쓰는 거야. 활짝 펴면 비를 막아 줘.',
    riddle: ['비 오는 날 필요해요.', '활짝 펼쳐요.', '머리 위에 들고 다녀요.'] },
  { id: 'nabi', text: '나비', pos: 'noun', category: 'insect', art: nabi, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '알록달록 날개로 꽃 사이를 팔랑팔랑 날아다녀.',
    riddle: ['날개가 네 장이에요.', '꽃을 좋아해요.', '팔랑팔랑 날아요.'] },
  { id: 'mudangbeolle', text: '무당벌레', pos: 'noun', category: 'insect', art: mudangbeolle, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '빨간 등에 까만 점이 콕콕 있는 작은 곤충이야.',
    riddle: ['아주 작은 곤충이에요.', '등이 빨개요.', '까만 점이 있어요.'] },
  { id: 'gorae', text: '고래', pos: 'noun', category: 'sea', art: gorae, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '바다에 사는 아주아주 큰 동물이야. 머리로 물을 뿜어!',
    riddle: ['바다에 살아요.', '아주아주 커요.', '머리 위로 물을 뿜어요.'] },
  { id: 'haepari', text: '해파리', pos: 'noun', category: 'sea', art: haepari, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '바다에서 둥실둥실 떠다녀. 다리가 길쭉길쭉해.',
    riddle: ['바다에 살아요.', '몸이 말랑말랑해요.', '둥실둥실 떠다녀요.'] },
  { id: 'tokki', text: '토끼', pos: 'noun', category: 'animal', art: tokki, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '귀가 길쭉하고 깡충깡충 뛰어다녀.',
    riddle: ['귀가 아주 길어요.', '깡충깡충 뛰어요.', '당근을 좋아해요.'] },
  { id: 'girin', text: '기린', pos: 'noun', category: 'animal', art: girin, assetStatus: 'draft', games: all, pronunciationMatches: true,
    meaning: '목이 아주 길어. 높은 나무의 잎을 먹어.',
    riddle: ['목이 아주 길어요.', '노란 몸에 무늬가 있어요.', '높은 나무 잎을 먹어요.'] },
];

export function wordInfo(w: WordEntry) {
  const syl = syllables(w.text);
  return {
    syllables: syl,
    count: syl.length,
    batchimCount: syl.filter(hasBatchim).length,
    doubleBatchim: syl.some(hasDoubleBatchim),
  };
}
