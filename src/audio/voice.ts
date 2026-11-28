// 음성 안내: 1순위 사전 녹음 음성(audio/pack-*.mp3 묶음, 종류별 5개) → 2순위 iPad 내장 음성.
// 실시간 클라우드 TTS는 쓰지 않는다. (음성 파일은 개발 단계 스크립트로 생성)
import { audio } from './context';
import { norm } from './lines';

type Listener = (speaking: boolean) => void;

interface SayOpts { queue?: boolean; rate?: number }

const KOREAN_SCORE = (v: SpeechSynthesisVoice) => {
  const n = `${v.name} ${v.voiceURI}`;
  let s = 0;
  if (/premium|프리미엄/i.test(n)) s += 60;
  if (/enhanced|향상/i.test(n)) s += 50;
  if (/natural|neural/i.test(n)) s += 40;
  if (/yuna|유나/i.test(n)) s += 30;
  if (/sora|소라/i.test(n)) s += 26;
  if (/google.*(korean|한국)/i.test(n)) s += 24;
  if (/siri/i.test(n)) s += 20;
  if (/^ko[-_]KR$/i.test(v.lang)) s += 5;
  if (v.default) s += 3;
  if (/compact|eloquence|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy/i.test(n)) s -= 40;
  return s;
};

class VoiceSystem {
  enabled = true;
  rate = 0.9;            // 유아 친화 속도
  pitch = 1.1;
  useFiles = true;       // 보호자 설정: 끄면 내장 음성만
  voice: SpeechSynthesisVoice | null = null;
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  private files: string[] = [];
  private index: Record<string, [number, number, number]> = {};   // 문장 → [묶음 번호, 시작, 길이]
  private packs = new Map<number, Promise<ArrayBuffer>>();
  /** 해석한 소리(최근 것만 기억: iPad 메모리 보호. 전부 해석하면 1GB가 넘는다) */
  private buffers = new Map<string, Promise<AudioBuffer>>();
  static MAX_BUFFERS = 150;
  private gen = 0;
  private src: AudioBufferSourceNode | null = null;
  private listeners = new Set<Listener>();
  private speaking = false;

  private inited = false;
  init() {
    if (this.inited) return;
    this.inited = true;
    if (this.synth) {
      const pick = () => this.pickVoice();
      try { this.synth.addEventListener('voiceschanged', pick); } catch { /* 구형 */ }
      let tries = 0;
      const poll = () => { if (this.pickVoice() || ++tries > 20) return; setTimeout(poll, 250); };
      poll();
    }
    fetch('./audio/pack.json').then(r => (r.ok ? r.json() : {})).then((m: { files?: string[]; clips?: Record<string, [number, number, number]> }) => { this.files = m?.files ?? []; this.index = m?.clips ?? {}; }).catch(() => {});
  }

  koreanVoices(): SpeechSynthesisVoice[] {
    try { return (this.synth?.getVoices() ?? []).filter(v => /^ko([-_]|$)/i.test(v.lang) || /korean|한국/i.test(v.name)); } catch { return []; }
  }

  private pickVoice(): boolean {
    const ko = this.koreanVoices();
    if (!ko.length) return false;
    this.voice = ko.sort((a, b) => KOREAN_SCORE(b) - KOREAN_SCORE(a))[0];
    return true;
  }

  hasFile(text: string) { return this.useFiles && !!this.index[norm(text)]; }
  fileCount() { return Object.keys(this.index).length; }

  /** 녹음 묶음에서 한 문장을 꺼내 해석한다(한 번 해석한 것은 기억). */
  private buffer(key: string): Promise<AudioBuffer> | null {
    const a = audio(), at = this.index[key];
    if (!a || !at) return null;
    let p = this.buffers.get(key);
    if (p) { this.buffers.delete(key); this.buffers.set(key, p); return p; }   // 최근에 쓴 것으로 옮김
    const [f, off, len] = at;
    let pack = this.packs.get(f);
    if (!pack) {
      pack = fetch(`./audio/${this.files[f]}`).then(r => { if (!r.ok) throw new Error('pack'); return r.arrayBuffer(); });
      pack.catch(() => this.packs.delete(f));
      this.packs.set(f, pack);
    }
    p = pack.then(buf => a.ctx.decodeAudioData(buf.slice(off, off + len)));
    p.catch(() => this.buffers.delete(key));
    this.buffers.set(key, p);
    while (this.buffers.size > VoiceSystem.MAX_BUFFERS) this.buffers.delete(this.buffers.keys().next().value!);
    return p;
  }

  /** 곧 쓸 문장들을 미리 해석해 둔다(첫 재생 지연 줄이기). */
  preload(texts: string[]) {
    if (!this.useFiles) return;
    for (const t of texts) this.buffer(norm(t))?.catch(() => {});
  }

  onSpeaking(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private setSpeaking(v: boolean) { if (v === this.speaking) return; this.speaking = v; this.listeners.forEach(f => f(v)); }

  stop() {
    this.gen++;
    try { this.src?.stop(); } catch { /* 이미 끝남 */ }
    this.src = null;
    try { this.synth?.cancel(); } catch { /* 무시 */ }
    this.setSpeaking(false);
  }

  /** 한 문장 말하기. 기본은 이전 음성을 끊고 말한다. */
  say(text: string, o: SayOpts = {}): Promise<void> {
    if (!o.queue) this.stop();
    const my = this.gen;
    if (!this.enabled || !text) return Promise.resolve();
    const buf = this.useFiles ? this.buffer(norm(text)) : null;
    return (buf ? this.playFile(buf, my).catch(() => this.tts(text, my, o)) : this.tts(text, my, o))
      .finally(() => { if (my === this.gen) this.setSpeaking(false); });
  }

  /** 여러 문장을 차례로 */
  async seq(list: string[], gap = 180) {
    this.stop();
    const my = this.gen;
    for (const t of list) {
      if (my !== this.gen) return;
      await this.say(t, { queue: true });
      if (my !== this.gen) return;
      await new Promise(r => setTimeout(r, gap));
    }
  }

  private async playFile(p: Promise<AudioBuffer>, my: number) {
    const a = audio();
    if (!a) throw new Error('no audio');
    const buf = await p;
    if (my !== this.gen) return;
    await new Promise<void>(res => {
      const s = a.ctx.createBufferSource();
      s.buffer = buf!;
      s.connect(a.out);
      s.onended = () => res();
      this.src = s;
      this.setSpeaking(true);
      s.start();
    });
  }

  private tts(text: string, my: number, o: SayOpts): Promise<void> {
    const synth = this.synth;
    if (!synth) return Promise.resolve();
    return new Promise(res => {
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(tm); res(); } };
      const clean = text.replace(/\s+/g, ' ').trim();
      const tm = setTimeout(fin, 1800 + clean.length * 450); // 음성이 막혀도 앱은 계속
      const go = () => {
        if (my !== this.gen) { fin(); return; }
        try {
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = this.voice?.lang ?? 'ko-KR';
          if (this.voice) u.voice = this.voice;
          u.rate = o.rate ?? this.rate; u.pitch = this.pitch; u.volume = 1;
          u.onstart = () => { if (my === this.gen) this.setSpeaking(true); };
          u.onend = fin; u.onerror = fin;
          synth.speak(u);
          if (synth.paused) synth.resume();
        } catch { fin(); }
      };
      // iOS: cancel 직후 바로 speak 하면 소리가 씹히는 경우가 있어 잠깐 쉬고 재생
      if (synth.speaking || synth.pending) setTimeout(go, 70); else go();
    });
  }
}

export const Voice = new VoiceSystem();
