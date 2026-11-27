// 색칠 작품 저장·불러오기
import { artAll, artDel, artGet, artPut, type ArtworkRec } from './idb';
import type { Stroke } from '../engines/coloring/engine';

const toBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('toBlob'))), 'image/jpeg', q));

export async function saveArtwork(o: { id?: string; wordId: string; text: string; image: HTMLCanvasElement; thumb: HTMLCanvasElement; strokes: Stroke[]; canvas: { W: number; H: number; ver: number } }) {
  const rec: ArtworkRec = {
    id: o.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    wordId: o.wordId, text: o.text, createdAt: Date.now(),
    image: await toBlob(o.image, 0.88), thumb: await toBlob(o.thumb, 0.8),
    strokes: o.strokes, w: o.image.width, h: o.image.height, canvas: o.canvas,
  };
  await artPut(rec);
  return rec;
}

export const listArtworks = artAll;
export const getArtwork = artGet;
export const deleteArtwork = artDel;
export type { ArtworkRec };
