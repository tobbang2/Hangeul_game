// 백업: 설정·기록·작품을 파일 하나(.zip)로 내보내고 다시 불러온다.
// 구성: backup.json(형식 버전, 저장 데이터, 작품 목록) + art/<id>.jpg + art/<id>-t.jpg
import { makeZip, readZip } from './zip';
import { artAll, artPut, kvSet, type ArtworkRec } from './idb';
import { adoptSave, migrate, type SaveData } from './store';

const FORMAT = 1;

export async function exportBackup(data: SaveData): Promise<{ blob: Blob; name: string; count: number }> {
  const arts = await artAll();
  const enc = new TextEncoder();
  const files = [];
  const list = [];
  for (const a of arts) {
    files.push({ name: `art/${a.id}.jpg`, data: new Uint8Array(await a.image.arrayBuffer()) });
    files.push({ name: `art/${a.id}-t.jpg`, data: new Uint8Array(await a.thumb.arrayBuffer()) });
    list.push({ id: a.id, wordId: a.wordId, text: a.text, createdAt: a.createdAt, strokes: a.strokes, w: a.w, h: a.h, canvas: a.canvas });
  }
  files.unshift({ name: 'backup.json', data: enc.encode(JSON.stringify({ app: 'hangul-play', format: FORMAT, exportedAt: new Date().toISOString(), save: data, artworks: list })) });
  const d = new Date();
  const name = `연아-한글놀이-백업-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.zip`;
  return { blob: makeZip(files), name, count: arts.length };
}

/** 백업 불러오기. 작품은 합치고(같은 id는 덮어씀), 설정·기록은 백업 것으로 바꾼다. */
export async function importBackup(file: File, sylOf: (id: string) => number): Promise<{ save: SaveData; artworks: number }> {
  const files = readZip(await file.arrayBuffer());
  const by = new Map(files.map(f => [f.name, f.data]));
  const meta = by.get('backup.json');
  if (!meta) throw new Error('연아의 한글 놀이집 백업 파일이 아니에요.');
  const j = JSON.parse(new TextDecoder().decode(meta));
  if (j.app !== 'hangul-play') throw new Error('연아의 한글 놀이집 백업 파일이 아니에요.');
  if (j.format > FORMAT) throw new Error('더 새 버전 앱에서 만든 백업이에요. 앱을 먼저 업데이트해 주세요.');
  const save = migrate(j.save, sylOf);
  let n = 0;
  for (const a of j.artworks as Omit<ArtworkRec, 'image' | 'thumb'>[]) {
    const img = by.get(`art/${a.id}.jpg`), th = by.get(`art/${a.id}-t.jpg`);
    if (!img || !th) continue;
    await artPut({ ...a, image: new Blob([img as BlobPart], { type: 'image/jpeg' }), thumb: new Blob([th as BlobPart], { type: 'image/jpeg' }) });
    n++;
  }
  await kvSet('save', save);
  adoptSave();
  return { save, artworks: n };
}
