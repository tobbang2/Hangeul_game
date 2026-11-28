// 보상 화면이 자동으로 읽는 말(칭찬 문장은 넣지 않는다 — 5.1차 4회 피드백)
import type { WordEntry } from '../content/words';

/** 보상 화면에서 자동으로 읽을 말. say가 있으면 그것(문장·끝말잇기), 없으면 낱말(하나면 뜻까지).
 *  skipWord: 놀이 화면에서 방금 낱말을 읽었으면(퍼즐·색칠) 낱말은 다시 읽지 않고 뜻만 */
export function rewardLines(words: WordEntry[], say?: string[], skipWord = false, extra?: string): string[] {
  if (say) return [...say];
  const lines = words.length === 1
    ? [...(skipWord ? [] : [words[0].text]), words[0].meaning]
    : words.map(w => w.text);
  return extra ? [...lines, extra] : lines;
}
