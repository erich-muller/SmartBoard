import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { BoardDocument } from '../model/types';
import { useBoard } from './board';

const DOC_KEY = 'smartboard:document';
const PREFS_KEY = 'smartboard:preferences';

function isValidDocument(d: unknown): d is BoardDocument {
  const doc = d as BoardDocument;
  return !!doc && doc.version === 1 && Array.isArray(doc.pages) && doc.pages.length > 0;
}

function loadPreferences() {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null');
    if (!prefs) return;
    useBoard.setState({
      workspace: typeof prefs.workspace === 'string' ? prefs.workspace : 'general',
      toolStyles: prefs.toolStyles ?? {},
      toolProps: prefs.toolProps ?? {},
    });
  } catch {
    /* ignore corrupted preferences */
  }
}

/** Restores the last document and preferences, then keeps both saved. */
export async function initPersistence() {
  loadPreferences();
  try {
    const saved = await idbGet(DOC_KEY);
    if (isValidDocument(saved)) useBoard.getState().loadDocument(saved);
  } catch (err) {
    console.warn('Não foi possível carregar o documento salvo', err);
  }

  let timer: number | undefined;
  let last = useBoard.getState();
  useBoard.subscribe((s) => {
    if (s.workspace !== last.workspace || s.toolStyles !== last.toolStyles || s.toolProps !== last.toolProps) {
      try {
        localStorage.setItem(
          PREFS_KEY,
          JSON.stringify({ workspace: s.workspace, toolStyles: s.toolStyles, toolProps: s.toolProps }),
        );
      } catch {
        /* storage unavailable */
      }
    }
    if (s.doc !== last.doc) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        idbSet(DOC_KEY, useBoard.getState().doc).catch((err) => console.warn('Falha ao salvar', err));
      }, 400);
    }
    last = s;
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
