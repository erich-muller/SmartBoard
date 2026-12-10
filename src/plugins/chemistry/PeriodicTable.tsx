import { useMemo, useState } from 'react';
import { create } from 'zustand';
import { Atom, Plus, Search } from 'lucide-react';
import { FloatingPanel } from '../../ui/primitives';
import {
  CATEGORY_COLORS, CATEGORY_LABELS, ELEMENTS, STATE_COLORS, STATE_LABELS, getBlock, type ChemicalElement,
} from './elementsData';

/** Drag payload for cells dropped on the page. */
export const ELEMENT_DRAG_MIME = 'application/x-smartboard-element-z';

export const usePeriodicTable = create<{ open: boolean; toggle: () => void; close: () => void }>()((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
  close: () => set({ open: false }),
}));

type ColorMode = 'category' | 'state' | 'block' | 'electronegativity';

const BLOCK_COLORS = { s: '#f43f5e', p: '#0ea5e9', d: '#eab308', f: '#a855f7' } as const;

function colorOf(el: ChemicalElement, mode: ColorMode): string {
  if (mode === 'state') return STATE_COLORS[el.state];
  if (mode === 'block') return BLOCK_COLORS[getBlock(el)];
  if (mode === 'electronegativity') {
    if (el.electronegativity === null) return '#94a3b8';
    const t = Math.max(0, Math.min(1, (el.electronegativity - 0.7) / 3.3));
    return `hsl(${Math.round((1 - t) * 200)} 80% 50%)`;
  }
  return CATEGORY_COLORS[el.category];
}

function cell(el: ChemicalElement) {
  if (el.z >= 57 && el.z <= 71) return { row: 9, col: el.z - 57 + 3 };
  if (el.z >= 89 && el.z <= 103) return { row: 10, col: el.z - 89 + 3 };
  return { row: el.period, col: el.group };
}

const MODES: { id: ColorMode; label: string }[] = [
  { id: 'category', label: 'Família' },
  { id: 'state', label: 'Estado' },
  { id: 'block', label: 'Bloco' },
  { id: 'electronegativity', label: 'Eletroneg.' },
];

export interface PeriodicTableActions {
  insertCard: (z: number) => void;
  insertAtom: (z: number) => void;
}

export function createPeriodicTablePanel({ insertCard, insertAtom }: PeriodicTableActions) {
  return function PeriodicTablePanel() {
    const open = usePeriodicTable((s) => s.open);
    const close = usePeriodicTable((s) => s.close);
    const [z, setZ] = useState(6);
    const [query, setQuery] = useState('');
    const [mode, setMode] = useState<ColorMode>('category');

    const matches = useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return null;
      return new Set(
        ELEMENTS.filter((e) => e.symbol.toLowerCase() === q || e.name.toLowerCase().includes(q) || String(e.z) === q).map((e) => e.z),
      );
    }, [query]);

    if (!open) return null;
    const sel = ELEMENTS.find((e) => e.z === z) ?? ELEMENTS[5];

    const legend =
      mode === 'category'
        ? Object.entries(CATEGORY_LABELS).map(([k, label]) => ({ label, color: CATEGORY_COLORS[k as keyof typeof CATEGORY_COLORS] }))
        : mode === 'state'
          ? Object.entries(STATE_LABELS).map(([k, label]) => ({ label, color: STATE_COLORS[k as keyof typeof STATE_COLORS] }))
          : mode === 'block'
            ? Object.entries(BLOCK_COLORS).map(([k, color]) => ({ label: `Bloco ${k}`, color }))
            : [];

    return (
      <FloatingPanel title="Tabela periódica" onClose={close} width={760} initial={{ x: 120, y: 90 }} className="ptable-panel">
        <div className="ptable-toolbar">
          <label className="ptable-search">
            <Search size={14} />
            <input className="input input-sm" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" />
          </label>
          <div className="segmented">
            {MODES.map((m) => (
              <button key={m.id} type="button" className={mode === m.id ? 'is-active' : ''} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ptable-grid">
          {ELEMENTS.map((el) => {
            const { row, col } = cell(el);
            const color = colorOf(el, mode);
            const dim = matches && !matches.has(el.z);
            return (
              <button
                key={el.z}
                type="button"
                draggable
                className={`ptable-cell${el.z === z ? ' is-selected' : ''}${dim ? ' is-dimmed' : ''}`}
                style={{ gridRow: row, gridColumn: col, ['--cell' as string]: color }}
                title={el.name}
                onClick={() => setZ(el.z)}
                onDoubleClick={() => insertCard(el.z)}
                onDragStart={(e) => {
                  e.dataTransfer.setData(ELEMENT_DRAG_MIME, String(el.z));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <span className="ptable-z">{el.z}</span>
                <span className="ptable-symbol">{el.symbol}</span>
              </button>
            );
          })}

          <div className="ptable-detail" style={{ gridRow: '1 / span 3', gridColumn: '3 / span 10' }}>
            <div className="ptable-detail-symbol" style={{ ['--cell' as string]: colorOf(sel, mode) }}>
              <span>{sel.z}</span>
              <strong>{sel.symbol}</strong>
            </div>
            <div className="ptable-detail-info">
              <div className="ptable-detail-name">{sel.name}</div>
              <div className="muted">
                {CATEGORY_LABELS[sel.category]} · {sel.mass.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} u
              </div>
              <div className="muted">
                {sel.config}
                {sel.electronegativity !== null && ` · χ ${sel.electronegativity.toLocaleString('pt-BR')}`}
              </div>
            </div>
            <div className="ptable-detail-actions">
              <button type="button" className="btn" onClick={() => insertCard(sel.z)}>
                <Plus size={14} /> Inserir
              </button>
              <button type="button" className="btn" onClick={() => insertAtom(sel.z)}>
                <Atom size={14} /> Átomo
              </button>
            </div>
          </div>
        </div>

        {legend.length > 0 && (
          <div className="ptable-legend">
            {legend.map((l) => (
              <span key={l.label}>
                <i className="dot" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
        )}
      </FloatingPanel>
    );
  };
}
