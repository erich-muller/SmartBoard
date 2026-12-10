import {
  ArrowDownToLine, ArrowUpToLine, Copy, Lock, MoreHorizontal, SlidersHorizontal, Trash2, Unlock,
} from 'lucide-react';
import { useBoard, selectPage } from '../store/board';
import { getElementDef, getTool, useRegistry } from '../core/registry';
import { resolveToolProps, resolveToolStyle } from '../sdk/api';
import type { Field } from '../sdk/types';
import type { BoardElement, DashStyle, Style, StyleKey } from '../model/types';
import { HIGHLIGHT_COLORS, INK_COLORS } from '../model/defaults';
import { FieldControl } from './fields';
import { ColorGrid, ColorPresets } from './colors';
import { IconButton, Popover } from './primitives';

const STROKE_WIDTHS = [1, 2, 4, 8, 14, 20];
const ERASER_SIZES = [12, 24, 40, 64];
const PRESET_TOOLS = ['pen', 'highlighter'];
const FONT_SIZES = [14, 18, 24, 32, 44, 60, 80];

/** Groups rapid changes (sliders, steppers) of the same property into one undo step. */
let lastCommit = { key: '', at: 0 };
function pushHistoryOnce(key: string) {
  const now = Date.now();
  if (lastCommit.key !== key || now - lastCommit.at > 800) useBoard.getState().pushHistory();
  lastCommit = { key, at: now };
}

function visibleFields(fields: Field[] | undefined, values: Record<string, unknown>) {
  return (fields ?? []).filter((f) => !f.visible || f.visible(values as never));
}

export function Inspector() {
  useRegistry();
  const tool = useBoard((s) => s.tool);
  const selectedIds = useBoard((s) => s.selectedIds);
  const elements = useBoard((s) => selectPage(s).elements);
  const toolStyles = useBoard((s) => s.toolStyles);
  const toolProps = useBoard((s) => s.toolProps);
  const vertexEditId = useBoard((s) => s.vertexEditId);

  const sel = new Set(selectedIds);
  const selected = elements.filter((e) => sel.has(e.id));

  if (vertexEditId) {
    return (
      <div className="inspector" role="toolbar" aria-label="Edição de pontos">
        <span className="inspector-hint">Editando pontos</span>
        <button type="button" className="pill-btn is-primary" onClick={() => useBoard.getState().setVertexEditId(null)}>
          Concluir
        </button>
      </div>
    );
  }

  if (selected.length) return <SelectionInspector elements={selected} />;

  // Tool options (before creating an element).
  const def = getTool(tool);
  if (!def) return null;
  const elementDef = def.element ? getElementDef(def.element) : undefined;
  const fields = def.fields ?? elementDef?.fields;
  const styleKeys = def.styleKeys ?? elementDef?.styleKeys ?? [];
  const props = resolveToolProps(tool, { toolProps });
  const style = resolveToolStyle(tool, { toolStyles });
  const shown = visibleFields(fields, props);
  if (!shown.length && !styleKeys.length) return null;

  const s = useBoard.getState();
  return (
    <div className="inspector" role="toolbar" aria-label={`Opções: ${def.label}`}>
      <FieldsGroup
        fields={shown}
        values={props}
        onChange={(f, v) => {
          // For tool options, `apply` receives the options and may return extra option changes.
          const extra = f.apply?.({ ...props, [f.key]: v } as never, v) ?? {};
          s.setToolProps(tool, { [f.key]: v, ...extra });
        }}
      />
      <StyleControls
        keys={styleKeys}
        style={style}
        palette={tool === 'highlighter' ? HIGHLIGHT_COLORS : INK_COLORS}
        widths={tool === 'eraser' ? ERASER_SIZES : STROKE_WIDTHS}
        presets={PRESET_TOOLS.includes(tool) ? tool : undefined}
        onChange={(patch) => s.setToolStyle(tool, patch)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

function SelectionInspector({ elements }: { elements: BoardElement[] }) {
  const s = useBoard.getState();
  const single = elements.length === 1 ? elements[0] : null;
  const def = single ? getElementDef(single.type) : undefined;
  const locked = elements.every((e) => e.locked);

  // Style keys common to every selected element.
  const keySets = elements.map((e) => getElementDef(e.type)?.styleKeys ?? []);
  const styleKeys = keySets.reduce<StyleKey[]>((acc, ks) => acc.filter((k) => ks.includes(k)), keySets[0] ?? []);

  const ids = elements.map((e) => e.id);
  const fields = single ? visibleFields(def?.fields, single) : [];
  const Extra = def?.inspector;

  return (
    <div className="inspector" role="toolbar" aria-label="Propriedades">
      {!locked && single && (
        <FieldsGroup
          fields={fields}
          values={single}
          onChange={(f, v) => {
            pushHistoryOnce(`${single.id}:${f.key}`);
            s.updateElements([single.id], f.apply ? f.apply(single, v) : { [f.key]: v });
          }}
        />
      )}
      {!locked && Extra && single && <Extra el={single} />}
      {!locked && (
        <StyleControls
          keys={styleKeys}
          style={elements[0].style}
          palette={INK_COLORS}
          widths={STROKE_WIDTHS}
          presets={elements.every((e) => e.type === 'stroke') ? 'pen' : undefined}
          onChange={(patch) => {
            pushHistoryOnce(`${ids.join()}:${Object.keys(patch).join()}`);
            s.updateElements(ids, (el) => ({ style: { ...el.style, ...patch } }));
          }}
        />
      )}
      <div className="inspector-group">
        {!locked && (
          <>
            <IconButton label="Duplicar (Ctrl+D)" onClick={() => s.duplicateSelection()}>
              <Copy size={16} />
            </IconButton>
            <IconButton label="Excluir (Del)" onClick={() => s.deleteElements(ids)}>
              <Trash2 size={16} />
            </IconButton>
          </>
        )}
        <Popover label="Mais ações" trigger={<MoreHorizontal size={16} />} align="end">
          {(close) => (
            <div className="menu">
              <button type="button" className="menu-item" onClick={() => (s.reorder('front'), close())}>
                <ArrowUpToLine size={15} /> Trazer para frente
              </button>
              <button type="button" className="menu-item" onClick={() => (s.reorder('back'), close())}>
                <ArrowDownToLine size={15} /> Enviar para trás
              </button>
              <div className="menu-sep" />
              <button type="button" className="menu-item" onClick={() => (s.toggleLock(), close())}>
                {locked ? <Unlock size={15} /> : <Lock size={15} />} {locked ? 'Desbloquear' : 'Bloquear'}
              </button>
            </div>
          )}
        </Popover>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface FieldsGroupProps {
  fields: Field[];
  values: Record<string, unknown>;
  onChange: (field: Field, value: unknown) => void;
}

function FieldsGroup({ fields, values, onChange }: FieldsGroupProps) {
  const main = fields.filter((f) => !f.advanced);
  const more = fields.filter((f) => f.advanced);
  if (!fields.length) return null;
  return (
    <div className="inspector-group">
      {main.map((f, i) => (
        <FieldControl key={`${f.key}-${i}`} field={f} value={values[f.key]} onChange={(v) => onChange(f, v)} />
      ))}
      {more.length > 0 && (
        <Popover label="Ajustes" trigger={<SlidersHorizontal size={16} />}>
          <div className="popover-form">
            {more.map((f, i) => (
              <FieldControl key={`${f.key}-${i}`} stacked field={f} value={values[f.key]} onChange={(v) => onChange(f, v)} />
            ))}
          </div>
        </Popover>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface StyleControlsProps {
  keys: StyleKey[];
  style: Style;
  palette: string[];
  widths: number[];
  /** Shows the saved quick colors of this group next to the color control. */
  presets?: string;
  onChange: (patch: Partial<Style>) => void;
}

function StyleControls({ keys, style, palette, widths, presets, onChange }: StyleControlsProps) {
  const has = (k: StyleKey) => keys.includes(k);
  if (!keys.length) return null;
  const onlySize = keys.length === 1 && keys[0] === 'strokeWidth';

  return (
    <div className="inspector-group">
      {has('stroke') && presets && <ColorPresets group={presets} value={style.stroke} onChange={(c) => onChange({ stroke: c })} />}
      {has('stroke') && (
        <Popover label="Cor do traço" trigger={<span className="swatch" style={{ background: style.stroke }} />}>
          {(close) => <ColorGrid colors={palette} value={style.stroke} onChange={(c) => (onChange({ stroke: c }), close())} />}
        </Popover>
      )}
      {has('fill') && (
        <Popover
          label="Preenchimento"
          trigger={<span className={`swatch is-fill${style.fill === 'transparent' ? ' is-none' : ''}`} style={{ background: style.fill === 'transparent' ? undefined : style.fill }} />}
        >
          {(close) => <ColorGrid allowTransparent value={style.fill} onChange={(c) => (onChange({ fill: c }), close())} />}
        </Popover>
      )}
      {has('textColor') && (
        <Popover label="Cor do texto" trigger={<span className="swatch is-text" style={{ color: style.textColor }}>A</span>}>
          {(close) => <ColorGrid value={style.textColor} onChange={(c) => (onChange({ textColor: c }), close())} />}
        </Popover>
      )}
      {has('fontSize') && (
        <select
          className="select select-sm"
          aria-label="Tamanho do texto"
          title="Tamanho do texto"
          value={FONT_SIZES.includes(Math.round(style.fontSize)) ? Math.round(style.fontSize) : ''}
          onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
        >
          {!FONT_SIZES.includes(Math.round(style.fontSize)) && <option value="">{Math.round(style.fontSize)}</option>}
          {FONT_SIZES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      )}
      {has('strokeWidth') && (
        <Popover
          label={onlySize ? 'Tamanho' : 'Espessura e traço'}
          trigger={<span className="width-glyph" style={{ height: Math.max(1.5, Math.min(8, style.strokeWidth / 2)) }} />}
        >
          <div className="popover-form">
            <div className="segmented is-wide" role="radiogroup" aria-label="Espessura">
              {widths.map((w) => (
                <button
                  key={w}
                  type="button"
                  role="radio"
                  aria-checked={style.strokeWidth === w}
                  className={style.strokeWidth === w ? 'is-active' : ''}
                  title={`${w}px`}
                  onClick={() => onChange({ strokeWidth: w })}
                >
                  <span className="width-glyph" style={{ height: Math.max(1, Math.min(10, w / 2)) }} />
                </button>
              ))}
            </div>
            {has('dash') && (
              <div className="segmented is-wide" role="radiogroup" aria-label="Estilo do traço">
                {(['solid', 'dashed', 'dotted'] as DashStyle[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={style.dash === d}
                    className={style.dash === d ? 'is-active' : ''}
                    title={d === 'solid' ? 'Contínuo' : d === 'dashed' ? 'Tracejado' : 'Pontilhado'}
                    onClick={() => onChange({ dash: d })}
                  >
                    <span className={`dash-glyph dash-${d}`} />
                  </button>
                ))}
              </div>
            )}
            {has('opacity') && (
              <label className="field is-stacked">
                <span className="field-label">Opacidade</span>
                <div className="slider">
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={style.opacity}
                    onChange={(e) => onChange({ opacity: Number(e.target.value) })}
                  />
                  <span className="slider-value">{Math.round(style.opacity * 100)}%</span>
                </div>
              </label>
            )}
          </div>
        </Popover>
      )}
    </div>
  );
}
