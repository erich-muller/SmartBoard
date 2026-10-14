import { useState, useRef, useEffect } from 'react';
import {
  MousePointer,
  Pencil,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Triangle,
  Minus,
  ArrowRight,
  MoveHorizontal,
  Type,
  Image as ImageIcon,
  Globe,
  Hand,
  ChevronUp,
} from 'lucide-react';
import { useBoard } from '../store/board';
import type { ShapeKind } from '../model/types';
import { SHAPE_KINDS } from '../model/defaults';
import { pickImageFile } from '../canvas/insert';

const SHAPE_ICONS: Record<ShapeKind, typeof Square> = {
  rect: Square,
  ellipse: Circle,
  triangle: Triangle,
  line: Minus,
  arrow: ArrowRight,
  'double-arrow': MoveHorizontal,
};

export function Toolbar() {
  const currentTool = useBoard((s) => s.tool);
  const shapeKind = useBoard((s) => s.shapeKind);
  const setTool = useBoard((s) => s.setTool);
  const setShapeKind = useBoard((s) => s.setShapeKind);
  const setDialog = useBoard((s) => s.setDialog);

  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const shapeMenuRef = useRef<HTMLDivElement>(null);

  // Close shape menu when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (shapeMenuRef.current && !shapeMenuRef.current.contains(e.target as Node)) {
        setShapeMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, []);

  const ActiveShapeIcon = SHAPE_ICONS[shapeKind] || Square;

  return (
    <nav className="toolbar-container" aria-label="Ferramentas do quadro">
      <div className="toolbar-pill">
        {/* Select Tool */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'select' ? 'active' : ''}`}
          onClick={() => setTool('select')}
          title="Mover e Selecionar (V)"
          aria-label="Mover e Selecionar"
        >
          <MousePointer size={20} />
          <span className="tool-shortcut">V</span>
        </button>

        {/* Pan / Hand Tool */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'hand' ? 'active' : ''}`}
          onClick={() => setTool('hand')}
          title="Mão / Navegar (Espaço ou M)"
          aria-label="Navegar"
        >
          <Hand size={20} />
          <span className="tool-shortcut">M</span>
        </button>

        <div className="toolbar-divider" />

        {/* Pen */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'pen' ? 'active' : ''}`}
          onClick={() => setTool('pen')}
          title="Caneta vetorial suave (P)"
          aria-label="Caneta"
        >
          <Pencil size={20} />
          <span className="tool-shortcut">P</span>
        </button>

        {/* Highlighter */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'highlighter' ? 'active' : ''}`}
          onClick={() => setTool('highlighter')}
          title="Marca-texto translúcido (H)"
          aria-label="Marca-texto"
        >
          <Highlighter size={20} />
          <span className="tool-shortcut">H</span>
        </button>

        {/* Eraser */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'eraser' ? 'active' : ''}`}
          onClick={() => setTool('eraser')}
          title="Borracha de traços (E)"
          aria-label="Borracha"
        >
          <Eraser size={20} />
          <span className="tool-shortcut">E</span>
        </button>

        <div className="toolbar-divider" />

        {/* Shape with Popover */}
        <div className="shape-tool-wrapper" ref={shapeMenuRef}>
          <button
            type="button"
            className={`tool-btn shape-trigger ${currentTool === 'shape' ? 'active' : ''}`}
            onClick={() => {
              if (currentTool === 'shape') {
                setShapeMenuOpen(!shapeMenuOpen);
              } else {
                setTool('shape');
              }
            }}
            title="Formas geométricas (R)"
            aria-label="Formas geométricas"
          >
            <ActiveShapeIcon size={20} />
            <ChevronUp size={12} className={`shape-chevron ${shapeMenuOpen ? 'open' : ''}`} />
          </button>

          {shapeMenuOpen && (
            <div className="shape-dropdown" role="menu">
              <div className="shape-dropdown-grid">
                {SHAPE_KINDS.map((sk) => {
                  const Icon = SHAPE_ICONS[sk.id];
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      className={`shape-opt-btn ${shapeKind === sk.id ? 'active' : ''}`}
                      onClick={() => {
                        setShapeKind(sk.id);
                        setTool('shape');
                        setShapeMenuOpen(false);
                      }}
                      title={sk.label}
                    >
                      <Icon size={18} />
                      <span className="shape-opt-label">{sk.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Text */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'text' ? 'active' : ''}`}
          onClick={() => setTool('text')}
          title="Caixa de texto Markdown & TeX (T)"
          aria-label="Caixa de texto"
        >
          <Type size={20} />
          <span className="tool-shortcut">T</span>
        </button>

        <div className="toolbar-divider" />

        {/* Insert Image */}
        <button
          type="button"
          className="tool-btn"
          onClick={() => pickImageFile()}
          title="Inserir Imagem do computador"
          aria-label="Inserir Imagem"
        >
          <ImageIcon size={20} />
        </button>

        {/* Insert Embed (Iframe / Webpage) */}
        <button
          type="button"
          className="tool-btn"
          onClick={() => setDialog('embed')}
          title="Inserir Página interativa (Desmos, GeoGebra, iframes)"
          aria-label="Inserir Página interativa"
        >
          <Globe size={20} />
        </button>
      </div>
    </nav>
  );
}
