// 강아지 캐릭터: 단일 SVG 원본(부위별 그룹)을 불러와 표정·동작 클래스를 바꾼다.
import { useEffect, useMemo, useState } from 'react';
import raw from '../assets/art/dog.svg?raw';
import { Voice } from '../audio/voice';
import './dog.css';

export type Mood = 'idle' | 'happy' | 'think' | 'surprise' | 'cheer' | 'wave';

let seq = 0;

export function Dog({ mood = 'idle', talkWithVoice = true, className = '', onTap, label = '강아지' }:
  { mood?: Mood; talkWithVoice?: boolean; className?: string; onTap?: () => void; label?: string }) {
  // 한 화면에 강아지가 여럿이어도 clipPath id가 겹치지 않게
  const html = useMemo(() => { const p = `d${++seq}-`; return raw.replace(/id="/g, `id="${p}`).replace(/url\(#/g, `url(#${p}`); }, []);
  const [talking, setTalking] = useState(false);
  useEffect(() => (talkWithVoice ? Voice.onSpeaking(setTalking) : undefined), [talkWithVoice]);

  const cls = `dog mood-${mood}${talking ? ' talking' : ''} ${className}`;
  return onTap
    ? <button type="button" className={cls} aria-label={label} onClick={onTap} dangerouslySetInnerHTML={{ __html: html }} />
    : <div className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
