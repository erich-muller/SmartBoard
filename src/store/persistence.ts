import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { BoardDocument } from '../model/types';
import { useBoard } from './board';

const KEY = 'smartboard:document';

function isValidDocument(d: unknown): d is BoardDocument {
  const doc = d as BoardDocument;
  return !!doc && doc.version === 1 && Array.isArray(doc.pages) && doc.pages.length > 0;
}

/** Loads the last document from IndexedDB and keeps it auto-saved. */
export async function initPersistence() {
  try {
    const saved = await idbGet(KEY);
    if (isValidDocument(saved)) useBoard.getState().loadDocument(saved);
  } catch (err) {
    console.warn('Não foi possível carregar o documento salvo', err);
  }

  let timer: number | undefined;
  let last = useBoard.getState().doc;
  useBoard.subscribe((s) => {
    if (s.doc === last) return;
    last = s.doc;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      idbSet(KEY, last).catch((err) => console.warn('Falha ao salvar', err));
    }, 400);
  });
}

export function exportDocument(doc: BoardDocument) {
  const blob = new Blob([JSON.stringify(doc)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.title.trim() || 'quadro'}.smartboard.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importDocument(file: File): Promise<BoardDocument> {
  const data = JSON.parse(await file.text());
  if (!isValidDocument(data)) throw new Error('Arquivo inválido');
  return data;
}

