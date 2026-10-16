import { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  ExternalLink,
  Lock,
  Unlock,
  Sliders,
  Type,
  MousePointerClick,
  Edit3,
  Eye,
  EyeOff,
  ChevronDown,
  Heading1,
  Heading2,
  Bold,
  Italic,
  Sigma,
  Table as TableIcon,
  Code as CodeIcon,
  AlertCircle,
  Lightbulb,
  ToggleRight,
} from 'lucide-react';
import { useBoard, selectPage, type ElementPatch } from '../store/board';
import { INK_COLORS, FILL_COLORS, HIGHLIGHT_COLORS, SOLID_KINDS } from '../model/defaults';
import type {
  AtomElement,
  BezierElement,
  CircuitElement,
  DashStyle,
  MechanicsElement,
  OpticElement,
  PlaneElement,
  PolygonElement,
  ShapeElement,
  SolidElement,
  SolidKind,
  Style,
  TextElement,
} from '../model/types';
import { ELEMENT_DEFS } from '../elements/registry';
import { generateRegularPolygon, normalizeElementBounds } from '../lib/curves';
import { ELEMENTS, getElementByZ } from './chemistry/elementsData';

const STROKE_WIDTHS = [2, 4, 8, 14, 20];
const FONT_SIZES = [16, 20, 24, 32, 44, 60];

type OpenMenuId = 'stroke' | 'fill' | 'text' | 'solidKind' | 'solidSides' | 'callout' | 'atomParticles' | 'atomVisual' | 'planePerspective' | null;

const CALLOUT_OPTIONS = [
  { id: 'NOTE', label: 'Nota', color: '#3b82f6' },
  { id: 'ABSTRACT', label: 'Resumo', color: '#06b6d4' },
  { id: 'INFO', label: 'Informação', color: '#0ea5e9' },
  { id: 'TODO', label: 'A Fazer', color: '#3b82f6' },
  { id: 'TIP', label: 'Dica', color: '#10b981' },
  { id: 'SUCCESS', label: 'Sucesso', color: '#22c55e' },
  { id: 'QUESTION', label: 'Pergunta', color: '#eab308' },
  { id: 'WARNING', label: 'Atenção', color: '#f59e0b' },
  { id: 'FAILURE', label: 'Falha', color: '#ef4444' },
  { id: 'DANGER', label: 'Perigo', color: '#e11d48' },
  { id: 'BUG', label: 'Bug', color: '#f43f5e' },
  { id: 'EXAMPLE', label: 'Exemplo', color: '#8b5cf6' },
  { id: 'QUOTE', label: 'Citação', color: '#64748b' },
];

export function PropertiesBar() {
  const tool = useBoard((s) => s.tool);
  const toolStyles = useBoard((s) => s.toolStyles);
  const selectedIds = useBoard((s) => s.selectedIds);
  const elements = useBoard((s) => selectPage(s).elements);
  const interactingId = useBoard((s) => s.interactingId);
  const polygonSides = useBoard((s) => s.polygonSides);
  const solidKind = useBoard((s) => s.solidKind);
  const vertexEditId = useBoard((s) => s.vertexEditId);

  const applyStyle = useBoard((s) => s.applyStyle);
  const setToolStyle = useBoard((s) => s.setToolStyle);
  const reorder = useBoard((s) => s.reorder);
  const duplicateSelection = useBoard((s) => s.duplicateSelection);
  const deleteElements = useBoard((s) => s.deleteElements);
  const setInteracting = useBoard((s) => s.setInteracting);
  const updateElements = useBoard((s) => s.updateElements);
  const setPolygonSides = useBoard((s) => s.setPolygonSides);
  const setSolidKind = useBoard((s) => s.setSolidKind);
  const setVertexEditId = useBoard((s) => s.setVertexEditId);
  const beginEdit = useBoard((s) => s.beginEdit);
  const editingId = useBoard((s) => s.editingId);
  const pushHistory = useBoard((s) => s.pushHistory);
  const toggleCircuitState = useBoard((s) => s.toggleCircuitState);

  const [expanded, setExpanded] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenuId>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // Close open dropdowns when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, []);

  const selSet = new Set(selectedIds);
  const selectedElements = elements.filter((e) => selSet.has(e.id));
  const hasSelection = selectedElements.length > 0;
  const single = selectedElements.length === 1 ? selectedElements[0] : null;

  // Determine current active style
  const activeStyle: Style = hasSelection
    ? selectedElements[0].style
    : toolStyles[tool] || toolStyles.pen;

  const def = single ? ELEMENT_DEFS[single.type] : null;
  const isPolygon = !hasSelection ? tool === 'polygon' : single?.type === 'polygon';
  const isSolid = !hasSelection ? tool === 'solid' : single?.type === 'solid';

  const polyEl = single?.type === 'polygon' ? (single as PolygonElement) : null;
  const solidEl = single?.type === 'solid' ? (single as SolidElement) : null;
  const circuitEl = single?.type === 'circuit' ? (single as CircuitElement) : null;
  const opticEl = single?.type === 'optic' ? (single as OpticElement) : null;
  const mechanicsEl = single?.type === 'mechanics' ? (single as MechanicsElement) : null;
  const atomEl = single?.type === 'atom' ? (single as AtomElement) : null;
  const planeEl = single?.type === 'plane' ? (single as PlaneElement) : null;

  const currentSides = polyEl ? polyEl.sides : polygonSides;
  const currentSolidKind = solidEl ? solidEl.solidKind : solidKind;
  const currentSolidSides = solidEl ? solidEl.sides : 4;

  const showFill = !hasSelection
    ? tool === 'shape' || tool === 'text' || tool === 'bezier' || tool === 'polygon' || tool === 'solid'
    : def?.styleKeys.includes('fill') ?? true;
  const showStroke = !hasSelection ? tool !== 'text' : def?.styleKeys.includes('stroke') ?? true;
  const showStrokeWidth = !hasSelection ? tool !== 'text' : def?.styleKeys.includes('strokeWidth') ?? true;
  const showTextProps = !hasSelection ? tool === 'text' : single?.type === 'text';
  const isEmbed = single?.type === 'embed';

  const handleUpdate = (patch: Partial<Style>) => {
    if (hasSelection) {
      applyStyle(patch);
    } else {
      setToolStyle(tool, patch);
    }
  };

  const handlePolygonSides = (sides: number) => {
    const sClamped = Math.max(3, Math.min(24, sides));
    if (polyEl) {
      const newPts = generateRegularPolygon(sClamped, polyEl.w, polyEl.h);
      updateElements([polyEl.id], { sides: sClamped, points: newPts });
    } else {
      setPolygonSides(sClamped);
    }
  };

  const handleSolidKindChange = (k: SolidKind) => {
    if (solidEl) {
      updateElements([solidEl.id], { solidKind: k });
    } else {
      setSolidKind(k);
    }
  };

  const handleSolidSidesChange = (s: number) => {
    if (solidEl) {
      updateElements([solidEl.id], { sides: s });
    }
  };

  const handleSolidProp = (patch: Partial<SolidElement>) => {
    if (solidEl) {
      updateElements([solidEl.id], patch);
    }
  };

  const canEditVertices = single && (single.type === 'polygon' || single.type === 'bezier' || single.type === 'shape');

  const handleToggleVertexEdit = () => {
    if (!single) return;
    if (vertexEditId === single.id) {
      if (single.type === 'polygon' || single.type === 'bezier') {
        const norm = normalizeElementBounds(single as PolygonElement | BezierElement);
        if (norm) {
          updateElements([single.id], norm);
        }
      }
      setVertexEditId(null);
      return;
    }

    if (single.type === 'shape') {
      pushHistory();
      const shp = single as ShapeElement;
      if (shp.shape === 'rect') {
        const points = [
          { x: 0, y: 0 },
          { x: shp.w, y: 0 },
          { x: shp.w, y: shp.h },
          { x: 0, y: shp.h },
        ];
        updateElements([shp.id], {
          type: 'polygon',
          sides: 4,
          points,
        } as unknown as ElementPatch);
        setVertexEditId(shp.id);
      } else if (shp.shape === 'triangle') {
        const points = [
          { x: shp.w / 2, y: 0 },
          { x: shp.w, y: shp.h },
          { x: 0, y: shp.h },
        ];
        updateElements([shp.id], {
          type: 'polygon',
          sides: 3,
          points,
        } as unknown as ElementPatch);
        setVertexEditId(shp.id);
      } else if (shp.shape === 'right-triangle') {
        const points = [
          { x: 0, y: 0 },
          { x: shp.w, y: shp.h },
          { x: 0, y: shp.h },
        ];
        updateElements([shp.id], {
          type: 'polygon',
          sides: 3,
          points,
        } as unknown as ElementPatch);
        setVertexEditId(shp.id);
      } else if (shp.shape === 'ellipse') {
        const points = generateRegularPolygon(12, shp.w, shp.h);
        updateElements([shp.id], {
          type: 'polygon',
          sides: 12,
          points,
        } as unknown as ElementPatch);
        setVertexEditId(shp.id);
      } else if (shp.shape === 'line' || shp.shape === 'arrow' || shp.shape === 'double-arrow') {
        const nodes = [
          { x: 0, y: 0, type: 'corner' as const },
          { x: shp.w, y: shp.h, type: 'corner' as const },
        ];
        updateElements([shp.id], {
          type: 'bezier',
          nodes,
          closed: false,
        } as unknown as ElementPatch);
        setVertexEditId(shp.id);
      }
    } else {
      setVertexEditId(single.id);
    }
  };

  const insertMarkdownSnippet = (prefix: string, suffix = '', defaultText = '') => {
    if (!single || single.type !== 'text') return;
    const txtEl = single as TextElement;
    const currentText = txtEl.text || '';
    const ta = document.querySelector<HTMLTextAreaElement>('.text-editor');

    if (ta && editingId === txtEl.id) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const sel = currentText.substring(start, end) || defaultText;
      const nextText = currentText.substring(0, start) + prefix + sel + suffix + currentText.substring(end);
      updateElements([txtEl.id], { text: nextText });
      setTimeout(() => {
        ta.focus();
        ta.setSelectionRange(start + prefix.length, start + prefix.length + sel.length);
      }, 0);
    } else {
      pushHistory();
      const insertStr = prefix + defaultText + suffix;
      const nextText = currentText.trim() ? `${currentText}\n\n${insertStr}` : insertStr;
      updateElements([txtEl.id], { text: nextText });
      beginEdit(txtEl.id);
    }
  };

  const palette = tool === 'highlighter' ? HIGHLIGHT_COLORS : INK_COLORS;

  return (
    <div className="properties-bar-wrap" ref={barRef}>
      <aside className="properties-bar" aria-label="Propriedades do elemento">
        {/* If an embed is selected: quick interactive mode switcher */}
        {isEmbed && (
          <div className="prop-group embed-controls">
            <button
              type="button"
              className={`prop-pill-btn ${interactingId === single.id ? 'active pulse' : ''}`}
              onClick={() => setInteracting(interactingId === single.id ? null : single.id)}
              title={
                interactingId === single.id
                  ? 'Bloquear interação (Permite mover/redimensionar)'
                  : 'Interagir com a página (Calculadora, simulação, etc.)'
              }
            >
              <MousePointerClick size={16} />
              <span>{interactingId === single.id ? 'Modo Mover' : 'Interagir na Página'}</span>
            </button>
            <a
              href={single.url}
              target="_blank"
              rel="noreferrer noopener"
              className="prop-icon-btn"
              title="Abrir em nova aba"
            >
              <ExternalLink size={16} />
            </a>
          </div>
        )}

        {/* Text Edit Button & Markdown formatting buttons */}
        {single?.type === 'text' && (
          <>
            <div className="prop-group">
              <button
                type="button"
                className={`prop-pill-btn ${editingId === single.id ? 'active' : ''}`}
                onClick={() => {
                  if (editingId === single.id) {
                    useBoard.getState().endEdit();
                  } else {
                    beginEdit(single.id);
                  }
                }}
                title="Editar conteúdo do texto (Duplo clique ou Enter)"
              >
                <Edit3 size={15} />
                <span>{editingId === single.id ? 'Concluir' : 'Editar Texto'}</span>
              </button>
            </div>

            <div className="prop-group text-md-toolbar">
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('# ', '', 'Título')}
                title="Título H1 (# )"
              >
                <Heading1 size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('## ', '', 'Subtítulo')}
                title="Subtítulo H2 (## )"
              >
                <Heading2 size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('**', '**', 'negrito')}
                title="Negrito (**texto**)"
              >
                <Bold size={15} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('*', '*', 'itálico')}
                title="Itálico (*texto*)"
              >
                <Italic size={15} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('$', '$', '\\frac{a}{b}')}
                title="Equação Matemática TeX ($...$)"
              >
                <Sigma size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('\n| Coluna 1 | Coluna 2 |\n| :--- | :--- |\n| Dado 1 | Dado 2 |\n')}
                title="Tabela Markdown"
              >
                <TableIcon size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdownSnippet('\n```python\n# Código\n```\n')}
                title="Bloco de Código formatado"
              >
                <CodeIcon size={16} />
              </button>
              <div className="prop-dropdown-wrapper">
                <button
                  type="button"
                  className={`prop-icon-btn ${openMenu === 'callout' ? 'active' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setOpenMenu(openMenu === 'callout' ? null : 'callout')}
                  title="Blocos de Destaque / Callouts (Resumo, Dica, Perigo, etc.)"
                >
                  <AlertCircle size={16} />
                </button>
                {openMenu === 'callout' && (
                  <div className="prop-popover-menu select-list callout-popover-menu" role="menu">
                    {CALLOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="prop-menu-item"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          insertMarkdownSnippet(`\n> [!${opt.id}]\n> `);
                          setOpenMenu(null);
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="callout-dot" style={{ background: opt.color }} />
                          <span>{opt.label}</span>
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          [!{opt.id}]
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Vertex editing mode toggle for polygon, bezier, or shape */}
        {canEditVertices && single && (
          <div className="prop-group">
            <button
              type="button"
              className={`prop-pill-btn ${vertexEditId === single.id ? 'active' : ''}`}
              onClick={handleToggleVertexEdit}
              title={
                vertexEditId === single.id
                  ? 'Concluir edição de vértices'
                  : 'Editar vértices livremente (arraste os pontos ou clique nas arestas para criar novos)'
              }
            >
              <Edit3 size={15} />
              <span>{vertexEditId === single.id ? 'Concluir Vértices' : 'Editar Vértices'}</span>
            </button>
          </div>
        )}

        {/* Regular Polygon sides stepper */}
        {isPolygon && (
          <div className="prop-group">
            <span className="prop-label">Lados</span>
            <div className="sides-stepper" title="Número de lados do polígono">
              <button
                type="button"
                className="step-btn"
                onClick={() => handlePolygonSides(currentSides - 1)}
                disabled={currentSides <= 3}
                title="Menos lados"
              >
                -
              </button>
              <span className="sides-badge">{currentSides}</span>
              <button
                type="button"
                className="step-btn"
                onClick={() => handlePolygonSides(currentSides + 1)}
                disabled={currentSides >= 24}
                title="Mais lados"
              >
                +
              </button>
            </div>
          </div>
        )}

        {/* 3D Solid Dropdown Selectors */}
        {isSolid && (
          <>
            {/* Solid Kind Dropdown */}
            <div className="prop-dropdown-wrapper">
              <button
                type="button"
                className={`prop-dropdown-btn ${openMenu === 'solidKind' ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'solidKind' ? null : 'solidKind')}
                title="Escolher sólido geométrico"
              >
                <span className="prop-dropdown-label">
                  {SOLID_KINDS.find((k) => k.id === currentSolidKind)?.label || 'Sólido'}
                </span>
                <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'solidKind' ? 'open' : ''}`} />
              </button>
              {openMenu === 'solidKind' && (
                <div className="prop-popover-menu select-list" role="menu">
                  {SOLID_KINDS.map((sk) => (
                    <button
                      key={sk.id}
                      type="button"
                      className={`prop-menu-item ${currentSolidKind === sk.id ? 'active' : ''}`}
                      onClick={() => {
                        handleSolidKindChange(sk.id);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{sk.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Base Sides Dropdown (for prism, pyramid, frustum) */}
            {(currentSolidKind === 'prism' || currentSolidKind === 'pyramid' || currentSolidKind === 'frustum') && (
              <div className="prop-dropdown-wrapper">
                <button
                  type="button"
                  className={`prop-dropdown-btn ${openMenu === 'solidSides' ? 'active' : ''}`}
                  onClick={() => setOpenMenu(openMenu === 'solidSides' ? null : 'solidSides')}
                  title="Lados da base do sólido"
                >
                  <span className="prop-dropdown-label">
                    Base: {currentSolidSides} lados
                  </span>
                  <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'solidSides' ? 'open' : ''}`} />
                </button>
                {openMenu === 'solidSides' && (
                  <div className="prop-popover-menu select-list" role="menu">
                    {[
                      { s: 3, label: '3 lados (Triangular)' },
                      { s: 4, label: '4 lados (Quadrangular)' },
                      { s: 5, label: '5 lados (Pentagonal)' },
                      { s: 6, label: '6 lados (Hexagonal)' },
                      { s: 8, label: '8 lados (Octogonal)' },
                    ].map((item) => (
                      <button
                        key={item.s}
                        type="button"
                        className={`prop-menu-item ${currentSolidSides === item.s ? 'active' : ''}`}
                        onClick={() => {
                          handleSolidSidesChange(item.s);
                          setOpenMenu(null);
                        }}
                      >
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {solidEl && (
              <div className="prop-group">
                <button
                  type="button"
                  className={`prop-pill-btn ${solidEl.showHiddenLines ? 'active' : ''}`}
                  onClick={() => handleSolidProp({ showHiddenLines: !solidEl.showHiddenLines })}
                  title="Alternar visibilidade das arestas traseiras tracejadas"
                >
                  {solidEl.showHiddenLines ? <Eye size={15} /> : <EyeOff size={15} />}
                  <span>Ocultas</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* Circuit Element Controls */}
        {circuitEl && (
          <div className="prop-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Value editor for resistor, battery, capacitor, bulb */}
            {(circuitEl.circuitKind === 'resistor' ||
              circuitEl.circuitKind === 'battery' ||
              circuitEl.circuitKind === 'capacitor' ||
              circuitEl.circuitKind === 'bulb') && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Valor:</span>
                  <input
                    type="text"
                    value={circuitEl.value || ''}
                    placeholder={
                      circuitEl.circuitKind === 'resistor'
                        ? 'ex: 10 Ω'
                        : circuitEl.circuitKind === 'battery'
                        ? 'ex: 12 V'
                        : circuitEl.circuitKind === 'capacitor'
                        ? 'ex: 100 µF'
                        : 'ex: 60 W'
                    }
                    onChange={(e) => updateElements([circuitEl.id], { value: e.target.value })}
                    style={{
                      width: '85px',
                      padding: '3px 6px',
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#1e293b',
                    }}
                  />
                </div>
                {/* Font Size for value label */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Texto:</span>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[10, 13, 16, 20].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`size-btn ${(circuitEl.fontSize || 13) === sz ? 'active' : ''}`}
                        onClick={() => updateElements([circuitEl.id], { fontSize: sz })}
                        style={{ padding: '2px 6px', minWidth: '24px' }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Height adjustment */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Altura:</span>
              <input
                type="number"
                min="16"
                max="120"
                value={Math.round(circuitEl.componentHeight || circuitEl.h || 32)}
                onChange={(e) => {
                  const val = Math.max(16, Math.min(120, Number(e.target.value)));
                  updateElements([circuitEl.id], { h: val, componentHeight: val });
                }}
                style={{
                  width: '50px',
                  padding: '3px 6px',
                  fontSize: '12px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#1e293b',
                }}
              />
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>px</span>
            </div>

            {/* Switch open/close toggle */}
            {circuitEl.circuitKind === 'switch' && (
              <button
                type="button"
                className={`prop-pill-btn ${circuitEl.closed ? 'active' : ''}`}
                onClick={() => toggleCircuitState(circuitEl.id)}
                style={{
                  background: circuitEl.closed ? '#dcfce7' : '#fee2e2',
                  borderColor: circuitEl.closed ? '#86efac' : '#fca5a5',
                  color: circuitEl.closed ? '#15803d' : '#b91c1c',
                  fontWeight: 600,
                }}
              >
                <ToggleRight size={15} />
                <span>{circuitEl.closed ? 'Chave Fechada' : 'Chave Aberta'}</span>
              </button>
            )}

            {/* Bulb on/off toggle */}
            {circuitEl.circuitKind === 'bulb' && (
              <button
                type="button"
                className={`prop-pill-btn ${circuitEl.lit ? 'active' : ''}`}
                onClick={() => toggleCircuitState(circuitEl.id)}
                style={{
                  background: circuitEl.lit ? '#fef08a' : '#f1f5f9',
                  borderColor: circuitEl.lit ? '#facc15' : '#cbd5e1',
                  color: circuitEl.lit ? '#854d0e' : '#475569',
                  fontWeight: 600,
                }}
              >
                <Lightbulb size={15} />
                <span>{circuitEl.lit ? 'Acesa' : 'Apagada'}</span>
              </button>
            )}
          </div>
        )}

        {/* Optic Element Controls */}
        {opticEl && (
          <div className="prop-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className={`prop-pill-btn ${opticEl.showAxis !== false ? 'active' : ''}`}
              onClick={() => updateElements([opticEl.id], { showAxis: opticEl.showAxis === false })}
              title="Alternar visibilidade do eixo principal"
            >
              <span>Eixo Principal</span>
            </button>
            <button
              type="button"
              className={`prop-pill-btn ${opticEl.showPoints !== false ? 'active' : ''}`}
              onClick={() => updateElements([opticEl.id], { showPoints: opticEl.showPoints === false })}
              title="Alternar pontos notáveis (V, F, C)"
            >
              <span>Pontos (F, C, V)</span>
            </button>
            {/* Font size for optic labels */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Texto:</span>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[10, 12, 14, 16, 20].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`size-btn ${(opticEl.fontSize || 12) === sz ? 'active' : ''}`}
                    onClick={() => updateElements([opticEl.id], { fontSize: sz })}
                    style={{ padding: '2px 6px', minWidth: '24px' }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
            {opticEl.opticKind !== 'mirror-plane' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#64748b' }}>
                <span>Foco:</span>
                <input
                  type="number"
                  min="20"
                  max="300"
                  value={opticEl.focalLength || 75}
                  onChange={(e) => updateElements([opticEl.id], { focalLength: Math.max(20, Number(e.target.value)) })}
                  style={{
                    width: '56px',
                    padding: '3px 6px',
                    fontSize: '12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#1e293b',
                  }}
                />
                <span>px</span>
              </div>
            )}
          </div>
        )}

        {/* Mechanics Element Controls */}
        {mechanicsEl && (
          <div className="prop-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {mechanicsEl.mechanicsKind === 'ground' && (
              <>
                <button
                  type="button"
                  className={`prop-pill-btn ${mechanicsEl.hatchFlip ? 'active' : ''}`}
                  onClick={() => updateElements([mechanicsEl.id], { hatchFlip: !mechanicsEl.hatchFlip })}
                  title="Inverter lado dos traçados"
                >
                  <span>Inverter Lado (Flip)</span>
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#64748b' }}>
                  <span style={{ fontWeight: 600 }}>Traços:</span>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[6, 10, 14, 20].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`size-btn ${(mechanicsEl.hatchLength || 10) === sz ? 'active' : ''}`}
                        onClick={() => updateElements([mechanicsEl.id], { hatchLength: sz })}
                        style={{ padding: '2px 6px', minWidth: '24px' }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {mechanicsEl.mechanicsKind === 'spring' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#64748b' }}>
                <span>Espirais:</span>
                <input
                  type="number"
                  min="3"
                  max="24"
                  value={mechanicsEl.coils || 8}
                  onChange={(e) => updateElements([mechanicsEl.id], { coils: Math.max(3, Math.min(24, Number(e.target.value))) })}
                  style={{
                    width: '50px',
                    padding: '3px 6px',
                    fontSize: '12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#1e293b',
                  }}
                />
              </div>
            )}

            {mechanicsEl.mechanicsKind === 'pulley' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#64748b' }}>
                <span>Raio da Polia:</span>
                <input
                  type="number"
                  min="14"
                  max="80"
                  value={mechanicsEl.pulleyRadius || 28}
                  onChange={(e) => updateElements([mechanicsEl.id], { pulleyRadius: Math.max(14, Number(e.target.value)) })}
                  style={{
                    width: '50px',
                    padding: '3px 6px',
                    fontSize: '12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#1e293b',
                  }}
                />
                <span>px</span>
              </div>
            )}
          </div>
        )}

        {/* Atom Element Controls (Streamlined with Dropdowns) */}
        {atomEl && (
          <div className="prop-group" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* 1. Element Picker */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Elemento:</span>
              <select
                value={atomEl.protons || 6}
                onChange={(e) => {
                  const z = Number(e.target.value);
                  const elData = getElementByZ(z);
                  if (elData) {
                    const n = Math.max(0, Math.round(elData.mass) - z);
                    updateElements([atomEl.id], {
                      protons: z,
                      electrons: z,
                      neutrons: n,
                      symbol: elData.symbol,
                      elementName: elData.name,
                    });
                  }
                }}
                style={{
                  padding: '4px 8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#1e293b',
                  maxWidth: '125px',
                }}
              >
                {ELEMENTS.map((el) => (
                  <option key={el.z} value={el.z}>
                    {el.z}. {el.symbol} — {el.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Particles Dropdown (Protons, Neutrons, Electrons) */}
            <div className="prop-dropdown-wrapper" style={{ position: 'relative' }}>
              <button
                type="button"
                className={`prop-dropdown-btn ${openMenu === 'atomParticles' ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'atomParticles' ? null : 'atomParticles')}
                title="Ajustar prótons, nêutrons e elétrons"
                style={{ padding: '4px 8px', gap: '4px' }}
              >
                <span style={{ fontSize: '12px', fontWeight: 600 }}>
                  Partículas: <span style={{ color: '#dc2626' }}>{atomEl.protons}p</span> / <span style={{ color: '#64748b' }}>{atomEl.neutrons}n</span> / <span style={{ color: '#0284c7' }}>{atomEl.electrons}e</span>
                </span>
                <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'atomParticles' ? 'open' : ''}`} />
              </button>
              {openMenu === 'atomParticles' && (
                <div
                  className="prop-popover-menu"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    zIndex: 60,
                    padding: '10px 12px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    minWidth: '180px',
                  }}
                >
                  {/* Protons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#dc2626', fontWeight: 700 }}>Prótons (p⁺):</span>
                    <input
                      type="number"
                      min="1"
                      max="118"
                      value={atomEl.protons || 1}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(118, Number(e.target.value)));
                        const elData = getElementByZ(val);
                        updateElements([atomEl.id], {
                          protons: val,
                          symbol: elData?.symbol || atomEl.symbol,
                          elementName: elData?.name || atomEl.elementName,
                        });
                      }}
                      style={{
                        width: '54px',
                        padding: '3px 6px',
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                      }}
                    />
                  </div>

                  {/* Neutrons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>Nêutrons (n⁰):</span>
                    <input
                      type="number"
                      min="0"
                      max="200"
                      value={atomEl.neutrons ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(200, Number(e.target.value)));
                        updateElements([atomEl.id], { neutrons: val });
                      }}
                      style={{
                        width: '54px',
                        padding: '3px 6px',
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                      }}
                    />
                  </div>

                  {/* Electrons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#0284c7', fontWeight: 700 }}>Elétrons (e⁻):</span>
                    <input
                      type="number"
                      min="0"
                      max="118"
                      value={atomEl.electrons ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(118, Number(e.target.value)));
                        updateElements([atomEl.id], { electrons: val });
                      }}
                      style={{
                        width: '54px',
                        padding: '3px 6px',
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3. Appearance & Sizes Dropdown (Partículas, Textos, Camadas) */}
            <div className="prop-dropdown-wrapper" style={{ position: 'relative' }}>
              <button
                type="button"
                className={`prop-dropdown-btn ${openMenu === 'atomVisual' ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'atomVisual' ? null : 'atomVisual')}
                title="Ajustar tamanhos e visualização do átomo"
                style={{ padding: '4px 8px', gap: '4px' }}
              >
                <span style={{ fontSize: '12px', fontWeight: 600 }}>Tamanhos & Camadas</span>
                <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'atomVisual' ? 'open' : ''}`} />
              </button>
              {openMenu === 'atomVisual' && (
                <div
                  className="prop-popover-menu"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    zIndex: 60,
                    padding: '10px 12px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    minWidth: '220px',
                  }}
                >
                  {/* Particle Size */}
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}>
                      Tamanho das Partículas:
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[
                        { label: 'P (3px)', val: 3 },
                        { label: 'M (5px)', val: 5 },
                        { label: 'G (7px)', val: 7 },
                        { label: 'GG (9px)', val: 9 },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          className={`size-btn ${(atomEl.particleSize || 5) === p.val ? 'active' : ''}`}
                          onClick={() => updateElements([atomEl.id], { particleSize: p.val })}
                          style={{ padding: '2px 6px', fontSize: '11px' }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Size */}
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}>
                      Tamanho dos Textos:
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[10, 12, 14, 18].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          className={`size-btn ${(atomEl.fontSize || 12) === sz ? 'active' : ''}`}
                          onClick={() => updateElements([atomEl.id], { fontSize: sz })}
                          style={{ padding: '2px 8px', minWidth: '28px' }}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Show Shells Toggle */}
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
                    <button
                      type="button"
                      className={`prop-pill-btn ${atomEl.showLabels !== false ? 'active' : ''}`}
                      onClick={() => updateElements([atomEl.id], { showLabels: atomEl.showLabels === false })}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <span>{atomEl.showLabels !== false ? '✓ Camadas (K, L...) Visíveis' : 'Ocultar Camadas'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Plane Element Controls (Plano XY & XYZ) */}
        {planeEl && (
          <div className="prop-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Grid Step / Espaçamento dos valores */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Espaçamento:</span>
              <div style={{ display: 'flex', gap: '3px' }}>
                {[25, 40, 50, 60].map((step) => (
                  <button
                    key={step}
                    type="button"
                    className={`size-btn ${(planeEl.gridStep || 40) === step ? 'active' : ''}`}
                    onClick={() => updateElements([planeEl.id], { gridStep: step })}
                    style={{ padding: '2px 6px', fontSize: '11px' }}
                  >
                    {step}px
                  </button>
                ))}
              </div>
            </div>

            <div className="prop-divider" />

            {/* Toggle Números */}
            <button
              type="button"
              className={`prop-pill-btn ${planeEl.showNumbers !== false ? 'active' : ''}`}
              onClick={() => updateElements([planeEl.id], { showNumbers: planeEl.showNumbers === false })}
              title="Ativar ou desativar números nos eixos"
            >
              <span>{planeEl.showNumbers !== false ? '✓ Com Números' : 'Sem Números'}</span>
            </button>

            {/* Toggle Grade de fundo */}
            <button
              type="button"
              className={`prop-pill-btn ${planeEl.showGrid !== false ? 'active' : ''}`}
              onClick={() => updateElements([planeEl.id], { showGrid: planeEl.showGrid === false })}
              title="Ativar ou desativar linhas de grade"
            >
              <span>{planeEl.showGrid !== false ? '✓ Com Grade' : 'Apenas Eixos'}</span>
            </button>

            {/* 3D Perspective Controls if planeKind === 'xyz' */}
            {planeEl.planeKind === 'xyz' && (
              <>
                <div className="prop-divider" />
                <div className="prop-dropdown-wrapper" style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className={`prop-dropdown-btn ${openMenu === 'planePerspective' ? 'active' : ''}`}
                    onClick={() => setOpenMenu(openMenu === 'planePerspective' ? null : 'planePerspective')}
                    title="Ajustar perspectiva 3D (Giro / Inclinação)"
                    style={{ padding: '4px 8px', gap: '4px' }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>
                      Perspectiva: {planeEl.yaw ?? 35}° / {planeEl.pitch ?? 25}°
                    </span>
                    <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'planePerspective' ? 'open' : ''}`} />
                  </button>

                  {openMenu === 'planePerspective' && (
                    <div
                      className="prop-popover-menu"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        zIndex: 60,
                        padding: '10px 12px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        minWidth: '220px',
                      }}
                    >
                      {/* Presets */}
                      <div>
                        <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, marginBottom: '4px' }}>
                          Predefinições de Vista:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
                          {[
                            { label: 'Isométrica', yaw: 35, pitch: 25 },
                            { label: 'Frontal', yaw: 0, pitch: 15 },
                            { label: 'Diagonal', yaw: 45, pitch: 35 },
                            { label: 'Topo', yaw: 45, pitch: 60 },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              className="size-btn"
                              onClick={() => updateElements([planeEl.id], { yaw: preset.yaw, pitch: preset.pitch })}
                              style={{ padding: '3px 6px', fontSize: '11px', justifyContent: 'center' }}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Yaw (Giro horizontal) */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                          <span>Giro (Azimute):</span>
                          <span>{planeEl.yaw ?? 35}°</span>
                        </div>
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          value={planeEl.yaw ?? 35}
                          onChange={(e) => updateElements([planeEl.id], { yaw: Number(e.target.value) })}
                          style={{ width: '100%', accentColor: '#2563eb' }}
                        />
                      </div>

                      {/* Pitch (Inclinação vertical) */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                          <span>Inclinação (Elevação):</span>
                          <span>{planeEl.pitch ?? 25}°</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="85"
                          value={planeEl.pitch ?? 25}
                          onChange={(e) => updateElements([planeEl.id], { pitch: Number(e.target.value) })}
                          style={{ width: '100%', accentColor: '#2563eb' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Text Font Size */}
        {showTextProps && (
          <div className="prop-group">
            <span className="prop-label">
              <Type size={14} />
            </span>
            <div className="font-size-pills">
              {FONT_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`size-btn ${activeStyle.fontSize === sz ? 'active' : ''}`}
                  onClick={() => handleUpdate({ fontSize: sz })}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Stroke / Outline Color Dropdown */}
        {showStroke && (
          <div className="prop-dropdown-wrapper">
            <button
              type="button"
              className={`prop-dropdown-btn ${openMenu === 'stroke' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'stroke' ? null : 'stroke')}
              title="Cor do traço / borda"
            >
              <span className="swatch-preview-dot" style={{ backgroundColor: activeStyle.stroke }} />
              <span className="prop-dropdown-label">{showTextProps ? 'Borda' : 'Traço'}</span>
              <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'stroke' ? 'open' : ''}`} />
            </button>
            {openMenu === 'stroke' && (
              <div className="prop-popover-menu" role="menu">
                <div className="color-swatches-grid">
                  {palette.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${activeStyle.stroke.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                      style={{ backgroundColor: c }}
                      onClick={() => {
                        handleUpdate({ stroke: c });
                        setOpenMenu(null);
                      }}
                      title={c}
                    />
                  ))}
                  <label className="swatch-custom" title="Cor personalizada">
                    <input
                      type="color"
                      value={activeStyle.stroke.startsWith('#') ? activeStyle.stroke : '#1f2937'}
                      onChange={(e) => handleUpdate({ stroke: e.target.value })}
                    />
                    <span className="swatch-custom-dot" style={{ backgroundColor: activeStyle.stroke }} />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Fill Color Dropdown */}
        {showFill && (
          <div className="prop-dropdown-wrapper">
            <button
              type="button"
              className={`prop-dropdown-btn ${openMenu === 'fill' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'fill' ? null : 'fill')}
              title="Cor de preenchimento / fundo"
            >
              <span
                className={`swatch-preview-dot ${activeStyle.fill === 'transparent' ? 'transparent' : ''}`}
                style={{ backgroundColor: activeStyle.fill === 'transparent' ? undefined : activeStyle.fill }}
              />
              <span className="prop-dropdown-label">Fundo</span>
              <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'fill' ? 'open' : ''}`} />
            </button>
            {openMenu === 'fill' && (
              <div className="prop-popover-menu" role="menu">
                <div className="color-swatches-grid">
                  <button
                    type="button"
                    className={`swatch-btn transparent ${activeStyle.fill === 'transparent' ? 'active' : ''}`}
                    onClick={() => {
                      handleUpdate({ fill: 'transparent' });
                      setOpenMenu(null);
                    }}
                    title="Transparente"
                  />
                  {FILL_COLORS.filter((c) => c !== 'transparent').map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${activeStyle.fill.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                      style={{ backgroundColor: c }}
                      onClick={() => {
                        handleUpdate({ fill: c });
                        setOpenMenu(null);
                      }}
                      title={c}
                    />
                  ))}
                  <label className="swatch-custom" title="Cor personalizada">
                    <input
                      type="color"
                      value={activeStyle.fill.startsWith('#') ? activeStyle.fill : '#ffffff'}
                      onChange={(e) => handleUpdate({ fill: e.target.value })}
                    />
                    <span className="swatch-custom-dot" style={{ backgroundColor: activeStyle.fill }} />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Text color dropdown when text active */}
        {showTextProps && (
          <div className="prop-dropdown-wrapper">
            <button
              type="button"
              className={`prop-dropdown-btn ${openMenu === 'text' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'text' ? null : 'text')}
              title="Cor do texto"
            >
              <span className="swatch-preview-dot" style={{ backgroundColor: activeStyle.textColor }} />
              <span className="prop-dropdown-label">Texto</span>
              <ChevronDown size={12} className={`prop-dropdown-chevron ${openMenu === 'text' ? 'open' : ''}`} />
            </button>
            {openMenu === 'text' && (
              <div className="prop-popover-menu" role="menu">
                <div className="color-swatches-grid">
                  {INK_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${activeStyle.textColor.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                      style={{ backgroundColor: c }}
                      onClick={() => {
                        handleUpdate({ textColor: c });
                        setOpenMenu(null);
                      }}
                      title={c}
                    />
                  ))}
                  <label className="swatch-custom" title="Cor personalizada">
                    <input
                      type="color"
                      value={activeStyle.textColor.startsWith('#') ? activeStyle.textColor : '#1f2937'}
                      onChange={(e) => handleUpdate({ textColor: e.target.value })}
                    />
                    <span className="swatch-custom-dot" style={{ backgroundColor: activeStyle.textColor }} />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stroke Width */}
        {showStrokeWidth && (
          <div className="prop-group">
            <span className="prop-label">Espessura</span>
            <div className="stroke-width-pills">
              {STROKE_WIDTHS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`width-btn ${activeStyle.strokeWidth === w ? 'active' : ''}`}
                  onClick={() => handleUpdate({ strokeWidth: w })}
                  title={`${w}px`}
                >
                  <span className="width-preview" style={{ height: Math.min(10, Math.max(2, w / 2)) }} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* More Options / Advanced Trigger */}
        <button
          type="button"
          className={`prop-icon-btn ${expanded ? 'active' : ''}`}
          onClick={() => setExpanded(!expanded)}
          title="Opções avançadas (Estilo do traço, opacidade, travar)"
        >
          <Sliders size={16} />
        </button>

        {/* Selection Actions (Order, Duplicate, Delete) */}
        {hasSelection && (
          <>
            <div className="prop-divider" />
            <div className="prop-group actions">
              <button
                type="button"
                className="prop-icon-btn"
                onClick={() => reorder('front')}
                title="Trazer para frente"
              >
                <ArrowUpToLine size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onClick={() => reorder('back')}
                title="Enviar para trás"
              >
                <ArrowDownToLine size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn"
                onClick={() => duplicateSelection()}
                title="Duplicar (Ctrl+D)"
              >
                <Copy size={16} />
              </button>
              <button
                type="button"
                className="prop-icon-btn danger"
                onClick={() => deleteElements(selectedIds)}
                title="Excluir (Delete)"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </>
        )}
      </aside>

      {/* Expanded Subpanel for Dotted/Dashed lines, Opacity and Lock */}
      {expanded && (
        <div className="properties-advanced-panel">
          {/* Dash style */}
          <div className="adv-row">
            <span className="adv-label">Estilo do traço</span>
            <div className="adv-pill-group">
              {(['solid', 'dashed', 'dotted'] as DashStyle[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`adv-btn ${activeStyle.dash === d ? 'active' : ''}`}
                  onClick={() => handleUpdate({ dash: d })}
                >
                  {d === 'solid' ? 'Contínuo' : d === 'dashed' ? 'Tracejado' : 'Pontilhado'}
                </button>
              ))}
            </div>
          </div>

          {/* Opacity */}
          <div className="adv-row">
            <span className="adv-label">Opacidade: {Math.round(activeStyle.opacity * 100)}%</span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={activeStyle.opacity}
              onChange={(e) => handleUpdate({ opacity: parseFloat(e.target.value) })}
              className="adv-range"
            />
          </div>

          {/* 3D Solids Perspective and Dimensions */}
          {solidEl && (
            <>
              <div className="adv-row">
                <span className="adv-label">Giro Horizontal (X): {Math.round(solidEl.tiltX ?? 20)}°</span>
                <input
                  type="range"
                  min="-60"
                  max="60"
                  step="1"
                  value={solidEl.tiltX ?? 20}
                  onChange={(e) => handleSolidProp({ tiltX: parseInt(e.target.value, 10) })}
                  className="adv-range"
                />
              </div>
              <div className="adv-row">
                <span className="adv-label">Inclinação Perspectiva (Y): {Math.round(solidEl.tiltY ?? 25)}°</span>
                <input
                  type="range"
                  min="15"
                  max="75"
                  step="1"
                  value={solidEl.tiltY ?? 25}
                  onChange={(e) => handleSolidProp({ tiltY: parseInt(e.target.value, 10) })}
                  className="adv-range"
                />
              </div>
              <div className="adv-row">
                <span className="adv-label">Altura: {Math.round(solidEl.h)}px</span>
                <input
                  type="range"
                  min="60"
                  max="600"
                  step="10"
                  value={Math.round(solidEl.h)}
                  onChange={(e) => {
                    const newH = parseInt(e.target.value, 10);
                    handleSolidProp({ h: newH, height: newH });
                  }}
                  className="adv-range"
                />
              </div>
              <div className="adv-row">
                <span className="adv-label">Largura / Raio: {Math.round(solidEl.w)}px</span>
                <input
                  type="range"
                  min="60"
                  max="600"
                  step="10"
                  value={Math.round(solidEl.w)}
                  onChange={(e) => {
                    const newW = parseInt(e.target.value, 10);
                    handleSolidProp({ w: newW, radius: newW / 2 });
                  }}
                  className="adv-range"
                />
              </div>
            </>
          )}

          {/* Lock / Unlock */}
          {hasSelection && (
            <div className="adv-row">
              <span className="adv-label">Travar posição</span>
              <button
                type="button"
                className={`adv-btn ${selectedElements.some((e) => e.locked) ? 'active' : ''}`}
                onClick={() => {
                  const anyLocked = selectedElements.some((e) => e.locked);
                  updateElements(selectedIds, { locked: !anyLocked });
                }}
              >
                {selectedElements.some((e) => e.locked) ? (
                  <>
                    <Lock size={14} /> Travado
                  </>
                ) : (
                  <>
                    <Unlock size={14} /> Destravado
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
