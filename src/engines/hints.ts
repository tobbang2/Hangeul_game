// 단계적 힌트 타이머(게임 공통). 조작하면 대기 시간이 다시 시작되고,
// 맞는 조각을 놓으면(진전) 힌트 단계도 처음으로 돌아간다.

export interface HintTimes { /** 각 힌트 단계까지의 대기(ms). [다시 읽기, 끊어 읽기, 자리 강조, 함께 옮기기] */ waits: number[] }
export const DEFAULT_HINTS: HintTimes = { waits: [10000, 10000, 10000, 12000] };
export const FAST_HINTS: HintTimes = { waits: [3500, 3500, 3500, 4000] }; // 보호자 시험용

export class HintScheduler {
  level = 0;          // 마지막으로 준 힌트 단계
  maxLevel = 0;       // 이번 판에서 쓴 최고 단계(기록용)
  private t: ReturnType<typeof setTimeout> | null = null;
  private paused = true;
  private times: HintTimes;
  onHint: (level: number) => void;
  constructor(times: HintTimes, onHint: (level: number) => void) { this.times = times; this.onHint = onHint; }

  setTimes(t: HintTimes) { this.times = t; this.arm(); }
  start() { this.level = 0; this.maxLevel = 0; this.paused = false; this.arm(); }
  /** 아이가 무언가를 만졌다: 대기 시간만 다시 */
  touch() { if (!this.paused) this.arm(); }
  /** 진전이 있었다: 힌트 단계를 처음으로 */
  progress() { this.level = 0; this.touch(); }
  pause() { this.paused = true; this.clear(); }
  resume() { this.paused = false; this.arm(); }
  stop() { this.pause(); }

  private clear() { if (this.t) clearTimeout(this.t); this.t = null; }
  private arm() {
    this.clear();
    if (this.paused || this.level >= this.times.waits.length) return;
    this.t = setTimeout(() => {
      this.level++;
      this.maxLevel = Math.max(this.maxLevel, this.level);
      this.onHint(this.level);
      this.arm();
    }, this.times.waits[this.level]);
  }
}
