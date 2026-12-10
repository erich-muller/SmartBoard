import { Plus, X } from 'lucide-react';
import { FILL_COLORS, INK_COLORS } from '../model/defaults';
import { PRESET_LIMIT, usePresets } from '../store/presets';

interface ColorGridProps {
  value: string;
  onChange: (color: string) => void;
  colors?: string[];
  allowTransparent?: boolean;
}

/** Palette with a custom color picker at the end. */
export function ColorGrid({ value, onChange, colors = INK_COLORS, allowTransparent }: ColorGridProps) {
  const list = allowTransparent ? FILL_COLORS : colors;
  const isHex = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div className="color-grid">
      {list.map((c) => (
        <button
          key={c}
          type="button"
          className={`swatch-btn${c === value ? ' is-active' : ''}${c === 'transparent' ? ' is-none' : ''}`}
          style={c === 'transparent' ? undefined : { background: c }}
          title={c === 'transparent' ? 'Sem preenchimento' : c}
          aria-label={c === 'transparent' ? 'Sem preenchimento' : c}
          onClick={() => onChange(c)}
        />
      ))}
      <label className="swatch-btn is-custom" title="Personalizada">
        <input type="color" value={isHex ? value : '#000000'} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

interface ColorPresetsProps {
  group: string;
  value: string;
  onChange: (color: string) => void;
}

/** Inline row of saved colors: click to use, × to remove, + to save the current color. */
export function ColorPresets({ group, value, onChange }: ColorPresetsProps) {
  const list = usePresets((s) => s.presets[group] ?? []);
  const { add, remove } = usePresets.getState();
  const current = value.toLowerCase();
  const canAdd = /^#[0-9a-f]{6}$/i.test(value) && !list.includes(current) && list.length < PRESET_LIMIT;
  return (
    <div className="presets" role="radiogroup" aria-label="Cores rápidas">
      {list.map((c, i) => (
        <span key={c} className="preset">
          <button
            type="button"
            role="radio"
            aria-checked={c === current}
            className={`swatch-btn is-sm${c === current ? ' is-active' : ''}`}
            style={{ background: c }}
            title={`${c} (${i + 1})`}
            aria-label={c}
            onClick={() => onChange(c)}
          />
          <button type="button" className="preset-remove" aria-label={`Remover ${c}`} title="Remover" onClick={() => remove(group, c)}>
            <X size={9} strokeWidth={3} />
          </button>
        </span>
      ))}
      {canAdd && (
        <button type="button" className="preset-add" title="Salvar cor atual" aria-label="Salvar cor atual" onClick={() => add(group, current)}>
          <Plus size={12} />
        </button>
      )}
    </div>
  );
}
