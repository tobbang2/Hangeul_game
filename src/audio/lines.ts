// 앱이 말하는 모든 문장. 화면 코드는 문장을 직접 쓰지 않고 여기서 가져온다.
// allLines()가 전체 목록을 뽑아 주므로, 음성 생성 스크립트가 빠짐없이 녹음할 수 있다.
import type { WordData } from '../content/wordData';
import { syllables, similarSyllables, hasBatchim, decompose } from '../content/hangul';
import { KS2350 } from '../content/ks2350';
import { SENTENCES, ROLE_Q } from '../content/sentences';
import { BASIC } from '../engines/puzzle/round';
import { COLOR_NAMES, TOOL_NAMES } from '../content/colors';

import { NAME, DOG, CAT } from '../content/name';
import { buildGraph, cardWords, spokenFirst, last } from '../engines/chain/graph';
export { NAME, DOG, CAT };

/** 받침에 따라 은/는 */
export const topic = (w: string) => (hasBatchim(Array.from(w).pop() ?? '') ? '은' : '는');
/** 받침에 따라 을/를 */
export const obj = (w: string) => (hasBatchim(Array.from(w).pop() ?? '') ? '을' : '를');
/** 받침에 따라 로/으로(ㄹ 받침은 '로') */
export const ro = (w: string) => { const t = decompose(Array.from(w).pop() ?? '')?.t ?? 0; return t === 0 || t === 8 ? '로' : '으로'; };

/**
 * 대사 원칙(5.1차 다듬기)
 * - 아이에게 말하듯 짧고 따뜻하게, 한 번에 한 가지만 말한다.
 * - 낱말이 들어가는 대사는 낱말마다 문장 하나로 통째 녹음한다(조각을 이어 붙이면 억양이 끊긴다).
 * - 화면에 적힌 글자를 누르면 그 글자를 그대로 읽는다(방 이름·버튼 글자 포함).
 */
export const L = {
  title: `${NAME}의 한글 놀이집`,
  greet: `${NAME}야, 안녕! ${DOG}랑 ${CAT}랑 같이 놀자!`,
  // 방 이름: 문에 적힌 글자 그대로
  roomPuzzle: '자석 퍼즐!',
  roomMatch: '짝 맞추기!',
  roomChain: '끝말잇기!',
  roomColor: '따라 그리기!',   // 2026-11: 색칠하기 → 따라 그리기(안에 '따라 그리기'·'색칠 놀이' 두 가지)
  roomGallery: '그림 액자!',
  dogHello: [`멍멍! ${NAME}야, 반가워!`, '같이 놀자, 멍멍!', `${NAME}야, 나 여기 있어!`, `나는 ${DOG}야! 우리 같이 놀자!`],
  catHello: [`야옹! 나는 ${CAT}야!`, `${NAME}야, 나랑도 놀자!`, '야옹, 반가워!'],

  // 자석 퍼즐(낱말)
  puzzleIntro: (w: string) => [`${w}! 글자 자석으로 만들어 볼까?`],
  hereThis: '여기에 붙여 볼까?',
  together: '우리 같이 해 보자!',
  // 자석 퍼즐(문장)
  chooseWord: '낱말 퍼즐!',
  chooseSentence: '문장 퍼즐!',
  sentIntro: '잘 듣고, 들은 순서대로 붙여 볼까?',
  sentOdd: '어? 이건 이 문장에 안 어울리는 것 같아.',
  sentAnyOrder: '이렇게 말해도 돼!',
  // 5차
  restAsk: `${NAME}야, 오늘 정말 많이 놀았다! 눈도 잠깐 쉬어 볼까?`,

  // 끝말잇기
  chainIntro: `${DOG}랑 끝말잇기 하자! 끝소리를 잘 들어 봐.`,
  chainLead: (w: string, s: string) => `${w}! 끝소리는 ${s}!`,
  chainFind: (s: string) => `${s}${ro(s)} 시작하는 말을 찾아볼까?`,
  chainStartsWith: (w: string, s: string) => `${w}${topic(w)} ${s}${ro(s)} 시작해.`,

  // 짝 맞추기
  matchIntro: '같은 것끼리 선으로 쭉 이어 볼까?',
  matchIntroRiddle: '수수께끼를 잘 듣고, 맞는 낱말이랑 이어 볼까?',
  matchTapWords: '글자 카드를 누르면 무슨 말인지 들려줄게.',
  matchFind: (w: string) => [`${w}${topic(w)} 어디 있을까?`],
  riddleOpen: '수수께끼!',
  riddle: (w: WordData) => (w.riddle ?? []).join(' '),

  // 색칠
  // 이름 낱말은 "사과를 …", 움직임·느낌 낱말은 "굽다! …"("굽다를"은 어색해서)
  colorIntro: (w: string, noun = true) => [noun ? `${w}${obj(w)} 예쁘게 색칠해 볼까?` : `${w}! 예쁘게 색칠해 볼까?`],
  colorName: `${NAME} 이름이야! 예쁘게 색칠해 볼까?`,
  // 따라 그리기 방 안의 두 가지 놀이(화면 위 단추로 바꾼다)
  modeTrace: '따라 그리기!',
  modeColor: '색칠 놀이!',
  traceIntro: '숫자 순서대로 따라 그려 볼까?',
  traceName: `${NAME} 이름이야! 숫자 순서대로 따라 그려 볼까?`,
  nameOnly: `세상에 하나뿐인 ${NAME} 이름이야!`,
  undo: '방금 칠한 거 지웠어.',
  galleryIntro: `${NAME}가 칠한 그림들이야!`,
  galleryEmpty: '아직 그림이 없어. 색칠 놀이 하러 가 볼까?',
  goColor: '색칠 놀이 하러 가기!',
  colors: COLOR_NAMES,
  toolNames: TOOL_NAMES,

  // 보상
  cheers: [`우와! ${NAME} 최고야!`, `정말 잘했어, ${NAME}!`, '짝짝짝! 멋지다!', `${NAME} 대단해!`, '다 맞혔다! 만세!'],   // 멍이 목소리
  catCheers: ['야옹! 정말 멋지다!', '냥이도 깜짝 놀랐어!', `${NAME}야, 최고야옹!`],   // 냥이 목소리(보상 화면에서 냥이를 누르면)

  // 보호자 음성 테스트
  test: ['가방', '가', '방', `${NAME}야, 안녕!`],
};

/**
 * 캐릭터 목소리(2026-12): 대부분은 진행 목소리(Sujin) 그대로, 캐릭터가 '직접 하는 말'만 멍이·냥이 목소리로.
 * - 멍이: 홈에서 멍이를 누를 때 인사, 칭찬(보상 말풍선·보상 화면의 멍이)
 * - 냥이: 홈에서 냥이를 누를 때 인사, 보상 화면의 냥이
 * 글이 진행 목소리 대사와 겹치지 않으므로 녹음 목록(manifest)은 글 그대로 쓴다. 말하는 동안 그 캐릭터의 입이 움직인다.
 */
export type Speaker = 'dog' | 'cat';
export const SPEAKER: ReadonlyMap<string, Speaker> = new Map<string, Speaker>([
  ...L.dogHello.map(t => [t, 'dog'] as const), ...L.cheers.map(t => [t, 'dog'] as const),
  ...L.catHello.map(t => [t, 'cat'] as const), ...L.catCheers.map(t => [t, 'cat'] as const),
]);

/** 퍼즐에 나오는 낱말(발음 일치, 2음절 이상). 퍼즐 화면과 녹음 목록이 같은 기준을 쓴다. */
export const puzzleWords = <W extends WordData>(words: W[]) => words.filter(w => w.games.puzzle && w.pronunciationMatches && syllables(w.text).length >= 2);

/** 퍼즐에서 소리가 날 수 있는 모든 음절: 낱말 음절 + 기본 방해 글자 + 비슷한 소리 글자 */
export function puzzleSyllables(words: WordData[]): string[] {
  const own = new Set(puzzleWords(words).flatMap(w => syllables(w.text)));
  const out = new Set([...own, ...BASIC]);
  own.forEach(s => similarSyllables(s).forEach(x => KS2350.has(x.s) && out.add(x.s)));
  return [...out];
}

/** 끝말잇기 대사(낱말마다 통째 녹음): 이을 낱말의 "끝소리" 문장, 찾을 소리 문장, 카드 낱말의 "~로 시작해" 문장 */
export function chainLines(words: WordData[]) {
  const g = buildGraph(words);
  const leads = g.words.filter(w => g.next.get(w.id)?.length);
  return {
    lead: leads.map(w => L.chainLead(w.text, last(w))),
    find: [...new Set(leads.map(last))].map(L.chainFind),
    starts: cardWords(words).map(w => L.chainStartsWith(w.text, spokenFirst(w))),
  };
}

/** 녹음할 문장 전체(중복 제거). 종류는 검수 화면 묶음 + 앱의 녹음 묶음 파일(놀이별)을 정한다. */
export function allLines(words: WordData[]): { kind: string; text: string }[] {
  const list: { kind: string; text: string }[] = [];
  const add = (kind: string, text: string) => { if (text) list.push({ kind, text }); };
  [L.title, L.greet, L.roomPuzzle, L.roomMatch, L.roomChain, L.roomColor, L.roomGallery, ...L.dogHello, ...L.catHello, L.restAsk].forEach(t => add('안내', t));
  [L.hereThis, L.together].forEach(t => add('퍼즐', t));
  [L.nameOnly, NAME, L.colorName, L.modeTrace, L.modeColor, L.traceIntro, L.traceName, L.undo, L.galleryIntro, L.galleryEmpty, L.goColor, ...L.colors, ...L.toolNames].forEach(t => add('색칠', t));
  [L.matchIntro, L.matchIntroRiddle, L.matchTapWords, L.riddleOpen].forEach(t => add('짝 맞추기', t));
  [L.chainIntro].forEach(t => add('끝말잇기', t));
  L.cheers.forEach(t => add('칭찬', t));
  L.catCheers.forEach(t => add('칭찬', t));
  L.test.forEach(t => add('테스트', t));
  for (const w of words) {
    add('낱말', w.text);
    add('뜻', w.meaning);
    add('수수께끼', L.riddle(w));
  }
  puzzleSyllables(words).forEach(s => add('음절', s));
  syllables(L.title.replace(/\s/g, '')).forEach(s => add('음절', s));
  // 색칠: 글자 하나를 다 칠하면 그 글자를 읽는다(퍼즐에 안 나오는 낱말의 글자 포함)
  words.filter(w => w.games.coloring).flatMap(w => syllables(w.text)).forEach(s => add('음절', s));
  syllables(NAME).forEach(s => add('음절', s));
  // 낱말이 들어간 대사: 낱말마다 통째 녹음(놀이별 묶음)
  puzzleWords(words).forEach(w => L.puzzleIntro(w.text).forEach(t => add('퍼즐 대사', t)));
  words.filter(w => w.games.match).forEach(w => L.matchFind(w.text).forEach(t => add('짝 대사', t)));
  words.filter(w => w.games.coloring).forEach(w => L.colorIntro(w.text, w.pos === 'noun').forEach(t => add('색칠 대사', t)));
  const c = chainLines(words);
  [...c.lead, ...c.find, ...c.starts].forEach(t => add('끝말 대사', t));
  // 문장 퍼즐: 문장은 통째로 녹음(자연스러운 억양), 블록은 눌렀을 때 들려줄 덩어리 소리
  [L.chooseWord, L.chooseSentence, L.sentIntro, L.sentOdd, L.sentAnyOrder, ...Object.values(ROLE_Q)].forEach(t => add('문장 안내', t));
  SENTENCES.forEach(x => add('문장', x.text));
  SENTENCES.flatMap(x => x.blocks).forEach(b => add('덩어리', b.text));
  const seen = new Set<string>();
  return list.filter(x => { const k = norm(x.text); if (seen.has(k)) return false; seen.add(k); return true; });
}

export const norm = (t: string) => t.replace(/\s+/g, ' ').trim();

/** 녹음 묶음(말투·엔진을 함께 정하는 단위): 종류 16가지 → 5묶음. 녹음 도우미·견본 비교가 같이 쓴다. */
export const PROFILES = ['글자', '낱말', '문장 퍼즐', '설명', '대사'] as const;
export type Profile = typeof PROFILES[number];
export function profileOf(l: { kind: string; text: string }): Profile {
  if (l.kind === '음절') return '글자';
  if (l.kind === '낱말') return '낱말';
  // 색칠 종류 안의 색 이름·도구 이름·아이 이름은 낱말처럼 읽는다
  if (l.kind === '색칠' && (L.colors.includes(l.text) || L.toolNames.includes(l.text) || l.text === NAME)) return '낱말';
  if (l.kind === '문장' || l.kind === '덩어리') return '문장 퍼즐';
  if (l.kind === '뜻' || l.kind === '수수께끼') return '설명';
  return '대사';
}
