// 놀이 화면에서 예상 못 한 오류가 나도 앱 전체가 하얗게 멈추지 않게: 소리를 멈추고 집으로 돌아간다.
// 오류는 기기 안(localStorage)에만 최근 5개를 남겨 보호자 화면에서 볼 수 있게 한다(밖으로 보내지 않음).
import { Component, type ReactNode } from 'react';
import { Voice } from '../audio/voice';

export const ERROR_LOG_KEY = 'hangul-error-log';
export function errorLog(): { at: number; where: string; msg: string }[] {
  try { return JSON.parse(localStorage.getItem(ERROR_LOG_KEY) ?? '[]'); } catch { return []; }
}

export class SafeScreen extends Component<{ where: string; onHome: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) {
    try {
      const list = [{ at: Date.now(), where: this.props.where, msg: String((err as Error)?.message ?? err).slice(0, 200) }, ...errorLog()].slice(0, 5);
      localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(list));
    } catch { /* 무시 */ }
    Voice.stop();
    setTimeout(() => this.props.onHome(), 0);
  }
  render() { return this.state.failed ? null : this.props.children; }
}
