// 녹음 연출(ElevenLabs 오디오 태그·문장부호): 화면 글자와 앱이 찾는 키(norm(text))는 그대로 두고,
// 녹음할 때 보내는 글만 바꾼다. 통일감을 위해 태그는 아래 표의 몇 가지로만 쓴다.
// - 글자·낱말·문장 퍼즐: 태그 없음(한 글자에 소리가 덧붙거나, 문장과 덩어리의 억양이 어긋나지 않게)
// - 설명·대사: 문장 종류별로 고정된 태그 하나
import { L, chainLines, profileOf, type Profile } from './lines';
import type { WordData } from '../content/wordData';

/** 쓰는 태그 전체(이 밖의 태그는 쓰지 않는다) */
export const TAGS = {
  warm: '[warmly]',          // 기본: 인사·안내·놀이 권유
  play: '[playfully]',       // 놀이 말(끝소리·수수께끼·멍이·냥이 인사)
  gentle: '[gently]',        // 뜻 풀이, 틀렸을 때 알려 주기
  excited: '[excited]',      // 칭찬(말풍선을 누를 때만)
  soft: '[softly]',          // 쉬자고 권할 때
} as const;

export interface Direction {
  /** 녹음할 때 앞에 붙이는 태그('' = 없음) */
  tag: string;
  /** 문장부호를 다듬은 녹음용 글(화면 글자와 다를 수 있음). 바꿀 것이 없으면 text와 같다 */
  spoken: string;
  /** 어느 규칙을 탔는지(검수 표에 보여 줄 이름) */
  rule: string;
}

/** 수수께끼: 단서와 단서 사이에서 한 번씩 숨을 고른다("…잘 들어요. … 뒷다리가…") */
function pauseBetweenClues(t: string): string {
  return t.replace(/([.!?])\s+(?=\S)/g, '$1 … ');
}
/** 끝소리: 들려줄 글자 앞에서 잠깐 멈춘다("강아지! 끝소리는… 지!") */
function pauseBeforeSound(t: string): string {
  return t.replace(/끝소리는 (\S+)$/, '끝소리는… $1');
}

export function makeDirector(words: WordData[]) {
  const c = chainLines(words);
  const lead = new Set(c.lead), starts = new Set(c.starts);
  const cheers = new Set(L.cheers), hellos = new Set([...L.dogHello, ...L.catHello]);
  return function directionOf(l: { kind: string; text: string }): Direction {
    const p: Profile = profileOf(l);
    const t = l.text;
    if (p === '글자' || p === '낱말' || p === '문장 퍼즐') return { tag: '', spoken: t, rule: '태그 없음' };
    if (l.kind === '뜻') return { tag: TAGS.gentle, spoken: t, rule: '뜻' };
    if (l.kind === '수수께끼') return { tag: TAGS.play, spoken: pauseBetweenClues(t), rule: '수수께끼' };
    if (cheers.has(t)) return { tag: TAGS.excited, spoken: t, rule: '칭찬' };
    if (t === L.restAsk) return { tag: TAGS.soft, spoken: t, rule: '쉬자' };
    if (hellos.has(t)) return { tag: TAGS.play, spoken: t, rule: '멍이·냥이 인사' };
    if (lead.has(t)) return { tag: TAGS.play, spoken: pauseBeforeSound(t), rule: '끝소리' };
    if (starts.has(t)) return { tag: TAGS.gentle, spoken: t, rule: '틀렸을 때' };
    return { tag: TAGS.warm, spoken: t, rule: '안내·놀이 말' };
  };
}
