// 낱말 데이터 + 그림 연결. 화면 코드는 이 파일의 WORDS를 쓴다.
import { WORD_DATA, type WordData } from './wordData';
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

const ART: Record<string, string> = { sagwa, banana, gabang, usan, nabi, mudangbeolle, gorae, haepari, tokki, girin };

export interface WordEntry extends WordData { art: string }
export const WORDS: WordEntry[] = WORD_DATA.map(w => ({ ...w, art: ART[w.id] ?? '' }));
export { wordInfo } from './wordData';
export type { Category, AssetStatus } from './wordData';
