// 낱말 데이터 + 그림 연결. 화면 코드는 이 파일의 WORDS를 쓴다.
// 그림은 src/assets/art/words/<id>.svg (빌드 때 data URI로 들어가 오프라인·아티팩트에서도 그대로 보임)
import { WORD_DATA, type WordData } from './wordData';

const files = import.meta.glob<string>('../assets/art/words/*.svg', { eager: true, import: 'default' });
const ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]),
);

export interface WordEntry extends WordData { art: string }
export const WORDS: WordEntry[] = WORD_DATA.map(w => ({ ...w, art: ART[w.id] ?? '' }));
export const artIds = () => Object.keys(ART);
/** id로 그림 찾기(문장 주인공 yeona처럼 낱말 목록 밖의 그림도) */
export const artOf = (id: string) => ART[id] ?? '';
export { wordInfo } from './wordData';
export type { Category, AssetStatus } from './wordData';
