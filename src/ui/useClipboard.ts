import { useEffect } from 'react';
import { useBoard, selectPage } from '../store/board';
import { listDropHandlers } from '../core/registry';
import { centeredBox, insertElement, makeElementFromTool, viewportCenter } from '../sdk/api';

/** Marks clipboard data written by SmartBoard, so pasting restores elements instead of plain text. */
const MIME = 'application/x-smartboard';

function isTyping(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName));
}

function selectionText() {
  const s = useBoard.getState();
  return selectPage(s)
    .elements.filter((el) => s.selectedIds.includes(el.id) && typeof (el as { text?: unknown }).text === 'string')
    .map((el) => (el as unknown as { text: string }).text)
    .join('\n\n');
}

/** Creates a text element sized to the pasted content, centered in the view. */
function insertText(text: string) {
  const lines = text.split('\n');
  const longest = Math.max(...lines.map((l) => l.length));
  const w = Math.round(Math.min(720, Math.max(160, longest * 13 + 24)));
  const h = Math.round(Math.max(40, lines.length * 34));
  insertElement(makeElementFromTool('text', centeredBox(w, h), { text }));
}

/**
 * System clipboard integration: copy/cut write the selection (and its text) to
 * the clipboard; paste accepts SmartBoard elements, images, links and text.
 */
export function useClipboard() {
  useEffect(() => {
    const blocked = (e: Event) => {
      const s = useBoard.getState();
      return isTyping(e.target) || isTyping(document.activeElement) || !!s.editingId || !!s.dialog;
    };

    const onCopy = (e: ClipboardEvent, cut = false) => {
      if (blocked(e)) return;
      const s = useBoard.getState();
      if (!s.selectedIds.length) return;
      s.copySelection();
      e.clipboardData?.setData(MIME, '1');
      e.clipboardData?.setData('text/plain', selectionText());
      e.preventDefault();
      if (cut) {
        const ids = selectPage(s).elements.filter((el) => s.selectedIds.includes(el.id) && !el.locked).map((el) => el.id);
        s.deleteElements(ids);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (blocked(e)) return;
      const data = e.clipboardData;
      const s = useBoard.getState();
      e.preventDefault();
      if (!data || data.types.includes(MIME)) return s.paste();

      const at = viewportCenter();
      for (const handle of listDropHandlers()) if (handle(data, at)) return;

      const text = data.getData('text/plain').replace(/\r\n/g, '\n').trim();
      if (text) return insertText(text);
      s.paste();
    };

    const copy = (e: ClipboardEvent) => onCopy(e);
    const cut = (e: ClipboardEvent) => onCopy(e, true);
    document.addEventListener('copy', copy);
    document.addEventListener('cut', cut);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('copy', copy);
      document.removeEventListener('cut', cut);
      document.removeEventListener('paste', onPaste);
    };
  }, []);
}
