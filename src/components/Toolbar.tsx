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
  Flame,
  Weight,
  Zap,
  Sun,
  Activity,
  BatteryCharging,
  Lightbulb,
  ToggleRight,
  Columns2,
  Gauge,
  FlipHorizontal,
  Smile,
  Frown,
  Sparkles,
  Glasses,
  Layers,
  Waves,
} from 'lucide-react';
import { useBoard } from '../store/board';
import type { CircuitKind, MechanicsKind, OpticKind, PlaneKind, ShapeKind, SolidKind } from '../model/types';
import { SOLID_KINDS } from '../model/defaults';
import { pickImageFile, boardApi } from '../canvas/insert';

export function AxisXYIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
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
      <path d="M4 20h16M17 17l3 3-3 3" />
      <path d="M4 20V4M1 7l3-3 3 3" />
    </svg>
  );
}

export function AxisXYZIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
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
      <path d="M12 12V3M10 5l2-2 2 2" />
      <path d="M12 12L4 18M4 15.5l0 2.5 2.5 0" />
      <path d="M12 12l8 6M20 15.5l0 2.5-2.5 0" />
    </svg>
  );
}

const PLANE_ITEMS: { id: PlaneKind; label: string; icon: any }[] = [
  { id: 'xy', label: 'Plano Cartesiano 2D (XY)', icon: AxisXYIcon },
  { id: 'xyz', label: 'Plano Cartesiano 3D (XYZ)', icon: AxisXYZIcon },
];

const CIRCUIT_ITEMS: { id: CircuitKind; label: string; icon: any }[] = [
  { id: 'resistor', label: 'Resistor (Ω)', icon: Activity },
  { id: 'wire', label: 'Fio Condutor', icon: Minus },
  { id: 'battery', label: 'Fonte / Bateria', icon: BatteryCharging },
  { id: 'bulb', label: 'Lâmpada Elétrica', icon: Lightbulb },
  { id: 'switch', label: 'Chave / Interruptor', icon: ToggleRight },
  { id: 'capacitor', label: 'Capacitor', icon: Columns2 },
  { id: 'voltmeter', label: 'Voltímetro (V)', icon: Gauge },
  { id: 'ammeter', label: 'Amperímetro (A)', icon: Gauge },
];

const OPTIC_ITEMS: { id: OpticKind; label: string; icon: any }[] = [
  { id: 'mirror-plane', label: 'Espelho Plano', icon: FlipHorizontal },
  { id: 'mirror-concave', label: 'Espelho Côncavo', icon: Smile },
  { id: 'mirror-convex', label: 'Espelho Convexo', icon: Frown },
  { id: 'lens-converging', label: 'Lente Convergente', icon: Sparkles },
  { id: 'lens-diverging', label: 'Lente Divergente', icon: Glasses },
];

const MECHANICS_ITEMS: { id: MechanicsKind; label: string; icon: any }[] = [
  { id: 'ground', label: 'Chão / Apoio Hachurado', icon: Layers },
  { id: 'pulley', label: 'Polia com Cordas', icon: CircleDot },
  { id: 'spring', label: 'Mola Helicoidal', icon: Waves },
];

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
  const circuitKind = useBoard((s) => s.circuitKind);
  const opticKind = useBoard((s) => s.opticKind);
  const mechanicsKind = useBoard((s) => s.mechanicsKind);
  const planeKind = useBoard((s) => s.planeKind);

  const setTool = useBoard((s) => s.setTool);
  const setShapeKind = useBoard((s) => s.setShapeKind);
  const setSolidKind = useBoard((s) => s.setSolidKind);
  const setCircuitKind = useBoard((s) => s.setCircuitKind);
  const setOpticKind = useBoard((s) => s.setOpticKind);
  const setMechanicsKind = useBoard((s) => s.setMechanicsKind);
  const setPlaneKind = useBoard((s) => s.setPlaneKind);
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
  const [planeMenuOpen, setPlaneMenuOpen] = useState(false);
  const [circuitMenuOpen, setCircuitMenuOpen] = useState(false);
  const [opticMenuOpen, setOpticMenuOpen] = useState(false);
  const [mechanicsMenuOpen, setMechanicsMenuOpen] = useState(false);

  const selectMenuRef = useRef<HTMLDivElement>(null);
  const geoMenuRef = useRef<HTMLDivElement>(null);
  const instMenuRef = useRef<HTMLDivElement>(null);
  const planeMenuRef = useRef<HTMLDivElement>(null);
  const circuitMenuRef = useRef<HTMLDivElement>(null);
  const opticMenuRef = useRef<HTMLDivElement>(null);
  const mechanicsMenuRef = useRef<HTMLDivElement>(null);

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
      if (planeMenuRef.current && !planeMenuRef.current.contains(e.target as Node)) {
        setPlaneMenuOpen(false);
      }
      if (circuitMenuRef.current && !circuitMenuRef.current.contains(e.target as Node)) {
        setCircuitMenuOpen(false);
      }
      if (opticMenuRef.current && !opticMenuRef.current.contains(e.target as Node)) {
        setOpticMenuOpen(false);
      }
      if (mechanicsMenuRef.current && !mechanicsMenuRef.current.contains(e.target as Node)) {
        setMechanicsMenuOpen(false);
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
              className={`tool-btn chem-tool-btn ${currentTool === 'atom' ? 'active' : ''}`}
              onClick={() => setTool('atom')}
              title="Modelo Atômico de Bohr (Prótons, Nêutrons e Elétrons)"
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
          </>
        ) : discipline === 'physics' ? (
          <>
            {/* 1. Circuit / Elétrica Tools */}
            <div className="shape-tool-wrapper" ref={circuitMenuRef}>
              <button
                type="button"
                className={`tool-btn shape-trigger ${currentTool === 'circuit' ? 'active' : ''}`}
                onClick={() => {
                  if (currentTool === 'circuit') {
                    setCircuitMenuOpen(!circuitMenuOpen);
                  } else {
                    setTool('circuit');
                  }
                }}
                title="Circuitos Elétricos (Fios, Resistores, Baterias, Lâmpadas, Chaves)"
                aria-label="Circuitos Elétricos"
              >
                <Zap size={20} />
                <ChevronUp size={12} className={`shape-chevron ${circuitMenuOpen ? 'open' : ''}`} />
              </button>

              {circuitMenuOpen && (
                <div className="shape-dropdown" role="menu" style={{ minWidth: '260px' }}>
                  <div style={{ padding: '6px 8px 4px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    Componentes Elétricos
                  </div>
                  <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                    {CIRCUIT_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = currentTool === 'circuit' && circuitKind === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/smartboard-physics',
                              JSON.stringify({ category: 'circuit', kind: item.id })
                            );
                          }}
                          className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setCircuitKind(item.id);
                            setTool('circuit');
                            setCircuitMenuOpen(false);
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

            {/* 2. Optics / Óptica Tools */}
            <div className="shape-tool-wrapper" ref={opticMenuRef}>
              <button
                type="button"
                className={`tool-btn shape-trigger ${currentTool === 'optic' ? 'active' : ''}`}
                onClick={() => {
                  if (currentTool === 'optic') {
                    setOpticMenuOpen(!opticMenuOpen);
                  } else {
                    setTool('optic');
                  }
                }}
                title="Óptica Geométrica (Espelhos e Lentes)"
                aria-label="Óptica Geométrica"
              >
                <Sun size={20} />
                <ChevronUp size={12} className={`shape-chevron ${opticMenuOpen ? 'open' : ''}`} />
              </button>

              {opticMenuOpen && (
                <div className="shape-dropdown" role="menu" style={{ minWidth: '260px' }}>
                  <div style={{ padding: '6px 8px 4px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    Espelhos & Lentes
                  </div>
                  <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                    {OPTIC_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = currentTool === 'optic' && opticKind === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/smartboard-physics',
                              JSON.stringify({ category: 'optic', kind: item.id })
                            );
                          }}
                          className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setOpticKind(item.id);
                            setTool('optic');
                            setOpticMenuOpen(false);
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

            {/* 3. Mechanics / Cinemática Tools */}
            <div className="shape-tool-wrapper" ref={mechanicsMenuRef}>
              <button
                type="button"
                className={`tool-btn shape-trigger ${currentTool === 'mechanics' ? 'active' : ''}`}
                onClick={() => {
                  if (currentTool === 'mechanics') {
                    setMechanicsMenuOpen(!mechanicsMenuOpen);
                  } else {
                    setTool('mechanics');
                  }
                }}
                title="Mecânica & Cinemática (Chão, Polia, Mola)"
                aria-label="Mecânica & Cinemática"
              >
                <Weight size={20} />
                <ChevronUp size={12} className={`shape-chevron ${mechanicsMenuOpen ? 'open' : ''}`} />
              </button>

              {mechanicsMenuOpen && (
                <div className="shape-dropdown" role="menu" style={{ minWidth: '220px' }}>
                  <div style={{ padding: '6px 8px 4px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    Cinemática & Dinâmica
                  </div>
                  <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(1, 1fr)' }}>
                    {MECHANICS_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = currentTool === 'mechanics' && mechanicsKind === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/smartboard-physics',
                              JSON.stringify({ category: 'mechanics', kind: item.id })
                            );
                          }}
                          className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                          style={{ flexDirection: 'row', justifyContent: 'flex-start', padding: '8px 12px', gap: '10px' }}
                          onClick={() => {
                            setMechanicsKind(item.id);
                            setTool('mechanics');
                            setMechanicsMenuOpen(false);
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

            {/* Planos Cartesianos (XY 2D & XYZ 3D) */}
            <div className="shape-tool-wrapper" ref={planeMenuRef}>
              <button
                type="button"
                className={`tool-btn shape-trigger ${currentTool === 'plane' ? 'active' : ''}`}
                onClick={() => {
                  if (currentTool === 'plane') {
                    setPlaneMenuOpen(!planeMenuOpen);
                  } else {
                    setTool('plane');
                  }
                }}
                title="Planos Cartesianos (2D XY e 3D XYZ)"
                aria-label="Planos Cartesianos"
              >
                {planeKind === 'xyz' ? <AxisXYZIcon size={20} /> : <AxisXYIcon size={20} />}
                <ChevronUp size={12} className={`shape-chevron ${planeMenuOpen ? 'open' : ''}`} />
              </button>

              {planeMenuOpen && (
                <div className="shape-dropdown" role="menu" style={{ minWidth: '240px' }}>
                  <div style={{ padding: '6px 8px 4px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    Sistemas de Coordenadas
                  </div>
                  <div className="shape-dropdown-grid" style={{ gridTemplateColumns: 'repeat(1, 1fr)', gap: '6px' }}>
                    {PLANE_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = currentTool === 'plane' && planeKind === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/smartboard-plane',
                              JSON.stringify({ category: 'plane', kind: item.id })
                            );
                          }}
                          className={`shape-opt-btn ${isSelected ? 'active' : ''}`}
                          style={{ flexDirection: 'row', justifyContent: 'flex-start', padding: '8px 12px', gap: '10px' }}
                          onClick={() => {
                            setPlaneKind(item.id);
                            setTool('plane');
                            setPlaneMenuOpen(false);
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
