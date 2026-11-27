// 사전 생성 음성 만들기 (개발자 PC에서만 실행. 인증 정보는 저장소에 넣지 않는다)
//
//   인증(둘 중 하나):
//     1) 환경 변수 GOOGLE_TTS_API_KEY=...            (Text-to-Speech API만 허용된 키 권장)
//     2) gcloud 로그인 상태: gcloud auth application-default login
//        (+ 필요하면 GOOGLE_CLOUD_PROJECT=프로젝트ID)
//
//   npm run audio:voices            한국어 음성 목록 보기
//   npm run audio:sample            후보 음성들로 같은 문장을 녹음해 비교(generated/voice-samples/)
//   TTS_VOICE=ko-KR-... npm run audio      앱의 모든 문장을 녹음(이미 있는 파일은 건너뜀)
//   ... npm run audio -- --force    모두 다시 녹음
//
// 결과: public/audio/*.mp3, public/audio/manifest.json(문장 → 파일), generated/audio-review.html(검수용)
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allLines, norm, NAME } from '../src/audio/lines';
import { WORD_DATA } from '../src/content/wordData';

const API = 'https://texttospeech.googleapis.com/v1';
const OUT = 'audio';   // 녹음 원본 폴더(앱용 묶음은 npm run audio:pack)
const RATE = Number(process.env.TTS_RATE ?? 0.9);       // 유아 친화 속도
const SYL_RATE = Number(process.env.TTS_SYL_RATE ?? 0.85); // 단독 음절은 조금 더 천천히
const args = new Set(process.argv.slice(2));

function auth(): { url: (path: string) => string; headers: Record<string, string> } {
  const key = process.env.GOOGLE_TTS_API_KEY;
  if (key) return { url: p => `${API}/${p}${p.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`, headers: {} };
  let token = '';
  try { token = execSync('gcloud auth application-default print-access-token', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* 아래에서 안내 */ }
  if (!token) {
    console.error('인증 정보가 없습니다. GOOGLE_TTS_API_KEY를 설정하거나 `gcloud auth application-default login`을 먼저 실행하세요.');
    process.exit(1);
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (process.env.GOOGLE_CLOUD_PROJECT) headers['x-goog-user-project'] = process.env.GOOGLE_CLOUD_PROJECT;
  return { url: p => `${API}/${p}`, headers };
}
const A = auth();

interface Voice { name: string; ssmlGender: string; languageCodes: string[] }
async function listVoices(): Promise<Voice[]> {
  const r = await fetch(A.url('voices?languageCode=ko-KR'), { headers: A.headers });
  if (!r.ok) throw new Error(`음성 목록 실패 ${r.status}: ${await r.text()}`);
  return ((await r.json()) as { voices: Voice[] }).voices.filter(v => v.languageCodes.includes('ko-KR'));
}
const tier = (n: string) => (/Chirp3-HD/.test(n) ? 0 : /Chirp-HD/.test(n) ? 1 : /Neural2/.test(n) ? 2 : /Wavenet/.test(n) ? 3 : 4);

async function synth(text: string, voice: string, rate: number): Promise<Buffer> {
  const body = (withRate: boolean) => JSON.stringify({
    input: { text },
    voice: { languageCode: 'ko-KR', name: voice },
    audioConfig: { audioEncoding: 'MP3', sampleRateHertz: 24000, ...(withRate ? { speakingRate: rate } : {}) },
  });
  for (let attempt = 0; attempt < 4; attempt++) {
    let r = await fetch(A.url('text:synthesize'), { method: 'POST', headers: { ...A.headers, 'Content-Type': 'application/json' }, body: body(true) });
    // 일부 음성은 속도 조절을 받지 않을 수 있어 한 번 더 시도
    if (r.status === 400) r = await fetch(A.url('text:synthesize'), { method: 'POST', headers: { ...A.headers, 'Content-Type': 'application/json' }, body: body(false) });
    if (r.ok) return Buffer.from(((await r.json()) as { audioContent: string }).audioContent, 'base64');
    if (r.status === 429 || r.status >= 500) { await new Promise(res => setTimeout(res, 1000 * 2 ** attempt)); continue; }
    throw new Error(`녹음 실패 ${r.status} "${text}": ${await r.text()}`);
  }
  throw new Error(`녹음 실패(재시도 초과) "${text}"`);
}

async function pool<T>(items: T[], n: number, fn: (t: T, i: number) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

async function main() {
  if (args.has('--voices')) {
    const vs = (await listVoices()).sort((a, b) => tier(a.name) - tier(b.name) || a.name.localeCompare(b.name));
    vs.forEach(v => console.log(`${v.name}\t${v.ssmlGender}`));
    return;
  }
  if (args.has('--sample')) {
    const vs = (await listVoices()).sort((a, b) => tier(a.name) - tier(b.name) || a.name.localeCompare(b.name));
    const pick = [...vs.filter(v => tier(v.name) === 0 && v.ssmlGender === 'FEMALE').slice(0, 6), ...vs.filter(v => tier(v.name) === 2).slice(0, 2)];
    const dir = 'generated/voice-samples';
    mkdirSync(dir, { recursive: true });
    const text = `${NAME}야, 안녕! 가방! 가, 방. 글자 자석을 붙여 볼까?`;
    for (const v of pick) { writeFileSync(join(dir, `${v.name}.mp3`), await synth(text, v.name, RATE)); console.log('샘플:', join(dir, `${v.name}.mp3`)); }
    console.log('\n들어 보고 마음에 드는 음성 이름으로: TTS_VOICE=<이름> npm run audio');
    return;
  }

  let voice = process.env.TTS_VOICE;
  if (!voice) {
    const vs = await listVoices();
    voice = (vs.find(v => tier(v.name) === 0 && v.ssmlGender === 'FEMALE') ?? vs.sort((a, b) => tier(a.name) - tier(b.name))[0]).name;
    console.log(`TTS_VOICE가 없어 자동 선택: ${voice}`);
  }
  mkdirSync(OUT, { recursive: true });
  const lines = allLines(WORD_DATA);
  const manifest: Record<string, string> = {};
  const todo: { text: string; file: string; rate: number }[] = [];
  for (const { kind, text } of lines) {
    const rate = kind === '음절' ? SYL_RATE : RATE;
    // 파일 이름에 음성·속도·문장을 함께 넣어, 음성을 바꾸면 자동으로 다시 녹음된다
    const file = `${createHash('sha1').update(`${voice}|${rate}|${norm(text)}`).digest('hex').slice(0, 12)}.mp3`;
    manifest[norm(text)] = file;
    if (args.has('--force') || !existsSync(join(OUT, file))) todo.push({ text, file, rate });
  }
  console.log(`문장 ${lines.length}개 중 새로 녹음 ${todo.length}개 (음성 ${voice})`);
  let done = 0;
  await pool(todo, 4, async t => {
    writeFileSync(join(OUT, t.file), await synth(t.text, voice!, t.rate));
    if (++done % 20 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`);
  });
  // 더 이상 쓰지 않는 파일 정리
  const keep = new Set(Object.values(manifest));
  for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) rmSync(join(OUT, f));
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 0));
  writeReview(lines, manifest, voice);
  const size = Object.values(manifest).reduce((s, f) => s + readFileSync(join(OUT, f)).length, 0);
  console.log(`완료: ${Object.keys(manifest).length}개, ${(size / 1024 / 1024).toFixed(1)}MB → ${OUT}/`);
  console.log('검수: generated/audio-review.html 을 브라우저로 열어 하나씩 들어 보세요.');
}

function writeReview(lines: { kind: string; text: string }[], manifest: Record<string, string>, voice: string) {
  mkdirSync('generated', { recursive: true });
  const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const groups = [...new Set(lines.map(l => l.kind))];
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>음성 검수</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#3B2A4F}
h2{margin-top:28px}.row{display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #eee}
button{font:inherit;padding:6px 12px;border-radius:8px;border:2px solid #3B2A4F;background:#FFCF4D}.t{flex:1}
label{white-space:nowrap}.bad .t{color:#c0392b;font-weight:700}#out{width:100%;height:120px}</style>
<h1>음성 검수 · ${esc(voice)}</h1><p>재생해 보고 어색한 문장에 표시하세요. 아래 상자에 표시한 목록이 모입니다. 이 목록을 Claude에게 주면 발음을 고쳐 다시 녹음합니다.</p>
<p><button onclick="playAll()">이 페이지 전체 차례로 듣기</button></p>
${groups.map(g => `<h2>${esc(g)}</h2>` + lines.filter(l => l.kind === g).map(l => `<div class="row"><button onclick="play(this)" data-f="${manifest[norm(l.text)]}">▶</button><span class="t">${esc(l.text)}</span><label><input type="checkbox" onchange="mark(this)"> 어색함</label></div>`).join('')).join('')}
<h2>어색한 문장</h2><textarea id="out" readonly></textarea>
<script>const base='../audio/';let a=new Audio();
function play(b){a.pause();a=new Audio(base+b.dataset.f);a.play();return a}
async function playAll(){for(const b of document.querySelectorAll('.row button')){const x=play(b);await new Promise(r=>{x.onended=r;x.onerror=r});await new Promise(r=>setTimeout(r,250))}}
function mark(c){c.closest('.row').classList.toggle('bad',c.checked);document.getElementById('out').value=[...document.querySelectorAll('.bad .t')].map(t=>t.textContent).join('\\n')}</script></html>`;
  writeFileSync('generated/audio-review.html', html);
}

main().catch(e => { console.error(e.message ?? e); process.exit(1); });
