import { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  Maximize,
  Palette,
  FileText,
} from 'lucide-react';
import { useBoard, selectPage } from '../store/board';
import {
  BACKGROUND_COLORS,
  PATTERNS,
  PAGE_PRESETS,
} from '../model/defaults';
import { PageBackground } from '../canvas/PageBackground';

export function PageModal() {
  const dialog = useBoard((s) => s.dialog);
  const setDialog = useBoard((s) => s.setDialog);
  const doc = useBoard((s) => s.doc);
  const activePage = useBoard(selectPage);
  const updatePage = useBoard((s) => s.updatePage);
  const setPage = useBoard((s) => s.setPage);
  const addPage = useBoard((s) => s.addPage);
  const duplicatePage = useBoard((s) => s.duplicatePage);
  const deletePage = useBoard((s) => s.deletePage);
  const movePage = useBoard((s) => s.movePage);

  const [tab, setTab] = useState<'background' | 'dimensions' | 'pages'>('background');
  const dialogRef = useRef<HTMLDialogElement>(null);

  const isOpen = dialog === 'page';

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (isOpen) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [isOpen]);

  // Fallback for browsers without native dialog closedby="any"
  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      setDialog(null);
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onClick={handleDialogClick}
      onClose={() => setDialog(null)}
      aria-labelledby="page-modal-title"
    >
      <div className="modal-content">
        {/* Header */}
        <div className="modal-header">
          <h2 id="page-modal-title" className="modal-title">
            Configurar Páginas & Fundo
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setDialog(null)}
            title="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${tab === 'background' ? 'active' : ''}`}
            onClick={() => setTab('background')}
          >
            <Palette size={16} />
            <span>Fundo & Pautas</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'dimensions' ? 'active' : ''}`}
            onClick={() => setTab('dimensions')}
          >
            <Maximize size={16} />
            <span>Dimensões</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'pages' ? 'active' : ''}`}
            onClick={() => setTab('pages')}
          >
            <FileText size={16} />
            <span>Todas as Páginas ({doc.pages.length})</span>
          </button>
        </div>

        {/* Tab 1: Background & Patterns */}
        {tab === 'background' && (
          <div className="modal-body">
            {/* Color Presets */}
            <div className="modal-section">
              <label className="section-label">Cor do Quadro / Papel</label>
              <div className="bg-color-grid">
                {BACKGROUND_COLORS.map((bg) => (
                  <button
                    key={bg.color}
                    type="button"
                    className={`bg-color-card ${activePage.background.color.toLowerCase() === bg.color.toLowerCase() ? 'active' : ''}`}
                    style={{ backgroundColor: bg.color }}
                    onClick={() =>
                      updatePage(activePage.id, {
                        background: { ...activePage.background, color: bg.color },
                      }, { history: true })
                    }
                  >
                    <span className="bg-color-name">{bg.label}</span>
                    {activePage.background.color.toLowerCase() === bg.color.toLowerCase() && (
                      <Check size={16} className="bg-check" />
                    )}
                  </button>
                ))}
              </div>
              <div className="custom-color-row">
                <span>Outra cor:</span>
                <input
                  type="color"
                  value={activePage.background.color.startsWith('#') ? activePage.background.color : '#ffffff'}
                  onChange={(e) =>
                    updatePage(activePage.id, {
                      background: { ...activePage.background, color: e.target.value },
                    }, { history: true })
                  }
                  className="native-color-input"
                />
              </div>
            </div>

            {/* Pattern / Texture Selection */}
            <div className="modal-section">
              <label className="section-label">Textura Guia / Pauta</label>
              <div className="pattern-grid">
                {PATTERNS.map((p) => {
                  const isSelected = activePage.background.pattern === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`pattern-card ${isSelected ? 'active' : ''}`}
                      onClick={() =>
                        updatePage(activePage.id, {
                          background: { ...activePage.background, pattern: p.id },
                        }, { history: true })
                      }
                    >
                      <div className="pattern-preview-box">
                        <PageBackground
                          bg={{ ...activePage.background, pattern: p.id }}
                          width={140}
                          height={70}
                        />
                      </div>
                      <span className="pattern-name">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spacing / Grid density */}
            {activePage.background.pattern !== 'none' && (
              <div className="modal-section">
                <div className="section-header-flex">
                  <label className="section-label">Espaçamento da Guia</label>
                  <span className="section-val">{activePage.background.spacing}px</span>
                </div>
                <input
                  type="range"
                  min="16"
                  max="72"
                  step="4"
                  value={activePage.background.spacing}
                  onChange={(e) =>
                    updatePage(activePage.id, {
                      background: { ...activePage.background, spacing: parseInt(e.target.value, 10) },
                    })
                  }
                  className="modal-range"
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Dimensions */}
        {tab === 'dimensions' && (
          <div className="modal-body">
            {/* Infinite Height Switch */}
            <div className="modal-section switch-section">
              <div className="switch-text">
                <span className="switch-title">Quadro Infinito</span>
                <span className="switch-desc">
                  A largura permanece fixa e a altura expande automaticamente enquanto você anota e rola a tela para baixo.
                </span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={activePage.infinite}
                  onChange={(e) =>
                    updatePage(activePage.id, {
                      infinite: e.target.checked,
                    }, { history: true })
                  }
                />
                <span className="toggle-slider" />
              </label>
            </div>

            {/* Presets */}
            <div className="modal-section">
              <label className="section-label">Tamanhos Pré-definidos</label>
              <div className="preset-grid">
                {PAGE_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    className="preset-card"
                    onClick={() =>
                      updatePage(activePage.id, {
                        width: pr.width,
                        height: pr.height,
                        infinite: pr.infinite,
                      }, { history: true })
                    }
                  >
                    <span className="preset-title">{pr.label}</span>
                    <span className="preset-dims">
                      {pr.width} × {pr.infinite ? '∞' : pr.height} px
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Width and Height */}
            <div className="modal-section">
              <label className="section-label">Dimensões Personalizadas (Pixels)</label>
              <div className="dims-inputs">
                <div className="dim-input-group">
                  <span>Largura:</span>
                  <input
                    type="number"
                    min="600"
                    max="4000"
                    step="50"
                    value={activePage.width}
                    onChange={(e) =>
                      updatePage(activePage.id, { width: Math.max(400, parseInt(e.target.value, 10) || 1200) })
                    }
                    className="dim-input"
                  />
                  <span>px</span>
                </div>

                {!activePage.infinite && (
                  <div className="dim-input-group">
                    <span>Altura:</span>
                    <input
                      type="number"
                      min="400"
                      max="6000"
                      step="50"
                      value={activePage.height}
                      onChange={(e) =>
                        updatePage(activePage.id, { height: Math.max(300, parseInt(e.target.value, 10) || 900) })
                      }
                      className="dim-input"
                    />
                    <span>px</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Pages Manager */}
        {tab === 'pages' && (
          <div className="modal-body">
            <div className="modal-section">
              <div className="pages-list">
                {doc.pages.map((p, idx) => {
                  const isCurrent = p.id === activePage.id;
                  return (
                    <div
                      key={p.id}
                      className={`page-item-card ${isCurrent ? 'active' : ''}`}
                      onClick={() => setPage(p.id)}
                    >
                      <div className="page-item-index">{idx + 1}</div>
                      <div className="page-item-info">
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => {
                            e.stopPropagation();
                            updatePage(p.id, { name: e.target.value });
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="page-item-title-input"
                        />
                        <div className="page-item-meta">
                          {p.width} × {p.infinite ? '∞' : p.height} px · {p.elements.length} elementos
                        </div>
                      </div>

                      <div className="page-item-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="page-act-btn"
                          onClick={() => movePage(p.id, -1)}
                          disabled={idx === 0}
                          title="Subir página"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="page-act-btn"
                          onClick={() => movePage(p.id, 1)}
                          disabled={idx === doc.pages.length - 1}
                          title="Descer página"
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          type="button"
                          className="page-act-btn"
                          onClick={() => duplicatePage(p.id)}
                          title="Duplicar página"
                        >
                          <Copy size={15} />
                        </button>
                        <button
                          type="button"
                          className="page-act-btn danger"
                          onClick={() => deletePage(p.id)}
                          disabled={doc.pages.length <= 1}
                          title={doc.pages.length <= 1 ? 'Mínimo de uma página' : 'Excluir página'}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-add-new-page"
                onClick={() => addPage()}
              >
                <Plus size={18} />
                <span>Criar Nova Página</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="modal-footer">
          <button
            type="button"
            className="modal-btn-primary"
            onClick={() => setDialog(null)}
          >
            Concluído
          </button>
        </div>
      </div>
    </dialog>
  );
}
