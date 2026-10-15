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
  Shapes,
  Calculator as CalcIcon,
  Ruler as RulerIcon,
  Compass as CompassIcon,
  Crosshair,
  Grid3X3,
  Atom,
  FlaskConical,
  Scale,
  Flame,
  Weight,
  Zap,
  Sun,
  Waves,
  Gauge,
} from 'lucide-react';
import { useBoard } from '../store/board';
import type { ShapeKind, SolidKind } from '../model/types';
import { SOLID_KINDS } from '../model/defaults';
import { pickImageFile, boardApi } from '../canvas/insert';

export function RightTriangleIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polygon points="4 4, 4 20, 20 20" />
    </svg>
  );
}

const SHAPE_ICONS: Record<ShapeKind, any> = {
  rect: Square,
  ellipse: Circle,
  triangle: Triangle,
  'right-triangle': RightTriangleIcon,
  line: Minus,
  arrow: ArrowRight,
  'double-arrow': MoveHorizontal,
};

const ALL_SHAPE_ITEMS: { id: ShapeKind | 'polygon' | 'bezier'; label: string; icon: any }[] = [
  { id: 'rect', label: 'Retângulo', icon: Square },
  { id: 'ellipse', label: 'Círculo', icon: Circle },
  { id: 'triangle', label: 'Triângulo Isósceles', icon: Triangle },
  { id: 'right-triangle', label: 'Triângulo Retângulo', icon: RightTriangleIcon },
  { id: 'polygon', label: 'Polígono Regular', icon: Hexagon },
  { id: 'bezier', label: 'Curva Bézier', icon: Spline },
  { id: 'line', label: 'Linha Reta', icon: Minus },
  { id: 'arrow', label: 'Seta Direcional', icon: ArrowRight },
  { id: 'double-arrow', label: 'Seta Dupla', icon: MoveHorizontal },
];

const SOLID_ICONS: Record<SolidKind, typeof Box> = {
  prism: Box,
  pyramid: Pyramid,
  frustum: Pyramid,
  cylinder: Cylinder,
  cone: Cone,
  sphere: CircleDot,
};

const SELECT_ITEMS: { id: 'select' | 'lasso' | 'hand'; label: string; icon: typeof MousePointer; shortcut: string }[] = [
  { id: 'select', label: 'Mover e Selecionar', icon: MousePointer, shortcut: 'V' },
  { id: 'lasso', label: 'Seleção em Laço', icon: Lasso, shortcut: 'L' },
  { id: 'hand', label: 'Mão / Navegar', icon: Hand, shortcut: 'M' },
];

export function Toolbar() {
  const currentTool = useBoard((s) => s.tool);
  const discipline = useBoard((s) => s.discipline);
  const dialog = useBoard((s) => s.dialog);
  const shapeKind = useBoard((s) => s.shapeKind);
  const solidKind = useBoard((s) => s.solidKind);
  const setTool = useBoard((s) => s.setTool);
  const setShapeKind = useBoard((s) => s.setShapeKind);
  const setSolidKind = useBoard((s) => s.setSolidKind);
  const setDialog = useBoard((s) => s.setDialog);

  const instruments = useBoard((s) => s.instruments);
  const toggleInstrument = useBoard((s) => s.toggleInstrument);
  const centerInstrument = useBoard((s) => s.centerInstrument);
  const calculator = useBoard((s) => s.calculator);
  const toggleCalculator = useBoard((s) => s.toggleCalculator);

  const [selectMenuOpen, setSelectMenuOpen] = useState(false);
  const [geoMenuOpen, setGeoMenuOpen] = useState(false);
  const [geoTab, setGeoTab] = useState<'2d' | '3d'>('2d');
  const [instMenuOpen, setInstMenuOpen] = useState(false);

  const selectMenuRef = useRef<HTMLDivElement>(null);
  const geoMenuRef = useRef<HTMLDivElement>(null);
  const instMenuRef = useRef<HTMLDivElement>(null);

  const [lastSelectTool, setLastSelectTool] = useState<'select' | 'lasso' | 'hand'>('select');
  const [lastGeoTool, setLastGeoTool] = useState<'shape' | 'polygon' | 'bezier' | 'solid'>('shape');

  useEffect(() => {
    if (currentTool === 'select' || currentTool === 'lasso' || currentTool === 'hand') {
      setLastSelectTool(currentTool);
    }
    if (currentTool === 'shape' || currentTool === 'polygon' || currentTool === 'bezier' || currentTool === 'solid') {
      setLastGeoTool(currentTool);
      if (currentTool === 'solid') setGeoTab('3d');
      else setGeoTab('2d');
    }
  }, [currentTool]);

  // Close menus when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (selectMenuRef.current && !selectMenuRef.current.contains(e.target as Node)) {
        setSelectMenuOpen(false);
      }
      if (geoMenuRef.current && !geoMenuRef.current.contains(e.target as Node)) {
        setGeoMenuOpen(false);
      }
      if (instMenuRef.current && !instMenuRef.current.contains(e.target as Node)) {
        setInstMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, []);

  const isSelectActive = currentTool === 'select' || currentTool === 'lasso' || currentTool === 'hand';
  const ActiveSelectIcon = currentTool === 'lasso' ? Lasso : currentTool === 'hand' ? Hand : MousePointer;

  const isGeoActive = currentTool === 'shape' || currentTool === 'polygon' || currentTool === 'bezier' || currentTool === 'solid';
  const ActiveGeoIcon =
    currentTool === 'polygon'
      ? Hexagon
      : currentTool === 'bezier'
      ? Spline
      : currentTool === 'solid'
      ? (SOLID_ICONS[solidKind] || Box)
      : currentTool === 'shape'
      ? (SHAPE_ICONS[shapeKind] || Square)
      : Shapes;

  const hasActiveInstrument = instruments.ruler.active || instruments.protractor.active || instruments.compass.active;

  return (
    <nav className="toolbar-container" aria-label="Ferramentas do quadro">
      <div className="toolbar-pill">
        {/* 1. Selection & Navigation Tools Group */}
        <div className="shape-tool-wrapper" ref={selectMenuRef}>
          <button
            type="button"
            className={`tool-btn shape-trigger ${isSelectActive ? 'active' : ''}`}
            onClick={() => {
              if (isSelectActive) {
                setSelectMenuOpen(!selectMenuOpen);
              } else {
                setTool(lastSelectTool);
              }
            }}
            title="Mover, Laço ou Navegação (V, L, M)"
            aria-label="Ferramentas de seleção"
          >
            <ActiveSelectIcon size={20} />
            <ChevronUp size={12} className={`shape-chevron ${selectMenuOpen ? 'open' : ''}`} />
          </button>

          {selectMenuOpen && (
            <div className="shape-dropdown" role="menu">
              <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', minWidth: '240px' }}>
                {SELECT_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = currentTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                      onClick={() => {
                        setTool(item.id);
                        setLastSelectTool(item.id);
                        setSelectMenuOpen(false);
                      }}
                      title={`${item.label} (${item.shortcut})`}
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

        <div className="toolbar-divider" />

        {/* 2. Pen */}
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

        {/* 3. Highlighter */}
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

        {/* 4. Eraser */}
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

        {/* 5. UNIFIED GEOMETRY & SHAPES MENU (2D, Bézier, 3D) */}
        <div className="shape-tool-wrapper" ref={geoMenuRef}>
          <button
            type="button"
            className={`tool-btn shape-trigger ${isGeoActive ? 'active' : ''}`}
            onClick={() => {
              if (isGeoActive) {
                setGeoMenuOpen(!geoMenuOpen);
              } else {
                setTool(lastGeoTool);
              }
            }}
            title="Formas Geométricas 2D, Bézier e Sólidos 3D (R, B, 3)"
            aria-label="Formas e Geometria"
          >
            <ActiveGeoIcon size={20} />
            <ChevronUp size={12} className={`shape-chevron ${geoMenuOpen ? 'open' : ''}`} />
          </button>

          {geoMenuOpen && (
            <div className="shape-dropdown" role="menu" style={{ minWidth: '310px' }}>
              <div className="geo-dropdown-tabs">
                <button
                  type="button"
                  className={`geo-tab-btn ${geoTab === '2d' ? 'active' : ''}`}
                  onClick={() => setGeoTab('2d')}
                >
                  Formas 2D & Curvas
                </button>
                <button
                  type="button"
                  className={`geo-tab-btn ${geoTab === '3d' ? 'active' : ''}`}
                  onClick={() => setGeoTab('3d')}
                >
                  Sólidos 3D
                </button>
              </div>

              {geoTab === '2d' && (
                <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {ALL_SHAPE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isSelected =
                      item.id === 'bezier'
                        ? currentTool === 'bezier'
                        : item.id === 'polygon'
                        ? currentTool === 'polygon'
                        : currentTool === 'shape' && shapeKind === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          if (item.id === 'bezier') {
                            setTool('bezier');
                            setLastGeoTool('bezier');
                          } else if (item.id === 'polygon') {
                            setTool('polygon');
                            setLastGeoTool('polygon');
                          } else {
                            setShapeKind(item.id);
                            setTool('shape');
                            setLastGeoTool('shape');
                          }
                          setGeoMenuOpen(false);
                        }}
                        title={item.label}
                      >
                        <Icon size={18} />
                        <span className="shape-opt-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {geoTab === '3d' && (
                <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {SOLID_KINDS.map((sk) => {
                    const Icon = SOLID_ICONS[sk.id] || Box;
                    const isSelected = currentTool === 'solid' && solidKind === sk.id;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          setSolidKind(sk.id);
                          setTool('solid');
                          setLastGeoTool('solid');
                          setGeoMenuOpen(false);
                        }}
                        title={sk.label}
                      >
                        <Icon size={18} />
                        <span className="shape-opt-label">{sk.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 6. Text Tool */}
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

        {/* 7. DISCIPLINE SPECIFIC TOOLS */}
        {discipline === 'chemistry' ? (
          <>
            {/* Tabela Periódica */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'periodic-table' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'periodic-table' ? null : 'periodic-table')}
              title="Tabela Periódica Completa (118 Elementos)"
              aria-label="Tabela Periódica"
            >
              <Grid3X3 size={20} />
            </button>

            {/* Modelo Atômico */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'atom-model' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'atom-model' ? null : 'atom-model')}
              title="Simulador de Modelos Atômicos (Bohr)"
              aria-label="Modelo Atômico"
            >
              <Atom size={20} />
            </button>

            {/* Fórmulas & Reações Químicas */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'reactions' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'reactions' ? null : 'reactions')}
              title="Fórmulas & Reações Químicas (KaTeX mhchem)"
              aria-label="Reações Químicas"
            >
              <Flame size={20} />
            </button>

            {/* Química Orgânica */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'organic' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'organic' ? null : 'organic')}
              title="Renderizador de Compostos & Estruturas Orgânicas"
              aria-label="Química Orgânica"
            >
              <Hexagon size={20} />
            </button>

            {/* Vidrarias de Laboratório */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'glassware' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'glassware' ? null : 'glassware')}
              title="Vidrarias de Laboratório & Soluções"
              aria-label="Vidrarias de Laboratório"
            >
              <FlaskConical size={20} />
            </button>

            {/* Massa Molar & Estequiometria */}
            <button
              type="button"
              className={`tool-btn chem-tool-btn ${dialog === 'molar-mass' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'molar-mass' ? null : 'molar-mass')}
              title="Calculadora de Massa Molar & Estequiometria"
              aria-label="Massa Molar"
            >
              <Scale size={20} />
            </button>
          </>
        ) : discipline === 'physics' ? (
          <>
            {/* Mecânica & Cinemática */}
            <button
              type="button"
              className={`tool-btn phys-tool-btn ${dialog === 'physics-mechanics' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'physics-mechanics' ? null : 'physics-mechanics')}
              title="Mecânica, Cinemática & Dinâmica (Blocos, Polias, Molas, Pêndulos)"
              aria-label="Mecânica & Cinemática"
            >
              <Weight size={20} />
            </button>

            {/* Circuitos Elétricos */}
            <button
              type="button"
              className={`tool-btn phys-tool-btn ${dialog === 'physics-circuits' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'physics-circuits' ? null : 'physics-circuits')}
              title="Componentes & Circuitos Elétricos (Série, Paralelo, Resistores, Baterias)"
              aria-label="Circuitos Elétricos"
            >
              <Zap size={20} />
            </button>

            {/* Óptica Geométrica */}
            <button
              type="button"
              className={`tool-btn phys-tool-btn ${dialog === 'physics-optics' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'physics-optics' ? null : 'physics-optics')}
              title="Óptica Geométrica (Espelhos, Lentes, Refração e Prismas)"
              aria-label="Óptica Geométrica"
            >
              <Sun size={20} />
            </button>

            {/* Ondulatória & Harmônicos */}
            <button
              type="button"
              className={`tool-btn phys-tool-btn ${dialog === 'physics-waves' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'physics-waves' ? null : 'physics-waves')}
              title="Ondulatória, Harmônicos & Acústica"
              aria-label="Ondulatória"
            >
              <Waves size={20} />
            </button>

            {/* Fórmulas & Resoluções */}
            <button
              type="button"
              className={`tool-btn phys-tool-btn ${dialog === 'physics-calculator' ? 'active' : ''}`}
              onClick={() => setDialog(dialog === 'physics-calculator' ? null : 'physics-calculator')}
              title="Fórmulas & Resoluções Passo a Passo de Física"
              aria-label="Fórmulas de Física"
            >
              <Gauge size={20} />
            </button>
          </>
        ) : (
          <>
            {/* Geometric Construction Instruments (Régua, Transferidor, Compasso) */}
            <div className="shape-tool-wrapper" ref={instMenuRef}>
              <button
                type="button"
                className={`tool-btn shape-trigger ${hasActiveInstrument ? 'active' : ''}`}
                onClick={() => setInstMenuOpen(!instMenuOpen)}
                title="Instrumentos de Geometria (Régua, Transferidor, Compasso)"
                aria-label="Instrumentos de Geometria"
              >
                <RulerIcon size={20} />
                <ChevronUp size={12} className={`shape-chevron ${instMenuOpen ? 'open' : ''}`} />
              </button>

              {instMenuOpen && (
                <div className="shape-dropdown" role="menu" style={{ minWidth: '230px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        className={`shape-opt-btn ${instruments.ruler.active ? 'active' : ''}`}
                        style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-start', padding: '8px 12px', gap: '10px' }}
                        onClick={() => toggleInstrument('ruler', boardApi.viewportCenter())}
                      >
                        <RulerIcon size={18} />
                        <span className="shape-opt-label">Régua Graduada</span>
                      </button>
                      {instruments.ruler.active && (
                        <button
                          type="button"
                          className="prop-icon-btn"
                          style={{ padding: '6px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            centerInstrument('ruler', boardApi.viewportCenter());
                          }}
                          title="Trazer régua para a tela atual"
                        >
                          <Crosshair size={14} />
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        className={`shape-opt-btn ${instruments.protractor.active ? 'active' : ''}`}
                        style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-start', padding: '8px 12px', gap: '10px' }}
                        onClick={() => toggleInstrument('protractor', boardApi.viewportCenter())}
                      >
                        <CircleDot size={18} />
                        <span className="shape-opt-label">Transferidor 180°</span>
                      </button>
                      {instruments.protractor.active && (
                        <button
                          type="button"
                          className="prop-icon-btn"
                          style={{ padding: '6px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            centerInstrument('protractor', boardApi.viewportCenter());
                          }}
                          title="Trazer transferidor para a tela atual"
                        >
                          <Crosshair size={14} />
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        className={`shape-opt-btn ${instruments.compass.active ? 'active' : ''}`}
                        style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-start', padding: '8px 12px', gap: '10px' }}
                        onClick={() => toggleInstrument('compass', boardApi.viewportCenter())}
                      >
                        <CompassIcon size={18} />
                        <span className="shape-opt-label">Compasso de Traçado</span>
                      </button>
                      {instruments.compass.active && (
                        <button
                          type="button"
                          className="prop-icon-btn"
                          style={{ padding: '6px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            centerInstrument('compass', boardApi.viewportCenter());
                          }}
                          title="Trazer compasso para a tela atual"
                        >
                          <Crosshair size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Calculator Tool */}
            <button
              type="button"
              className={`tool-btn ${calculator.open ? 'active' : ''}`}
              onClick={toggleCalculator}
              title="Calculadora Básica & Científica"
              aria-label="Calculadora"
            >
              <CalcIcon size={20} />
            </button>
          </>
        )}

        <div className="toolbar-divider" />

        {/* 9. Insert Image */}
        <button
          type="button"
          className="tool-btn"
          onClick={() => pickImageFile()}
          title="Inserir Imagem do computador"
          aria-label="Inserir Imagem"
        >
          <ImageIcon size={20} />
        </button>

        {/* 10. Insert Embed (Iframe / Webpage) */}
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
