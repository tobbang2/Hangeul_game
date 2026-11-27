// 낱말·그림 검증: npm run validate
// 오류가 있으면 종료 코드 1. 게임×단계별 출제 풀 크기와 범주·음절 분포를 표로 보여 준다.
import { readdirSync, readFileSync } from 'node:fs';
import { WORD_DATA, wordInfo } from '../src/content/wordData';
import { validateContent } from '../src/content/validate';

const DIR = 'src/assets/art/words';
const svgs = Object.fromEntries(readdirSync(DIR).filter(f => f.endsWith('.svg')).map(f => [f.replace(/\.svg$/, ''), readFileSync(`${DIR}/${f}`, 'utf8')]));
const r = validateContent(WORD_DATA, svgs);

const count = <T extends string | number>(f: (w: (typeof WORD_DATA)[number]) => T) =>
  WORD_DATA.reduce<Record<string, number>>((m, w) => { const k = String(f(w)); m[k] = (m[k] ?? 0) + 1; return m; }, {});

console.log(`낱말 ${WORD_DATA.length}개 (기본 ${WORD_DATA.filter(w => w.tier === 'core').length} / 확장 ${WORD_DATA.filter(w => w.tier === 'ext').length})`);
console.log('범주', count(w => w.category));
console.log('음절 수', count(w => wordInfo(w).count));
console.log('퍼즐 가능(발음 일치)', WORD_DATA.filter(w => w.pronunciationMatches).length, '· 수수께끼 있음', WORD_DATA.filter(w => w.riddle).length);
console.log('\n게임 × 단계 출제 풀');
r.pools.forEach(p => console.log(`  ${p.game.padEnd(6)} ${p.step.padEnd(16)} ${String(p.size).padStart(4)}`));
r.warnings.forEach(w => console.log('주의:', w));
r.errors.forEach(e => console.log('오류:', e));
console.log(r.errors.length ? `\n오류 ${r.errors.length}개` : '\n검증 통과');
process.exit(r.errors.length ? 1 : 0);
