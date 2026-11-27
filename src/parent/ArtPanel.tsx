// 보호자: 작품 관리 + 저장 상태 + 백업 내보내기/불러오기
import { useEffect, useMemo, useState } from 'react';
import { listArtworks, deleteArtwork, type ArtworkRec } from '../storage/artworks';
import { storageInfo, persist } from '../storage/idb';
import { exportBackup, importBackup } from '../storage/backup';
import type { SaveData } from '../storage/store';

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)}MB`;

export function ArtPanel({ data, sylOf, onImported }: { data: SaveData; sylOf: (id: string) => number; onImported: (d: SaveData) => void }) {
  const [arts, setArts] = useState<ArtworkRec[]>([]);
  const [info, setInfo] = useState<{ persisted: boolean; usage: number; quota: number } | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [link, setLink] = useState<{ url: string; name: string; count: number } | null>(null);
  const [msg, setMsg] = useState('');

  const refresh = () => { listArtworks().then(setArts).catch(() => setArts([])); storageInfo().then(setInfo); };
  useEffect(refresh, []);
  const thumbs = useMemo(() => arts.map(a => URL.createObjectURL(a.thumb)), [arts]);
  useEffect(() => () => thumbs.forEach(u => URL.revokeObjectURL(u)), [thumbs]);
  useEffect(() => () => { if (link) URL.revokeObjectURL(link.url); }, [link]);

  const doExport = async () => {
    setMsg('백업 파일을 만드는 중…');
    try {
      const r = await exportBackup(data);
      setLink({ url: URL.createObjectURL(r.blob), name: r.name, count: r.count });
      setMsg(`백업 파일을 만들었어요(작품 ${r.count}개, ${mb(r.blob.size)}). 아래 링크를 눌러 저장하세요.`);
    } catch (e) { setMsg(`백업 실패: ${(e as Error).message}`); }
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    setMsg('불러오는 중…');
    try {
      const r = await importBackup(f, sylOf);
      onImported(r.save); refresh();
      setMsg(`불러왔어요: 작품 ${r.artworks}개, 설정과 놀이 기록.`);
    } catch (e) { setMsg(`불러오기 실패: ${(e as Error).message}`); }
  };

  return (
    <>
      <section>
        <h3>저장 상태</h3>
        {info && (
          <p className="p-note">
            이 기기에 저장 중 · 사용 {mb(info.usage)}{info.quota ? ` / 가능 ${mb(info.quota)}` : ''} ·
            {info.persisted ? ' 자동 삭제 방지 켜짐' : ' 자동 삭제 방지 꺼짐'}
            {!info.persisted && <button type="button" className="p-btn" style={{ marginLeft: 8 }} onClick={() => persist().then(refresh)}>켜기 요청</button>}
          </p>
        )}
        <p className="p-note">작품과 기록은 이 기기의 이 앱 안에만 있습니다. <b>홈 화면 아이콘을 지우거나 사파리 데이터를 지우면 함께 사라지니</b>, 가끔 백업 파일을 만들어 두세요.</p>
      </section>

      <section>
        <h3>백업</h3>
        <div className="p-row">
          <button type="button" className="p-btn primary" onClick={() => void doExport()}>백업 파일 만들기</button>
          <label className="p-btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
            백업에서 불러오기<input type="file" accept=".zip,application/zip" hidden onChange={e => { void doImport(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {msg && <p className="p-note"><b>{msg}</b></p>}
        {link && <p className="p-row"><a className="p-btn" href={link.url} download={link.name}>{link.name} 저장</a></p>}
        <p className="p-note">불러오기를 하면 작품은 지금 것과 합쳐지고, 설정·놀이 기록은 백업 파일의 것으로 바뀝니다. 미리보기 링크(claude.ai)에서는 파일 저장이 막혀 있을 수 있어요. 홈 화면에 설치한 정식 버전에서는 저장됩니다.</p>
      </section>

      <section>
        <h3>작품 {arts.length}개</h3>
        {arts.length ? (
          <div className="p-arts">
            {arts.map((a, i) => (
              <figure key={a.id}>
                <img src={thumbs[i]} alt={`${a.text} 작품`} />
                <figcaption>{a.text} · {new Date(a.createdAt).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</figcaption>
                {confirmDel === a.id
                  ? <span className="p-row"><button type="button" className="p-btn danger" onClick={() => { void deleteArtwork(a.id).then(refresh); setConfirmDel(null); }}>삭제</button><button type="button" className="p-btn" onClick={() => setConfirmDel(null)}>취소</button></span>
                  : <button type="button" className="p-btn" onClick={() => setConfirmDel(a.id)}>삭제…</button>}
              </figure>
            ))}
          </div>
        ) : <p className="p-note">아직 작품이 없어요.</p>}
      </section>
    </>
  );
}
