// 보호자 '소리 시험'(5.1차): 앱이 말을 시작할 때마다 화면 아래에 문장과 출처(녹음 / iPad 음성)를 잠깐 띄운다.
// 자막이 맞는 때 뜨는데 소리가 이상하면 녹음·재생 문제, 자막이 안 뜨거나 엉뚱한 때 뜨면 코드 문제로 가려낼 수 있다.
import { useEffect, useState } from 'react';
import { Voice, type SpeechLog } from '../audio/voice';
import './captions.css';

const SRC: Record<SpeechLog['source'], string> = { file: '녹음', tts: 'iPad 음성', none: '소리 없음' };

export function Captions() {
  const [e, setE] = useState<SpeechLog | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const off = Voice.onLog(x => { setE(x); clearTimeout(t); t = setTimeout(() => setE(null), 1800 + x.text.length * 90); });
    return () => { off(); clearTimeout(t); };
  }, []);
  if (!e) return null;
  return (
    <div className="captions" role="status" aria-live="off">
      <span className={`cap-src ${e.source}`}>{SRC[e.source]}</span>
      <span className="cap-text">{e.text}</span>
    </div>
  );
}
