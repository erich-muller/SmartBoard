import { useEffect } from 'react';
import { useBoard, selectPage } from '../store/board';
import { getElementDef, getTool, listCommands, listTools } from '../core/registry';
import { viewport } from '../canvas/viewport';
import { DIALOGS } from './Header';

function isTyping(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName));
}

/** Matches `mod+shift+k`-style shortcuts. */
function matches(shortcut: string, e: KeyboardEvent) {
  const parts = shortcut.toLowerCase().split('+');
  const key = parts[parts.length - 1];
  const mod = parts.includes('mod');
  const shift = parts.includes('shift');
  const alt = parts.includes('alt');
  if (mod !== (e.ctrlKey || e.metaKey) || alt !== e.altKey) return false;
  // Shift is implied by characters such as "?" or "+".
  if (shift && !e.shiftKey) return false;
  if (!shift && e.shiftKey && /^[a-z0-9]$/.test(key)) return false;
  return e.key.toLowerCase() === key;
}

const NUDGE: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

let nudgeTimer: number | undefined;

export function useKeyboard() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const s = useBoard.getState();
      if (s.editingId || s.dialog) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // 1. The active tool gets the first chance (path tools, etc.).
      if (getTool(s.tool)?.handler?.onKeyDown?.(e)) {
        e.preventDefault();
        return;
      }

      // 2. Editing commands (copy, cut and paste go through the clipboard events in useClipboard).
      if (mod && !e.altKey) {
        const run: Record<string, () => void> = {
          z: () => (e.shiftKey ? s.redo() : s.undo()),
          y: () => s.redo(),
          d: () => s.duplicateSelection(),
          a: () => {
            s.setTool('select');
            s.setSelection(selectPage(s).elements.filter((el) => !el.locked).map((el) => el.id));
          },
        };
        if (run[key]) {
          e.preventDefault();
          run[key]();
        }
        return;
      }

      const selected = selectPage(s).elements.filter((el) => s.selectedIds.includes(el.id));

      if (e.key === 'Enter' && selected.length === 1 && getElementDef(selected[0].type)?.editable) {
        e.preventDefault();
        s.beginEdit(selected[0].id);
        return;
      }
      if (e.key === 'Escape') {
        if (s.vertexEditId) s.setVertexEditId(null);
        else if (s.interactingId) s.setInteracting(null);
        else if (s.selectedIds.length) s.setSelection([]);
        else if (s.tool !== 'select') s.setTool('select');
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected.length) {
        e.preventDefault();
        s.deleteElements(selected.filter((el) => !el.locked).map((el) => el.id));
        return;
      }
      if (NUDGE[e.key] && selected.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const [dx, dy] = NUDGE[e.key];
        // One undo step per burst of key presses.
        if (nudgeTimer === undefined) s.pushHistory();
        window.clearTimeout(nudgeTimer);
        nudgeTimer = window.setTimeout(() => (nudgeTimer = undefined), 600);
        const ids = selected.filter((el) => !el.locked).map((el) => el.id);
        s.updateElements(ids, (el) => ({ x: el.x + dx * step, y: el.y + dy * step }));
        return;
      }

      // 3. View shortcuts.
      if (!e.altKey) {
        if (e.key === '+' || e.key === '=') return viewport.zoomBy(1.15);
        if (e.key === '-') return viewport.zoomBy(0.85);
        if (e.key === '0') return viewport.fit();
        if (e.key === '?') return s.setDialog(DIALOGS.shortcuts);
      }

      // 4. Plugin commands, then tool shortcuts.
      const command = listCommands().find((c) => matches(c.shortcut, e));
      if (command) {
        e.preventDefault();
        command.run();
        return;
      }
      if (e.altKey || e.shiftKey) return;
      const tool = listTools().find((t) => t.shortcut?.toLowerCase() === key);
      if (!tool) return;
      e.preventDefault();
      if (tool.handler) s.setTool(tool.id);
      else if (tool.toggle) tool.toggle();
      else tool.run?.();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
