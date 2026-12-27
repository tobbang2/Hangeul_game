// 아이용 그림 액자: 색칠한 작품을 감상하고, 다시 열어 이어 칠할 수 있다.
import { setDrawMode } from './ColoringScreen';
import { releaseProps, tapProps } from '../ui/tap';
import { useEffect, useMemo, useState } from 'react';
import { Dog, Cat } from '../character/Dog';
import { useDogMood } from '../character/useDogMood';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { WORDS } from '../content/words';
import { NAME_ITEM } from '../content/special';
import { listArtworks, type ArtworkRec } from '../storage/artworks';
import './gallery.css';

const FRAMES = ['#FF8A7A', '#4FD1AE', '#FFB938', '#74C0FC', '#B9A2FF', '#FF9FCB'];
const meaningOf = (id: string) => (id === NAME_ITEM.id ? NAME_ITEM.meaning : WORDS.find(w => w.id === id)?.meaning ?? '');

export function GalleryScreen({ onHome, onResume, onColor }: { onHome: () => void; onResume: (a: ArtworkRec) => void; onColor: () => void }) {
  const [arts, setArts] = useState<ArtworkRec[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const { mood, flash } = useDogMood('wave');

  useEffect(() => {
    let live = true, t: ReturnType<typeof setTimeout> | undefined;
    listArtworks().then(a => {
      if (!live) return;
      setArts(a);
      t = setTimeout(() => void Voice.say(a.length ? L.galleryIntro : L.galleryEmpty, { after: true }), 500);
    }).catch(() => setArts([]));
    return () => { live = false; clearTimeout(t); };   // 바로 나가면 집 화면에서 액자 안내가 나오지 않게(6차)
  }, []);

  // 그림 주소는 화면에 있는 동안만 만들고, 나가면 정리
  const urls = useMemo(() => (arts ?? []).map(a => ({ thumb: URL.createObjectURL(a.thumb), image: URL.createObjectURL(a.image) })), [arts]);
  useEffect(() => () => urls.forEach(u => { URL.revokeObjectURL(u.thumb); URL.revokeObjectURL(u.image); }), [urls]);

  const show = (i: number) => {
    if (!arts) return;
    const n = arts.length, k = ((i % n) + n) % n;
    setOpen(k); Sfx.pop(); flash('happy', 1200);
    void Voice.seq([arts[k].text, meaningOf(arts[k].wordId)], 200);
  };
  const date = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });

  return (
    <section className="screen gallery">
      <header className="bar">
        <button type="button" className="toy home-btn" aria-label="집으로" {...releaseProps(() => { Sfx.pop(); Voice.stop(); onHome(); })}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /><rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" /></svg>
        </button>
        <div className="g-title">연아 그림 액자{arts?.length ? <small>{arts.length}</small> : null}</div>
        <div className="spacer" />
        <Cat mood={mood} className="g-dog" label="고양이 친구 냥이" onTap={() => { Sfx.meow(); flash('happy', 1200); }} />
        <Dog mood={mood} className="g-dog" label="강아지 친구 멍이" onTap={() => { Sfx.woof(); flash('happy', 1200); void Voice.say(arts?.length ? L.galleryIntro : L.galleryEmpty); }} />
      </header>

      {arts && !arts.length && (
        <div className="g-empty">
          <p {...tapProps(() => void Voice.say(L.galleryEmpty))}>아직 그림이 없어요</p>
          <button type="button" className="toy g-go" onClick={() => { void Voice.say(L.goColor); setDrawMode('color'); onColor(); }}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-35 24 24)"><rect x="6" y="18" width="28" height="12" rx="3" fill="#74C0FC" stroke="currentColor" strokeWidth="3.5" /><path d="M34 18 L44 24 L34 30 Z" fill="#FFE3C2" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" /></g></svg>
            색칠 놀이 하러 가기
          </button>
        </div>
      )}

      <div className="g-wall scrollable">
        {(arts ?? []).map((a, i) => (
          <button type="button" key={a.id} className="g-frame" style={{ '--f': FRAMES[i % FRAMES.length], '--r': `${(i % 3) - 1}deg` } as React.CSSProperties}
            onClick={() => show(i)} aria-label={`${a.text} 그림`}>
            <span className="g-pin" />
            <img src={urls[i]?.thumb} alt="" draggable={false} />
            <span className="g-cap">{a.text}<small>{date(a.createdAt)}</small></span>
          </button>
        ))}
      </div>

      {open !== null && arts && arts[open] && (
        <div className="g-view" role="dialog" aria-label={`${arts[open].text} 그림 크게 보기`} onClick={e => { if (e.target === e.currentTarget) { Sfx.pop(); setOpen(null); } }}>
          <button type="button" className="toy g-nav prev" aria-label="앞 그림" onClick={() => show(open - 1)}>◀</button>
          <figure className="g-big" style={{ '--f': FRAMES[open % FRAMES.length] } as React.CSSProperties}>
            <img src={urls[open]?.image} alt="" draggable={false} />
            <figcaption>{arts[open].text}</figcaption>
          </figure>
          <button type="button" className="toy g-nav next" aria-label="다음 그림" onClick={() => show(open + 1)}>▶</button>
          <div className="g-actions">
            <button type="button" className="toy g-close" aria-label="닫기" onClick={() => { Sfx.pop(); setOpen(null); }}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 14 L34 34 M34 14 L14 34" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
            </button>
            <button type="button" className="toy g-resume" aria-label="이어서 색칠하기" onClick={() => { Sfx.pop(); onResume(arts[open]); }}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-35 24 24)"><rect x="6" y="18" width="28" height="12" rx="3" fill="#FF9FCB" stroke="currentColor" strokeWidth="3.5" /><path d="M34 18 L44 24 L34 30 Z" fill="#FFE3C2" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" /></g></svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
