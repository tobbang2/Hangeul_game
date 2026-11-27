// 녹음 도우미(tools/voice-helper.html) 만들기: 앱의 문장 목록을 템플릿에 넣는다.
// 낱말이나 문장을 바꾼 뒤 다시 실행하면 새 목록으로 녹음할 수 있다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLines, NAME } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';

const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
const lines = allLines(WORD_DATA);
const json = JSON.stringify(lines).replace(/</g, '\\u003c');
const prev = existsSync('audio/voice.json') ? (JSON.parse(readFileSync('audio/voice.json', 'utf8')).voice ?? '') : '';
writeFileSync('tools/voice-helper.html', tpl.replace('/*LINES*/[]', json).replace("/*NAME*/''", JSON.stringify(NAME)).replace("/*PREV*/''", JSON.stringify(prev)));
console.log(`tools/voice-helper.html: 문장 ${lines.length}개`);
