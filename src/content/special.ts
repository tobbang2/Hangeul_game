// 특별 낱말: 일반 출제와 분리된 낱말(아이 이름 등). 색칠 놀이에서만 쓴다.
import dog from '../assets/art/dog.svg';
import type { WordEntry } from './words';
import { NAME } from '../audio/lines';

export const NAME_ITEM: WordEntry = {
  id: 'special-name', text: NAME, pos: 'noun', category: 'concept', tier: 'core', tags: ['ani', 'person'], art: dog, assetStatus: 'draft',
  meaning: `세상에 하나뿐인 ${NAME} 이름이야!`, pronunciationMatches: true,
  games: { coloring: true, puzzle: false, match: false },
};
