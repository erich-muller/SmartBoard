import { Bold, Heading, Italic, List, MessageSquareQuote, Sigma } from 'lucide-react';
import { useBoard } from '../../store/board';
import { IconButton, Popover } from '../../ui/primitives';
import type { TextElement } from './types';

const CALLOUTS = [
  { id: 'NOTE', label: 'Nota', color: '#2563eb' },
  { id: 'TIP', label: 'Dica', color: '#16a34a' },
  { id: 'IMPORTANT', label: 'Importante', color: '#7c3aed' },
  { id: 'WARNING', label: 'Atenção', color: '#d97706' },
  { id: 'EXAMPLE', label: 'Exemplo', color: '#4f46e5' },
  { id: 'QUOTE', label: 'Citação', color: '#64748b' },
];

/** Inserts markdown around the current textarea selection (or appends when not editing). */
function insertSnippet(el: TextElement, prefix: string, suffix = '', fallback = '') {
  const s = useBoard.getState();
  const text = el.text || '';
  const ta = document.querySelector<HTMLTextAreaElement>(`[data-element-id="${el.id}"] .text-editor`);
  if (ta && s.editingId === el.id) {
    const { selectionStart: a, selectionEnd: b } = ta;
    const sel = text.substring(a, b) || fallback;
    s.updateElements([el.id], { text: text.substring(0, a) + prefix + sel + suffix + text.substring(b) });
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(a + prefix.length, a + prefix.length + sel.length);
    });
    return;
  }
  s.pushHistory();
  const insert = prefix + fallback + suffix;
  s.updateElements([el.id], { text: text.trim() ? `${text}\n\n${insert}` : insert });
  s.beginEdit(el.id);
}

export function TextInspector({ el }: { el: TextElement }) {
  const keep = (e: React.MouseEvent) => e.preventDefault();
  return (
    <div className="inspector-group">
      <IconButton label="Título" onMouseDown={keep} onClick={() => insertSnippet(el, '## ', '', 'Título')}>
        <Heading size={16} />
      </IconButton>
      <IconButton label="Negrito" onMouseDown={keep} onClick={() => insertSnippet(el, '**', '**', 'texto')}>
        <Bold size={16} />
      </IconButton>
      <IconButton label="Itálico" onMouseDown={keep} onClick={() => insertSnippet(el, '*', '*', 'texto')}>
        <Italic size={16} />
      </IconButton>
      <IconButton label="Lista" onMouseDown={keep} onClick={() => insertSnippet(el, '- ', '', 'item')}>
        <List size={16} />
      </IconButton>
      <IconButton label="Equação" onMouseDown={keep} onClick={() => insertSnippet(el, '$', '$', 'x^2')}>
        <Sigma size={16} />
      </IconButton>
      <Popover label="Destaque" trigger={<MessageSquareQuote size={16} />}>
        {(close) => (
          <div className="menu">
            {CALLOUTS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="menu-item"
                onMouseDown={keep}
                onClick={() => {
                  insertSnippet(el, `> [!${c.id}]\n> `, '', '');
                  close();
                }}
              >
                <span className="dot" style={{ background: c.color }} />
                {c.label}
              </button>
            ))}
          </div>
        )}
      </Popover>
    </div>
  );
}
