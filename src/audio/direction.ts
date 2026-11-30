// 녹음 연출(ElevenLabs 오디오 태그): 화면 글자와 앱이 찾는 키(norm(text))는 그대로 두고,
// 녹음할 때 앞에 태그만 붙인다. 통일감을 위해 태그는 아래 세 가지로만 쓴다.
// - 글자·낱말·문장 퍼즐: 태그 없음(한 글자에 소리가 덧붙거나, 문장과 덩어리의 억양이 어긋나지 않게)
// - 설명·대사: 문장 종류별로 고정된 태그 하나
import { L, chainLines, profileOf, type Profile } from './lines';
import type { WordData } from '../content/wordData';

/** 쓰는 태그 전체(이 밖의 태그는 쓰지 않는다). 2026-11 감정 지시 비교 뒤 확정:
 *  [excited]·[softly]는 크기·말투가 튀어서 뺐고, 문장부호 다듬기도 효과가 작아 쓰지 않는다. */
/*  2026-11-30 전체 녹음 직전: 태그 글자도 크레딧에 들어가서(전체의 30%) 남은 크레딧 안에 끝내려고
 *  [warmly](기본 말투, 목소리 자체가 따뜻해 차이가 가장 작음)·[gently](뜻 풀이)는 빼고 [playfully]만 남겼다(보호자 결정).
 *  규칙(rule)은 그대로 두어 나중에 다시 붙이기 쉽게 한다. */
export const TAGS = {
  warm: '',                  // 기본: 인사·안내·놀이 권유·칭찬·쉬자 — 태그 없음
  play: '[playfully]',       // 놀이 말(끝소리·수수께끼·멍이·냥이 인사)
  gentle: '',                // 뜻 풀이, 틀렸을 때 알려 주기 — 태그 없음
} as const;

/** 녹음 설정(ElevenLabs): 목소리 Sujin, v4 Turbo, 안정성 0.6(문장마다 덜 흔들리게), 줄마다 고정 seed */
export const ELEVEN = {
  voiceName: 'Sujin',
  voiceId: 'pMGmTiH3eBuKZ8CJ6GxY',   // 공유 라이브러리 원본 id(내 목록에 추가하면 id가 달라진다)
  model: 'eleven_v4_turbo',
  stability: 0.6,
  similarity: 0.75,
} as const;

export interface Direction {
  /** 녹음할 때 앞에 붙이는 태그('' = 없음) */
  tag: string;
  /** 녹음용 글. 지금은 화면 글자와 같다(문장부호 다듬기는 쓰지 않음) */
  spoken: string;
  /** 어느 규칙을 탔는지(검수 표에 보여 줄 이름) */
  rule: string;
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
    if (l.kind === '수수께끼') return { tag: TAGS.play, spoken: t, rule: '수수께끼' };
    if (cheers.has(t)) return { tag: TAGS.warm, spoken: t, rule: '칭찬' };
    if (t === L.restAsk) return { tag: TAGS.warm, spoken: t, rule: '쉬자' };
    if (hellos.has(t)) return { tag: TAGS.play, spoken: t, rule: '멍이·냥이 인사' };
    if (lead.has(t)) return { tag: TAGS.play, spoken: t, rule: '끝소리' };
    if (starts.has(t)) return { tag: TAGS.gentle, spoken: t, rule: '틀렸을 때' };
    return { tag: TAGS.warm, spoken: t, rule: '안내·놀이 말' };
  };
}
