// 앱이 말하는 모든 문장. 화면 코드는 문장을 직접 쓰지 않고 여기서 가져온다.
// allLines()가 전체 목록을 뽑아 주므로, 음성 생성 스크립트가 빠짐없이 녹음할 수 있다.
import type { WordData } from '../content/wordData';
import { syllables, similarSyllables, hasBatchim } from '../content/hangul';
import { KS2350 } from '../content/ks2350';
import { SENTENCES, ROLE_Q } from '../content/sentences';
import { BASIC } from '../engines/puzzle/round';
import { COLOR_NAMES, TOOL_NAMES } from '../content/colors';

import { NAME, DOG } from '../content/name';
import { buildGraph, cardWords, spokenFirst, last } from '../engines/chain/graph';
export { NAME, DOG };

/** 받침에 따라 은/는 */
export const topic = (w: string) => (hasBatchim(Array.from(w).pop() ?? '') ? '은' : '는');

export const L = {
  greet: `${NAME}야, 안녕! 나랑 같이 놀자!`,
  homeAsk: '어떤 놀이 할까?',
  homeBack: '또 뭐 하고 놀까?',
  roomPuzzle: '글자 자석 놀이!',
  roomMatch: '짝 맞추기 놀이!',
  roomColor: '색칠 놀이!',
  roomGallery: `${NAME} 그림 액자!`,
  dogHello: [`멍멍! ${NAME}야, 반가워!`, '같이 놀자 멍!', `${NAME}야, 나 여기 있어!`, `나는 ${DOG}야! ${NAME}야, 같이 놀자!`],

  // 자석 퍼즐
  // 낱말 + 공통 꼬리 문장을 이어서 들려준다(낱말 200개 × 문장마다 따로 녹음하지 않게)
  puzzleIntro: (w: string) => [w, '글자 자석을 붙여 볼까?'],
  puzzleWhere: (w: string) => [w, '어디에 붙일까?'],
  hereThis: '여기에 붙여 볼까?',
  // 문장 퍼즐(4.5차)
  puzzleChoose: '낱말 퍼즐 할까, 문장 퍼즐 할까?',
  chooseWord: '낱말 퍼즐!',
  chooseSentence: '문장 퍼즐!',
  sentIntro: '잘 듣고, 말한 순서대로 붙여 볼까?',
  sentListen: '다시 들어 볼까?',
  sentOdd: '이 덩어리는 이 문장에 안 어울려!',
  sentAnyOrder: '이렇게도 말할 수 있어!',
  sentStart: '처음엔 누가 나올까?',
  // 5차
  restAsk: `${NAME}야, 오늘 정말 많이 놀았다! 눈도 잠깐 쉬어 볼까?`,
  starJar: '별이 반짝반짝! 별 주머니가 가득 찼어!',
  together: '같이 해 볼까?',
  otherPlace: '음, 다른 자리일까?',

  // 끝말잇기(5.1차): 낱말·글자 소리 + 공통 꼬리 문장을 이어서 들려준다
  roomChain: '끝말잇기 놀이!',
  chainIntro: `${DOG}랑 끝말잇기 하자! 끝소리를 잘 들어 봐!`,
  chainTail: (w: string, s: string) => [w, '끝소리는', s],
  chainFind: '이 소리로 시작하는 말을 찾아볼까?',
  chainStartsWith: (w: string, s: string) => [w, s, '소리로 시작하네!'],
  chainDone: '와, 끝까지 쭉 이었다!',

  // 짝 맞추기
  matchIntro: '그림이랑 글자를 쭉 이어 볼까?',
  matchIntroRiddle: '수수께끼를 듣고, 맞는 글자랑 이어 볼까?',
  matchTapWords: '글자를 누르면 소리가 나!',
  matchFind: (w: string) => [w, '어디 있을까?'],
  riddleOpen: '수수께끼!',
  riddle: (w: WordData) => (w.riddle ?? []).join(' '),
  matchRetry: '어? 다시 한번 들어 볼까?',
  ding: '딩동댕!',

  // 색칠
  colorIntro: (w: string) => [w, '예쁘게 색칠해 볼까?'],
  colorName: `${NAME}! 예쁘게 색칠해 볼까?`,
  colorAlmost: '와, 거의 다 칠했어!',
  colorMore: '조금만 더 칠하면 완성이야!',
  colorSaved: '멋진 그림을 액자에 걸었어!',
  undo: '방금 칠한 거 지웠어!',
  galleryIntro: `${NAME}가 칠한 그림들이야!`,
  galleryEmpty: '아직 그림이 없어. 색칠 방에서 그려 볼까?',
  colors: COLOR_NAMES,
  toolNames: TOOL_NAMES,

  // 보상
  cheers: [`우와! ${NAME} 최고야!`, `정말 잘했어, ${NAME}!`, '짝짝짝! 멋지다!', `${NAME} 대단해!`, '다 맞혔다! 만세!'],

  // 보호자 음성 테스트
  test: ['가방', '가', '방', `${NAME}야, 안녕!`],
};

/** 퍼즐에 나오는 낱말(발음 일치, 2음절 이상). 퍼즐 화면과 녹음 목록이 같은 기준을 쓴다. */
export const puzzleWords = <W extends WordData>(words: W[]) => words.filter(w => w.games.puzzle && w.pronunciationMatches && syllables(w.text).length >= 2);

/** 퍼즐에서 소리가 날 수 있는 모든 음절: 낱말 음절 + 기본 방해 글자 + 비슷한 소리 글자 */
export function puzzleSyllables(words: WordData[]): string[] {
  const own = new Set(puzzleWords(words).flatMap(w => syllables(w.text)));
  const out = new Set([...own, ...BASIC]);
  own.forEach(s => similarSyllables(s).forEach(x => KS2350.has(x.s) && out.add(x.s)));
  return [...out];
}

/** 끝말잇기에서 소리 나는 글자: 이을 낱말의 끝 글자 + 카드 낱말의 귀에 들리는 첫 글자("치과, 치, 소리로 시작하네!") */
export function chainSyllables(words: WordData[]): string[] {
  const g = buildGraph(words);
  return [...new Set([...g.words.filter(w => g.next.get(w.id)?.length).map(last), ...cardWords(words).map(spokenFirst)])];
}

/** 녹음할 문장 전체(중복 제거). 종류 표시는 검수 화면에서 묶어 보기 위한 것. */
export function allLines(words: WordData[]): { kind: string; text: string }[] {
  const list: { kind: string; text: string }[] = [];
  const add = (kind: string, text: string) => { if (text) list.push({ kind, text }); };
  [L.greet, L.homeAsk, L.homeBack, L.roomPuzzle, L.roomMatch, ...L.dogHello].forEach(t => add('안내', t));
  [L.roomColor, L.roomGallery].forEach(t => add('안내', t));
  [L.roomChain, L.chainIntro, L.chainTail('', '')[1], L.chainFind, L.chainStartsWith('', '')[2], L.chainDone].forEach(t => add('끝말잇기', t));
  [L.hereThis, L.together, L.otherPlace].forEach(t => add('퍼즐', t));
  [L.puzzleIntro('')[1], L.puzzleWhere('')[1], L.matchFind('')[1], L.colorIntro('')[1]].forEach(t => add('낱말 꼬리', t));
  [`세상에 하나뿐인 ${NAME} 이름이야!`, NAME, L.colorName, L.colorAlmost, L.colorMore, L.colorSaved, L.undo, L.galleryIntro, L.galleryEmpty, ...L.colors, ...L.toolNames].forEach(t => add('색칠', t));
  [L.matchIntro, L.matchIntroRiddle, L.matchTapWords, L.riddleOpen, L.matchRetry, L.ding].forEach(t => add('짝 맞추기', t));
  L.cheers.forEach(t => add('칭찬', t));
  L.test.forEach(t => add('테스트', t));
  for (const w of words) {
    add('낱말', w.text);
    add('뜻', w.meaning);
    add('수수께끼', L.riddle(w));
  }
  puzzleSyllables(words).forEach(s => add('음절', s));
  chainSyllables(words).forEach(s => add('음절', s));
  // 문장 퍼즐: 문장은 통째로 녹음(자연스러운 억양), 블록은 눌렀을 때 들려줄 덩어리 소리
  [L.restAsk, L.starJar, L.puzzleChoose, L.chooseWord, L.chooseSentence, L.sentIntro, L.sentListen, L.sentOdd, L.sentAnyOrder, L.sentStart, ...Object.values(ROLE_Q)].forEach(t => add('문장 안내', t));
  SENTENCES.forEach(x => add('문장', x.text));
  SENTENCES.flatMap(x => x.blocks).forEach(b => add('덩어리', b.text));
  const seen = new Set<string>();
  return list.filter(x => { const k = norm(x.text); if (seen.has(k)) return false; seen.add(k); return true; });
}

export const norm = (t: string) => t.replace(/\s+/g, ' ').trim();
