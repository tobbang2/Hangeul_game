// 멍이·냥이 캐릭터 목소리 도우미(2026-12): 보관함에서 목소리를 고르고, 캐릭터 대사(lines.ts의 SPEAKER)만 녹음한다.
// 쓰는 법: npm run char-voice → tools/char-voice.html 을 컴퓨터 Chrome으로 연다. 결과 zip은 import_audio.py --add 로 들여온다.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SPEAKER } from '../src/audio/lines';
import { ELEVEN } from '../src/audio/direction';

const lines = [...SPEAKER].map(([text, who]) => ({ text, who }));
lines.sort((a, b) => (a.who === b.who ? 0 : a.who === 'dog' ? -1 : 1));
const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '-' + createHash('sha1').update(JSON.stringify(lines)).digest('hex').slice(0, 8);
// 캐릭터 말은 생기 있게: 안정성을 진행 목소리(0.6)보다 조금 낮춘다
const meta = { model: ELEVEN.model, stability: 0.5, similarity: ELEVEN.similarity, build };
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
const tpl = readFileSync('tools/char-voice.template.html', 'utf8');
writeFileSync('tools/char-voice.html', tpl.replace('/*LINES*/[]', () => safe(lines)).replace('/*META*/{}', () => safe(meta)));
console.log(`tools/char-voice.html: 멍이 ${lines.filter(l => l.who === 'dog').length}줄 · 냥이 ${lines.filter(l => l.who === 'cat').length}줄 · ${lines.reduce((a, l) => a + l.text.length, 0)}자`);
