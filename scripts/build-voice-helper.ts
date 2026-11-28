// 녹음 도우미(tools/voice-helper.html) 만들기: 앱의 문장 목록을 템플릿에 넣는다.
// 낱말이나 문장을 바꾼 뒤 다시 실행하면 새 목록으로 녹음할 수 있다.
//   npm run voice-helper              → 전체(tools/voice-helper.html)
//   npm run voice-helper -- --missing → 아직 녹음이 없는 문장만(tools/voice-helper-missing.html)
//     받은 압축 파일은 python3 scripts/import_audio.py --add <zip> 로 기존 녹음에 더한다(통째 교체 X).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLines, NAME } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';

const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
const missing = process.argv.includes('--missing');
const have: Record<string, string> = missing && existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const lines = allLines(WORD_DATA).filter(l => !missing || !have[l.text]);
const json = JSON.stringify(lines).replace(/</g, '\\u003c');
const prev = existsSync('audio/voice.json') ? (JSON.parse(readFileSync('audio/voice.json', 'utf8')).voice ?? '') : '';
const out = missing ? 'tools/voice-helper-missing.html' : 'tools/voice-helper.html';
writeFileSync(out, tpl.replace('/*LINES*/[]', json).replace("/*NAME*/''", JSON.stringify(NAME)).replace("/*PREV*/''", JSON.stringify(prev)));
console.log(`${out}: 문장 ${lines.length}개${missing ? '(녹음이 없는 것만)' : ''}`);
