import { useState, useMemo } from 'react';
import { X, Search, Sparkles, Plus, Eye, Layers, Flame, Thermometer } from 'lucide-react';
import {
  ELEMENTS,
  type ChemicalElement,
  type ElementCategory,
  type PhysicalState,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  STATE_LABELS,
  STATE_COLORS,
  getBlock,
} from './elementsData';
import { insertElementCard } from './insertChemistryElement';

interface PeriodicTableModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ViewMode = 'category' | 'state' | 'electronegativity' | 'block';

const BLOCK_COLORS: Record<'s' | 'p' | 'd' | 'f', string> = {
  s: '#f43f5e',
  p: '#0ea5e9',
  d: '#eab308',
  f: '#a855f7',
};

const BLOCK_LABELS: Record<'s' | 'p' | 'd' | 'f', string> = {
  s: 'Bloco s (Colunas 1, 2 + Hélio)',
  p: 'Bloco p (Colunas 13 a 18)',
  d: 'Bloco d (Metais de Transição)',
  f: 'Bloco f (Lantanídeos & Actinídeos)',
};

export function PeriodicTableModal({ isOpen, onClose }: PeriodicTableModalProps) {
  const [selectedZ, setSelectedZ] = useState<number>(6); // Default Carbon
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('category');
  const [highlightCategory, setHighlightCategory] = useState<ElementCategory | null>(null);

  const selectedElement = useMemo(() => {
    return ELEMENTS.find((e) => e.z === selectedZ) ?? ELEMENTS[5];
  }, [selectedZ]);

  const searchFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      ELEMENTS.filter(
        (e) =>
          e.symbol.toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q) ||
          e.z.toString() === q
      ).map((e) => e.z)
    );
  }, [search]);

  if (!isOpen) return null;

  // Grid mapping: 18 columns, 7 main rows + 2 rows for f-block (row 8 and 9)
  // Lanthanides (57-71): row 8, col 4 to 17 (La-Lu)
  // Actinides (89-103): row 9, col 4 to 17 (Ac-Lr)
  function getCellCoordinates(el: ChemicalElement): { col: number; row: number } {
    if (el.z >= 57 && el.z <= 71) {
      return { row: 8, col: el.z - 57 + 4 };
    }
    if (el.z >= 89 && el.z <= 103) {
      return { row: 9, col: el.z - 89 + 4 };
    }
    return { row: el.period, col: el.group };
  }

  function getElementColor(el: ChemicalElement): string {
    if (viewMode === 'category') {
      return CATEGORY_COLORS[el.category];
    }
    if (viewMode === 'state') {
      return STATE_COLORS[el.state];
    }
    if (viewMode === 'block') {
      return BLOCK_COLORS[getBlock(el)];
    }
    if (viewMode === 'electronegativity') {
      if (el.electronegativity === null) return '#94a3b8';
      // Normalize electronegativity from ~0.7 (Fr) to 4.0 (F)
      const ratio = Math.max(0, Math.min(1, (el.electronegativity - 0.7) / 3.3));
      // Heatmap from light blue/teal to yellow to deep red
      const hue = Math.round((1 - ratio) * 200); // 200 (cyan) -> 0 (red)
      return `hsl(${hue}, 85%, 52%)`;
    }
    return '#64748b';
  }

  const handleInsert = (el: ChemicalElement) => {
    insertElementCard(el);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container periodic-table-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon">
              <Sparkles size={18} />
            </span>
            <div>
              <h2>Tabela Periódica dos Elementos</h2>
              <p>Explore as propriedades periódicas, configurações eletrônicas e insira no quadro</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Top Controls: Search & Visualization modes */}
        <div className="chem-controls-bar">
          <div className="chem-search-wrap">
            <Search size={16} className="chem-search-icon" />
            <input
              type="text"
              placeholder="Buscar por símbolo, nome ou número atômico..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="chem-search-input"
            />
            {search && (
              <button type="button" className="chem-search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="chem-viewmode-group">
            <span className="chem-viewmode-label">Visualização:</span>
            <button
              type="button"
              className={`chem-pill-btn ${viewMode === 'category' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('category');
                setHighlightCategory(null);
              }}
            >
              <Layers size={14} /> Famílias
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${viewMode === 'state' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('state');
                setHighlightCategory(null);
              }}
            >
              <Thermometer size={14} /> Estado a 20°C
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${viewMode === 'electronegativity' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('electronegativity');
                setHighlightCategory(null);
              }}
            >
              <Flame size={14} /> Eletronegatividade
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${viewMode === 'block' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('block');
                setHighlightCategory(null);
              }}
            >
              <Eye size={14} /> Blocos (s, p, d, f)
            </button>
          </div>
        </div>

        {/* Main Body: Grid + Inspector Panel */}
        <div className="chem-periodic-layout">
          {/* 18 x 9 Grid */}
          <div className="chem-ptable-grid-wrapper">
            <div className="chem-ptable-grid">
              {ELEMENTS.map((el) => {
                const { row, col } = getCellCoordinates(el);
                const isSelected = selectedZ === el.z;
                const matchesSearch = searchFiltered ? searchFiltered.has(el.z) : true;
                const matchesCategory = highlightCategory ? el.category === highlightCategory : true;
                const isDimmed = !matchesSearch || !matchesCategory;
                const color = getElementColor(el);

                return (
                  <button
                    key={el.z}
                    type="button"
                    className={`chem-element-cell ${isSelected ? 'is-selected' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                    style={{
                      gridRow: row,
                      gridColumn: col,
                      borderColor: isSelected ? '#1e293b' : `${color}66`,
                      backgroundColor: `${color}18`,
                    }}
                    onClick={() => setSelectedZ(el.z)}
                    onMouseEnter={() => setSelectedZ(el.z)}
                    title={`${el.z} - ${el.name} (${el.symbol})`}
                  >
                    <span className="cell-z">{el.z}</span>
                    <strong className="cell-symbol" style={{ color: isSelected ? '#0f172a' : color }}>
                      {el.symbol}
                    </strong>
                    <span className="cell-name">{el.name}</span>
                    <span className="cell-mass">{el.mass < 100 ? el.mass.toFixed(2) : Math.round(el.mass)}</span>
                    <span className="cell-color-bar" style={{ backgroundColor: color }} />
                  </button>
                );
              })}

              {/* Placeholders for Lanthanide / Actinide row headers */}
              <div className="chem-fblock-marker" style={{ gridRow: 6, gridColumn: 3 }}>
                <span>57-71</span>
                <span>*</span>
              </div>
              <div className="chem-fblock-marker" style={{ gridRow: 7, gridColumn: 3 }}>
                <span>89-103</span>
                <span>**</span>
              </div>
              <div className="chem-fblock-label" style={{ gridRow: 8, gridColumn: '1 / span 3' }}>
                * Lantanídeos
              </div>
              <div className="chem-fblock-label" style={{ gridRow: 9, gridColumn: '1 / span 3' }}>
                ** Actinídeos
              </div>
            </div>

            {/* Interactive Legend Bar */}
            <div className="chem-legend-bar">
              {viewMode === 'category' &&
                (Object.keys(CATEGORY_LABELS) as ElementCategory[]).map((cat) => {
                  const isActive = highlightCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`chem-legend-chip ${isActive ? 'active' : ''}`}
                      onClick={() => setHighlightCategory(isActive ? null : cat)}
                    >
                      <span className="chem-legend-dot" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                      <span>{CATEGORY_LABELS[cat]}</span>
                    </button>
                  );
                })}

              {viewMode === 'state' &&
                (Object.keys(STATE_LABELS) as PhysicalState[]).map((st) => (
                  <div key={st} className="chem-legend-chip no-hover">
                    <span className="chem-legend-dot" style={{ backgroundColor: STATE_COLORS[st] }} />
                    <span>{STATE_LABELS[st]}</span>
                  </div>
                ))}

              {viewMode === 'block' &&
                (['s', 'p', 'd', 'f'] as const).map((blk) => (
                  <div key={blk} className="chem-legend-chip no-hover">
                    <span className="chem-legend-dot" style={{ backgroundColor: BLOCK_COLORS[blk] }} />
                    <span>{BLOCK_LABELS[blk]}</span>
                  </div>
                ))}

              {viewMode === 'electronegativity' && (
                <div className="chem-gradient-legend">
                  <span>Menos eletronegativo (0.7)</span>
                  <div className="chem-gradient-bar" />
                  <span>Mais eletronegativo (4.0)</span>
                  <span className="chem-gradient-gray">Gás Nobre / Sem valor</span>
                </div>
              )}
            </div>
          </div>

          {/* Side Inspector: Detailed View of Selected Element */}
          <aside className="chem-inspector-panel">
            <div
              className="chem-inspector-card"
              style={{
                borderColor: `${CATEGORY_COLORS[selectedElement.category]}88`,
                boxShadow: `0 8px 24px ${CATEGORY_COLORS[selectedElement.category]}22`,
              }}
            >
              <div className="chem-card-top">
                <span className="chem-card-z">{selectedElement.z}</span>
                <span className="chem-card-mass">{selectedElement.mass.toFixed(3)} u</span>
              </div>
              <div className="chem-card-symbol-wrap">
                <h1 className="chem-card-symbol" style={{ color: CATEGORY_COLORS[selectedElement.category] }}>
                  {selectedElement.symbol}
                </h1>
                <div className="chem-card-name-title">{selectedElement.name}</div>
              </div>
              <div
                className="chem-category-badge"
                style={{
                  backgroundColor: `${CATEGORY_COLORS[selectedElement.category]}25`,
                  color: CATEGORY_COLORS[selectedElement.category],
                }}
              >
                {CATEGORY_LABELS[selectedElement.category]}
              </div>
            </div>

            <div className="chem-inspector-details">
              <div className="chem-prop-row">
                <span className="chem-prop-label">Estado Físico (20°C):</span>
                <strong className="chem-prop-val" style={{ color: STATE_COLORS[selectedElement.state] }}>
                  {STATE_LABELS[selectedElement.state]}
                </strong>
              </div>

              <div className="chem-prop-row">
                <span className="chem-prop-label">Eletronegatividade:</span>
                <strong className="chem-prop-val">
                  {selectedElement.electronegativity ? `${selectedElement.electronegativity} (Pauling)` : 'Não definida'}
                </strong>
              </div>

              <div className="chem-prop-row">
                <span className="chem-prop-label">Período / Grupo:</span>
                <strong className="chem-prop-val">
                  {selectedElement.period}º período · Família {selectedElement.group}
                </strong>
              </div>

              <div className="chem-prop-row">
                <span className="chem-prop-label">Distribuição Eletrônica:</span>
                <code className="chem-prop-code">{selectedElement.config}</code>
              </div>

              <div className="chem-prop-row">
                <span className="chem-prop-label">Camadas (K a Q):</span>
                <div className="chem-shells-pills">
                  {selectedElement.shells.map((count, i) => (
                    <span key={i} className="chem-shell-pill" title={`Camada ${String.fromCharCode(75 + i)}: ${count} elétrons`}>
                      <small>{String.fromCharCode(75 + i)}</small>
                      <strong>{count}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="chem-summary-box">
                <p>{selectedElement.summary}</p>
              </div>

              <button
                type="button"
                className="chem-insert-btn"
                onClick={() => handleInsert(selectedElement)}
                title="Inserir card didático deste elemento no quadro"
              >
                <Plus size={18} />
                <span>Inserir Card no Quadro</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

