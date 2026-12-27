// 저장 상태 알림(6차): 저장에 실패해도 아이의 놀이는 끊지 않고, 보호자에게만 알린다.
// 보호자 버튼에 작은 표시가 붙고, 보호자 화면 맨 위에 내용이 보인다. 기기 안(localStorage)에만 남긴다.
// - save: 설정·놀이 기록. 다음 저장이 성공하면 저절로 사라진다(그때 모두 저장되므로).
// - art: 색칠 작품. 그 작품은 되살릴 수 없으므로 보호자가 확인할 때까지 남긴다.
export interface SaveNotice { kind: 'save' | 'art'; at: number; kept: boolean; what?: string; full?: boolean }

const KEY = 'hangul-save-notice';
const listeners = new Set<() => void>();
const read = (): SaveNotice[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
let notices: SaveNotice[] = read();
function set(next: SaveNotice[]) {
  notices = next;
  // 저장 공간이 꽉 차 여기에도 못 남기면, 앱이 켜져 있는 동안만이라도 보여 준다
  try { if (next.length) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* 무시 */ }
  listeners.forEach(f => f());
}

export const saveNotices = () => notices;
export const onSaveNotices = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const isFull = (e: unknown) => (e as { name?: string } | null)?.name === 'QuotaExceededError';

/** kept: 임시 저장소에라도 남겼는가 */
export function reportSaveFail(kind: SaveNotice['kind'], e: unknown, o: { kept: boolean; what?: string }) {
  const n: SaveNotice = { kind, at: Date.now(), kept: o.kept, ...(o.what ? { what: o.what } : {}), ...(isFull(e) ? { full: true } : {}) };
  set(kind === 'save' ? [n, ...notices.filter(x => x.kind !== 'save')] : [n, ...notices].slice(0, 6));
}
const startedAt = Date.now();
/** 놀이 기록 저장이 다시 됨. 지난번에 앱을 닫기 전까지 끝내 못 남긴 것은 되살릴 수 없으므로 알림을 남겨 둔다 */
export function saveRecovered() {
  const left = notices.filter(n => n.kind !== 'save' || (!n.kept && n.at < startedAt));
  if (left.length !== notices.length) set(left);
}
export function clearSaveNotices() { set([]); }
