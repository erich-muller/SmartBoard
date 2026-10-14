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
  Spline,
  Hexagon,
  Box,
  Pyramid,
  Cylinder,
  Cone,
  CircleDot,
  Lasso,
} from 'lucide-react';
import { useBoard } from '../store/board';
import type { ShapeKind, SolidKind } from '../model/types';
import { SOLID_KINDS } from '../model/defaults';
import { pickImageFile } from '../canvas/insert';

const SHAPE_ICONS: Record<ShapeKind, typeof Square> = {
  rect: Square,
  ellipse: Circle,
  triangle: Triangle,
  line: Minus,
  arrow: ArrowRight,
  'double-arrow': MoveHorizontal,
};

const ALL_SHAPE_ITEMS: { id: ShapeKind | 'polygon'; label: string; icon: typeof Square }[] = [
  { id: 'rect', label: 'Retângulo', icon: Square },
  { id: 'ellipse', label: 'Círculo', icon: Circle },
  { id: 'triangle', label: 'Triângulo', icon: Triangle },
  { id: 'polygon', label: 'Polígono', icon: Hexagon },
  { id: 'line', label: 'Linha', icon: Minus },
  { id: 'arrow', label: 'Seta', icon: ArrowRight },
  { id: 'double-arrow', label: 'Seta dupla', icon: MoveHorizontal },
];

const SOLID_ICONS: Record<SolidKind, typeof Box> = {
  prism: Box,
  pyramid: Pyramid,
  frustum: Pyramid,
  cylinder: Cylinder,
  cone: Cone,
  sphere: CircleDot,
};

export function Toolbar() {
  const currentTool = useBoard((s) => s.tool);
  const shapeKind = useBoard((s) => s.shapeKind);
  const solidKind = useBoard((s) => s.solidKind);
  const setTool = useBoard((s) => s.setTool);
  const setShapeKind = useBoard((s) => s.setShapeKind);
  const setSolidKind = useBoard((s) => s.setSolidKind);
  const setDialog = useBoard((s) => s.setDialog);

  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [solidMenuOpen, setSolidMenuOpen] = useState(false);
  const shapeMenuRef = useRef<HTMLDivElement>(null);
  const solidMenuRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (shapeMenuRef.current && !shapeMenuRef.current.contains(e.target as Node)) {
        setShapeMenuOpen(false);
      }
      if (solidMenuRef.current && !solidMenuRef.current.contains(e.target as Node)) {
        setSolidMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, []);

  const isShapeActive = currentTool === 'shape' || currentTool === 'polygon';
  const ActiveShapeIcon = currentTool === 'polygon' ? Hexagon : (SHAPE_ICONS[shapeKind] || Square);
  const ActiveSolidIcon = SOLID_ICONS[solidKind] || Box;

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

        {/* Lasso Tool */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'lasso' ? 'active' : ''}`}
          onClick={() => setTool('lasso')}
          title="Seleção em Laço (L)"
          aria-label="Seleção em Laço"
        >
          <Lasso size={20} />
          <span className="tool-shortcut">L</span>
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

        {/* Shape with Popover (including Polygon) */}
        <div className="shape-tool-wrapper" ref={shapeMenuRef}>
          <button
            type="button"
            className={`tool-btn shape-trigger ${isShapeActive ? 'active' : ''}`}
            onClick={() => {
              if (isShapeActive) {
                setShapeMenuOpen(!shapeMenuOpen);
              } else {
                setTool('shape');
              }
            }}
            title="Formas geométricas & Polígonos (R)"
            aria-label="Formas geométricas"
          >
            <ActiveShapeIcon size={20} />
            <ChevronUp size={12} className={`shape-chevron ${shapeMenuOpen ? 'open' : ''}`} />
          </button>

          {shapeMenuOpen && (
            <div className="shape-dropdown" role="menu">
              <div className="shape-dropdown-grid">
                {ALL_SHAPE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected =
                    item.id === 'polygon'
                      ? currentTool === 'polygon'
                      : currentTool === 'shape' && shapeKind === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                      onClick={() => {
                        if (item.id === 'polygon') {
                          setTool('polygon');
                        } else {
                          setShapeKind(item.id);
                          setTool('shape');
                        }
                        setShapeMenuOpen(false);
                      }}
                      title={item.label}
                    >
                      <Icon size={18} />
                      <span className="shape-opt-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bezier Tool */}
        <button
          type="button"
          className={`tool-btn ${currentTool === 'bezier' ? 'active' : ''}`}
          onClick={() => setTool('bezier')}
          title="Curva de Bézier (B)"
          aria-label="Curva de Bézier"
        >
          <Spline size={20} />
          <span className="tool-shortcut">B</span>
        </button>

        {/* 3D Solids with Popover */}
        <div className="shape-tool-wrapper" ref={solidMenuRef}>
          <button
            type="button"
            className={`tool-btn shape-trigger ${currentTool === 'solid' ? 'active' : ''}`}
            onClick={() => {
              if (currentTool === 'solid') {
                setSolidMenuOpen(!solidMenuOpen);
              } else {
                setTool('solid');
              }
            }}
            title="Sólidos geométricos 3D (3)"
            aria-label="Sólidos geométricos"
          >
            <ActiveSolidIcon size={20} />
            <ChevronUp size={12} className={`shape-chevron ${solidMenuOpen ? 'open' : ''}`} />
            <span className="tool-shortcut">3</span>
          </button>

          {solidMenuOpen && (
            <div className="shape-dropdown" role="menu">
              <div className="shape-dropdown-grid">
                {SOLID_KINDS.map((sk) => {
                  const Icon = SOLID_ICONS[sk.id] || Box;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      className={`shape-opt-btn ${solidKind === sk.id ? 'active' : ''}`}
                      onClick={() => {
                        setSolidKind(sk.id);
                        setTool('solid');
                        setSolidMenuOpen(false);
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
