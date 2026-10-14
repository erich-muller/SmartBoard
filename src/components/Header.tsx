import { useRef } from 'react';
import {
  Undo2,
  Redo2,
  Plus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  FolderOpen,
  FilePlus,
  HelpCircle,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useBoard } from '../store/board';
import { boardApi } from '../canvas/insert';
import { exportDocument, importDocument } from '../store/persistence';
import { createDocument } from '../model/defaults';

interface HeaderProps {
  onOpenShortcuts: () => void;
}

export function Header({ onOpenShortcuts }: HeaderProps) {
  const doc = useBoard((s) => s.doc);
  const pageId = useBoard((s) => s.pageId);
  const past = useBoard((s) => s.past);
  const future = useBoard((s) => s.future);
  const zoom = useBoard((s) => s.zoom);

  const setTitle = useBoard((s) => s.setTitle);
  const undo = useBoard((s) => s.undo);
  const redo = useBoard((s) => s.redo);
  const setPage = useBoard((s) => s.setPage);
  const addPage = useBoard((s) => s.addPage);
  const setDialog = useBoard((s) => s.setDialog);
  const loadDocument = useBoard((s) => s.loadDocument);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const pages = doc.pages;
  const currentIndex = pages.findIndex((p) => p.id === pageId);
  const activePage = pages[currentIndex] || pages[0];

  const handlePrevPage = () => {
    if (currentIndex > 0) setPage(pages[currentIndex - 1].id);
  };

  const handleNextPage = () => {
    if (currentIndex < pages.length - 1) setPage(pages[currentIndex + 1].id);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importDocument(file);
      loadDocument(imported);
    } catch {
      alert('Não foi possível ler este arquivo de quadro.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleNewDocument = () => {
    if (confirm('Deseja criar um novo quadro? Salve suas alterações antes se necessário.')) {
      loadDocument(createDocument());
    }
  };

  return (
    <header className="header" role="banner">
      {/* Brand & Document Title */}
      <div className="header-left">
        <div className="brand" title="SmartBoard">
          <div className="brand-icon">
            <Sparkles size={18} className="brand-sparkle" />
          </div>
          <span className="brand-name">SmartBoard</span>
        </div>

        <div className="doc-title-wrapper">
          <input
            type="text"
            className="doc-title-input"
            value={doc.title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título da Aula…"
            title="Clique para renomear a aula"
          />
        </div>
      </div>

      {/* Center: Multi-page navigation */}
      <div className="header-center">
        <div className="page-nav-pill">
          <button
            type="button"
            className="header-btn"
            onClick={handlePrevPage}
            disabled={currentIndex <= 0}
            title="Página anterior"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            className="page-indicator-btn"
            onClick={() => setDialog('page')}
            title="Gerenciar páginas e fundos"
          >
            <Layers size={14} className="page-indicator-icon" />
            <span className="page-indicator-text">
              {activePage.name} <span className="page-counter">({currentIndex + 1}/{pages.length})</span>
            </span>
          </button>

          <button
            type="button"
            className="header-btn"
            onClick={handleNextPage}
            disabled={currentIndex >= pages.length - 1}
            title="Próxima página"
          >
            <ChevronRight size={18} />
          </button>

          <div className="header-divider-sm" />

          <button
            type="button"
            className="header-btn add-page-btn"
            onClick={() => addPage()}
            title="Adicionar nova página"
          >
            <Plus size={16} />
          </button>

          <button
            type="button"
            className="header-btn"
            onClick={() => setDialog('page')}
            title="Configurar fundo, pautas e dimensões da página"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {/* Right: History, Zoom, Document actions */}
      <div className="header-right">
        {/* Undo & Redo */}
        <div className="header-pill">
          <button
            type="button"
            className="header-btn"
            onClick={() => undo()}
            disabled={past.length === 0}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 size={18} />
          </button>
          <button
            type="button"
            className="header-btn"
            onClick={() => redo()}
            disabled={future.length === 0}
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 size={18} />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="header-pill zoom-controls">
          <button
            type="button"
            className="header-btn"
            onClick={() => boardApi.zoomBy(0.85)}
            title="Reduzir zoom (-)"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            className="zoom-display-btn"
            onClick={() => boardApi.zoomTo(1)}
            title="Restaurar zoom 100%"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="header-btn"
            onClick={() => boardApi.zoomBy(1.15)}
            title="Aumentar zoom (+)"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            className="header-btn"
            onClick={() => boardApi.fit()}
            title="Ajustar à tela"
          >
            <Maximize2 size={15} />
          </button>
        </div>

        {/* Document menu & file buttons */}
        <div className="header-pill">
          <button
            type="button"
            className="header-btn"
            onClick={() => exportDocument(doc)}
            title="Salvar / Baixar aula (.smartboard.json)"
          >
            <Download size={18} />
          </button>
          <button
            type="button"
            className="header-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Abrir aula salva"
          >
            <FolderOpen size={18} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json,.smartboard.json"
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="header-btn"
            onClick={handleNewDocument}
            title="Novo quadro em branco"
          >
            <FilePlus size={18} />
          </button>
        </div>

        {/* Help / Shortcuts */}
        <button
          type="button"
          className="header-btn help-btn"
          onClick={onOpenShortcuts}
          title="Atalhos e Dicas"
        >
          <HelpCircle size={18} />
        </button>
      </div>
    </header>
  );
}
