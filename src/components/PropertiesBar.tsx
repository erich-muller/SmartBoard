import { useState, useRef } from 'react';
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
} from 'lucide-react';
import { useBoard, selectPage } from '../store/board';
import { INK_COLORS, FILL_COLORS, HIGHLIGHT_COLORS, SOLID_KINDS } from '../model/defaults';
import type { DashStyle, PolygonElement, SolidElement, SolidKind, Style } from '../model/types';
import { ELEMENT_DEFS } from '../elements/registry';
import { generateRegularPolygon } from '../lib/curves';

const STROKE_WIDTHS = [2, 4, 8, 14, 20];
const FONT_SIZES = [16, 20, 24, 32, 44, 60];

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

  const [expanded, setExpanded] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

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
  const isBezier = single?.type === 'bezier';
  const isSolid = !hasSelection ? tool === 'solid' : single?.type === 'solid';

  const polyEl = single?.type === 'polygon' ? (single as PolygonElement) : null;
  const solidEl = single?.type === 'solid' ? (single as SolidElement) : null;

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

        {/* Vertex editing mode toggle for polygon or bezier */}
        {(isPolygon || isBezier) && single && (
          <div className="prop-group">
            <button
              type="button"
              className={`prop-pill-btn ${vertexEditId === single.id ? 'active' : ''}`}
              onClick={() => setVertexEditId(vertexEditId === single.id ? null : single.id)}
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

        {/* Regular Polygon sides */}
        {isPolygon && (
          <div className="prop-group">
            <span className="prop-label">Lados</span>
            <div className="sides-stepper">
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
            <div className="font-size-pills">
              {[3, 4, 5, 6, 8, 12].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`size-btn ${currentSides === s ? 'active' : ''}`}
                  onClick={() => handlePolygonSides(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3D Solid kind selector */}
        {isSolid && (
          <>
            <div className="prop-group">
              <span className="prop-label">Sólido</span>
              <div className="font-size-pills">
                {SOLID_KINDS.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    className={`size-btn ${currentSolidKind === sk.id ? 'active' : ''}`}
                    onClick={() => handleSolidKindChange(sk.id)}
                    title={sk.label}
                  >
                    {sk.label}
                  </button>
                ))}
              </div>
            </div>

            {(currentSolidKind === 'prism' || currentSolidKind === 'pyramid') && (
              <div className="prop-group">
                <span className="prop-label">Base</span>
                <div className="font-size-pills">
                  {[
                    { s: 3, label: '3' },
                    { s: 4, label: '4' },
                    { s: 5, label: '5' },
                    { s: 6, label: '6' },
                    { s: 8, label: '8' },
                  ].map((item) => (
                    <button
                      key={item.s}
                      type="button"
                      className={`size-btn ${currentSolidSides === item.s ? 'active' : ''}`}
                      onClick={() => handleSolidSidesChange(item.s)}
                      title={`Base com ${item.s} lados`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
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

        {/* Stroke / Outline Color */}
        {showStroke && (
          <div className="prop-group">
            <span className="prop-label">{showTextProps ? 'Borda' : 'Traço'}</span>
            <div className="color-swatches">
              {palette.slice(0, 8).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-btn ${activeStyle.stroke.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => handleUpdate({ stroke: c })}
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

        {/* Fill Color */}
        {showFill && (
          <div className="prop-group">
            <span className="prop-label">Fundo</span>
            <div className="color-swatches">
              <button
                type="button"
                className={`swatch-btn transparent ${activeStyle.fill === 'transparent' ? 'active' : ''}`}
                onClick={() => handleUpdate({ fill: 'transparent' })}
                title="Transparente"
              />
              {FILL_COLORS.filter((c) => c !== 'transparent').slice(0, 7).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-btn ${activeStyle.fill.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => handleUpdate({ fill: c })}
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

        {/* Text color when text active */}
        {showTextProps && (
          <div className="prop-group">
            <span className="prop-label">Texto</span>
            <div className="color-swatches">
              {INK_COLORS.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-btn ${activeStyle.textColor.toLowerCase() === c.toLowerCase() ? 'active' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => handleUpdate({ textColor: c })}
                  title={c}
                />
              ))}
              <label className="swatch-custom" title="Cor de texto personalizada">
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
