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
  private disposed = false;   // 화면이 닫혔다: 다시는 시작하지 않는다(늦게 끝난 안내 말이 start()를 불러도)
  private times: HintTimes;
  onHint: (level: number) => void;
  constructor(times: HintTimes, onHint: (level: number) => void) { this.times = times; this.onHint = onHint; }

  setTimes(t: HintTimes) { this.times = t; this.arm(); }
  start() { if (this.disposed) return; this.level = 0; this.maxLevel = 0; this.paused = false; this.arm(); }
  /** 아이가 무언가를 만졌다: 대기 시간만 다시 */
  touch() { if (!this.paused) this.arm(); }
  /** 진전이 있었다: 힌트 단계를 처음으로 */
  progress() { this.level = 0; this.touch(); }
  pause() { this.paused = true; this.clear(); }
  resume() { if (this.disposed) return; this.paused = false; this.arm(); }
  stop() { this.pause(); }
  /** 화면이 닫힐 때: 멈추고 이후 start·resume을 모두 무시한다 */
  dispose() { this.disposed = true; this.pause(); }
  /** 같은 화면이 다시 붙을 때(개발 모드의 이중 실행 대비) */
  revive() { this.disposed = false; }

  private clear() { if (this.t) clearTimeout(this.t); this.t = null; }
  private arm() {
    this.clear();
    if (this.disposed || this.paused || this.level >= this.times.waits.length) return;
    this.t = setTimeout(() => {
      this.level++;
      this.maxLevel = Math.max(this.maxLevel, this.level);
      this.onHint(this.level);
      this.arm();
    }, this.times.waits[this.level]);
  }
}
